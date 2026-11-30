import type { DatabaseSync, SQLInputValue } from "node:sqlite";
import { expireStaleHoldsIfNeeded } from "@/db/expiration";
import type {
	IShowtimeRepository,
	ShowtimeRoomRecord,
} from "@/features/showtimes/domain/showtime-repository";
import type {
	ActiveHoldSummary,
	SeatView,
	ShowtimeSummary,
} from "@/features/showtimes/types/showtime.types";
import {
	formatGuayaquilTime,
	type GuayaquilDateRange,
	toGuayaquilDateKey,
} from "@/shared/date/guayaquil-date";
import type {
	PaymentMethod,
	ProjectionFormat,
	SeatCategory,
	SeatDisplayState,
	ShowtimeStatus,
} from "@/shared/domain/constants";
import { calculateSeatUnitPriceCents } from "@/shared/money/usd";

interface ShowtimeSummaryRow {
	id: string;
	movie_id: string;
	movie_title?: string;
	auditorium_id: string;
	auditorium_name: string;
	default_format?: ProjectionFormat;
	rows_count?: number;
	cols_count?: number;
	starts_at_ms: number;
	format: ProjectionFormat;
	base_price_cents: number;
	format_surcharge_cents: number;
	status: ShowtimeStatus;
	capacity: number;
	occupied_count: number;
	held_count: number;
}

interface SeatStateRow {
	seat_id: string;
	code: string;
	row_label: string;
	col_number: number;
	category: SeatCategory;
	surcharge_cents: number;
	is_confirmed: number;
	hold_session_id: string | null;
}

interface ActiveHoldRow {
	id: string;
	showtime_id: string;
	payment_method: PaymentMethod | null;
	total_cents: number;
	expires_at_ms: number;
}

function deriveShowtimeStatus(
	storedStatus: ShowtimeStatus,
	startsAtMs: number,
	nowMs: number,
	availableSeats: number,
): ShowtimeStatus {
	if (storedStatus === "CANCELADA" || storedStatus === "FINALIZADA") {
		return storedStatus;
	}
	if (startsAtMs <= nowMs) {
		return "FINALIZADA";
	}
	return availableSeats <= 0 ? "AGOTADA" : "DISPONIBLE";
}

function mapShowtimeSummaryRow(row: ShowtimeSummaryRow, nowMs: number): ShowtimeSummary {
	const availableSeats = Math.max(0, row.capacity - row.occupied_count - row.held_count);
	return {
		id: row.id,
		movieId: row.movie_id,
		auditoriumId: row.auditorium_id,
		auditoriumName: row.auditorium_name,
		startsAtMs: row.starts_at_ms,
		startsAtIso: new Date(row.starts_at_ms).toISOString(),
		localDate: toGuayaquilDateKey(row.starts_at_ms),
		localTime: formatGuayaquilTime(row.starts_at_ms),
		format: row.format,
		basePriceCents: row.base_price_cents,
		formatSurchargeCents: row.format_surcharge_cents,
		capacity: row.capacity,
		availableSeats,
		status: deriveShowtimeStatus(row.status, row.starts_at_ms, nowMs, availableSeats),
	};
}

export class SqliteShowtimeRepository implements IShowtimeRepository {
	constructor(
		private readonly db: DatabaseSync,
		private readonly logSink?: (line: string) => void,
	) {}

	movieExistsAndActive(movieId: string): boolean {
		const row = this.db
			.prepare("SELECT 1 AS hit FROM movies WHERE id = ? AND status = 'ACTIVA' LIMIT 1")
			.get(movieId);
		return Boolean(row);
	}

	listFutureShowtimesByMovie(
		movieId: string,
		nowMs: number,
		dateRange?: GuayaquilDateRange,
	): ShowtimeSummary[] {
		expireStaleHoldsIfNeeded(this.db, nowMs, { logSink: this.logSink });

		const conditions = [
			"st.movie_id = ?",
			"st.starts_at_ms > ?",
			"st.status NOT IN ('CANCELADA', 'FINALIZADA')",
		];
		const params: SQLInputValue[] = [nowMs, movieId, nowMs];

		if (dateRange) {
			conditions.push("st.starts_at_ms >= ?", "st.starts_at_ms < ?");
			params.push(dateRange.startUtcMs, dateRange.endUtcMs);
		}

		const rows = this.db
			.prepare(
				`SELECT
					st.id,
					st.movie_id,
					st.auditorium_id,
					a.name AS auditorium_name,
					st.starts_at_ms,
					st.format,
					st.base_price_cents,
					st.format_surcharge_cents,
					st.status,
					(SELECT COUNT(*) FROM seats s WHERE s.auditorium_id = st.auditorium_id) AS capacity,
					(SELECT COUNT(*) FROM booking_seats bs WHERE bs.showtime_id = st.id) AS occupied_count,
					(SELECT COUNT(*) FROM seat_holds sh WHERE sh.showtime_id = st.id AND sh.expires_at_ms > ?) AS held_count
				 FROM showtimes st
				 INNER JOIN auditoriums a ON a.id = st.auditorium_id
				 WHERE ${conditions.join(" AND ")}
				 ORDER BY st.starts_at_ms ASC, st.id ASC`,
			)
			.all(...params) as unknown as ShowtimeSummaryRow[];

		return rows.map((row) => mapShowtimeSummaryRow(row, nowMs));
	}

