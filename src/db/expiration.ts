import type { DatabaseSync } from "node:sqlite";
import { logStructuredEvent } from "@/shared/logger/structured-logger";

export interface ExpireStaleHoldsOptions {
	showtimeId?: string;
	logSink?: (line: string) => void;
}

interface ExpiredBookingRow {
	id: string;
	session_id: string;
	showtime_id: string;
}

export function expireStaleHoldsInTx(
	db: DatabaseSync,
	nowMs: number,
	options: ExpireStaleHoldsOptions = {},
): number {
	const expiredBookings = options.showtimeId
		? (db
				.prepare(
					`SELECT id, session_id, showtime_id
					 FROM bookings
					 WHERE status = 'RETENIDA' AND showtime_id = ? AND expires_at_ms <= ?`,
				)
				.all(options.showtimeId, nowMs) as unknown as ExpiredBookingRow[])
		: (db
				.prepare(
					`SELECT id, session_id, showtime_id
					 FROM bookings
					 WHERE status = 'RETENIDA' AND expires_at_ms <= ?`,
				)
				.all(nowMs) as unknown as ExpiredBookingRow[]);

	if (expiredBookings.length === 0) {
		if (options.showtimeId) {
			db.prepare("DELETE FROM seat_holds WHERE showtime_id = ? AND expires_at_ms <= ?").run(
				options.showtimeId,
				nowMs,
			);
		} else {
			db.prepare("DELETE FROM seat_holds WHERE expires_at_ms <= ?").run(nowMs);
		}
		return 0;
	}

	const getSeatCodesStmt = db.prepare(
		`SELECT s.code
		 FROM seat_holds sh
		 INNER JOIN seats s ON s.id = sh.seat_id
		 WHERE sh.booking_id = ?
		 ORDER BY s.row_label ASC, s.col_number ASC`,
	);

	const updateBookingStmt = db.prepare(
		"UPDATE bookings SET status = 'EXPIRADA' WHERE id = ? AND status = 'RETENIDA'",
	);

	const deleteHoldsByBookingStmt = db.prepare("DELETE FROM seat_holds WHERE booking_id = ?");

	for (const booking of expiredBookings) {
		const seatRows = getSeatCodesStmt.all(booking.id) as unknown as Array<{ code: string }>;
		const seatCodes = seatRows.map((row) => row.code);

		updateBookingStmt.run(booking.id);
		deleteHoldsByBookingStmt.run(booking.id);

		logStructuredEvent(
			{
				event: "HOLD_EXPIRED",
				showtimeId: booking.showtime_id,
				seatCodes,
				httpStatus: 410,
				sessionId: booking.session_id,
				metadata: { holdId: booking.id },
			},
			options.logSink,
			nowMs,
		);
	}

	if (options.showtimeId) {
		db.prepare("DELETE FROM seat_holds WHERE showtime_id = ? AND expires_at_ms <= ?").run(
			options.showtimeId,
			nowMs,
		);
	} else {
		db.prepare("DELETE FROM seat_holds WHERE expires_at_ms <= ?").run(nowMs);
	}

	return expiredBookings.length;
}

export function expireStaleHoldsIfNeeded(
	db: DatabaseSync,
	nowMs: number,
	options: ExpireStaleHoldsOptions = {},
): number {
	const hasExpired = options.showtimeId
		? db
				.prepare(
					`SELECT 1 AS hit
					 FROM bookings
					 WHERE status = 'RETENIDA' AND showtime_id = ? AND expires_at_ms <= ?
					 LIMIT 1`,
				)
				.get(options.showtimeId, nowMs)
		: db
				.prepare(
					`SELECT 1 AS hit
					 FROM bookings
					 WHERE status = 'RETENIDA' AND expires_at_ms <= ?
					 LIMIT 1`,
				)
				.get(nowMs);

	if (!hasExpired) {
		return 0;
	}

	db.exec("BEGIN IMMEDIATE;");
	try {
		const count = expireStaleHoldsInTx(db, nowMs, options);
		db.exec("COMMIT;");
		return count;
	} catch (error) {
		try {
			db.exec("ROLLBACK;");
		} catch {
			// Ignorar si ya fue revertida
		}
		throw error;
	}
}
