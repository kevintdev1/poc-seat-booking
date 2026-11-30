import type {
	ActiveHoldSummary,
	AuditoriumView,
	SeatView,
	ShowtimeSummary,
} from "@/features/showtimes/types/showtime.types";
import type { GuayaquilDateRange } from "@/shared/date/guayaquil-date";

export interface ShowtimeRoomRecord {
	showtime: ShowtimeSummary & { movieTitle: string };
	auditorium: AuditoriumView;
	seats: SeatView[];
	activeHold: ActiveHoldSummary | null;
}

export interface IShowtimeRepository {
	movieExistsAndActive(movieId: string): boolean;
	listFutureShowtimesByMovie(
		movieId: string,
		nowMs: number,
		dateRange?: GuayaquilDateRange,
	): ShowtimeSummary[];
	getShowtimeRoom(
		showtimeId: string,
		nowMs: number,
		currentSessionId: string | null,
	): ShowtimeRoomRecord | null;
}
