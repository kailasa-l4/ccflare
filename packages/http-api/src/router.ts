import { validateNumber } from "@ccflare/core";
import { Forbidden, Unauthorized } from "@ccflare/http-common";
import {
        createAccountAddHandler,
        createAccountPauseHandler,
        createAccountRemoveHandler,
        createAccountRenameHandler,
	createAccountResumeHandler,
	createAccountsListHandler,
	createAccountTierUpdateHandler,
} from "./handlers/accounts";
import {
	createAgentPreferenceUpdateHandler,
	createAgentsListHandler,
	createBulkAgentPreferenceUpdateHandler,
	createWorkspacesListHandler,
} from "./handlers/agents";
import { createAgentUpdateHandler } from "./handlers/agents-update";
import { createAnalyticsHandler } from "./handlers/analytics";
import { createConfigHandlers } from "./handlers/config";
import { createHealthHandler } from "./handlers/health";
import { createLogsStreamHandler } from "./handlers/logs";
import { createLogsHistoryHandler } from "./handlers/logs-history";
import {
        createCleanupHandler,
        createCompactHandler,
} from "./handlers/maintenance";
import {
        createOAuthCallbackHandler,
        createOAuthInitHandler,
} from "./handlers/oauth";
import {
        createRequestsDetailHandler,
        createRequestsSummaryHandler,
} from "./handlers/requests";
import { createRequestsStreamHandler } from "./handlers/requests-stream";
import { createStatsHandler, createStatsResetHandler } from "./handlers/stats";
import {
        createCurrentUserHandler,
        createUserCreateHandler,
        createUserDeleteHandler,
        createUserLoginHandler,
        createUserLogoutHandler,
        createUserPasswordResetHandler,
        createUsersListHandler,
        createUserUpdateHandler,
} from "./handlers/users";
import type { APIContext } from "./types";
import type { RequestAuthContext, UserRole } from "@ccflare/types";
import { errorResponse } from "./utils/http-error";

/**
 * API Router that handles all API endpoints
 */
type RouteHandler = (
        req: Request,
        url: URL,
        auth: RequestAuthContext,
) => Response | Promise<Response>;

interface RouteDefinition {
        handler: RouteHandler;
        requiresAuth?: boolean;
        allowedRoles?: UserRole[];
}

const AUTHENTICATED_ROLES: UserRole[] = ["admin", "user", "viewer"];

export class APIRouter {
        private context: APIContext;
        private handlers: Map<string, RouteDefinition>;

        constructor(context: APIContext) {
                this.context = context;
                this.handlers = new Map();
                this.registerHandlers();
        }

        private registerRoute(key: string, definition: RouteDefinition): void {
                this.handlers.set(key, definition);
        }

