import { withAppDatabase } from "@/db/app-db";
import { SqliteHoldRepository } from "@/features/seats/repositories/sqlite-hold.repository";
import { HoldService } from "@/features/seats/services/hold.service";
import { errorResponse, jsonResponse } from "@/shared/http/api-response";
import { assertSameOrigin } from "@/shared/http/security-headers";
import { readExistingSession } from "@/shared/http/session-cookie";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ holdId: string }> }) {
	try {
		const { holdId } = await context.params;
		const sessionId = readExistingSession(request) ?? "__anonymous__";

		const result = withAppDatabase((db, config) => {
			const service = new HoldService(new SqliteHoldRepository(db), undefined, {
				holdTtlSeconds: config.holdTtlSeconds,
				holdModifyExtendsTtl: config.holdModifyExtendsTtl,
				maxSeatsPerReservation: config.maxSeatsPerReservation,
			});
			return service.getHold(holdId, sessionId);
		});

		return jsonResponse(result, { status: 200, noStore: true });
	} catch (error) {
		return errorResponse(error);
	}
}

export async function DELETE(request: Request, context: { params: Promise<{ holdId: string }> }) {
	try {
		assertSameOrigin(request);
		const { holdId } = await context.params;
		const sessionId = readExistingSession(request) ?? "__anonymous__";

		const result = withAppDatabase((db, config) => {
			const service = new HoldService(new SqliteHoldRepository(db), undefined, {
				holdTtlSeconds: config.holdTtlSeconds,
				holdModifyExtendsTtl: config.holdModifyExtendsTtl,
				maxSeatsPerReservation: config.maxSeatsPerReservation,
			});
			return service.cancelHold(holdId, sessionId);
		});

		return jsonResponse(result, { status: 200, noStore: true });
	} catch (error) {
		return errorResponse(error);
	}
}
