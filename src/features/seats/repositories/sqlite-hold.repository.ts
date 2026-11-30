import { randomUUID } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { expireStaleHoldsIfNeeded, expireStaleHoldsInTx } from "@/db/expiration";
import { withImmediateTransaction } from "@/db/sqlite";
import type {
	CreateHoldRepoParams,
	IHoldRepository,
	UpdateHoldSeatsRepoParams,
} from "@/features/seats/domain/hold-repository";
import {
	calculateHoldExpiresAt,
	isHoldExpired,
	validateSeatSelection,
} from "@/features/seats/domain/seat-selection";
import type {
	CancelHoldResult,
	HoldDetail,
	HoldSeatDetail,
} from "@/features/seats/types/hold.types";
import {
	CINEMA_TIMEZONE,
	formatGuayaquilTime,
	toGuayaquilDateKey,
} from "@/shared/date/guayaquil-date";
import type {
	BookingStatus,
	PaymentMethod,
	ProjectionFormat,
	SeatCategory,
	ShowtimeStatus,
} from "@/shared/domain/constants";
import { DomainError } from "@/shared/errors/domain-error";
import { logStructuredEvent } from "@/shared/logger/structured-logger";
import { CINEMA_CURRENCY, calculateSeatUnitPriceCents } from "@/shared/money/usd";

interface ShowtimeRow {
	id: string;
	movie_id: string;
	movie_title: string;
	auditorium_id: string;
	auditorium_name: string;
	starts_at_ms: number;
	format: ProjectionFormat;
	base_price_cents: number;
	format_surcharge_cents: number;
	status: ShowtimeStatus;
}

interface SeatRow {
	id: string;
	code: string;
	row_label: string;
	col_number: number;
	category: SeatCategory;
	surcharge_cents: number;
}

interface BookingRow {
	id: string;
	session_id: string;
	showtime_id: string;
	status: BookingStatus;
	payment_method: PaymentMethod | null;
	total_cents: number;
	expires_at_ms: number;
}

export class SqliteHoldRepository implements IHoldRepository {
	constructor(
		private readonly db: DatabaseSync,
		private readonly logSink?: (line: string) => void,
	) {}

	private ensureSession(sessionId: string, nowMs: number): void {
		this.db
			.prepare(
				`INSERT INTO client_sessions (id, created_at_ms, last_seen_at_ms)
				 VALUES (?, ?, ?)
				 ON CONFLICT(id) DO UPDATE SET last_seen_at_ms = excluded.last_seen_at_ms`,
			)
			.run(sessionId, nowMs, nowMs);
	}

	private loadShowtime(showtimeId: string): ShowtimeRow | null {
		const row = this.db
			.prepare(
				`SELECT
					st.id,
					st.movie_id,
					m.title AS movie_title,
					st.auditorium_id,
					a.name AS auditorium_name,
					st.starts_at_ms,
					st.format,
					st.base_price_cents,
					st.format_surcharge_cents,
					st.status
				 FROM showtimes st
				 INNER JOIN movies m ON m.id = st.movie_id
				 INNER JOIN auditoriums a ON a.id = st.auditorium_id
				 WHERE st.id = ?`,
			)
			.get(showtimeId) as unknown as ShowtimeRow | undefined;
		return row ?? null;
	}

	private loadAuditoriumSeats(auditoriumId: string): Map<string, SeatRow> {
		const rows = this.db
			.prepare(
				`SELECT id, code, row_label, col_number, category, surcharge_cents
				 FROM seats
				 WHERE auditorium_id = ?
				 ORDER BY row_label ASC, col_number ASC`,
			)
			.all(auditoriumId) as unknown as SeatRow[];
		return new Map(rows.map((seat) => [seat.code, seat]));
	}