        private registerHandlers(): void {
                const { db, config, dbOps } = this.context;

                // Create handlers
                const healthHandler = createHealthHandler(db, config);
		const statsHandler = createStatsHandler(dbOps);
		const statsResetHandler = createStatsResetHandler(dbOps);
		const accountsHandler = createAccountsListHandler(db);
		const accountAddHandler = createAccountAddHandler(dbOps, config);
		const _accountRemoveHandler = createAccountRemoveHandler(dbOps);
		const _accountTierHandler = createAccountTierUpdateHandler(dbOps);
		const requestsSummaryHandler = createRequestsSummaryHandler(db);
		const requestsDetailHandler = createRequestsDetailHandler(dbOps);
		const configHandlers = createConfigHandlers(config);
		const logsStreamHandler = createLogsStreamHandler();
		const logsHistoryHandler = createLogsHistoryHandler();
		const analyticsHandler = createAnalyticsHandler(this.context);
		const oauthInitHandler = createOAuthInitHandler(dbOps);
		const oauthCallbackHandler = createOAuthCallbackHandler(dbOps);
		const agentsHandler = createAgentsListHandler(dbOps);
		const workspacesHandler = createWorkspacesListHandler();
		const requestsStreamHandler = createRequestsStreamHandler();
		const cleanupHandler = createCleanupHandler(dbOps, config);
		const compactHandler = createCompactHandler(dbOps);

		// Register routes
                this.registerRoute("GET:/health", {
                        handler: () => healthHandler(),
                        requiresAuth: false,
                });
                this.registerRoute("GET:/api/stats", {
                        handler: () => statsHandler(),
                        requiresAuth: true,
                        allowedRoles: AUTHENTICATED_ROLES,
                });
                this.registerRoute("POST:/api/stats/reset", {
                        handler: () => statsResetHandler(),
                        requiresAuth: true,
                        allowedRoles: ["admin"],
                });
                this.registerRoute("GET:/api/accounts", {
                        handler: () => accountsHandler(),
                        requiresAuth: true,
                        allowedRoles: ["admin"],
                });
                this.registerRoute("POST:/api/accounts", {
                        handler: (req) => accountAddHandler(req),
                        requiresAuth: true,
                        allowedRoles: ["admin"],
                });
                this.registerRoute("POST:/api/oauth/init", {
                        handler: (req) => oauthInitHandler(req),
                        requiresAuth: true,
                        allowedRoles: ["admin"],
                });
                this.registerRoute("POST:/api/oauth/callback", {
                        handler: (req) => oauthCallbackHandler(req),
                        requiresAuth: true,
                        allowedRoles: ["admin"],
                });
                this.registerRoute("GET:/api/requests", {
                        handler: (_req, url) => {
                                const limitParam = url.searchParams.get("limit");
                                const limit =
                                        validateNumber(limitParam || "50", "limit", {
                                                min: 1,
                                                max: 1000,
                                                integer: true,
                                        }) || 50;
                                return requestsSummaryHandler(limit);
                        },
                        requiresAuth: true,
                        allowedRoles: AUTHENTICATED_ROLES,
                });
                this.registerRoute("GET:/api/requests/detail", {
                        handler: (_req, url) => {
                                const limitParam = url.searchParams.get("limit");
                                const limit =
                                        validateNumber(limitParam || "100", "limit", {
                                                min: 1,
                                                max: 1000,
                                                integer: true,
                                        }) || 100;
                                return requestsDetailHandler(limit);
                        },
                        requiresAuth: true,
                        allowedRoles: AUTHENTICATED_ROLES,
                });
                this.registerRoute("GET:/api/requests/stream", {
                        handler: () => requestsStreamHandler(),
                        requiresAuth: true,
                        allowedRoles: AUTHENTICATED_ROLES,
                });
                this.registerRoute("GET:/api/config", {
                        handler: () => configHandlers.getConfig(),
                        requiresAuth: true,
                        allowedRoles: ["admin"],
                });
                this.registerRoute("GET:/api/config/strategy", {
                        handler: () => configHandlers.getStrategy(),
                        requiresAuth: true,
                        allowedRoles: ["admin"],
                });
                this.registerRoute("POST:/api/config/strategy", {
                        handler: (req) => configHandlers.setStrategy(req),
                        requiresAuth: true,
                        allowedRoles: ["admin"],
                });
                this.registerRoute("GET:/api/strategies", {
                        handler: () => configHandlers.getStrategies(),
                        requiresAuth: true,
                        allowedRoles: AUTHENTICATED_ROLES,
                });
                this.registerRoute("GET:/api/config/model", {
                        handler: () => configHandlers.getDefaultAgentModel(),
                        requiresAuth: true,
                        allowedRoles: AUTHENTICATED_ROLES,
                });
                this.registerRoute("POST:/api/config/model", {
                        handler: (req) => configHandlers.setDefaultAgentModel(req),
                        requiresAuth: true,
                        allowedRoles: ["admin"],
                });
                this.registerRoute("GET:/api/config/retention", {
                        handler: () => configHandlers.getRetention(),
                        requiresAuth: true,
                        allowedRoles: ["admin"],
                });
                this.registerRoute("POST:/api/config/retention", {
                        handler: (req) => configHandlers.setRetention(req),
                        requiresAuth: true,
                        allowedRoles: ["admin"],
                });
                this.registerRoute("POST:/api/maintenance/cleanup", {
                        handler: () => cleanupHandler(),
                        requiresAuth: true,
                        allowedRoles: ["admin"],
                });
                this.registerRoute("POST:/api/maintenance/compact", {
                        handler: () => compactHandler(),
                        requiresAuth: true,
                        allowedRoles: ["admin"],
                });
                this.registerRoute("GET:/api/logs/stream", {
                        handler: () => logsStreamHandler(),
                        requiresAuth: true,
                        allowedRoles: AUTHENTICATED_ROLES,
                });
                this.registerRoute("GET:/api/logs/history", {
                        handler: () => logsHistoryHandler(),
                        requiresAuth: true,
                        allowedRoles: AUTHENTICATED_ROLES,
                });
                this.registerRoute("GET:/api/analytics", {
                        handler: (_req, url) => analyticsHandler(url.searchParams),
                        requiresAuth: true,
                        allowedRoles: AUTHENTICATED_ROLES,
                });
                this.registerRoute("GET:/api/agents", {
                        handler: () => agentsHandler(),
                        requiresAuth: true,
                        allowedRoles: AUTHENTICATED_ROLES,
                });
                this.registerRoute("POST:/api/agents/bulk-preference", {
                        handler: (req) => {
                                const bulkHandler = createBulkAgentPreferenceUpdateHandler(
                                        this.context.dbOps,
                                );
                                return bulkHandler(req);
                        },
                        requiresAuth: true,
                        allowedRoles: ["admin"],
                });
                this.registerRoute("GET:/api/workspaces", {
                        handler: () => workspacesHandler(),
                        requiresAuth: true,
                        allowedRoles: AUTHENTICATED_ROLES,
                });
                this.registerRoute("GET:/api/users", {
                        handler: createUsersListHandler(dbOps),
                        requiresAuth: true,
                        allowedRoles: ["admin"],
                });
                this.registerRoute("POST:/api/users", {
                        handler: createUserCreateHandler(dbOps),
                        requiresAuth: true,
                        allowedRoles: ["admin"],
                });
                this.registerRoute("POST:/api/users/login", {
                        handler: (req) => createUserLoginHandler(dbOps)(req),
                        requiresAuth: false,
                });
                this.registerRoute("POST:/api/users/logout", {
                        handler: createUserLogoutHandler(dbOps),
                        requiresAuth: true,
                        allowedRoles: AUTHENTICATED_ROLES,
                });
                this.registerRoute("GET:/api/users/me", {
                        handler: createCurrentUserHandler(),
                        requiresAuth: true,
                        allowedRoles: AUTHENTICATED_ROLES,
                });
        }

