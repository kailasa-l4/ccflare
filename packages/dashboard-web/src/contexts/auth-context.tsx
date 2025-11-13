import {
        createContext,
        useCallback,
        useContext,
        useEffect,
        useMemo,
        useState,
        type ReactNode,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
        api,
        type AllowanceConfig,
        type AuthResponse,
        type AuthTokens,
        type LoginPayload,
        type PasswordResetConfirmPayload,
        type PasswordResetRequestPayload,
        type RegisterPayload,
        type Session,
        type UserRole,
} from "../api";
import { queryKeys } from "../lib/query-keys";

export type AuthStatus = "loading" | "authenticated" | "unauthenticated";

interface AuthContextValue {
        status: AuthStatus;
        session: Session | null;
        tokens: AuthTokens | null;
        isAdmin: boolean;
        login: (payload: LoginPayload) => Promise<Session>;
        register: (payload: RegisterPayload) => Promise<Session>;
        logout: () => Promise<void>;
        refreshSession: () => Promise<Session>;
        requestPasswordReset: (
                payload: PasswordResetRequestPayload,
        ) => Promise<{ message: string }>;
        resetPassword: (payload: PasswordResetConfirmPayload) => Promise<{ message: string }>;
        updateAllowanceLocally: (userId: string, allowance: AllowanceConfig | null) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function applyRole(session: Session | null): UserRole | null {
        return session?.user.role ?? null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
        const queryClient = useQueryClient();
        const [session, setSession] = useState<Session | null>(null);
        const [status, setStatus] = useState<AuthStatus>("loading");
        const [tokens, setTokens] = useState<AuthTokens | null>(api.getStoredTokens());

        const hydrateSession = useCallback(async () => {
                const stored = api.getStoredTokens();
                if (!stored?.accessToken) {
                        api.clearAuthTokens();
                        setTokens(null);
                        setSession(null);
                        setStatus("unauthenticated");
                        return;
                }

                setTokens(stored);
                api.setAuthTokens(stored);
                try {
                        const activeSession = await api.getSession();
                        setSession(activeSession);
                        setStatus("authenticated");
                } catch (error) {
                        console.warn("Unable to load session", error);
                        api.clearAuthTokens();
                        setTokens(null);
                        setSession(null);
                        setStatus("unauthenticated");
                }
        }, []);

        useEffect(() => {
                void hydrateSession();
        }, [hydrateSession]);

        const applyAuthResponse = useCallback(
                (response: AuthResponse, { resetCache }: { resetCache: boolean }) => {
                        api.setAuthTokens(response.tokens);
                        setTokens(response.tokens);
                        setSession(response.session);
                        setStatus("authenticated");

                        if (resetCache) {
                                queryClient.clear();
                        }
                },
                [queryClient],
        );

        const login = useCallback(
                async (payload: LoginPayload) => {
                        const response = await api.login(payload);
                        applyAuthResponse(response, { resetCache: true });
                        return response.session;
                },
                [applyAuthResponse],
        );

        const register = useCallback(
                async (payload: RegisterPayload) => {
                        const response = await api.register(payload);
                        applyAuthResponse(response, { resetCache: true });
                        return response.session;
                },
                [applyAuthResponse],
        );

        const refreshSession = useCallback(async () => {
                const response = await api.refreshSession();
                applyAuthResponse(response, { resetCache: false });
                return response.session;
        }, [applyAuthResponse]);

        const logout = useCallback(async () => {
                try {
                                await api.logout();
                } catch (error) {
                        console.warn("Logout failed", error);
                }

                api.clearAuthTokens();
                setTokens(null);
                setSession(null);
                setStatus("unauthenticated");
                queryClient.clear();
        }, [queryClient]);

        const requestPasswordReset = useCallback(
                (payload: PasswordResetRequestPayload) => api.requestPasswordReset(payload),
                [],
        );

        const resetPassword = useCallback(
                (payload: PasswordResetConfirmPayload) => api.resetPassword(payload),
                [],
        );

        const updateAllowanceLocally = useCallback(
                (userId: string, allowance: AllowanceConfig | null) => {
                        if (!session || session.user.role !== "admin") return;

                        queryClient.setQueryData(
                                queryKeys.adminUsers(session.user.id),
                                (current: any) => {
                                        if (!current || !current.users) return current;
                                        return {
                                                ...current,
                                                users: current.users.map((user: any) =>
                                                        user.id === userId
                                                                ? { ...user, allowance: allowance ?? undefined }
                                                                : user,
                                                ),
                                        };
                                },
                        );
                },
                [queryClient, session],
        );

        const value = useMemo<AuthContextValue>(
                () => ({
                        status,
                        session,
                        tokens,
                        isAdmin: applyRole(session) === "admin",
                        login,
                        register,
                        logout,
                        refreshSession,
                        requestPasswordReset,
                        resetPassword,
                        updateAllowanceLocally,
                }),
                [
                        status,
                        session,
                        tokens,
                        login,
                        register,
                        logout,
                        refreshSession,
                        requestPasswordReset,
                        resetPassword,
                        updateAllowanceLocally,
                ],
        );

        return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
        const context = useContext(AuthContext);
        if (!context) {
                throw new Error("useAuth must be used within an AuthProvider");
        }
        return context;
}
