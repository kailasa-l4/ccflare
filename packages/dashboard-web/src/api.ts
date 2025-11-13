import { HttpClient, HttpError } from "@ccflare/http-common";
import type { RequestOptions } from "@ccflare/http-common";
import type {
        AccountResponse,
        Agent,
        AgentUpdatePayload,
        AgentWorkspace,
        AnalyticsResponse,
        LogEvent,
        RequestPayload,
        RequestResponse,
        StatsWithAccounts,
} from "@ccflare/types";
import { API_LIMITS, API_TIMEOUT } from "./constants";

// Re-export types with dashboard-specific aliases for backward compatibility
export type Account = AccountResponse;
export type Stats = StatsWithAccounts;
export type LogEntry = LogEvent;
export type RequestSummary = RequestResponse;

export type UserRole = "admin" | "user";

export interface SessionUser {
        id: string;
        email: string;
        role: UserRole;
        name?: string;
        avatarUrl?: string;
}

export interface Session {
        user: SessionUser;
        issuedAt: string;
        expiresAt: string;
        lastSeenAt?: string;
}

export interface AuthTokens {
        accessToken: string;
        refreshToken?: string;
        expiresAt?: string;
}

export interface AuthResponse {
        session: Session;
        tokens: AuthTokens;
}

export interface LoginPayload {
        email: string;
        password: string;
        remember?: boolean;
}

export interface RegisterPayload {
        email: string;
        password: string;
        confirmPassword: string;
        name?: string;
        inviteCode?: string;
}

export interface PasswordResetRequestPayload {
        email: string;
}

export interface PasswordResetConfirmPayload {
        token: string;
        password: string;
        confirmPassword: string;
}

export interface UsageTimeseriesPoint {
        ts: string;
        requests: number;
        tokensIn: number;
        tokensOut: number;
        costUsd: number;
}

export interface UserUsageResponse {
        userId: string;
        email: string;
        range: string;
        totalRequests: number;
        totalCostUsd: number;
        totalTokensIn: number;
        totalTokensOut: number;
        history: UsageTimeseriesPoint[];
}

export interface AllowanceConfig {
        monthlyRequests?: number;
        monthlyTokens?: number;
        monthlyCostUsd?: number;
}

export interface AdminUserSummary {
        id: string;
        email: string;
        name?: string;
        role: UserRole;
        active: boolean;
        createdAt: string;
        lastLoginAt?: string;
        allowance?: AllowanceConfig;
        usage?: {
                requestsThisMonth: number;
                costUsdThisMonth: number;
        };
}

export interface AdminUserListResponse {
        users: AdminUserSummary[];
}

// Re-export types directly
export type {
        Agent,
        AgentWorkspace,
        RequestPayload,
        RequestResponse,
} from "@ccflare/types";

// Agent response interface
export interface AgentsResponse {
        agents: Agent[];
        globalAgents: Agent[];
        workspaceAgents: Agent[];
        workspaces: AgentWorkspace[];
}

const AUTH_STORAGE_KEY = "ccflare.auth";

class API extends HttpClient {
        private authTokens: AuthTokens | null = null;

        constructor() {
                super({
                        baseUrl: "",
                        defaultHeaders: {
                                "Content-Type": "application/json",
                        },
                        timeout: API_TIMEOUT,
                        retries: 1,
                });

                if (typeof window !== "undefined") {
                        try {
                                const stored = window.localStorage.getItem(AUTH_STORAGE_KEY);
                                if (stored) {
                                        const parsed = JSON.parse(stored) as AuthTokens | null;
                                        if (parsed?.accessToken) {
                                                this.authTokens = parsed;
                                        }
                                }
                        } catch (error) {
                                console.warn("Failed to hydrate auth tokens", error);
                        }
                }
        }

        override request<T>(url: string, options: RequestOptions = {}) {
                const headers: HeadersInit = {
                        ...(options.headers || {}),
                        ...(this.authTokens?.accessToken
                                ? { Authorization: `Bearer ${this.authTokens.accessToken}` }
                                : {}),
                };

                return super.request<T>(url, { ...options, headers });
        }

        getStoredTokens(): AuthTokens | null {
                return this.authTokens;
        }

        setAuthTokens(tokens: AuthTokens | null) {
                this.authTokens = tokens;

                if (typeof window !== "undefined") {
                        try {
                                if (tokens) {
                                        window.localStorage.setItem(
                                                AUTH_STORAGE_KEY,
                                                JSON.stringify(tokens),
                                        );
                                } else {
                                        window.localStorage.removeItem(AUTH_STORAGE_KEY);
                                }
                        } catch (error) {
                                console.warn("Unable to persist auth tokens", error);
                        }
                }
        }

        clearAuthTokens() {
                this.setAuthTokens(null);
        }

        async login(payload: LoginPayload): Promise<AuthResponse> {
                return this.post<AuthResponse>("/api/users/login", payload);
        }

