import { withAppDatabase } from "@/db/app-db";
import { SqliteHoldRepository } from "@/features/seats/repositories/sqlite-hold.repository";
import { updateHoldSeatsSchema } from "@/features/seats/schemas/hold.schemas";
import { HoldService } from "@/features/seats/services/hold.service";
import { errorResponse, jsonResponse, parseJsonBody } from "@/shared/http/api-response";
import { assertSameOrigin } from "@/shared/http/security-headers";
import { readExistingSession } from "@/shared/http/session-cookie";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PUT(request: Request, context: { params: Promise<{ holdId: string }> }) {
	try {
		assertSameOrigin(request);
		const { holdId } = await context.params;
		const body = await parseJsonBody(request, updateHoldSeatsSchema);
		const sessionId = readExistingSession(request) ?? "__anonymous__";

		const result = withAppDatabase((db, config) => {
			const service = new HoldService(new SqliteHoldRepository(db), undefined, {
				holdTtlSeconds: config.holdTtlSeconds,
				holdModifyExtendsTtl: config.holdModifyExtendsTtl,
				maxSeatsPerReservation: config.maxSeatsPerReservation,
			});
			return service.updateHoldSeats({
				holdId,
				sessionId,
				seatCodes: body.seatCodes,
			});
		});

		return jsonResponse(result, { status: 200, noStore: true });
	} catch (error) {
		return errorResponse(error);
	}
}