	private buildHoldDetail(
		booking: BookingRow,
		showtime: ShowtimeRow,
		seats: SeatRow[],
		nowMs: number,
	): HoldDetail {
		const sortedSeats = [...seats].sort((a, b) =>
			a.row_label === b.row_label
				? a.col_number - b.col_number
				: a.row_label.localeCompare(b.row_label),
		);
		const seatDetails: HoldSeatDetail[] = sortedSeats.map((seat) => ({
			seatId: seat.id,
			code: seat.code,
			rowLabel: seat.row_label,
			colNumber: seat.col_number,
			category: seat.category,
			unitPriceCents: calculateSeatUnitPriceCents(
				showtime.base_price_cents,
				showtime.format_surcharge_cents,
				seat.surcharge_cents,
			),
		}));

		return {
			holdId: booking.id,
			showtimeId: showtime.id,
			movieId: showtime.movie_id,
			movieTitle: showtime.movie_title,
			auditoriumId: showtime.auditorium_id,
			auditoriumName: showtime.auditorium_name,
			startsAtMs: showtime.starts_at_ms,
			startsAtIso: new Date(showtime.starts_at_ms).toISOString(),
			localDate: toGuayaquilDateKey(showtime.starts_at_ms),
			localTime: formatGuayaquilTime(showtime.starts_at_ms),
			format: showtime.format,
			status: booking.status,
			paymentMethod: booking.payment_method,
			seats: seatDetails,
			totalCents: booking.total_cents,
			currency: CINEMA_CURRENCY,
			timeZone: CINEMA_TIMEZONE,
			expiresAtMs: booking.expires_at_ms,
			remainingSeconds: Math.max(0, Math.ceil((booking.expires_at_ms - nowMs) / 1000)),
		};
	}

	private findConflictingSeatCodes(
		showtimeId: string,
		requestedSeats: SeatRow[],
		nowMs: number,
		ignoreSessionId?: string,
		ignoreBookingId?: string,
	): string[] {
		const placeholders = requestedSeats.map(() => "?").join(", ");
		const seatIds = requestedSeats.map((s) => s.id);
		const codeById = new Map(requestedSeats.map((s) => [s.id, s.code]));
		const conflicts = new Set<string>();

		const confirmedRows = this.db
			.prepare(
				`SELECT seat_id FROM booking_seats WHERE showtime_id = ? AND seat_id IN (${placeholders})`,
			)
			.all(showtimeId, ...seatIds) as unknown as Array<{ seat_id: string }>;
		for (const row of confirmedRows) {
			const code = codeById.get(row.seat_id);
			if (code) conflicts.add(code);
		}

		let holdSql = `SELECT seat_id FROM seat_holds WHERE showtime_id = ? AND expires_at_ms > ? AND seat_id IN (${placeholders})`;
		const holdParams: Array<string | number> = [showtimeId, nowMs, ...seatIds];
		if (ignoreSessionId) {
			holdSql += " AND session_id != ?";
			holdParams.push(ignoreSessionId);
		}
		if (ignoreBookingId) {
			holdSql += " AND booking_id != ?";
			holdParams.push(ignoreBookingId);
		}

		const heldRows = this.db.prepare(holdSql).all(...holdParams) as unknown as Array<{
			seat_id: string;
		}>;
		for (const row of heldRows) {
			const code = codeById.get(row.seat_id);
			if (code) conflicts.add(code);
		}

		return [...conflicts].sort();
	}

