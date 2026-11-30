import { DomainError } from "@/shared/errors/domain-error";

export const SECURITY_HEADERS: Record<string, string> = {
	"X-Content-Type-Options": "nosniff",
	"X-Frame-Options": "DENY",
	"Referrer-Policy": "strict-origin-when-cross-origin",
};

export function assertSameOrigin(request: Request): void {
	const origin = request.headers.get("origin");
	if (!origin) {
		return;
	}

	const hostHeader = request.headers.get("host");
	let expectedHost: string | null = hostHeader;
	if (!expectedHost) {
		try {
			expectedHost = new URL(request.url).host;
		} catch {
			expectedHost = null;
		}
	}

	if (!expectedHost) {
		throw new DomainError(
			"CROSS_ORIGIN_FORBIDDEN",
			403,
			"Solicitud rechazada por política de mismo origen.",
		);
	}

	try {
		const originHost = new URL(origin).host;
		if (originHost.toLowerCase() !== expectedHost.toLowerCase()) {
			throw new DomainError(
				"CROSS_ORIGIN_FORBIDDEN",
				403,
				"Solicitud rechazada por política de mismo origen.",
			);
		}
	} catch (error) {
		if (error instanceof DomainError) {
			throw error;
		}
		throw new DomainError(
			"CROSS_ORIGIN_FORBIDDEN",
			403,
			"Solicitud rechazada por política de mismo origen.",
		);
	}
}
