import { beforeAll, describe, expect, it } from "bun:test";
import type { User, UserRateLimitResult } from "@ccflare/types";

let ensureUserEnabled: typeof import("../handlers/user-validation.ts").ensureUserEnabled;
let ensureAllowedModel: typeof import("../handlers/user-validation.ts").ensureAllowedModel;
let ensureRateLimit: typeof import("../handlers/user-validation.ts").ensureRateLimit;

beforeAll(async () => {
        const module = await import(
                new URL("../handlers/user-validation.ts", import.meta.url).href,
        );
        ({ ensureUserEnabled, ensureAllowedModel, ensureRateLimit } = module);
});

function createUser(overrides: Partial<User> = {}): User {
        const base: User = {
                id: "user-1",
                name: "Tester",
                apiKey: "api-key",
                disabled: false,
                allowedModels: null,
                totalRequests: 0,
                totalSuccess: 0,
                totalFailures: 0,
                totalPromptTokens: 0,
                totalCompletionTokens: 0,
                lastRequestAt: null,
                rateLimitWindowStart: null,
                rateLimitWindowCount: 0,
                rateLimitWindowLimit: null,
                rateLimitWindowDurationMs: null,
                createdAt: Date.now(),
                updatedAt: Date.now(),
        };
        return { ...base, ...overrides };
}

describe("user access validation helpers", () => {
        it("returns a forbidden response for disabled users", async () => {
                const user = createUser({ disabled: true });
                const response = ensureUserEnabled(user);
                expect(response).not.toBeNull();
                const payload = (await response!.json()) as { message?: string };
                expect(response!.status).toBe(403);
                expect(payload.message).toContain("disabled");
        });

        it("allows enabled users", () => {
                const user = createUser();
                expect(ensureUserEnabled(user)).toBeNull();
        });

        it("blocks models outside the allowed list", async () => {
                const user = createUser({ allowedModels: ["claude-3-sonnet"] });
                const buffer = new TextEncoder().encode(
                        JSON.stringify({ model: "claude-2", messages: [] }),
                ).buffer;
                const response = ensureAllowedModel(user, buffer);
                expect(response).not.toBeNull();
                expect(response!.status).toBe(403);
                const payload = (await response!.json()) as { message?: string };
                expect(payload.message).toContain("not permitted");
        });

        it("permits models when allowance is empty", () => {
                const user = createUser({ allowedModels: null });
                const buffer = new TextEncoder().encode(JSON.stringify({ model: "claude-2" })).buffer;
                expect(ensureAllowedModel(user, buffer)).toBeNull();
        });

        it("returns a rate-limit response when limit exceeded", async () => {
                const result: UserRateLimitResult = {
                        allowed: false,
                        retryAfterMs: 1500,
                        limit: 5,
                        remaining: 0,
                        resetAt: Date.now() + 1500,
                };
                const response = ensureRateLimit(result);
                expect(response).not.toBeNull();
                expect(response!.status).toBe(429);
                expect(response!.headers.get("retry-after")).toBe("2");
                const payload = (await response!.json()) as { message?: string };
                expect(payload.message).toContain("rate limit");
        });

        it("returns null when rate limit allows the request", () => {
                const result: UserRateLimitResult = { allowed: true };
                expect(ensureRateLimit(result)).toBeNull();
        });
});
