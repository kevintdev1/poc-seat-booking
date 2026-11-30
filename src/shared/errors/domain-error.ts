export type ErrorCode =
	| "INVALID_PAGINATION"
	| "INVALID_CATALOG_FILTER"
	| "INVALID_DATE"
	| "INVALID_SEAT_SELECTION"
	| "PAYMENT_METHOD_REQUIRED"
	| "INVALID_PAYMENT_METHOD"
	| "IDEMPOTENCY_KEY_REQUIRED"
	| "INVALID_REQUEST_BODY"
	| "HOLD_FORBIDDEN"
	| "CROSS_ORIGIN_FORBIDDEN"
	| "MOVIE_NOT_FOUND"
	| "SHOWTIME_NOT_FOUND"
	| "HOLD_NOT_FOUND"
	| "BOOKING_NOT_FOUND"
	| "SHOWTIME_UNAVAILABLE"
	| "SEAT_UNAVAILABLE"
	| "BOOKING_ALREADY_CONFIRMED"
	| "IDEMPOTENCY_KEY_CONFLICT"
	| "HOLD_EXPIRED"
	| "HOLD_CANCELLED"
	| "PAYMENT_DECLINED"
	| "PAYMENT_SIMULATION_ERROR"
	| "DATABASE_UNAVAILABLE";

export interface ErrorPayload {
	error: {
		code: ErrorCode;
		message: string;
		details?: Record<string, unknown>;
	};
}

export class DomainError extends Error {
	readonly code: ErrorCode;
	readonly httpStatus: number;
	readonly details?: Record<string, unknown>;

	constructor(
		code: ErrorCode,
		httpStatus: number,
		message: string,
		details?: Record<string, unknown>,
	) {
		super(message);
		this.name = "DomainError";
		this.code = code;
		this.httpStatus = httpStatus;
		this.details = details;
	}

	toPayload(): ErrorPayload {
		return {
			error: {
				code: this.code,
				message: this.message,
				...(this.details ? { details: this.details } : {}),
			},
		};
	}
}

export function toSafeHttpError(error: unknown): {
	status: number;
	payload: ErrorPayload;
} {
	if (error instanceof DomainError) {
		return {
			status: error.httpStatus,
			payload: error.toPayload(),
		};
	}

	return {
		status: 503,
		payload: {
			error: {
				code: "DATABASE_UNAVAILABLE",
				message: "El servicio no se encuentra disponible temporalmente.",
			},
		},
	};
}
