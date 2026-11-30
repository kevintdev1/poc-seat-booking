import { NextResponse } from "next/server";
import type { z } from "zod";
import { DomainError, type ErrorCode, toSafeHttpError } from "@/shared/errors/domain-error";
import { SECURITY_HEADERS } from "@/shared/http/security-headers";

export interface JsonResponseOptions {
	status?: number;
	noStore?: boolean;
	setCookie?: string;
}

export function jsonResponse(body: unknown, options: JsonResponseOptions = {}): NextResponse {
	const headers = new Headers(SECURITY_HEADERS);
	headers.set("Content-Type", "application/json; charset=utf-8");
	if (options.noStore) {
		headers.set("Cache-Control", "no-store");
	}
	if (options.setCookie) {
		headers.set("Set-Cookie", options.setCookie);
	}
	return NextResponse.json(body, {
		status: options.status ?? 200,
		headers,
	});
}

export function errorResponse(error: unknown): NextResponse {
	const safe = toSafeHttpError(error);
	return jsonResponse(safe.payload, {
		status: safe.status,
		noStore: true,
	});
}

export async function parseJsonBody<T>(
	request: Request,
	schema: z.ZodType<T>,
	options: {
		allowEmptyBody?: boolean;
		validationErrorCode?: ErrorCode;
		validationErrorMessage?: string;
	} = {},
): Promise<T> {
	let rawText = "";
	try {
		rawText = await request.text();
	} catch {
		throw new DomainError(
			"INVALID_REQUEST_BODY",
			400,
			"No fue posible leer el cuerpo de la solicitud.",
		);
	}

	let parsedJson: unknown;
	if (rawText.trim().length === 0) {
		if (options.allowEmptyBody) {
			parsedJson = {};
		} else {
			throw new DomainError(
				options.validationErrorCode ?? "INVALID_REQUEST_BODY",
				400,
				options.validationErrorMessage ?? "El cuerpo JSON de la solicitud es obligatorio.",
			);
		}
	} else {
		try {
			parsedJson = JSON.parse(rawText);
		} catch {
			throw new DomainError(
				"INVALID_REQUEST_BODY",
				400,
				"El cuerpo de la solicitud debe ser un JSON válido.",
			);
		}
	}

	const result = schema.safeParse(parsedJson);
	if (!result.success) {
		const hasUnrecognizedKey = result.error.issues.some(
			(issue) => issue.code === "unrecognized_keys",
		);
		const code: ErrorCode = hasUnrecognizedKey
			? "INVALID_REQUEST_BODY"
			: (options.validationErrorCode ?? "INVALID_REQUEST_BODY");
		throw new DomainError(
			code,
			400,
			options.validationErrorMessage ?? "Los datos enviados en la solicitud no son válidos.",
		);
	}

	return result.data;
}
