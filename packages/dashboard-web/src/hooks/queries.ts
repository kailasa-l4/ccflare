import type { AgentUpdatePayload } from "@ccflare/types";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type AllowanceConfig } from "../api";
import { REFRESH_INTERVALS } from "../constants";
import { useAuth } from "../contexts/auth-context";
import { queryKeys } from "../lib/query-keys";

const useAuthScope = () => {
        const { session, status, isAdmin } = useAuth();
        return { userId: session?.user.id, status, isAdmin };
};

export const useAccounts = () => {
        const { userId, status, isAdmin } = useAuthScope();
        return useQuery({
                queryKey: queryKeys.accounts(userId),
                queryFn: () => api.getAccounts(),
                enabled: status === "authenticated" && isAdmin,
                refetchInterval: REFRESH_INTERVALS.fast,
        });
};

export const useAgents = () => {
        const { userId, status, isAdmin } = useAuthScope();
        return useQuery({
                queryKey: queryKeys.agents(userId),
                queryFn: () => api.getAgents(),
                enabled: status === "authenticated" && isAdmin,
                refetchInterval: 30000,
                refetchIntervalInBackground: true,
        });
};

export const useStats = (refetchInterval?: number) => {
        const { userId, status, isAdmin } = useAuthScope();
        return useQuery({
                queryKey: queryKeys.stats(userId),
                queryFn: () => api.getStats(),
                enabled: status === "authenticated" && isAdmin,
                refetchInterval: refetchInterval ?? REFRESH_INTERVALS.fast,
        });
};

export const useAnalytics = (
        timeRange: string,
        filters: {
                accounts?: string[];
                models?: string[];
                status?: "all" | "success" | "error";
        },
        viewMode: "normal" | "cumulative",
        modelBreakdown?: boolean,
) => {
        const { userId, status, isAdmin } = useAuthScope();
        return useQuery({
                queryKey: queryKeys.analytics(userId, timeRange, filters, viewMode, modelBreakdown),
                queryFn: () => api.getAnalytics(timeRange, filters, viewMode, modelBreakdown),
                enabled: status === "authenticated" && isAdmin,
        });
};

export const useRequests = (limit: number, refetchInterval?: number) => {
        const { userId, status, isAdmin } = useAuthScope();
        return useQuery({
                queryKey: queryKeys.requests(userId, limit),
                queryFn: async () => {
                        const [requestsDetail, requestsSummary] = await Promise.all([
                                api.getRequestsDetail(limit),
                                api.getRequestsSummary(limit),
                        ]);
                        return { requests: requestsDetail, detailsMap: requestsSummary };
                },
                enabled: status === "authenticated" && isAdmin,
                refetchInterval: refetchInterval ?? REFRESH_INTERVALS.fast,
        });
};

export const useRequestDetails = (id: string) => {
        const { userId, status, isAdmin } = useAuthScope();
        return useQuery({
                queryKey: queryKeys.requestDetails(userId, id),
                queryFn: () =>
                        api
                                .getRequestsDetail(1)
                                .then((requests) => requests.find((r) => r.id === id)),
                enabled: status === "authenticated" && isAdmin && Boolean(id),
        });
};

export const useLogHistory = () => {
        const { userId, status, isAdmin } = useAuthScope();
        return useQuery({
                queryKey: queryKeys.logHistory(userId),
                queryFn: () => api.getLogHistory(),
                enabled: status === "authenticated" && isAdmin,
        });
};

export const useMyUsage = (range: string) => {
        const { userId, status } = useAuthScope();
        return useQuery({
                queryKey: queryKeys.myUsage(userId, range),
                queryFn: () => api.getMyUsage(range),
                enabled: status === "authenticated",
        });
};

export const useAdminUsers = () => {
        const { userId, status, isAdmin } = useAuthScope();
        return useQuery({
                queryKey: queryKeys.adminUsers(userId),
                queryFn: () => api.getUsers(),
                enabled: status === "authenticated" && isAdmin,
                refetchInterval: REFRESH_INTERVALS.slow,
        });
};

export const useUserUsage = (targetUserId: string, range: string) => {
        const { userId, status, isAdmin } = useAuthScope();
        return useQuery({
                queryKey: queryKeys.userUsage(userId, targetUserId, range),
                queryFn: () => api.getUserUsage(targetUserId, range),
                enabled: status === "authenticated" && isAdmin && Boolean(targetUserId),
        });
};

// Mutations
export const useRemoveAccount = () => {
        const queryClient = useQueryClient();
        const { userId } = useAuthScope();
        return useMutation({
                mutationFn: ({
                        name,
                        confirmInput,
                }: {
                        name: string;
                        confirmInput: string;
                }) => api.removeAccount(name, confirmInput),
                onSuccess: () => {
                        queryClient.invalidateQueries({ queryKey: queryKeys.accounts(userId) });
                },
        });
};

