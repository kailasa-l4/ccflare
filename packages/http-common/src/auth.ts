const SESSION_COOKIE_NAME = "ccflare_session";

export interface SessionCookieOptions {
        ttlMs: number;
        secure?: boolean;
        sameSite?: "Strict" | "Lax" | "None";
        path?: string;
        httpOnly?: boolean;
}

export function createSessionCookie(
        token: string,
        options: SessionCookieOptions,
): string {
        const parts = [`${SESSION_COOKIE_NAME}=${token}`];
        const maxAge = Math.max(0, Math.floor(options.ttlMs / 1000));
        parts.push(`Max-Age=${maxAge}`);
        parts.push(`Path=${options.path ?? "/"}`);
        parts.push(`SameSite=${options.sameSite ?? "Lax"}`);
        if (options.httpOnly !== false) {
                parts.push("HttpOnly");
        }
        if (options.secure ?? true) {
                parts.push("Secure");
        }
        return parts.join("; ");
}

export function clearSessionCookie(path = "/"): string {
        return `${SESSION_COOKIE_NAME}=; Max-Age=0; Path=${path}; HttpOnly; SameSite=Lax`;
}

export function parseCookies(header: string | null): Record<string, string> {
        const result: Record<string, string> = {};
        if (!header) {
                return result;
        }
        const parts = header.split(/; */);
        for (const part of parts) {
                if (!part) continue;
                const [key, ...rest] = part.split("=");
                const value = rest.join("=");
                if (key) {
                        result[key.trim()] = decodeURIComponent(value ?? "");
                }
        }
        return result;
}

export { SESSION_COOKIE_NAME };
