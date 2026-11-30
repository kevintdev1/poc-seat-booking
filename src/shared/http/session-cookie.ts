import { randomBytes } from "node:crypto";

export const SESSION_COOKIE_NAME = "cinemaseat_session";
export const SESSION_COOKIE_MAX_AGE_SECONDS = 86_400;
const SESSION_TOKEN_REGEX = /^[A-Za-z0-9_-]{32,128}$/;

export interface ResolvedSession {
	sessionId: string;
	isNew: boolean;
}

export function generateSessionToken(): string {
	return randomBytes(32).toString("base64url");
}

export function parseCookieValue(cookieHeader: string | null, name: string): string | null {
	if (!cookieHeader) return null;
	const parts = cookieHeader.split(";");
	for (const part of parts) {
		const trimmed = part.trim();
		const eqIndex = trimmed.indexOf("=");
		if (eqIndex <= 0) continue;
		const key = trimmed.slice(0, eqIndex).trim();
		if (key === name) {
			return trimmed.slice(eqIndex + 1).trim();
		}
	}
	return null;
}

export function readExistingSession(request: Request): string | null {
	const token = parseCookieValue(request.headers.get("cookie"), SESSION_COOKIE_NAME);
	if (!token || !SESSION_TOKEN_REGEX.test(token)) {
		return null;
	}
	return token;
}

export function readOrCreateSession(request: Request): ResolvedSession {
	const existing = readExistingSession(request);
	if (existing) {
		return { sessionId: existing, isNew: false };
	}
	return { sessionId: generateSessionToken(), isNew: true };
}

export function isHttpsRequest(request: Request): boolean {
	const forwardedProto = request.headers.get("x-forwarded-proto");
	if (forwardedProto) {
		return forwardedProto.split(",")[0]?.trim().toLowerCase() === "https";
	}
	return request.url.toLowerCase().startsWith("https://");
}

export function formatSessionSetCookieHeader(sessionId: string, request: Request): string {
	const parts = [
		`${SESSION_COOKIE_NAME}=${sessionId}`,
		"Path=/",
		"HttpOnly",
		"SameSite=Lax",
		`Max-Age=${SESSION_COOKIE_MAX_AGE_SECONDS}`,
	];
	if (isHttpsRequest(request)) {
		parts.push("Secure");
	}
	return parts.join("; ");
}
