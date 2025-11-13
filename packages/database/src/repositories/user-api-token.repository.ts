import { randomUUID } from "node:crypto";
import {
        type UserApiToken,
        type UserApiTokenRow,
        serializeScopes,
        toUserApiToken,
} from "@ccflare/types";
import { BaseRepository } from "./base.repository";

export interface CreateApiTokenInput {
        userId: string;
        name: string;
        tokenHash: string;
        expiresAt?: number | null;
        scopes?: string[] | null;
}

export class UserApiTokenRepository extends BaseRepository<UserApiToken> {
        create(input: CreateApiTokenInput): UserApiToken {
                const id = randomUUID();
                const now = Date.now();
                this.run(
                        `
                        INSERT INTO user_api_tokens (
                                id,
                                user_id,
                                name,
                                token_hash,
                                created_at,
                                expires_at,
                                last_used_at,
                                scopes
                        )
                        VALUES (?, ?, ?, ?, ?, ?, NULL, ?)
                `,
                        [
                                id,
                                input.userId,
                                input.name,
                                input.tokenHash,
                                now,
                                input.expiresAt ?? null,
                                serializeScopes(input.scopes ?? null),
                        ],
                );

                return this.findById(id)!;
        }

        findById(id: string): UserApiToken | null {
                const row = this.get<UserApiTokenRow>(
                        `SELECT * FROM user_api_tokens WHERE id = ?`,
                        [id],
                );
                return row ? toUserApiToken(row) : null;
        }

        findByHash(tokenHash: string): UserApiToken | null {
                const row = this.get<UserApiTokenRow>(
                        `SELECT * FROM user_api_tokens WHERE token_hash = ?`,
                        [tokenHash],
                );
                return row ? toUserApiToken(row) : null;
        }

        listByUser(userId: string): UserApiToken[] {
                const rows = this.query<UserApiTokenRow>(
                        `SELECT * FROM user_api_tokens WHERE user_id = ? ORDER BY created_at DESC`,
                        [userId],
                );
                return rows.map(toUserApiToken);
        }

        touch(id: string, lastUsedAt: number): void {
                this.run(
                        `UPDATE user_api_tokens SET last_used_at = ? WHERE id = ?`,
                        [lastUsedAt, id],
                );
        }

        delete(id: string): void {
                this.run(`DELETE FROM user_api_tokens WHERE id = ?`, [id]);
        }

        deleteByUser(userId: string): void {
                this.run(`DELETE FROM user_api_tokens WHERE user_id = ?`, [userId]);
        }
}