	getShowtimeRoom(
		showtimeId: string,
		nowMs: number,
		currentSessionId: string | null,
	): ShowtimeRoomRecord | null {
		expireStaleHoldsIfNeeded(this.db, nowMs, { showtimeId, logSink: this.logSink });

		const row = this.db
			.prepare(
				`SELECT
					st.id,
					st.movie_id,
					m.title AS movie_title,
					st.auditorium_id,
					a.name AS auditorium_name,
					a.default_format,
					a.rows_count,
					a.cols_count,
					st.starts_at_ms,
					st.format,
					st.base_price_cents,
					st.format_surcharge_cents,
					st.status,
					(SELECT COUNT(*) FROM seats s WHERE s.auditorium_id = st.auditorium_id) AS capacity,
					(SELECT COUNT(*) FROM booking_seats bs WHERE bs.showtime_id = st.id) AS occupied_count,
					(SELECT COUNT(*) FROM seat_holds sh WHERE sh.showtime_id = st.id AND sh.expires_at_ms > ?) AS held_count
				 FROM showtimes st
				 INNER JOIN movies m ON m.id = st.movie_id
				 INNER JOIN auditoriums a ON a.id = st.auditorium_id
				 WHERE st.id = ?`,
			)
			.get(nowMs, showtimeId) as unknown as ShowtimeSummaryRow | undefined;

		if (!row) {
			return null;
		}

		const seatRows = this.db
			.prepare(
				`SELECT
					s.id AS seat_id,
					s.code,
					s.row_label,
					s.col_number,
					s.category,
					s.surcharge_cents,
					CASE WHEN bs.seat_id IS NOT NULL THEN 1 ELSE 0 END AS is_confirmed,
					CASE WHEN sh.expires_at_ms > ? THEN sh.session_id ELSE NULL END AS hold_session_id
				 FROM seats s
				 LEFT JOIN booking_seats bs ON bs.showtime_id = ? AND bs.seat_id = s.id
				 LEFT JOIN seat_holds sh ON sh.showtime_id = ? AND sh.seat_id = s.id
				 WHERE s.auditorium_id = ?
				 ORDER BY s.row_label ASC, s.col_number ASC`,
			)
			.all(nowMs, showtimeId, showtimeId, row.auditorium_id) as unknown as SeatStateRow[];

		const seats: SeatView[] = seatRows.map((seat) => {
			let state: SeatDisplayState = "DISPONIBLE";
			if (seat.is_confirmed === 1) {
				state = "OCUPADO";
			} else if (seat.hold_session_id !== null) {
				state =
					currentSessionId !== null && seat.hold_session_id === currentSessionId
						? "SELECCIONADO"
						: "BLOQUEADO_TEMPORAL";
			}
			return {
				seatId: seat.seat_id,
				code: seat.code,
				rowLabel: seat.row_label,
				colNumber: seat.col_number,
				category: seat.category,
				unitPriceCents: calculateSeatUnitPriceCents(
					row.base_price_cents,
					row.format_surcharge_cents,
					seat.surcharge_cents,
				),
				state,
			};
		});

		let activeHold: ActiveHoldSummary | null = null;
		if (currentSessionId) {
			const holdRow = this.db
				.prepare(
					`SELECT id, showtime_id, payment_method, total_cents, expires_at_ms
					 FROM bookings
					 WHERE session_id = ? AND showtime_id = ? AND status = 'RETENIDA' AND expires_at_ms > ?
					 ORDER BY created_at_ms DESC
					 LIMIT 1`,
				)
				.get(currentSessionId, showtimeId, nowMs) as unknown as ActiveHoldRow | undefined;

			if (holdRow) {
				const holdSeats = this.db
					.prepare(
						`SELECT s.code
						 FROM seat_holds sh
						 INNER JOIN seats s ON s.id = sh.seat_id
						 WHERE sh.booking_id = ?
						 ORDER BY s.row_label ASC, s.col_number ASC`,
					)
					.all(holdRow.id) as unknown as Array<{ code: string }>;

				activeHold = {
					holdId: holdRow.id,
					showtimeId: holdRow.showtime_id,
					status: "RETENIDA",
					seatCodes: holdSeats.map((s) => s.code),
					paymentMethod: holdRow.payment_method,
					totalCents: holdRow.total_cents,
					expiresAtMs: holdRow.expires_at_ms,
					remainingSeconds: Math.max(0, Math.ceil((holdRow.expires_at_ms - nowMs) / 1000)),
				};
			}
		}

		const summary = mapShowtimeSummaryRow(row, nowMs);
		return {
			showtime: {
				...summary,
				movieTitle: row.movie_title ?? "",
			},
			auditorium: {
				id: row.auditorium_id,
				name: row.auditorium_name,
				defaultFormat: row.default_format ?? row.format,
				rowsCount: row.rows_count ?? 0,
				colsCount: row.cols_count ?? 0,
				capacity: row.capacity,
			},
			seats,
			activeHold,
		};
	}
}
