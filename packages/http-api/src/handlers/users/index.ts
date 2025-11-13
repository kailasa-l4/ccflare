import {
        DEFAULT_PASSWORD_POLICY,
        SESSION_TTL_MS,
        generateToken,
        hashPassword,
        hashToken,
        validatePasswordAgainstPolicy,
        verifyPassword,
} from "@ccflare/core";
import type { DatabaseOperations } from "@ccflare/database";
import {
        BadRequest,
        Conflict,
        Forbidden,
        NotFound,
        Unauthorized,
        clearSessionCookie,
        createSessionCookie,
        jsonResponse,
} from "@ccflare/http-common";
import { Logger } from "@ccflare/logger";
import {
        toUserResponse,
        type RequestAuthContext,
        type User,
        type UserRateLimitSettings,
        type UserRole,
} from "@ccflare/types";

const log = new Logger("UsersHandler");

function assertAdmin(auth: RequestAuthContext): void {
        if (!auth.user || auth.user.role !== "admin") {
                throw Forbidden("Administrator role required");
        }
}

function ensureAuthenticated(auth: RequestAuthContext): void {
        if (!auth.user) {
                throw Unauthorized("Authentication required");
        }
}

function normalizeUsername(username: unknown): string {
        if (typeof username !== "string" || username.trim().length === 0) {
                throw BadRequest("Username is required");
        }
        return username.trim();
}

function normalizePassword(password: unknown): string {
        if (typeof password !== "string" || password.length === 0) {
                throw BadRequest("Password is required");
        }
        if (!validatePasswordAgainstPolicy(password, DEFAULT_PASSWORD_POLICY)) {
                throw BadRequest(
                        `Password must be at least ${DEFAULT_PASSWORD_POLICY.minLength} characters and include upper, lower, number, and special characters`,
                );
        }
        return password;
}

function normalizeRole(role: unknown): UserRole {
        if (role !== "admin" && role !== "user" && role !== "viewer") {
                throw BadRequest("Invalid role specified");
        }
        return role;
}

function normalizeAllowedModels(value: unknown): string[] | null {
        if (value === null || value === undefined) {
                return null;
        }
        if (!Array.isArray(value)) {
                throw BadRequest("allowedModels must be an array of strings");
        }
        const models = value.map((item) => {
                if (typeof item !== "string" || item.trim() === "") {
                        throw BadRequest("allowedModels must contain non-empty strings");
                }
                return item.trim();
        });
        return models.length > 0 ? models : null;
}

function normalizeRateLimit(value: unknown): UserRateLimitSettings | null {
        if (value === null || value === undefined) {
                return null;
        }
        if (typeof value !== "object" || Array.isArray(value)) {
                throw BadRequest("rateLimit must be an object");
        }
        const input = value as Record<string, unknown>;
        const settings: UserRateLimitSettings = {};
        const keys: Array<keyof UserRateLimitSettings> = [
                "requestsPerMinute",
                "requestsPerHour",
                "requestsPerDay",
                "burstLimit",
        ];
        for (const key of keys) {
                const raw = input[key];
                if (raw === undefined || raw === null) {
                        continue;
                }
                const num = Number(raw);
                if (!Number.isFinite(num) || num < 0) {
                        throw BadRequest(`${String(key)} must be a positive number`);
                }
                settings[key] = num;
        }
        return Object.keys(settings).length > 0 ? settings : {};
}

function buildSessionCookie(token: string, ttlMs = SESSION_TTL_MS): string {
        const secure = process.env.NODE_ENV !== "development";
        return createSessionCookie(token, {
                ttlMs,
                secure,
                sameSite: "Lax",
        });
}

function sanitizeUser(user: User) {
        return toUserResponse(user);
}

function ensureNotLastAdmin(users: User[], userToModify: User, action: string): void {
        if (userToModify.role !== "admin") {
                return;
        }
        const admins = users.filter((u) => u.role === "admin");
        if (admins.length <= 1) {
                throw BadRequest(`Cannot ${action} the only administrator account`);
        }
}

export function createUsersListHandler(dbOps: DatabaseOperations) {
        return (_req: Request, _url: URL, auth: RequestAuthContext): Response => {
                assertAdmin(auth);
                const users = dbOps.listUsers();
                return jsonResponse(users.map(sanitizeUser));
        };
}

export function createUserCreateHandler(dbOps: DatabaseOperations) {
        return async (req: Request, _url: URL, auth: RequestAuthContext): Promise<Response> => {
                assertAdmin(auth);
                const body = await req.json();
                const username = normalizeUsername(body.username);
                const password = normalizePassword(body.password);
                const role = normalizeRole(body.role);
                const allowedModels = normalizeAllowedModels(body.allowedModels);
                const rateLimit = normalizeRateLimit(body.rateLimit);
                const active = body.active !== false;

                if (dbOps.getUserByUsername(username)) {
                        throw Conflict("Username already exists");
                }

                const passwordHash = await hashPassword(password);
                const user = dbOps.createUser({
                        username,
                        passwordHash,
                        role,
                        active,
                        allowedModels,
                        rateLimit,
                });
                log.info(`Created user ${username} (${role})`);
                return jsonResponse(sanitizeUser(user), 201);
        };
}

