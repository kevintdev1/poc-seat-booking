import { withAppDatabase } from "@/db/app-db";
import { SqliteBookingRepository } from "@/features/booking/repositories/sqlite-booking.repository";
import { confirmBookingSchema } from "@/features/booking/schemas/booking.schemas";
import { BookingService } from "@/features/booking/services/booking.service";
import { DomainError } from "@/shared/errors/domain-error";
import { errorResponse, jsonResponse, parseJsonBody } from "@/shared/http/api-response";
import { assertSameOrigin } from "@/shared/http/security-headers";
import { readExistingSession } from "@/shared/http/session-cookie";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ holdId: string }> }) {
	try {
		assertSameOrigin(request);
		const { holdId } = await context.params;
		const idempotencyKey = request.headers.get("idempotency-key")?.trim() ?? "";
		if (idempotencyKey.length === 0) {
			throw new DomainError(
				"IDEMPOTENCY_KEY_REQUIRED",
				400,
				"Se requiere la cabecera Idempotency-Key para confirmar la reserva.",
			);
		}

		const body = await parseJsonBody(request, confirmBookingSchema, {
			allowEmptyBody: true,
			validationErrorCode: "INVALID_PAYMENT_METHOD",
			validationErrorMessage: "El resultado de pago simulado no es válido.",
		});
		const sessionId = readExistingSession(request) ?? "__anonymous__";

		const result = withAppDatabase((db) => {
			const service = new BookingService(new SqliteBookingRepository(db));
			return service.confirmBooking({
				holdId,
				sessionId,
				idempotencyKey,
				simulatedOutcome: body.simulatedOutcome,
			});
		});

		return jsonResponse(result, { status: 200, noStore: true });
	} catch (error) {
		return errorResponse(error);
	}
}