	createHold(params: CreateHoldRepoParams): HoldDetail {
		return withImmediateTransaction(this.db, () => {
			expireStaleHoldsInTx(this.db, params.nowMs, {
				showtimeId: params.showtimeId,
				logSink: this.logSink,
			});

			const showtime = this.loadShowtime(params.showtimeId);
			if (!showtime) {
				throw new DomainError("SHOWTIME_NOT_FOUND", 404, "La función solicitada no existe.");
			}

			if (
				showtime.status === "CANCELADA" ||
				showtime.status === "FINALIZADA" ||
				showtime.starts_at_ms <= params.nowMs
			) {
				throw new DomainError(
					"SHOWTIME_UNAVAILABLE",
					409,
					"La función ya inició o no está disponible para reservar.",
				);
			}

			const auditoriumSeats = this.loadAuditoriumSeats(showtime.auditorium_id);
			const validatedCodes = validateSeatSelection(
				params.seatCodes,
				new Set(auditoriumSeats.keys()),
				params.maxSeatsPerReservation,
			);
			const requestedSeats = validatedCodes
				.map((code) => auditoriumSeats.get(code))
				.filter((seat): seat is SeatRow => seat !== undefined);

			// Si la sala ya está totalmente agotada (0 libres fuera de la propia sesión), rechazar como SHOWTIME_UNAVAILABLE o SEAT_UNAVAILABLE
			const conflicts = this.findConflictingSeatCodes(
				showtime.id,
				requestedSeats,
				params.nowMs,
				params.sessionId,
			);
			if (conflicts.length > 0) {
				const totalCount = auditoriumSeats.size;
				const occupiedOrOtherHeld = this.db
					.prepare(
						`SELECT
							(SELECT COUNT(*) FROM booking_seats WHERE showtime_id = ?) +
							(SELECT COUNT(*) FROM seat_holds WHERE showtime_id = ? AND expires_at_ms > ? AND session_id != ?) AS busy`,
					)
					.get(showtime.id, showtime.id, params.nowMs, params.sessionId) as unknown as {
					busy: number;
				};

				logStructuredEvent(
					{
						event: "HOLD_CONFLICT",
						showtimeId: showtime.id,
						seatCodes: conflicts,
						httpStatus: 409,
						sessionId: params.sessionId,
					},
					this.logSink,
					params.nowMs,
				);

				if (occupiedOrOtherHeld.busy >= totalCount) {
					throw new DomainError(
						"SHOWTIME_UNAVAILABLE",
						409,
						"La función se encuentra agotada en este momento.",
						{ conflictingSeats: conflicts },
					);
				}

				throw new DomainError(
					"SEAT_UNAVAILABLE",
					409,
					"Uno o más asientos seleccionados ya no están disponibles.",
					{ conflictingSeats: conflicts },
				);
			}

			this.ensureSession(params.sessionId, params.nowMs);

			// RN-011 / RF-052: cancelar cualquier retención previa activa de esta sesión (misma u otra función)
			const prevHolds = this.db
				.prepare(
					"SELECT id, showtime_id FROM bookings WHERE session_id = ? AND status = 'RETENIDA'",
				)
				.all(params.sessionId) as unknown as Array<{ id: string; showtime_id: string }>;

			for (const prev of prevHolds) {
				const prevSeatCodes = (
					this.db
						.prepare(
							`SELECT s.code
							 FROM seat_holds sh
							 INNER JOIN seats s ON s.id = sh.seat_id
							 WHERE sh.booking_id = ?
							 ORDER BY s.row_label ASC, s.col_number ASC`,
						)
						.all(prev.id) as unknown as Array<{ code: string }>
				).map((r) => r.code);

				this.db.prepare("UPDATE bookings SET status = 'CANCELADA' WHERE id = ?").run(prev.id);
				this.db.prepare("DELETE FROM seat_holds WHERE booking_id = ?").run(prev.id);
				logStructuredEvent(
					{
						event: "HOLD_CANCELLED",
						showtimeId: prev.showtime_id,
						seatCodes: prevSeatCodes,
						httpStatus: 200,
						sessionId: params.sessionId,
						metadata: { holdId: prev.id, reason: "REPLACED_BY_NEW_HOLD" },
					},
					this.logSink,
					params.nowMs,
				);
			}

			const expiresAtMs = calculateHoldExpiresAt(
				params.nowMs,
				showtime.starts_at_ms,
				params.holdTtlSeconds,
			);
			const totalCents = requestedSeats.reduce(
				(sum, seat) =>
					sum +
					calculateSeatUnitPriceCents(
						showtime.base_price_cents,
						showtime.format_surcharge_cents,
						seat.surcharge_cents,
					),
				0,
			);

			const holdId = `hold-${randomUUID()}`;
			this.db
				.prepare(
					`INSERT INTO bookings (id, session_id, showtime_id, status, payment_method, total_cents, expires_at_ms, created_at_ms)
					 VALUES (?, ?, ?, 'RETENIDA', NULL, ?, ?, ?)`,
				)
				.run(holdId, params.sessionId, showtime.id, totalCents, expiresAtMs, params.nowMs);

			const insertSeatHold = this.db.prepare(
				`INSERT INTO seat_holds (id, booking_id, showtime_id, seat_id, session_id, expires_at_ms)
				 VALUES (?, ?, ?, ?, ?, ?)`,
			);
			for (const seat of requestedSeats) {
				insertSeatHold.run(
					`shold-${randomUUID()}`,
					holdId,
					showtime.id,
					seat.id,
					params.sessionId,
					expiresAtMs,
				);
			}

			logStructuredEvent(
				{
					event: "HOLD_CREATED",
					showtimeId: showtime.id,
					seatCodes: validatedCodes,
					httpStatus: 201,
					sessionId: params.sessionId,
					metadata: { holdId, expiresAtMs },
				},
				this.logSink,
				params.nowMs,
			);

			return this.buildHoldDetail(
				{
					id: holdId,
					session_id: params.sessionId,
					showtime_id: showtime.id,
					status: "RETENIDA",
					payment_method: null,
					total_cents: totalCents,
					expires_at_ms: expiresAtMs,
				},
				showtime,
				requestedSeats,
				params.nowMs,
			);
		});
	}

