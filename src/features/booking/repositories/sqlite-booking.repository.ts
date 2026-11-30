import { randomUUID } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { expireStaleHoldsInTx } from "@/db/expiration";
import { withImmediateTransaction } from "@/db/sqlite";
import type {
	ConfirmBookingRepoParams,
	IBookingRepository,
	SelectPaymentMethodRepoParams,
} from "@/features/booking/domain/booking-repository";
import { generateConfirmationCode } from "@/features/booking/domain/confirmation-code";
import { calculateBookingPricing } from "@/features/booking/domain/pricing";
import type {
	BookingSeatDetail,
	ConfirmedBookingReceipt,
	HoldPaymentDetail,
} from "@/features/booking/types/booking.types";
import {
	CINEMA_TIMEZONE,
	formatGuayaquilDateTime,
	formatGuayaquilTime,
	toGuayaquilDateKey,
} from "@/shared/date/guayaquil-date";
import type {
	BookingStatus,
	PaymentMethod,
	ProjectionFormat,
	SeatCategory,
	ShowtimeStatus,
	SimulatedPaymentOutcome,
} from "@/shared/domain/constants";
import { DomainError } from "@/shared/errors/domain-error";
import { logStructuredEvent } from "@/shared/logger/structured-logger";
import { CINEMA_CURRENCY, calculateSeatUnitPriceCents } from "@/shared/money/usd";

interface BookingRow {
	id: string;
	session_id: string;
	showtime_id: string;
	status: BookingStatus;
	payment_method: PaymentMethod | null;
	total_cents: number;
	expires_at_ms: number;
	confirmation_code: string | null;
	idempotency_key: string | null;
	idempotency_outcome: SimulatedPaymentOutcome | null;
	confirmed_at_ms: number | null;
}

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

interface HeldSeatRow {
	seat_id: string;
	code: string;
	category: SeatCategory;
	surcharge_cents: number;
}

interface ConfirmedSeatRow {
	seat_id: string;
	seat_code: string;
	category: SeatCategory;
	unit_price_cents: number;
}

interface AttemptConflictRow {
	booking_id: string;
	outcome: SimulatedPaymentOutcome;
}

function resolveSimulatedOutcome(
	paymentMethod: PaymentMethod,
	requestedOutcome?: SimulatedPaymentOutcome,
): SimulatedPaymentOutcome {
	if (paymentMethod === "DIGITAL") {
		const outcome = requestedOutcome ?? "APPROVE";
		if (outcome !== "APPROVE" && outcome !== "DECLINE" && outcome !== "ERROR") {
			throw new DomainError(
				"INVALID_PAYMENT_METHOD",
				400,
				"El resultado simulado no es compatible con la modalidad DIGITAL.",
			);
		}
		return outcome;
	}

	const outcome = requestedOutcome ?? "ISSUE_BOX_OFFICE";
	if (outcome !== "ISSUE_BOX_OFFICE") {
		throw new DomainError(
			"INVALID_PAYMENT_METHOD",
			400,
			"El resultado simulado no es compatible con la modalidad EN_CAJA.",
		);
	}
	return outcome;
}

export class SqliteBookingRepository implements IBookingRepository {
	constructor(
		private readonly db: DatabaseSync,
		private readonly logSink?: (line: string) => void,
	) {}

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

	private buildConfirmedReceipt(
		booking: BookingRow,
		showtime: ShowtimeRow,
		seats: BookingSeatDetail[],
	): ConfirmedBookingReceipt {
		const confirmedAtMs = booking.confirmed_at_ms ?? Date.now();
		return {
			bookingId: booking.id,
			confirmationCode: booking.confirmation_code ?? "",
			status: booking.status === "CONFIRMADA_EN_CAJA" ? "CONFIRMADA_EN_CAJA" : "CONFIRMADA",
			paymentMethod: booking.payment_method ?? "DIGITAL",
			movieId: showtime.movie_id,
			movieTitle: showtime.movie_title,
			showtimeId: showtime.id,
			auditoriumId: showtime.auditorium_id,
			auditoriumName: showtime.auditorium_name,
			format: showtime.format,
			startsAtMs: showtime.starts_at_ms,
			startsAtIso: new Date(showtime.starts_at_ms).toISOString(),
			localDate: toGuayaquilDateKey(showtime.starts_at_ms),
			localTime: formatGuayaquilTime(showtime.starts_at_ms),
			confirmedAtMs,
			confirmedAtIso: new Date(confirmedAtMs).toISOString(),
			confirmedLocalDateTime: formatGuayaquilDateTime(confirmedAtMs),
			seats,
			totalCents: booking.total_cents,
			currency: CINEMA_CURRENCY,
			timeZone: CINEMA_TIMEZONE,
		};
	}

