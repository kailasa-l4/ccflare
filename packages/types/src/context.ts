import type { Database } from "bun:sqlite";
import type { Config } from "@ccflare/config";
import type { DatabaseOperations } from "@ccflare/database";
import type { Account } from "./account";
import type { RequestMeta } from "./api";
import type { AuthenticatedUser, UserApiToken, UserSession } from "./user";
import type { StrategyStore } from "./strategy";

// API context for HTTP handlers
export interface APIContext {
        db: Database;
        config: Config;
        dbOps: DatabaseOperations;
}

export interface RequestAuthContext {
        user: AuthenticatedUser | null;
        session: UserSession | null;
        apiToken: UserApiToken | null;
        tokenType: "session" | "api" | null;
}

// Load balancing strategy interface
export interface LoadBalancingStrategy {
	/**
	 * Return a filtered & ordered list of candidate accounts.
	 * Accounts that are rate-limited should be filtered out.
	 * The first account in the list should be tried first.
	 */
	select(accounts: Account[], meta: RequestMeta): Account[];

	/**
	 * Optional initialization method to inject dependencies
	 * Used for strategies that need access to a StrategyStore
	 */
	initialize?(store: StrategyStore): void;
}
