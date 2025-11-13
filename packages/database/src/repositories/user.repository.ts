import type { Database } from "bun:sqlite";
import type {
        ProxyAuthContext,
        User,
        UserRateLimitResult,
        UserRow,
        UserUsageUpdate,
} from "@ccflare/types";
import { BaseRepository } from "./base.repository";

function parseAllowedModels(raw: string | null): string[] | null {
        if (!raw) return null;
        try {
                const parsed = JSON.parse(raw);
                return Array.isArray(parsed) ? (parsed as string[]) : null;
        } catch {
                return null;
        }
}

function stringifyAllowedModels(models: string[] | null | undefined): string | null {
        if (!models || models.length === 0) return null;
        return JSON.stringify(models);
}

function mapRowToUser(row: UserRow): User {
        return {
                id: row.id,
                name: row.name,
                apiKey: row.api_key,
                disabled: row.disabled === 1,
                allowedModels: parseAllowedModels(row.allowed_models),
                totalRequests: row.total_requests,
                totalSuccess: row.total_success,
                totalFailures: row.total_failures,
                totalPromptTokens: row.total_prompt_tokens,
                totalCompletionTokens: row.total_completion_tokens,
                lastRequestAt: row.last_request_at,
                rateLimitWindowStart: row.rate_limit_window_start,
                rateLimitWindowCount: row.rate_limit_window_count,
                rateLimitWindowLimit: row.rate_limit_window_limit,
                rateLimitWindowDurationMs: row.rate_limit_window_duration_ms,
                createdAt: row.created_at,
                updatedAt: row.updated_at,
        };
}

export class UserRepository extends BaseRepository<User> {
        constructor(db: Database) {
                super(db);
        }

        findById(id: string): User | null {
                const row = this.get<UserRow>(
                        `SELECT * FROM users WHERE id = ?`,
                        [id],
                );
                return row ? mapRowToUser(row) : null;
        }

        findByApiKey(apiKey: string): User | null {
                const row = this.get<UserRow>(
                        `SELECT * FROM users WHERE api_key = ?`,
                        [apiKey],
                );
                return row ? mapRowToUser(row) : null;
        }

        getAuthContext(apiKey: string): ProxyAuthContext | null {
                const row = this.get<{ id: string }>(
                        `SELECT id FROM users WHERE api_key = ?`,
                        [apiKey],
                );
                if (!row) return null;
                return { userId: row.id };
        }

        setAllowedModels(userId: string, models: string[] | null): void {
                this.run(
                        `UPDATE users SET allowed_models = ?, updated_at = ? WHERE id = ?`,
                        [
                                stringifyAllowedModels(models),
                                Date.now(),
                                userId,
                        ],
                );
        }

        recordUsage(userId: string, usage: UserUsageUpdate): void {
                const promptTokens = usage.promptTokens ?? 0;
                const completionTokens = usage.completionTokens ?? 0;
                const successIncrement = usage.success ? 1 : 0;
                const failureIncrement = usage.success ? 0 : 1;
                this.run(
                        `
                        UPDATE users
                        SET
                                total_requests = total_requests + 1,
                                total_success = total_success + ?,
                                total_failures = total_failures + ?,
                                total_prompt_tokens = total_prompt_tokens + ?,
                                total_completion_tokens = total_completion_tokens + ?,
                                last_request_at = ?,
                                updated_at = ?
                        WHERE id = ?
                `,
                        [
                                successIncrement,
                                failureIncrement,
                                promptTokens,
                                completionTokens,
                                usage.timestamp,
                                usage.timestamp,
                                userId,
                        ],
                );
        }

        consumeRateLimitSlot(userId: string, timestamp: number): UserRateLimitResult {
                const transaction = this.db.transaction((now: number): UserRateLimitResult => {
                        const row = this.get<UserRow>(
                                `SELECT * FROM users WHERE id = ?`,
                                [userId],
                        );

                        if (!row) {
                                return { allowed: false };
                        }

                        const limit = row.rate_limit_window_limit ?? 0;
                        const duration = row.rate_limit_window_duration_ms ?? 60000;

                        if (!limit || limit <= 0) {
                                this.run(
                                        `UPDATE users SET updated_at = ? WHERE id = ?`,
                                        [now, userId],
                                );
                                return {
                                        allowed: true,
                                        limit: null,
                                        remaining: null,
                                };
                        }

                        let windowStart = row.rate_limit_window_start ?? now;
                        let windowCount = row.rate_limit_window_count ?? 0;

                        if (now - windowStart >= duration) {
                                windowStart = now;
                                windowCount = 0;
                        }

                        if (windowCount >= limit) {
                                const resetAt = windowStart + duration;
                                return {
                                        allowed: false,
                                        remaining: 0,
                                        limit,
                                        retryAfterMs: Math.max(0, resetAt - now),
                                        resetAt,
                                };
                        }

                        windowCount += 1;
                        this.run(
                                `
                                UPDATE users
                                SET
                                        rate_limit_window_start = ?,
                                        rate_limit_window_count = ?,
                                        updated_at = ?
                                WHERE id = ?
                        `,
                                [windowStart, windowCount, now, userId],
                        );

                        return {
                                allowed: true,
                                remaining: Math.max(0, limit - windowCount),
                                limit,
                                resetAt: windowStart + duration,
                        };
                });

                return transaction(timestamp);
        }
}
