import { Buffer } from "node:buffer";
import type { User, UserRateLimitResult } from "@ccflare/types";

function createJsonResponse(
        status: number,
        body: Record<string, unknown>,
        headers: HeadersInit = {},
): Response {
        return new Response(JSON.stringify(body), {
                status,
                headers: { "content-type": "application/json", ...headers },
        });
}

export function ensureUserEnabled(user: User): Response | null {
        if (user.disabled) {
                return createJsonResponse(403, {
                        error: "Forbidden",
                        message: "User account is disabled",
                });
        }
        return null;
}

export function ensureAllowedModel(
        user: User,
        requestBodyBuffer: ArrayBuffer | null,
): Response | null {
        if (!user.allowedModels || user.allowedModels.length === 0) {
                return null;
        }

        if (!requestBodyBuffer) {
                return null;
        }

        try {
                const decoded = Buffer.from(requestBodyBuffer).toString("utf-8");
                const parsed = JSON.parse(decoded) as { model?: unknown };
                const requestedModel = typeof parsed.model === "string" ? parsed.model : null;
                if (requestedModel && !user.allowedModels.includes(requestedModel)) {
                        return createJsonResponse(403, {
                                error: "Forbidden",
                                message: `Model '${requestedModel}' is not permitted for this user`,
                        });
                }
        } catch {
                // Ignore malformed JSON here; downstream validation will handle it.
        }

        return null;
}

export function ensureRateLimit(
        result: UserRateLimitResult,
): Response | null {
        if (result.allowed) {
                return null;
        }

        const headers: Record<string, string> = {};
        if (result.retryAfterMs != null) {
                const seconds = Math.max(0, Math.ceil(result.retryAfterMs / 1000));
                headers["retry-after"] = String(seconds);
        }

        return createJsonResponse(
                429,
                {
                        error: "Too Many Requests",
                        message: "User rate limit exceeded",
                        limit: result.limit,
                        remaining: result.remaining,
                        resetAt: result.resetAt,
                },
                headers,
        );
}

export { createJsonResponse };
