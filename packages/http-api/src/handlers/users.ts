import type { DatabaseOperations } from "@ccflare/database";
import { jsonResponse } from "@ccflare/http-common";
import type { UserUsageResponse } from "../types";

export function createUserUsageHandler(dbOps: DatabaseOperations) {
        return (userId: string, limit = 20): Response => {
                if (!userId) {
                        return jsonResponse({ error: "User ID is required" }, 400);
                }

                const statsRepository = dbOps.getStatsRepository();
                const totals = statsRepository.getUserTotals(userId);
                const recentActivity = statsRepository.getUserRecentActivity(userId, limit);

                if (totals.totalRequests === 0 && recentActivity.length === 0) {
                        return jsonResponse({ error: "User not found" }, 404);
                }

                const successRate =
                        totals.totalRequests > 0
                                ? Math.round((totals.successfulRequests / totals.totalRequests) * 100)
                                : 0;

                const response: UserUsageResponse = {
                        userId,
                        totals: {
                                totalRequests: totals.totalRequests,
                                successRate,
                                avgResponseTime: Math.round(totals.avgResponseTime || 0),
                                totalTokens: totals.totalTokens,
                                totalCostUsd: totals.totalCostUsd,
                                avgTokensPerSecond: totals.avgTokensPerSecond,
                                inputTokens: totals.inputTokens,
                                outputTokens: totals.outputTokens,
                                cacheReadInputTokens: totals.cacheReadInputTokens,
                                cacheCreationInputTokens: totals.cacheCreationInputTokens,
                        },
                        recentActivity,
                };

                return jsonResponse(response);
        };
}