	getHold(holdId: string, sessionId: string, nowMs: number): HoldDetail {
		expireStaleHoldsIfNeeded(this.db, nowMs, { logSink: this.logSink });

		const booking = this.db
			.prepare(
				`SELECT id, session_id, showtime_id, status, payment_method, total_cents, expires_at_ms
				 FROM bookings
				 WHERE id = ?`,
			)
			.get(holdId) as unknown as BookingRow | undefined;

		if (!booking) {
			throw new DomainError("HOLD_NOT_FOUND", 404, "La retención solicitada no existe.");
		}
		if (booking.session_id !== sessionId) {
			throw new DomainError(
				"HOLD_FORBIDDEN",
				403,
				"No tienes autorización para acceder a esta retención.",
			);
		}
		if (booking.status === "CONFIRMADA" || booking.status === "CONFIRMADA_EN_CAJA") {
			throw new DomainError("BOOKING_ALREADY_CONFIRMED", 409, "Esta reserva ya fue confirmada.", {
				bookingId: booking.id,
			});
		}
		if (booking.status === "CANCELADA") {
			throw new DomainError(
				"HOLD_CANCELLED",
				410,
				"La retención fue cancelada o reemplazada por otra selección.",
			);
		}
		if (booking.status === "EXPIRADA" || isHoldExpired(booking.expires_at_ms, nowMs)) {
			throw new DomainError(
				"HOLD_EXPIRED",
				410,
				"El tiempo de retención ha vencido y tus asientos fueron liberados.",
			);
		}

		const showtime = this.loadShowtime(booking.showtime_id);
		if (!showtime) {
			throw new DomainError("SHOWTIME_NOT_FOUND", 404, "La función asociada no existe.");
		}

		const seats = this.db
			.prepare(
				`SELECT s.id, s.code, s.row_label, s.col_number, s.category, s.surcharge_cents
				 FROM seat_holds sh
				 INNER JOIN seats s ON s.id = sh.seat_id
				 WHERE sh.booking_id = ?
				 ORDER BY s.row_label ASC, s.col_number ASC`,
			)
			.all(booking.id) as unknown as SeatRow[];

		return this.buildHoldDetail(booking, showtime, seats, nowMs);
	}