export function createUserUpdateHandler(dbOps: DatabaseOperations) {
        return async (
                req: Request,
                _url: URL,
                auth: RequestAuthContext,
                userId: string,
        ): Promise<Response> => {
                assertAdmin(auth);
                const user = dbOps.getUserById(userId);
                if (!user) {
                        throw NotFound("User not found");
                }

                const body = await req.json();
                const updates: UpdateUserInput = {};

                if (body.role !== undefined) {
                        updates.role = normalizeRole(body.role);
                }
                if (body.active !== undefined) {
                        updates.active = Boolean(body.active);
                }
                if (body.allowedModels !== undefined) {
                        updates.allowedModels = normalizeAllowedModels(body.allowedModels);
                }
                if (body.rateLimit !== undefined) {
                        updates.rateLimit = normalizeRateLimit(body.rateLimit);
                }

                if (
                        updates.active === false ||
                        (updates.role && updates.role !== user.role && user.role === "admin")
                ) {
                        const users = dbOps.listUsers();
                        ensureNotLastAdmin(users, user, "deactivate");
                }

                const updated = dbOps.updateUser(userId, updates);
                if (!updated) {
                        throw NotFound("User not found");
                }
                return jsonResponse(sanitizeUser(updated));
        };
}

export function createUserDeleteHandler(dbOps: DatabaseOperations) {
        return (
                _req: Request,
                _url: URL,
                auth: RequestAuthContext,
                userId: string,
        ): Response => {
                assertAdmin(auth);
                const user = dbOps.getUserById(userId);
                if (!user) {
                        throw NotFound("User not found");
                }
                ensureNotLastAdmin(dbOps.listUsers(), user, "delete");
                dbOps.deleteUser(userId);
                log.info(`Deleted user ${user.username}`);
                return jsonResponse({ success: true });
        };
}

export function createUserLoginHandler(dbOps: DatabaseOperations) {
        return async (req: Request): Promise<Response> => {
                const body = await req.json();
                const username = normalizeUsername(body.username);
                const password = String(body.password ?? "");

                const user = dbOps.getUserByUsername(username);
                if (!user) {
                        throw Unauthorized("Invalid credentials");
                }
                if (!user.active) {
                        throw Forbidden("Account is disabled");
                }

                const passwordValid = await verifyPassword(password, user.password_hash);
                if (!passwordValid) {
                        throw Unauthorized("Invalid credentials");
                }

                const token = generateToken();
                const tokenHash = hashToken(token);
                const session = dbOps.createUserSession({
                        userId: user.id,
                        tokenHash,
                        expiresAt: Date.now() + SESSION_TTL_MS,
                });
                dbOps.recordUserLogin(user.id);

                const cookie = buildSessionCookie(token, SESSION_TTL_MS);
                const responseBody = {
                        user: sanitizeUser(user),
                        session: {
                                id: session.id,
                                expiresAt: session.expires_at,
                        },
                };
                return jsonResponse(responseBody, 200, {
                        "Set-Cookie": cookie,
                });
        };
}

export function createUserLogoutHandler(dbOps: DatabaseOperations) {
        return (
                _req: Request,
                _url: URL,
                auth: RequestAuthContext,
        ): Response => {
                if (auth.session && auth.tokenType === "session") {
                        dbOps.deleteUserSession(auth.session.id);
                }
                const cookie = clearSessionCookie();
                return jsonResponse({ success: true }, 200, {
                        "Set-Cookie": cookie,
                });
        };
}

export function createUserPasswordResetHandler(dbOps: DatabaseOperations) {
        return async (
                req: Request,
                _url: URL,
                auth: RequestAuthContext,
                userId: string,
        ): Promise<Response> => {
                ensureAuthenticated(auth);
                if (auth.user?.role !== "admin" && auth.user?.id !== userId) {
                        throw Forbidden("Insufficient permissions to reset password");
                }
                const user = dbOps.getUserById(userId);
                if (!user) {
                        throw NotFound("User not found");
                }
                const body = await req.json();
                const password = normalizePassword(body.password);
                const passwordHash = await hashPassword(password);
                dbOps.setUserPassword(userId, passwordHash);
                dbOps.deleteUserSessionsForUser(userId);
                const updated = dbOps.getUserById(userId);
                return jsonResponse(sanitizeUser(updated ?? user));
        };
}

export function createCurrentUserHandler() {
        return (
                _req: Request,
                _url: URL,
                auth: RequestAuthContext,
        ): Response => {
                ensureAuthenticated(auth);
                return jsonResponse({ user: auth.user });
        };
}

type UpdateUserInput = Parameters<DatabaseOperations["updateUser"]>[1];
