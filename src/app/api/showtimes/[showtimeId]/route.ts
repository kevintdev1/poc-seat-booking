import { withAppDatabase } from "@/db/app-db";
import { SqliteShowtimeRepository } from "@/features/showtimes/repositories/sqlite-showtime.repository";
import { ShowtimeService } from "@/features/showtimes/services/showtime.service";
import { errorResponse, jsonResponse } from "@/shared/http/api-response";
import { formatSessionSetCookieHeader, readOrCreateSession } from "@/shared/http/session-cookie";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ showtimeId: string }> }) {
	try {
		const { showtimeId } = await context.params;
		const session = readOrCreateSession(request);

		const payload = withAppDatabase((db) => {
			const service = new ShowtimeService(new SqliteShowtimeRepository(db));
			return service.getShowtimeRoom(showtimeId, session.sessionId);
		});

		return jsonResponse(payload, {
			status: 200,
			noStore: true,
			setCookie: session.isNew
				? formatSessionSetCookieHeader(session.sessionId, request)
				: undefined,
		});
	} catch (error) {
		return errorResponse(error);
	}
}