	updateHoldSeats(params: UpdateHoldSeatsRepoParams): HoldDetail {
		type TxResult = { kind: "OK"; hold: HoldDetail } | { kind: "ERROR"; error: DomainError };

		const result = withImmediateTransaction<TxResult>(this.db, () => {
			const initialBooking = this.db
				.prepare(
					`SELECT id, session_id, showtime_id, status, payment_method, total_cents, expires_at_ms
					 FROM bookings
					 WHERE id = ?`,
				)
				.get(params.holdId) as unknown as BookingRow | undefined;

			if (!initialBooking) {
				throw new DomainError("HOLD_NOT_FOUND", 404, "La retención solicitada no existe.");
			}
			if (initialBooking.session_id !== params.sessionId) {
				throw new DomainError(
					"HOLD_FORBIDDEN",
					403,
					"No tienes autorización para modificar esta retención.",
				);
			}

			expireStaleHoldsInTx(this.db, params.nowMs, {
				showtimeId: initialBooking.showtime_id,
				logSink: this.logSink,
			});

			const booking = this.db
				.prepare(
					`SELECT id, session_id, showtime_id, status, payment_method, total_cents, expires_at_ms
					 FROM bookings
					 WHERE id = ?`,
				)
				.get(params.holdId) as unknown as BookingRow;

			if (booking.status === "CONFIRMADA" || booking.status === "CONFIRMADA_EN_CAJA") {
				return {
					kind: "ERROR",
					error: new DomainError(
						"BOOKING_ALREADY_CONFIRMED",
						409,
						"No es posible modificar una reserva que ya fue confirmada.",
						{ bookingId: booking.id },
					),
				};
			}
			if (booking.status === "CANCELADA") {
				return {
					kind: "ERROR",
					error: new DomainError(
						"HOLD_CANCELLED",
						410,
						"La retención fue cancelada o reemplazada por otra selección.",
					),
				};
			}
			if (booking.status === "EXPIRADA" || isHoldExpired(booking.expires_at_ms, params.nowMs)) {
				return {
					kind: "ERROR",
					error: new DomainError(
						"HOLD_EXPIRED",
						410,
						"El tiempo de retención ha vencido y tus asientos fueron liberados.",
					),
				};
			}

			const showtime = this.loadShowtime(booking.showtime_id);
			if (!showtime) {
				throw new DomainError("SHOWTIME_NOT_FOUND", 404, "La función asociada no existe.");
			}
			if (
				showtime.status === "CANCELADA" ||
				showtime.status === "FINALIZADA" ||
				showtime.starts_at_ms <= params.nowMs
			) {
				return {
					kind: "ERROR",
					error: new DomainError(
						"SHOWTIME_UNAVAILABLE",
						409,
						"La función ya inició o no está disponible.",
					),
				};
			}

			const auditoriumSeats = this.loadAuditoriumSeats(showtime.auditorium_id);
			const validatedCodes = validateSeatSelection(
				params.seatCodes,
				new Set(auditoriumSeats.keys()),
				params.maxSeatsPerReservation,
			);
			const requestedSeats = validatedCodes
				.map((code) => auditoriumSeats.get(code))
				.filter((seat): seat is SeatRow => seat !== undefined);

			const conflicts = this.findConflictingSeatCodes(
				showtime.id,
				requestedSeats,
				params.nowMs,
				undefined,
				booking.id,
			);
			if (conflicts.length > 0) {
				logStructuredEvent(
					{
						event: "HOLD_CONFLICT",
						showtimeId: showtime.id,
						seatCodes: conflicts,
						httpStatus: 409,
						sessionId: params.sessionId,
						metadata: { holdId: booking.id },
					},
					this.logSink,
					params.nowMs,
				);
				throw new DomainError(
					"SEAT_UNAVAILABLE",
					409,
					"Uno o más asientos seleccionados ya no están disponibles.",
					{ conflictingSeats: conflicts },
				);
			}

			const nextExpiresAtMs = params.holdModifyExtendsTtl
				? calculateHoldExpiresAt(params.nowMs, showtime.starts_at_ms, params.holdTtlSeconds)
				: booking.expires_at_ms;

			const totalCents = requestedSeats.reduce(
				(sum, seat) =>
					sum +
					calculateSeatUnitPriceCents(
						showtime.base_price_cents,
						showtime.format_surcharge_cents,
						seat.surcharge_cents,
					),
				0,
			);

			this.db.prepare("DELETE FROM seat_holds WHERE booking_id = ?").run(booking.id);
			const insertSeatHold = this.db.prepare(
				`INSERT INTO seat_holds (id, booking_id, showtime_id, seat_id, session_id, expires_at_ms)
				 VALUES (?, ?, ?, ?, ?, ?)`,
			);
			for (const seat of requestedSeats) {
				insertSeatHold.run(
					`shold-${randomUUID()}`,
					booking.id,
					showtime.id,
					seat.id,
					params.sessionId,
					nextExpiresAtMs,
				);
			}

			this.db
				.prepare("UPDATE bookings SET total_cents = ?, expires_at_ms = ? WHERE id = ?")
				.run(totalCents, nextExpiresAtMs, booking.id);

			logStructuredEvent(
				{
					event: "HOLD_MODIFIED",
					showtimeId: showtime.id,
					seatCodes: validatedCodes,
					httpStatus: 200,
					sessionId: params.sessionId,
					metadata: { holdId: booking.id, expiresAtMs: nextExpiresAtMs },
				},
				this.logSink,
				params.nowMs,
			);

			return {
				kind: "OK",
				hold: this.buildHoldDetail(
					{
						...booking,
						total_cents: totalCents,
						expires_at_ms: nextExpiresAtMs,
					},
					showtime,
					requestedSeats,
					params.nowMs,
				),
			};
		});

		if (result.kind === "ERROR") {
			throw result.error;
		}
		return result.hold;
	}

