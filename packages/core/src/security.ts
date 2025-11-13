import { randomBytes, timingSafeEqual, createHash } from "node:crypto";

const DEFAULT_COST = 12;
const TOKEN_BYTE_LENGTH = 32;

export interface PasswordHashOptions {
        cost?: number;
}

export async function hashPassword(
        password: string,
        options: PasswordHashOptions = {},
): Promise<string> {
        const cost = options.cost ?? DEFAULT_COST;
        return await Bun.password.hash(password, {
                algorithm: "bcrypt",
                cost,
        });
}

export async function verifyPassword(
        password: string,
        hashed: string,
): Promise<boolean> {
        return await Bun.password.verify(password, hashed);
}

export function generateToken(byteLength = TOKEN_BYTE_LENGTH): string {
        return randomBytes(byteLength).toString("base64url");
}

export function hashToken(token: string): string {
        return createHash("sha256").update(token).digest("hex");
}

export function timingSafeTokenCompare(a: string, b: string): boolean {
        const bufA = Buffer.from(a);
        const bufB = Buffer.from(b);
        if (bufA.length !== bufB.length) {
                return false;
        }
        return timingSafeEqual(bufA, bufB);
}

export interface PasswordPolicy {
        minLength: number;
        requireUppercase: boolean;
        requireLowercase: boolean;
        requireNumber: boolean;
        requireSpecial: boolean;
}

export const DEFAULT_PASSWORD_POLICY: PasswordPolicy = {
        minLength: 12,
        requireUppercase: true,
        requireLowercase: true,
        requireNumber: true,
        requireSpecial: true,
};

export function validatePasswordAgainstPolicy(
        password: string,
        policy: PasswordPolicy = DEFAULT_PASSWORD_POLICY,
): boolean {
        if (password.length < policy.minLength) {
                return false;
        }
        if (policy.requireUppercase && !/[A-Z]/.test(password)) {
                return false;
        }
        if (policy.requireLowercase && !/[a-z]/.test(password)) {
                return false;
        }
        if (policy.requireNumber && !/[0-9]/.test(password)) {
                return false;
        }
        if (policy.requireSpecial && !/[\W_]/.test(password)) {
                return false;
        }
        return true;
}

export const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days
export const SESSION_RENEW_THRESHOLD_MS = 1000 * 60 * 60 * 24; // 24 hours