export const useRenameAccount = () => {
        const queryClient = useQueryClient();
        const { userId } = useAuthScope();
        return useMutation({
                mutationFn: ({
                        accountId,
                        newName,
                }: {
                        accountId: string;
                        newName: string;
                }) => api.renameAccount(accountId, newName),
                onSuccess: () => {
                        queryClient.invalidateQueries({ queryKey: queryKeys.accounts(userId) });
                },
        });
};

export const useResetStats = () => {
        const queryClient = useQueryClient();
        const { userId } = useAuthScope();
        return useMutation({
                mutationFn: () => api.resetStats(),
                onSuccess: () => {
                        queryClient.invalidateQueries({ queryKey: queryKeys.stats(userId) });
                },
        });
};

export const useUpdateAgentPreference = () => {
        const queryClient = useQueryClient();
        const { userId } = useAuthScope();
        return useMutation({
                mutationFn: ({ agentId, model }: { agentId: string; model: string }) =>
                        api.updateAgentPreference(agentId, model),
                onSuccess: () => {
                        queryClient.invalidateQueries({ queryKey: queryKeys.agents(userId) });
                },
        });
};

export const useDefaultAgentModel = () => {
        const { userId, status, isAdmin } = useAuthScope();
        return useQuery({
                queryKey: queryKeys.defaultAgentModel(userId),
                queryFn: () => api.getDefaultAgentModel(),
                enabled: status === "authenticated" && isAdmin,
                refetchInterval: REFRESH_INTERVALS.slow,
                refetchIntervalInBackground: true,
        });
};

export const useSetDefaultAgentModel = () => {
        const queryClient = useQueryClient();
        const { userId } = useAuthScope();
        return useMutation({
                mutationFn: (model: string) => api.setDefaultAgentModel(model),
                onSuccess: () => {
                        queryClient.invalidateQueries({
                                queryKey: queryKeys.defaultAgentModel(userId),
                        });
                        queryClient.invalidateQueries({ queryKey: queryKeys.agents(userId) });
                },
        });
};

export const useBulkUpdateAgentPreferences = () => {
        const queryClient = useQueryClient();
        const { userId } = useAuthScope();
        return useMutation({
                mutationFn: (model: string) => api.setBulkAgentPreferences(model),
                onSuccess: () => {
                        queryClient.invalidateQueries({ queryKey: queryKeys.agents(userId) });
                },
        });
};

export const useUpdateAgent = () => {
        const queryClient = useQueryClient();
        const { userId } = useAuthScope();
        return useMutation({
                mutationFn: ({
                        id,
                        payload,
                }: {
                        id: string;
                        payload: AgentUpdatePayload;
                }) => api.updateAgent(id, payload),
                onSuccess: () => {
                        queryClient.invalidateQueries({ queryKey: queryKeys.agents(userId) });
                },
        });
};

export const useRetention = () => {
        const { userId, status, isAdmin } = useAuthScope();
        return useQuery({
                queryKey: queryKeys.retention(userId),
                queryFn: () => api.getRetention(),
                enabled: status === "authenticated" && isAdmin,
        });
};

export const useSetRetention = () => {
        const queryClient = useQueryClient();
        const { userId } = useAuthScope();
        return useMutation({
                mutationFn: (partial: { payloadDays?: number; requestDays?: number }) =>
                        api.setRetention(partial),
                onSuccess: () => {
                        queryClient.invalidateQueries({ queryKey: queryKeys.retention(userId) });
                },
        });
};

export const useUpdateUserActivation = () => {
        const queryClient = useQueryClient();
        const { userId } = useAuthScope();
        return useMutation({
                mutationFn: ({
                        targetUserId,
                        active,
                }: {
                        targetUserId: string;
                        active: boolean;
                }) => api.updateUserActivation(targetUserId, active),
                onSuccess: (_, variables) => {
                        queryClient.invalidateQueries({ queryKey: queryKeys.adminUsers(userId) });
                        queryClient.invalidateQueries({
                                predicate: (query) =>
                                        Array.isArray(query.queryKey) &&
                                        query.queryKey.includes(variables.targetUserId),
                        });
                },
        });
};

export const useUpdateUserAllowance = () => {
        const queryClient = useQueryClient();
        const { userId } = useAuthScope();
        return useMutation({
                mutationFn: ({
                        targetUserId,
                        allowance,
                }: {
                        targetUserId: string;
                        allowance: AllowanceConfig;
                }) => api.updateUserAllowance(targetUserId, allowance),
                onSuccess: (_, variables) => {
                        queryClient.invalidateQueries({ queryKey: queryKeys.adminUsers(userId) });
                        queryClient.invalidateQueries({
                                predicate: (query) =>
                                        Array.isArray(query.queryKey) &&
                                        query.queryKey.includes(variables.targetUserId),
                        });
                },
        });
};