	cancelHold(holdId: string, sessionId: string, nowMs: number): CancelHoldResult {
		type TxResult =
			| { kind: "OK"; result: CancelHoldResult }
			| { kind: "ERROR"; error: DomainError };

		const outcome = withImmediateTransaction<TxResult>(this.db, () => {
			const initialBooking = this.db
				.prepare(
					`SELECT id, session_id, showtime_id, status, payment_method, total_cents, expires_at_ms
					 FROM bookings
					 WHERE id = ?`,
				)
				.get(holdId) as unknown as BookingRow | undefined;

			if (!initialBooking) {
				throw new DomainError("HOLD_NOT_FOUND", 404, "La retención solicitada no existe.");
			}
			if (initialBooking.session_id !== sessionId) {
				throw new DomainError(
					"HOLD_FORBIDDEN",
					403,
					"No tienes autorización para cancelar esta retención.",
				);
			}

			expireStaleHoldsInTx(this.db, nowMs, {
				showtimeId: initialBooking.showtime_id,
				logSink: this.logSink,
			});

			const booking = this.db
				.prepare("SELECT id, showtime_id, status, expires_at_ms FROM bookings WHERE id = ?")
				.get(holdId) as unknown as {
				id: string;
				showtime_id: string;
				status: BookingStatus;
				expires_at_ms: number;
			};

			if (booking.status === "CONFIRMADA" || booking.status === "CONFIRMADA_EN_CAJA") {
				return {
					kind: "ERROR",
					error: new DomainError(
						"BOOKING_ALREADY_CONFIRMED",
						409,
						"No es posible cancelar una reserva que ya fue confirmada.",
						{ bookingId: booking.id },
					),
				};
			}
			if (booking.status === "CANCELADA") {
				return {
					kind: "ERROR",
					error: new DomainError(
						"HOLD_CANCELLED",
						410,
						"La retención ya fue cancelada previamente.",
					),
				};
			}
			if (booking.status === "EXPIRADA" || isHoldExpired(booking.expires_at_ms, nowMs)) {
				return {
					kind: "ERROR",
					error: new DomainError(
						"HOLD_EXPIRED",
						410,
						"La retención ya expiró y sus asientos fueron liberados.",
					),
				};
			}

			const seatRows = this.db
				.prepare(
					`SELECT s.code
					 FROM seat_holds sh
					 INNER JOIN seats s ON s.id = sh.seat_id
					 WHERE sh.booking_id = ?
					 ORDER BY s.row_label ASC, s.col_number ASC`,
				)
				.all(booking.id) as unknown as Array<{ code: string }>;
			const releasedSeatCodes = seatRows.map((row) => row.code);

			this.db.prepare("UPDATE bookings SET status = 'CANCELADA' WHERE id = ?").run(booking.id);
			this.db.prepare("DELETE FROM seat_holds WHERE booking_id = ?").run(booking.id);

			logStructuredEvent(
				{
					event: "HOLD_CANCELLED",
					showtimeId: booking.showtime_id,
					seatCodes: releasedSeatCodes,
					httpStatus: 200,
					sessionId,
					metadata: { holdId: booking.id },
				},
				this.logSink,
				nowMs,
			);

			return {
				kind: "OK",
				result: {
					holdId: booking.id,
					status: "CANCELADA",
					releasedSeatCodes,
				},
			};
		});

		if (outcome.kind === "ERROR") {
			throw outcome.error;
		}
		return outcome.result;
	}
}
