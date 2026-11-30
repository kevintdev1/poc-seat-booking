import { withAppDatabase } from "@/db/app-db";
import { SqliteShowtimeRepository } from "@/features/showtimes/repositories/sqlite-showtime.repository";
import { ShowtimeService } from "@/features/showtimes/services/showtime.service";
import { errorResponse, jsonResponse } from "@/shared/http/api-response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ movieId: string }> }) {
	try {
		const { movieId } = await context.params;
		const url = new URL(request.url);
		const date = url.searchParams.get("date");

		const payload = withAppDatabase((db) => {
			const service = new ShowtimeService(new SqliteShowtimeRepository(db));
			return service.listMovieShowtimes(movieId, date);
		});

		return jsonResponse(payload, { status: 200, noStore: true });
	} catch (error) {
		return errorResponse(error);
	}
}
