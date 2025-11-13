import { randomUUID } from "node:crypto";
import {
        type UserSession,
        type UserSessionRow,
        toUserSession,
} from "@ccflare/types";
import { BaseRepository } from "./base.repository";

export interface CreateSessionInput {
        userId: string;
        tokenHash: string;
        expiresAt: number;
        metadata?: Record<string, unknown> | null;
}

export class UserSessionRepository extends BaseRepository<UserSession> {
        create(input: CreateSessionInput): UserSession {
                const id = randomUUID();
                const now = Date.now();
                this.run(
                        `
                        INSERT INTO user_sessions (
                                id,
                                user_id,
                                token_hash,
                                created_at,
                                expires_at,
                                last_active_at,
                                metadata
                        )
                        VALUES (?, ?, ?, ?, ?, ?, ?)
                `,
                        [
                                id,
                                input.userId,
                                input.tokenHash,
                                now,
                                input.expiresAt,
                                now,
                                input.metadata ? JSON.stringify(input.metadata) : null,
                        ],
                );

                return this.findById(id)!;
        }

        findById(sessionId: string): UserSession | null {
                const row = this.get<UserSessionRow>(
                        `SELECT * FROM user_sessions WHERE id = ?`,
                        [sessionId],
                );
                return row ? toUserSession(row) : null;
        }

        findByTokenHash(tokenHash: string): UserSession | null {
                const row = this.get<UserSessionRow>(
                        `SELECT * FROM user_sessions WHERE token_hash = ?`,
                        [tokenHash],
                );
                return row ? toUserSession(row) : null;
        }

        deleteById(sessionId: string): void {
                this.run(`DELETE FROM user_sessions WHERE id = ?`, [sessionId]);
        }

        deleteByTokenHash(tokenHash: string): void {
                this.run(`DELETE FROM user_sessions WHERE token_hash = ?`, [tokenHash]);
        }

        deleteByUser(userId: string): void {
                this.run(`DELETE FROM user_sessions WHERE user_id = ?`, [userId]);
        }

        deleteExpired(now: number): number {
                return this.runWithChanges(
                        `DELETE FROM user_sessions WHERE expires_at < ?`,
                        [now],
                );
        }

        touch(sessionId: string, lastActive: number, expiresAt?: number): void {
                const fields = ["last_active_at = ?"];
                const params: Array<string | number> = [lastActive];
                if (expiresAt) {
                        fields.push("expires_at = ?");
                        params.push(expiresAt);
                }
                params.push(sessionId);
                this.run(
                        `UPDATE user_sessions SET ${fields.join(", ")} WHERE id = ?`,
                        params,
                );
        }
}
