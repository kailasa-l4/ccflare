export type UserRole = "admin" | "user" | "viewer";

export interface UserRateLimitSettings {
        requestsPerMinute?: number;
        requestsPerHour?: number;
        requestsPerDay?: number;
        burstLimit?: number;
}

export interface UserRow {
        id: string;
        username: string;
        password_hash: string;
        role: UserRole;
        active: 0 | 1;
        allowed_models: string | null;
        rate_limit_settings: string | null;
        created_at: number;
        updated_at: number;
        last_login_at: number | null;
}

export interface User {
        id: string;
        username: string;
        password_hash: string;
        role: UserRole;
        active: boolean;
        allowed_models: string[] | null;
        rate_limit_settings: UserRateLimitSettings | null;
        created_at: number;
        updated_at: number;
        last_login_at: number | null;
}

export interface AuthenticatedUser {
        id: string;
        username: string;
        role: UserRole;
        allowed_models: string[] | null;
        rate_limit_settings: UserRateLimitSettings | null;
        last_login_at: number | null;
}

export interface UserResponse {
        id: string;
        username: string;
        role: UserRole;
        active: boolean;
        allowedModels: string[] | null;
        rateLimit: UserRateLimitSettings | null;
        lastLoginAt: number | null;
        createdAt: number;
        updatedAt: number;
}

export interface UserCreateRequest {
        username: string;
        password: string;
        role: UserRole;
        active?: boolean;
        allowedModels?: string[];
        rateLimit?: UserRateLimitSettings;
}

export interface UserUpdateRequest {
        role?: UserRole;
        active?: boolean;
        allowedModels?: string[] | null;
        rateLimit?: UserRateLimitSettings | null;
}

export interface PasswordResetRequest {
        password: string;
}

export interface UserSessionRow {
        id: string;
        user_id: string;
        token_hash: string;
        created_at: number;
        expires_at: number;
        last_active_at: number | null;
        metadata: string | null;
}

export interface UserSession {
        id: string;
        user_id: string;
        token_hash: string;
        created_at: number;
        expires_at: number;
        last_active_at: number | null;
        metadata: Record<string, unknown> | null;
}

export interface UserApiTokenRow {
        id: string;
        user_id: string;
        name: string;
        token_hash: string;
        created_at: number;
        expires_at: number | null;
        last_used_at: number | null;
        scopes: string | null;
}

export interface UserApiToken {
        id: string;
        user_id: string;
        name: string;
        token_hash: string;
        created_at: number;
        expires_at: number | null;
        last_used_at: number | null;
        scopes: string[] | null;
}

export interface SessionPayload {
        sessionId: string;
        user: AuthenticatedUser;
        expiresAt: number;
        tokenType: "session" | "api";
}

export function toUser(row: UserRow): User {
        return {
                id: row.id,
                username: row.username,
                password_hash: row.password_hash,
                role: row.role,
                active: row.active === 1,
                allowed_models: row.allowed_models ? JSON.parse(row.allowed_models) : null,
                rate_limit_settings: row.rate_limit_settings
                        ? JSON.parse(row.rate_limit_settings)
                        : null,
                created_at: row.created_at,
                updated_at: row.updated_at,
                last_login_at: row.last_login_at,
        };
}

export function toAuthenticatedUser(user: User): AuthenticatedUser {
        return {
                id: user.id,
                username: user.username,
                role: user.role,
                allowed_models: user.allowed_models,
                rate_limit_settings: user.rate_limit_settings,
                last_login_at: user.last_login_at,
        };
}

export function toUserResponse(user: User): UserResponse {
        return {
                id: user.id,
                username: user.username,
                role: user.role,
                active: user.active,
                allowedModels: user.allowed_models,
                rateLimit: user.rate_limit_settings,
                lastLoginAt: user.last_login_at,
                createdAt: user.created_at,
                updatedAt: user.updated_at,
        };
}

export function toUserSession(row: UserSessionRow): UserSession {
        return {
                id: row.id,
                user_id: row.user_id,
                token_hash: row.token_hash,
                created_at: row.created_at,
                expires_at: row.expires_at,
                last_active_at: row.last_active_at,
                metadata: row.metadata ? JSON.parse(row.metadata) : null,
        };
}

export function toUserApiToken(row: UserApiTokenRow): UserApiToken {
        return {
                id: row.id,
                user_id: row.user_id,
                name: row.name,
                token_hash: row.token_hash,
                created_at: row.created_at,
                expires_at: row.expires_at,
                last_used_at: row.last_used_at,
                scopes: row.scopes ? JSON.parse(row.scopes) : null,
        };
}

export function serializeAllowedModels(models: string[] | null | undefined): string | null {
        if (!models || models.length === 0) {
                return null;
        }
        return JSON.stringify(models);
}

export function serializeRateLimit(
        settings: UserRateLimitSettings | null | undefined,
): string | null {
        if (!settings) {
                return null;
        }
        return JSON.stringify(settings);
}

export function serializeScopes(scopes: string[] | null | undefined): string | null {
        if (!scopes || scopes.length === 0) {
                return null;
        }
        return JSON.stringify(scopes);
}
