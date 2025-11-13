import { randomUUID } from "node:crypto";
import {
        type User,
        type UserRateLimitSettings,
        type UserRow,
        type UserRole,
        serializeAllowedModels,
        serializeRateLimit,
        toUser,
} from "@ccflare/types";
import { BaseRepository } from "./base.repository";

export interface CreateUserInput {
        username: string;
        passwordHash: string;
        role: UserRole;
        active?: boolean;
        allowedModels?: string[] | null;
        rateLimit?: UserRateLimitSettings | null;
}

export interface UpdateUserInput {
        role?: UserRole;
        active?: boolean;
        allowedModels?: string[] | null;
        rateLimit?: UserRateLimitSettings | null;
}

export class UserRepository extends BaseRepository<User> {
        create(input: CreateUserInput): User {
                const id = randomUUID();
                const now = Date.now();
                this.run(
                        `
                        INSERT INTO users (
                                id,
                                username,
                                password_hash,
                                role,
                                active,
                                allowed_models,
                                rate_limit_settings,
                                created_at,
                                updated_at,
                                last_login_at
                        )
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)
                `,
                        [
                                id,
                                input.username,
                                input.passwordHash,
                                input.role,
                                input.active === false ? 0 : 1,
                                serializeAllowedModels(input.allowedModels ?? null),
                                serializeRateLimit(input.rateLimit ?? null),
                                now,
                                now,
                        ],
                );

                return this.findById(id)!;
        }

        update(userId: string, updates: UpdateUserInput): User | null {
                const fields: string[] = [];
                const params: Array<string | number | null> = [];

                if (updates.role) {
                        fields.push("role = ?");
                        params.push(updates.role);
                }
                if (typeof updates.active === "boolean") {
                        fields.push("active = ?");
                        params.push(updates.active ? 1 : 0);
                }
                if (updates.allowedModels !== undefined) {
                        fields.push("allowed_models = ?");
                        params.push(serializeAllowedModels(updates.allowedModels));
                }
                if (updates.rateLimit !== undefined) {
                        fields.push("rate_limit_settings = ?");
                        params.push(serializeRateLimit(updates.rateLimit));
                }

                if (fields.length === 0) {
                        return this.findById(userId);
                }

                fields.push("updated_at = ?");
                params.push(Date.now());
                params.push(userId);

                this.run(`UPDATE users SET ${fields.join(", ")} WHERE id = ?`, params);
                return this.findById(userId);
        }

        updatePassword(userId: string, passwordHash: string): void {
                this.run(
                        `UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?`,
                        [passwordHash, Date.now(), userId],
                );
        }

        setActive(userId: string, active: boolean): void {
                this.run(`UPDATE users SET active = ?, updated_at = ? WHERE id = ?`, [
                        active ? 1 : 0,
                        Date.now(),
                        userId,
                ]);
        }

        recordLogin(userId: string): void {
                this.run(`UPDATE users SET last_login_at = ?, updated_at = ? WHERE id = ?`, [
                        Date.now(),
                        Date.now(),
                        userId,
                ]);
        }

        delete(userId: string): void {
                this.run(`DELETE FROM users WHERE id = ?`, [userId]);
        }

        findByUsername(username: string): User | null {
                const row = this.get<UserRow>(
                        `SELECT * FROM users WHERE username = ?`,
                        [username],
                );
                return row ? toUser(row) : null;
        }

        findById(userId: string): User | null {
                const row = this.get<UserRow>(
                        `SELECT * FROM users WHERE id = ?`,
                        [userId],
                );
                return row ? toUser(row) : null;
        }

        list(): User[] {
                const rows = this.query<UserRow>(
                        `SELECT * FROM users ORDER BY username ASC`,
                );
                return rows.map(toUser);
        }
}
