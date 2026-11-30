import { withAppDatabase } from "@/db/app-db";
import { SqliteHoldRepository } from "@/features/seats/repositories/sqlite-hold.repository";
import { createHoldSchema } from "@/features/seats/schemas/hold.schemas";
import { HoldService } from "@/features/seats/services/hold.service";
import { errorResponse, jsonResponse, parseJsonBody } from "@/shared/http/api-response";
import { assertSameOrigin } from "@/shared/http/security-headers";
import { formatSessionSetCookieHeader, readOrCreateSession } from "@/shared/http/session-cookie";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
	try {
		assertSameOrigin(request);
		const body = await parseJsonBody(request, createHoldSchema);
		const session = readOrCreateSession(request);

		const result = withAppDatabase((db, config) => {
			const service = new HoldService(new SqliteHoldRepository(db), undefined, {
				holdTtlSeconds: config.holdTtlSeconds,
				holdModifyExtendsTtl: config.holdModifyExtendsTtl,
				maxSeatsPerReservation: config.maxSeatsPerReservation,
			});
			return service.createHold({
				sessionId: session.sessionId,
				showtimeId: body.showtimeId,
				seatCodes: body.seatCodes,
			});
		});

		return jsonResponse(result, {
			status: 201,
			noStore: true,
			setCookie: session.isNew
				? formatSessionSetCookieHeader(session.sessionId, request)
				: undefined,
		});
	} catch (error) {
		return errorResponse(error);
	}
}
