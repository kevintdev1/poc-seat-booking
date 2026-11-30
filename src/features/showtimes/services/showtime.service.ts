import type { IShowtimeRepository } from "@/features/showtimes/domain/showtime-repository";
import type {
	MovieShowtimesResponse,
	ShowtimeRoomResponse,
} from "@/features/showtimes/types/showtime.types";
import { type ServerClock, systemClock } from "@/shared/clock/server-clock";
import { CINEMA_TIMEZONE, parseGuayaquilDateRange } from "@/shared/date/guayaquil-date";
import { DomainError } from "@/shared/errors/domain-error";
import { CINEMA_CURRENCY } from "@/shared/money/usd";

export class ShowtimeService {
	constructor(
		private readonly repository: IShowtimeRepository,
		private readonly clock: ServerClock = systemClock,
	) {}

	listMovieShowtimes(movieId: string, rawDate?: string | null): MovieShowtimesResponse {
		const trimmedId = movieId.trim();
		const dateRange =
			rawDate !== undefined && rawDate !== null && rawDate.trim().length > 0
				? parseGuayaquilDateRange(rawDate.trim())
				: undefined;

		if (trimmedId.length === 0 || !this.repository.movieExistsAndActive(trimmedId)) {
			throw new DomainError(
				"MOVIE_NOT_FOUND",
				404,
				"La película solicitada no está disponible en cartelera.",
			);
		}

		const nowMs = this.clock.now();
		const showtimes = this.repository.listFutureShowtimesByMovie(trimmedId, nowMs, dateRange);

		return {
			movieId: trimmedId,
			timeZone: CINEMA_TIMEZONE,
			currency: CINEMA_CURRENCY,
			serverNowMs: nowMs,
			showtimes,
		};
	}

	getShowtimeRoom(showtimeId: string, currentSessionId: string | null): ShowtimeRoomResponse {
		const trimmedId = showtimeId.trim();
		const nowMs = this.clock.now();
		const room =
			trimmedId.length > 0
				? this.repository.getShowtimeRoom(trimmedId, nowMs, currentSessionId)
				: null;

		if (!room) {
			throw new DomainError("SHOWTIME_NOT_FOUND", 404, "La función solicitada no existe.");
		}

		return {
			showtime: room.showtime,
			auditorium: room.auditorium,
			currency: CINEMA_CURRENCY,
			timeZone: CINEMA_TIMEZONE,
			serverNowMs: nowMs,
			seats: room.seats,
			activeHold: room.activeHold,
		};
	}
}
