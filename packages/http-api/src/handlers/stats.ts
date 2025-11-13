import type { DatabaseOperations } from "@ccflare/database";
import { jsonResponse } from "@ccflare/http-common";

/**
 * Create a stats handler
 */
export function createStatsHandler(dbOps: DatabaseOperations) {
	return (): Response => {
                const statsRepository = dbOps.getStatsRepository();

                // Get overall statistics using the consolidated repository
                const stats = statsRepository.getAggregatedStats();
                const activeAccounts = statsRepository.getActiveAccountCount();
                const activeUsers = statsRepository.getActiveUserCount();

                const successRate =
                        stats.totalRequests > 0
                                ? Math.round((stats.successfulRequests / stats.totalRequests) * 100)
                                : 0;

                // Get per-account stats (including unauthenticated requests)
                const accountsWithStats = statsRepository.getAccountStats(10, true);

                // Get per-user stats (only authenticated users)
                const usersWithStats = statsRepository.getUserStats(10);

                // Get recent errors
                const recentErrors = statsRepository.getRecentErrors();

                // Get top models
		const topModels = statsRepository.getTopModels();

		const response = {
                        totalRequests: stats.totalRequests,
                        successRate,
                        activeAccounts,
                        activeUsers,
                        avgResponseTime: Math.round(stats.avgResponseTime || 0),
                        totalTokens: stats.totalTokens,
                        totalCostUsd: stats.totalCostUsd,
                        topModels,
                        avgTokensPerSecond: stats.avgTokensPerSecond,
                        accounts: accountsWithStats,
                        users: usersWithStats,
                        recentErrors,
                };

		return jsonResponse(response);
	};
}

/**
 * Create a stats reset handler
 */
export function createStatsResetHandler(dbOps: DatabaseOperations) {
	return async (): Promise<Response> => {
		const db = dbOps.getDatabase();
		// Clear request history
		db.run("DELETE FROM requests");
		// Reset account statistics
		db.run("UPDATE accounts SET request_count = 0, session_request_count = 0");

		return jsonResponse({
			success: true,
			message: "Statistics reset successfully",
		});
	};
}