        async register(payload: RegisterPayload): Promise<AuthResponse> {
                return this.post<AuthResponse>("/api/users/register", payload);
        }

        async requestPasswordReset(payload: PasswordResetRequestPayload): Promise<{ message: string }> {
                return this.post<{ message: string }>("/api/users/reset/request", payload);
        }

        async resetPassword(payload: PasswordResetConfirmPayload): Promise<{ message: string }> {
                return this.post<{ message: string }>("/api/users/reset/confirm", payload);
        }

        async getSession(): Promise<Session> {
                return this.get<Session>("/api/users/session");
        }

        async refreshSession(): Promise<AuthResponse> {
                return this.post<AuthResponse>("/api/users/refresh");
        }

        async logout(): Promise<void> {
                await this.post("/api/users/logout");
        }

        async getMyUsage(range: string = "30d"): Promise<UserUsageResponse> {
                const params = new URLSearchParams({ range });
                return this.get<UserUsageResponse>(`/api/users/me/usage?${params.toString()}`);
        }

        async getUserUsage(userId: string, range: string = "30d"): Promise<UserUsageResponse> {
                const params = new URLSearchParams({ range });
                return this.get<UserUsageResponse>(
                        `/api/users/${encodeURIComponent(userId)}/usage?${params.toString()}`,
                );
        }

        async getUsers(): Promise<AdminUserListResponse> {
                return this.get<AdminUserListResponse>("/api/users");
        }

        async updateUserActivation(userId: string, active: boolean): Promise<{ active: boolean }> {
                try {
                        return await this.post<{ active: boolean }>(
                                `/api/users/${encodeURIComponent(userId)}/activation`,
                                { active },
                        );
                } catch (error) {
                        if (error instanceof HttpError) {
                                throw new Error(error.message);
                        }
                        throw error;
                }
        }

        async updateUserAllowance(
                userId: string,
                allowance: AllowanceConfig,
        ): Promise<{ allowance: AllowanceConfig }> {
                try {
                        return await this.post<{ allowance: AllowanceConfig }>(
                                `/api/users/${encodeURIComponent(userId)}/allowance`,
                                allowance,
                        );
                } catch (error) {
                        if (error instanceof HttpError) {
                                throw new Error(error.message);
                        }
                        throw error;
                }
        }

        async getStats(): Promise<Stats> {
                return this.get<Stats>("/api/stats");
        }

        async getAccounts(): Promise<Account[]> {
                return this.get<Account[]>("/api/accounts");
        }

        async initAddAccount(data: {
                name: string;
                mode: "max" | "console";
                tier: number;
        }): Promise<{ authUrl: string; sessionId: string }> {
                try {
                        return await this.post<{ authUrl: string; sessionId: string }>(
                                "/api/oauth/init",
                                data,
                        );
                } catch (error) {
                        if (error instanceof HttpError) {
                                throw new Error(error.message);
                        }
                        throw error;
                }
        }

        async completeAddAccount(data: {
                sessionId: string;
                code: string;
        }): Promise<{ message: string; mode: string; tier: number }> {
                try {
                        return await this.post<{ message: string; mode: string; tier: number }>(
                                "/api/oauth/callback",
                                data,
                        );
                } catch (error) {
                        if (error instanceof HttpError) {
                                throw new Error(error.message);
                        }
                        throw error;
                }
        }

        async removeAccount(name: string, confirm: string): Promise<void> {
                try {
                        await this.delete(`/api/accounts/${name}`, {
                                body: JSON.stringify({ confirm }),
                        });
                } catch (error) {
                        if (error instanceof HttpError) {
                                throw new Error(error.message);
                        }
                        throw error;
                }
        }

        async resetStats(): Promise<void> {
                await this.post("/api/stats/reset");
        }

        async getLogHistory(): Promise<LogEntry[]> {
                return this.get<LogEntry[]>("/api/logs/history");
        }

        // SSE streaming requires special handling, keep as-is
        streamLogs(onLog: (log: LogEntry) => void): EventSource {
                const eventSource = new EventSource(`/api/logs/stream`);
                eventSource.addEventListener("message", (event) => {
                        try {
                                const data = JSON.parse(event.data);
                                // Skip non-log messages (like the initial "connected" message)
                                if (data.ts && data.level && data.msg) {
                                        onLog(data as LogEntry);
                                }
                        } catch (e) {
                                console.error("Error parsing log event:", e);
                        }
                });
                return eventSource;
        }

        async getRequestsDetail(
                limit: number = API_LIMITS.requestsDetail,
        ): Promise<RequestPayload[]> {
                return this.get<RequestPayload[]>(`/api/requests/detail?limit=${limit}`);
        }

        async getRequestsSummary(
                limit: number = API_LIMITS.requestsSummary,
        ): Promise<RequestSummary[]> {
                return this.get<RequestSummary[]>(`/api/requests?limit=${limit}`);
        }

