const root = (userId?: string) => ["ccflare", { userId: userId ?? "guest" }] as const;

export const queryKeys = {
        all: (userId?: string) => root(userId),
        accounts: (userId?: string) => [...root(userId), "accounts"] as const,
        agents: (userId?: string) => [...root(userId), "agents"] as const,
        stats: (userId?: string) => [...root(userId), "stats"] as const,
        analytics: (
                userId: string | undefined,
                timeRange?: string,
                filters?: unknown,
                viewMode?: string,
                modelBreakdown?: boolean,
        ) =>
                [
                        ...root(userId),
                        "analytics",
                        { timeRange, filters, viewMode, modelBreakdown },
                ] as const,
        requests: (userId: string | undefined, limit?: number) =>
                [...root(userId), "requests", { limit }] as const,
        requestDetails: (userId: string | undefined, id: string) =>
                [...root(userId), "requests", "detail", id] as const,
        logs: (userId?: string) => [...root(userId), "logs"] as const,
        logHistory: (userId?: string) => [...root(userId), "logs", "history"] as const,
        defaultAgentModel: (userId?: string) =>
                [...root(userId), "config", "defaultAgentModel"] as const,
        retention: (userId?: string) => [...root(userId), "config", "retention"] as const,
        myUsage: (userId: string | undefined, range: string) =>
                [...root(userId), "usage", "me", { range }] as const,
        adminUsers: (userId: string | undefined) =>
                [...root(userId), "admin", "users"] as const,
        userUsage: (userId: string | undefined, targetUserId: string, range: string) =>
                [...root(userId), "admin", "users", targetUserId, { range }] as const,
} as const;
