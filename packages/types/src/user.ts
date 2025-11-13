export interface UserRow {
        id: string;
        name: string | null;
        api_key: string;
        disabled: 0 | 1;
        allowed_models: string | null;
        total_requests: number;
        total_success: number;
        total_failures: number;
        total_prompt_tokens: number;
        total_completion_tokens: number;
        last_request_at: number | null;
        rate_limit_window_start: number | null;
        rate_limit_window_count: number;
        rate_limit_window_limit: number | null;
        rate_limit_window_duration_ms: number | null;
        created_at: number;
        updated_at: number;
}

export interface User {
        id: string;
        name?: string | null;
        apiKey: string;
        disabled: boolean;
        allowedModels?: string[] | null;
        totalRequests: number;
        totalSuccess: number;
        totalFailures: number;
        totalPromptTokens: number;
        totalCompletionTokens: number;
        lastRequestAt?: number | null;
        rateLimitWindowStart?: number | null;
        rateLimitWindowCount: number;
        rateLimitWindowLimit?: number | null;
        rateLimitWindowDurationMs?: number | null;
        createdAt: number;
        updatedAt: number;
}

export interface UserUsageUpdate {
        success: boolean;
        timestamp: number;
        promptTokens?: number;
        completionTokens?: number;
        totalTokens?: number;
        model?: string;
}

export interface UserRateLimitState {
        windowStart: number | null;
        windowCount: number;
        windowLimit: number | null;
        windowDurationMs: number | null;
}

export interface UserRateLimitResult {
        allowed: boolean;
        remaining?: number | null;
        limit?: number | null;
        retryAfterMs?: number;
        resetAt?: number | null;
}

export interface ProxyAuthContext {
        userId: string;
}
