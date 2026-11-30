import { withAppDatabase } from "@/db/app-db";
import { SqliteBookingRepository } from "@/features/booking/repositories/sqlite-booking.repository";
import { selectPaymentMethodSchema } from "@/features/booking/schemas/booking.schemas";
import { BookingService } from "@/features/booking/services/booking.service";
import { errorResponse, jsonResponse, parseJsonBody } from "@/shared/http/api-response";
import { assertSameOrigin } from "@/shared/http/security-headers";
import { readExistingSession } from "@/shared/http/session-cookie";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(request: Request, context: { params: Promise<{ holdId: string }> }) {
	try {
		assertSameOrigin(request);
		const { holdId } = await context.params;
		const body = await parseJsonBody(request, selectPaymentMethodSchema, {
			validationErrorCode: "INVALID_PAYMENT_METHOD",
			validationErrorMessage: "La modalidad de pago debe ser DIGITAL o EN_CAJA.",
		});
		const sessionId = readExistingSession(request) ?? "__anonymous__";

		const result = withAppDatabase((db) => {
			const service = new BookingService(new SqliteBookingRepository(db));
			return service.selectPaymentMethod({
				holdId,
				sessionId,
				paymentMethod: body.paymentMethod,
			});
		});

		return jsonResponse(result, { status: 200, noStore: true });
	} catch (error) {
		return errorResponse(error);
	}
}