	/**
	 * Wrap a handler with error handling
	 */
        private wrapHandler(handler: RouteHandler): RouteHandler {
                return async (req: Request, url: URL, auth: RequestAuthContext) => {
                        try {
                                return await handler(req, url, auth);
                        } catch (error) {
                                return errorResponse(error);
                        }
                };
        }

        private async executeRoute(
                definition: RouteDefinition,
                req: Request,
                url: URL,
                auth: RequestAuthContext,
        ): Promise<Response> {
                const requiresAuth = definition.requiresAuth ?? true;
                if (requiresAuth && !auth.user) {
                        return errorResponse(Unauthorized("Authentication required"));
                }
                if (
                        definition.allowedRoles &&
                        definition.allowedRoles.length > 0 &&
                        (!auth.user || !definition.allowedRoles.includes(auth.user.role))
                ) {
                        return errorResponse(Forbidden("Insufficient permissions"));
                }

                const wrapped = this.wrapHandler(definition.handler);
                return await wrapped(req, url, auth);
        }

        /**
         * Handle an incoming request
         */
        async handleRequest(
                url: URL,
                req: Request,
                auth: RequestAuthContext,
        ): Promise<Response | null> {
                const path = url.pathname;
                const method = req.method;
                const key = `${method}:${path}`;

                // Check for exact match
                const definition = this.handlers.get(key);
                if (definition) {
                        return await this.executeRoute(definition, req, url, auth);
                }

                // Check for dynamic account endpoints
                if (path.startsWith("/api/accounts/")) {
                        const parts = path.split("/");
                        const accountId = parts[3];

                        // Account tier update
                        if (path.endsWith("/tier") && method === "POST") {
                                const tierHandler = createAccountTierUpdateHandler(this.context.dbOps);
                                return await this.executeRoute(
                                        {
                                                handler: (request) => tierHandler(request, accountId),
                                                requiresAuth: true,
                                                allowedRoles: ["admin"],
                                        },
                                        req,
                                        url,
                                        auth,
                                );
                        }

                        // Account pause
                        if (path.endsWith("/pause") && method === "POST") {
                                const pauseHandler = createAccountPauseHandler(this.context.dbOps);
                                return await this.executeRoute(
                                        {
                                                handler: (request) => pauseHandler(request, accountId),
                                                requiresAuth: true,
                                                allowedRoles: ["admin"],
                                        },
                                        req,
                                        url,
                                        auth,
                                );
                        }

                        // Account resume
                        if (path.endsWith("/resume") && method === "POST") {
                                const resumeHandler = createAccountResumeHandler(this.context.dbOps);
                                return await this.executeRoute(
                                        {
                                                handler: (request) => resumeHandler(request, accountId),
                                                requiresAuth: true,
                                                allowedRoles: ["admin"],
                                        },
                                        req,
                                        url,
                                        auth,
                                );
                        }

                        // Account rename
                        if (path.endsWith("/rename") && method === "POST") {
                                const renameHandler = createAccountRenameHandler(this.context.dbOps);
                                return await this.executeRoute(
                                        {
                                                handler: (request) => renameHandler(request, accountId),
                                                requiresAuth: true,
                                                allowedRoles: ["admin"],
                                        },
                                        req,
                                        url,
                                        auth,
                                );
                        }

                        // Account removal
                        if (parts.length === 4 && method === "DELETE") {
                                const removeHandler = createAccountRemoveHandler(this.context.dbOps);
                                return await this.executeRoute(
                                        {
                                                handler: (request) => removeHandler(request, accountId),
                                                requiresAuth: true,
                                                allowedRoles: ["admin"],
                                        },
                                        req,
                                        url,
                                        auth,
                                );
                        }
                }

                // Check for dynamic agent endpoints
                if (path.startsWith("/api/agents/")) {
                        const parts = path.split("/");
                        const agentId = parts[3];

                        // Agent preference update
                        if (path.endsWith("/preference") && method === "POST") {
                                const preferenceHandler = createAgentPreferenceUpdateHandler(
                                        this.context.dbOps,
                                );
                                return await this.executeRoute(
                                        {
                                                handler: (request) => preferenceHandler(request, agentId),
                                                requiresAuth: true,
                                                allowedRoles: ["admin"],
                                        },
                                        req,
                                        url,
                                        auth,
                                );
                        }

                        // Agent update (PATCH /api/agents/:id)
                        if (parts.length === 4 && method === "PATCH") {
                                const updateHandler = createAgentUpdateHandler(this.context.dbOps);
                                return await this.executeRoute(
                                        {
                                                handler: (request) => updateHandler(request, agentId),
                                                requiresAuth: true,
                                                allowedRoles: ["admin"],
                                        },
                                        req,
                                        url,
                                        auth,
                                );
                        }
                }

                if (path.startsWith("/api/users/")) {
                        const parts = path.split("/");
                        const userId = parts[3];

                        if (!userId) {
                                return null;
                        }

                        if (path.endsWith("/reset-password") && method === "POST") {
                                const passwordHandler = createUserPasswordResetHandler(
                                        this.context.dbOps,
                                );
                                return await this.executeRoute(
                                        {
                                                handler: (request, requestUrl, authCtx) =>
                                                        passwordHandler(request, requestUrl, authCtx, userId),
                                                requiresAuth: true,
                                                allowedRoles: AUTHENTICATED_ROLES,
                                        },
                                        req,
                                        url,
                                        auth,
                                );
                        }

                        if (parts.length === 4 && method === "PATCH") {
                                const updateHandler = createUserUpdateHandler(this.context.dbOps);
                                return await this.executeRoute(
                                        {
                                                handler: (request, requestUrl, authCtx) =>
                                                        updateHandler(request, requestUrl, authCtx, userId),
                                                requiresAuth: true,
                                                allowedRoles: ["admin"],
                                        },
                                        req,
                                        url,
                                        auth,
                                );
                        }

                        if (parts.length === 4 && method === "DELETE") {
                                const deleteHandler = createUserDeleteHandler(this.context.dbOps);
                                return await this.executeRoute(
                                        {
                                                handler: (request, requestUrl, authCtx) =>
                                                        deleteHandler(request, requestUrl, authCtx, userId),
                                                requiresAuth: true,
                                                allowedRoles: ["admin"],
                                        },
                                        req,
                                        url,
                                        auth,
                                );
                        }
                }

                // No matching route
                return null;
        }
}