	private loadConfirmedSeats(bookingId: string): BookingSeatDetail[] {
		const rows = this.db
			.prepare(
				`SELECT seat_id, seat_code, category, unit_price_cents
				 FROM booking_seats
				 WHERE booking_id = ?
				 ORDER BY seat_code ASC`,
			)
			.all(bookingId) as unknown as ConfirmedSeatRow[];

		return rows.map((row) => ({
			seatId: row.seat_id,
			code: row.seat_code,
			category: row.category,
			unitPriceCents: row.unit_price_cents,
		}));
	}

	private generateUniqueCode(): string {
		const checkStmt = this.db.prepare(
			"SELECT 1 AS hit FROM bookings WHERE confirmation_code = ? LIMIT 1",
		);
		for (let attempt = 0; attempt < 20; attempt++) {
			const candidate = generateConfirmationCode();
			if (!checkStmt.get(candidate)) {
				return candidate;
			}
		}
		throw new Error("No fue posible generar un código de confirmación único.");
	}

	selectPaymentMethod(params: SelectPaymentMethodRepoParams): HoldPaymentDetail {
		type TxResult = { kind: "OK"; hold: HoldPaymentDetail } | { kind: "ERROR"; error: DomainError };

		const result = withImmediateTransaction<TxResult>(this.db, () => {
			const initial = this.db
				.prepare(
					`SELECT id, session_id, showtime_id, status, payment_method, total_cents, expires_at_ms
					 FROM bookings
					 WHERE id = ?`,
				)
				.get(params.holdId) as unknown as BookingRow | undefined;

			if (!initial) {
				throw new DomainError("HOLD_NOT_FOUND", 404, "La retención solicitada no existe.");
			}
			if (initial.session_id !== params.sessionId) {
				throw new DomainError(
					"HOLD_FORBIDDEN",
					403,
					"No tienes autorización para modificar esta retención.",
				);
			}

			expireStaleHoldsInTx(this.db, params.nowMs, {
				showtimeId: initial.showtime_id,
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
						"No es posible cambiar la modalidad de una reserva ya confirmada.",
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
			if (booking.status === "EXPIRADA" || params.nowMs >= booking.expires_at_ms) {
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

			this.db
				.prepare("UPDATE bookings SET payment_method = ? WHERE id = ?")
				.run(params.paymentMethod, booking.id);

			const heldSeats = this.db
				.prepare(
					`SELECT s.id AS seat_id, s.code, s.category, s.surcharge_cents
					 FROM seat_holds sh
					 INNER JOIN seats s ON s.id = sh.seat_id
					 WHERE sh.booking_id = ?
					 ORDER BY s.row_label ASC, s.col_number ASC`,
				)
				.all(booking.id) as unknown as HeldSeatRow[];

			const seats: BookingSeatDetail[] = heldSeats.map((s) => ({
				seatId: s.seat_id,
				code: s.code,
				category: s.category,
				unitPriceCents: calculateSeatUnitPriceCents(
					showtime.base_price_cents,
					showtime.format_surcharge_cents,
					s.surcharge_cents,
				),
			}));

			return {
				kind: "OK",
				hold: {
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
					paymentMethod: params.paymentMethod,
					seats,
					totalCents: booking.total_cents,
					currency: CINEMA_CURRENCY,
					timeZone: CINEMA_TIMEZONE,
					expiresAtMs: booking.expires_at_ms,
					remainingSeconds: Math.max(0, Math.ceil((booking.expires_at_ms - params.nowMs) / 1000)),
				},
			};
		});

		if (result.kind === "ERROR") {
			throw result.error;
		}
		return result.hold;
	}

	confirmBooking(params: ConfirmBookingRepoParams): ConfirmedBookingReceipt {
		const trimmedKey = params.idempotencyKey.trim();
		if (trimmedKey.length === 0) {
			throw new DomainError(
				"IDEMPOTENCY_KEY_REQUIRED",
				400,
				"Se requiere la cabecera Idempotency-Key para confirmar la reserva.",
			);
		}

		type TxOutcome =
			| { kind: "CONFIRMED"; receipt: ConfirmedBookingReceipt }
			| { kind: "REJECTED_RETAINED"; error: DomainError };

		const outcome = withImmediateTransaction<TxOutcome>(this.db, () => {
			const initial = this.db
				.prepare(
					`SELECT
						id, session_id, showtime_id, status, payment_method, total_cents,
						expires_at_ms, confirmation_code, idempotency_key, idempotency_outcome, confirmed_at_ms
					 FROM bookings
					 WHERE id = ?`,
				)
				.get(params.holdId) as unknown as BookingRow | undefined;

			if (!initial) {
				throw new DomainError("HOLD_NOT_FOUND", 404, "La retención solicitada no existe.");
			}
			if (initial.session_id !== params.sessionId) {
				throw new DomainError(
					"HOLD_FORBIDDEN",
					403,
					"No tienes autorización para confirmar esta retención.",
				);
			}

			// Verificar reutilización de Idempotency-Key en otra reserva de la misma sesión
			const existingBookingWithKey = this.db
				.prepare(
					`SELECT id, idempotency_outcome
					 FROM bookings
					 WHERE session_id = ? AND idempotency_key = ?
					 LIMIT 1`,
				)
				.get(params.sessionId, trimmedKey) as unknown as
				| { id: string; idempotency_outcome: SimulatedPaymentOutcome | null }
				| undefined;

			if (existingBookingWithKey && existingBookingWithKey.id !== initial.id) {
				throw new DomainError(
					"IDEMPOTENCY_KEY_CONFLICT",
					409,
					"La clave de idempotencia ya fue utilizada en otra reserva.",
				);
			}

			const existingAttempt = this.db
				.prepare(
					`SELECT pa.booking_id, pa.outcome
					 FROM payment_attempts pa
					 INNER JOIN bookings b ON b.id = pa.booking_id
					 WHERE b.session_id = ? AND pa.idempotency_key = ?
					 LIMIT 1`,
				)
				.get(params.sessionId, trimmedKey) as unknown as AttemptConflictRow | undefined;

			if (existingAttempt && existingAttempt.booking_id !== initial.id) {
				throw new DomainError(
					"IDEMPOTENCY_KEY_CONFLICT",
					409,
					"La clave de idempotencia ya fue utilizada en otra reserva.",
				);
			}

			// Caso ya confirmada: reintento idempotente o conflicto
			if (initial.status === "CONFIRMADA" || initial.status === "CONFIRMADA_EN_CAJA") {
				if (initial.idempotency_key === trimmedKey) {
					const requested = initial.payment_method
						? resolveSimulatedOutcome(initial.payment_method, params.simulatedOutcome)
						: params.simulatedOutcome;
					if (
						initial.idempotency_outcome &&
						requested &&
						initial.idempotency_outcome !== requested
					) {
						throw new DomainError(
							"IDEMPOTENCY_KEY_CONFLICT",
							409,
							"La clave de idempotencia ya fue usada con un resultado simulado diferente.",
						);
					}
					const showtime = this.loadShowtime(initial.showtime_id);
					if (!showtime) {
						throw new DomainError("SHOWTIME_NOT_FOUND", 404, "La función asociada no existe.");
					}
					const seats = this.loadConfirmedSeats(initial.id);
					return {
						kind: "CONFIRMED",
						receipt: this.buildConfirmedReceipt(initial, showtime, seats),
					};
				}

				throw new DomainError(
					"BOOKING_ALREADY_CONFIRMED",
					409,
					"Esta reserva ya fue confirmada previamente.",
					{ bookingId: initial.id },
				);
			}

			expireStaleHoldsInTx(this.db, params.nowMs, {
				showtimeId: initial.showtime_id,
				logSink: this.logSink,
			});

			const booking = this.db
				.prepare(
					`SELECT
						id, session_id, showtime_id, status, payment_method, total_cents,
						expires_at_ms, confirmation_code, idempotency_key, idempotency_outcome, confirmed_at_ms
					 FROM bookings
					 WHERE id = ?`,
				)
				.get(params.holdId) as unknown as BookingRow;

			if (booking.status === "CANCELADA") {
				return {
					kind: "REJECTED_RETAINED",
					error: new DomainError(
						"HOLD_CANCELLED",
						410,
						"La retención fue cancelada o reemplazada por otra selección.",
					),
				};
			}
			if (booking.status === "EXPIRADA" || params.nowMs >= booking.expires_at_ms) {
				return {
					kind: "REJECTED_RETAINED",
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
				this.db.prepare("UPDATE bookings SET status = 'EXPIRADA' WHERE id = ?").run(booking.id);
				this.db.prepare("DELETE FROM seat_holds WHERE booking_id = ?").run(booking.id);
				return {
					kind: "REJECTED_RETAINED",
					error: new DomainError(
						"SHOWTIME_UNAVAILABLE",
						409,
						"La función ya inició o no está disponible para confirmar la reserva.",
					),
				};
			}

			if (!booking.payment_method) {
				throw new DomainError(
					"PAYMENT_METHOD_REQUIRED",
					400,
					"Debes seleccionar una modalidad de pago (DIGITAL o EN_CAJA) antes de confirmar.",
				);
			}

			const effectiveOutcome = resolveSimulatedOutcome(
				booking.payment_method,
				params.simulatedOutcome,
			);

			if (existingAttempt && existingAttempt.outcome !== effectiveOutcome) {
				throw new DomainError(
					"IDEMPOTENCY_KEY_CONFLICT",
					409,
					"La clave de idempotencia ya fue usada con un resultado simulado diferente.",
				);
			}

			const heldSeats = this.db
				.prepare(
					`SELECT s.id AS seat_id, s.code, s.category, s.surcharge_cents
					 FROM seat_holds sh
					 INNER JOIN seats s ON s.id = sh.seat_id
					 WHERE sh.booking_id = ?
					 ORDER BY s.row_label ASC, s.col_number ASC`,
				)
				.all(booking.id) as unknown as HeldSeatRow[];

			if (heldSeats.length === 0) {
				this.db.prepare("UPDATE bookings SET status = 'EXPIRADA' WHERE id = ?").run(booking.id);
				throw new DomainError(
					"HOLD_EXPIRED",
					410,
					"La retención no tiene asientos activos y ha vencido.",
				);
			}

			const seatCodes = heldSeats.map((s) => s.code);

			// Registrar intento de pago simulado local (0 llamadas externas - RES-006)
			this.db
				.prepare(
					`INSERT INTO payment_attempts (id, booking_id, payment_method, outcome, idempotency_key, created_at_ms)
					 VALUES (?, ?, ?, ?, ?, ?)`,
				)
				.run(
					`pay-${randomUUID()}`,
					booking.id,
					booking.payment_method,
					effectiveOutcome,
					trimmedKey,
					params.nowMs,
				);

			if (effectiveOutcome === "DECLINE") {
				logStructuredEvent(
					{
						event: "PAYMENT_DECLINED",
						showtimeId: showtime.id,
						seatCodes,
						httpStatus: 422,
						sessionId: params.sessionId,
						metadata: { holdId: booking.id, paymentMethod: booking.payment_method },
					},
					this.logSink,
					params.nowMs,
				);
				return {
					kind: "REJECTED_RETAINED",
					error: new DomainError(
						"PAYMENT_DECLINED",
						422,
						"El pago digital simulado fue rechazado. Tus asientos siguen retenidos hasta vencer el plazo.",
					),
				};
			}

			if (effectiveOutcome === "ERROR") {
				logStructuredEvent(
					{
						event: "PAYMENT_SIMULATION_ERROR",
						showtimeId: showtime.id,
						seatCodes,
						httpStatus: 502,
						sessionId: params.sessionId,
						metadata: { holdId: booking.id, paymentMethod: booking.payment_method },
					},
					this.logSink,
					params.nowMs,
				);
				return {
					kind: "REJECTED_RETAINED",
					error: new DomainError(
						"PAYMENT_SIMULATION_ERROR",
						502,
						"Error técnico simulado en el pago. Tus asientos siguen retenidos y puedes reintentar.",
					),
				};
			}

			// Recalcular precios en servidor (RN-005 / RF-016)
			const pricing = calculateBookingPricing(
				{
					basePriceCents: showtime.base_price_cents,
					formatSurchargeCents: showtime.format_surcharge_cents,
				},
				heldSeats.map((s) => ({
					seatId: s.seat_id,
					code: s.code,
					category: s.category,
					surchargeCents: s.surcharge_cents,
				})),
			);

			const confirmationCode = this.generateUniqueCode();
			const finalStatus: "CONFIRMADA" | "CONFIRMADA_EN_CAJA" =
				effectiveOutcome === "ISSUE_BOX_OFFICE" ? "CONFIRMADA_EN_CAJA" : "CONFIRMADA";

			const insertBookingSeat = this.db.prepare(
				`INSERT INTO booking_seats (booking_id, showtime_id, seat_id, seat_code, category, unit_price_cents)
				 VALUES (?, ?, ?, ?, ?, ?)`,
			);
			for (const item of pricing.items) {
				insertBookingSeat.run(
					booking.id,
					showtime.id,
					item.seatId,
					item.code,
					item.category,
					item.unitPriceCents,
				);
			}

			this.db.prepare("DELETE FROM seat_holds WHERE booking_id = ?").run(booking.id);

			if (params.beforeCommitHook) {
				params.beforeCommitHook();
			}

			this.db
				.prepare(
					`UPDATE bookings
					 SET status = ?, total_cents = ?, confirmation_code = ?, idempotency_key = ?, idempotency_outcome = ?, confirmed_at_ms = ?
					 WHERE id = ?`,
				)
				.run(
					finalStatus,
					pricing.totalCents,
					confirmationCode,
					trimmedKey,
					effectiveOutcome,
					params.nowMs,
					booking.id,
				);

			logStructuredEvent(
				{
					event: "BOOKING_CONFIRMED",
					showtimeId: showtime.id,
					seatCodes,
					httpStatus: 200,
					sessionId: params.sessionId,
					metadata: {
						bookingId: booking.id,
						confirmationCode,
						status: finalStatus,
						paymentMethod: booking.payment_method,
						totalCents: pricing.totalCents,
					},
				},
				this.logSink,
				params.nowMs,
			);

			const confirmedBookingRow: BookingRow = {
				...booking,
				status: finalStatus,
				total_cents: pricing.totalCents,
				confirmation_code: confirmationCode,
				idempotency_key: trimmedKey,
				idempotency_outcome: effectiveOutcome,
				confirmed_at_ms: params.nowMs,
			};

			const seatDetails: BookingSeatDetail[] = pricing.items.map((item) => ({
				seatId: item.seatId,
				code: item.code,
				category: item.category,
				unitPriceCents: item.unitPriceCents,
			}));

			return {
				kind: "CONFIRMED",
				receipt: this.buildConfirmedReceipt(confirmedBookingRow, showtime, seatDetails),
			};
		});

		if (outcome.kind === "REJECTED_RETAINED") {
			throw outcome.error;
		}
		return outcome.receipt;
	}

	getConfirmedBooking(bookingId: string, sessionId: string): ConfirmedBookingReceipt {
		const booking = this.db
			.prepare(
				`SELECT
					id, session_id, showtime_id, status, payment_method, total_cents,
					expires_at_ms, confirmation_code, idempotency_key, idempotency_outcome, confirmed_at_ms
				 FROM bookings
				 WHERE id = ?`,
			)
			.get(bookingId) as unknown as BookingRow | undefined;

		if (!booking) {
			throw new DomainError("BOOKING_NOT_FOUND", 404, "El comprobante solicitado no existe.");
		}
		if (booking.session_id !== sessionId) {
			throw new DomainError(
				"HOLD_FORBIDDEN",
				403,
				"No tienes autorización para consultar este comprobante.",
			);
		}
		if (booking.status !== "CONFIRMADA" && booking.status !== "CONFIRMADA_EN_CAJA") {
			throw new DomainError("BOOKING_NOT_FOUND", 404, "La reserva aún no ha sido confirmada.");
		}

		const showtime = this.loadShowtime(booking.showtime_id);
		if (!showtime) {
			throw new DomainError("SHOWTIME_NOT_FOUND", 404, "La función asociada no existe.");
		}

		const seats = this.loadConfirmedSeats(booking.id);
		return this.buildConfirmedReceipt(booking, showtime, seats);
	}
}