        async getAnalytics(
                range = "24h",
                filters?: {
                        accounts?: string[];
                        models?: string[];
                        status?: "all" | "success" | "error";
                },
                mode: "normal" | "cumulative" = "normal",
                modelBreakdown?: boolean,
        ): Promise<AnalyticsResponse> {
                const params = new URLSearchParams({ range });

                if (filters?.accounts?.length) {
                        params.append("accounts", filters.accounts.join(","));
                }
                if (filters?.models?.length) {
                        params.append("models", filters.models.join(","));
                }
                if (filters?.status && filters.status !== "all") {
                        params.append("status", filters.status);
                }
                if (mode === "cumulative") {
                        params.append("mode", "cumulative");
                }
                if (modelBreakdown) {
                        params.append("modelBreakdown", "true");
                }

                return this.get<AnalyticsResponse>(`/api/analytics?${params}`);
        }

        async pauseAccount(accountId: string): Promise<void> {
                try {
                        await this.post(`/api/accounts/${accountId}/pause`);
                } catch (error) {
                        if (error instanceof HttpError) {
                                throw new Error(error.message);
                        }
                        throw error;
                }
        }

        async resumeAccount(accountId: string): Promise<void> {
                try {
                        await this.post(`/api/accounts/${accountId}/resume`);
                } catch (error) {
                        if (error instanceof HttpError) {
                                throw new Error(error.message);
                        }
                        throw error;
                }
        }

        async renameAccount(
                accountId: string,
                newName: string,
        ): Promise<{ newName: string }> {
                try {
                        const response = await this.post<{
                                success: boolean;
                                message: string;
                                newName: string;
                        }>(`/api/accounts/${accountId}/rename`, { name: newName });
                        return { newName: response.newName };
                } catch (error) {
                        if (error instanceof HttpError) {
                                throw new Error(error.message);
                        }
                        throw error;
                }
        }

        async getStrategy(): Promise<string> {
                const data = await this.get<{ strategy: string }>("/api/config/strategy");
                return data.strategy;
        }

        async listStrategies(): Promise<string[]> {
                return this.get<string[]>("/api/strategies");
        }

        async setStrategy(strategy: string): Promise<void> {
                try {
                        await this.post("/api/config/strategy", { strategy });
                } catch (error) {
                        if (error instanceof HttpError) {
                                throw new Error(error.message);
                        }
                        throw error;
                }
        }

        async getAgents(): Promise<AgentsResponse> {
                return await this.get<AgentsResponse>("/api/agents");
        }

        async updateAgentPreference(agentId: string, model: string): Promise<void> {
                try {
                        await this.post(`/api/agents/${agentId}/preference`, { model });
                } catch (error) {
                        if (error instanceof HttpError) {
                                throw new Error(error.message);
                        }
                        throw error;
                }
        }

        async updateAgent(
                agentId: string,
                payload: AgentUpdatePayload,
        ): Promise<Agent> {
                try {
                        const response = await this.patch<{ success: boolean; agent: Agent }>(
                                `/api/agents/${agentId}`,
                                payload,
                        );
                        return response.agent;
                } catch (error) {
                        if (error instanceof HttpError) {
                                throw new Error(error.message);
                        }
                        throw error;
                }
        }

        async getDefaultAgentModel(): Promise<string> {
                const data = await this.get<{ model: string }>("/api/config/model");
                return data.model;
        }

        async setDefaultAgentModel(model: string): Promise<void> {
                try {
                        await this.post("/api/config/model", { model });
                } catch (error) {
                        if (error instanceof HttpError) {
                                throw new Error(error.message);
                        }
                        throw error;
                }
        }

        async setBulkAgentPreferences(
                model: string,
        ): Promise<{ updatedCount: number }> {
                try {
                        const response = await this.post<{
                                success: boolean;
                                updatedCount: number;
                                model: string;
                        }>("/api/agents/bulk-preference", { model });
                        return { updatedCount: response.updatedCount };
                } catch (error) {
                        if (error instanceof HttpError) {
                                throw new Error(error.message);
                        }
                        throw error;
                }
        }

        // Retention settings
        async getRetention(): Promise<{ payloadDays: number; requestDays: number }> {
                return this.get<{ payloadDays: number; requestDays: number }>(
                        "/api/config/retention",
                );
        }

        async setRetention(partial: {
                payloadDays?: number;
                requestDays?: number;
        }): Promise<void> {
                await this.post("/api/config/retention", partial);
        }

        async cleanupNow(): Promise<{
                removedRequests: number;
                removedPayloads: number;
                cutoffIso: string;
        }> {
                return this.post<{
                        removedRequests: number;
                        removedPayloads: number;
                        cutoffIso: string;
                }>("/api/maintenance/cleanup");
        }

        async compactDb(): Promise<{ ok: boolean }> {
                return this.post<{ ok: boolean }>("/api/maintenance/compact");
        }
}

export const api = new API();
