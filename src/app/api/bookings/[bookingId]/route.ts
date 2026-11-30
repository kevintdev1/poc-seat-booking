import { withAppDatabase } from "@/db/app-db";
import { SqliteBookingRepository } from "@/features/booking/repositories/sqlite-booking.repository";
import { BookingService } from "@/features/booking/services/booking.service";
import { errorResponse, jsonResponse } from "@/shared/http/api-response";
import { readExistingSession } from "@/shared/http/session-cookie";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ bookingId: string }> }) {
	try {
		const { bookingId } = await context.params;
		const sessionId = readExistingSession(request) ?? "__anonymous__";

		const result = withAppDatabase((db) => {
			const service = new BookingService(new SqliteBookingRepository(db));
			return service.getConfirmedBooking(bookingId, sessionId);
		});

		return jsonResponse(result, { status: 200, noStore: true });
	} catch (error) {
		return errorResponse(error);
	}
}
