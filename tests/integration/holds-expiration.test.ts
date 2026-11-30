import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { ensureDatabaseSchema } from "@/db/schema";
import { seedDatabase } from "@/db/seed";
import { openDatabase } from "@/db/sqlite";
import { SqliteBookingRepository } from "@/features/booking/repositories/sqlite-booking.repository";
import { BookingService } from "@/features/booking/services/booking.service";
import { SqliteHoldRepository } from "@/features/seats/repositories/sqlite-hold.repository";
import { HoldService } from "@/features/seats/services/hold.service";
import { SqliteShowtimeRepository } from "@/features/showtimes/repositories/sqlite-showtime.repository";
import { ShowtimeService } from "@/features/showtimes/services/showtime.service";
import { createManualClock } from "@/shared/clock/server-clock";
import { getServerConfig } from "@/shared/config/env";
import { DomainError } from "@/shared/errors/domain-error";

const tempDirs: string[] = [];

function createTestEnv(initialMs = Date.parse("2026-12-01T15:00:00.000Z")) {
	const dir = mkdtempSync(join(tmpdir(), "cinemaseat-ep01-"));
	tempDirs.push(dir);
	const config = getServerConfig({ CINEMASEAT_DATABASE_PATH: join(dir, "ep01.sqlite") });
	const db = openDatabase(config);
	ensureDatabaseSchema(db);
	seedDatabase(db, { movieCount: 10, nowMs: initialMs });

	const clock = createManualClock(initialMs);
	const logs: string[] = [];
	const logSink = (line: string) => logs.push(line);

	const holdService = new HoldService(new SqliteHoldRepository(db, logSink), clock, {
		holdTtlSeconds: config.holdTtlSeconds,
		holdModifyExtendsTtl: config.holdModifyExtendsTtl,
		maxSeatsPerReservation: config.maxSeatsPerReservation,
	});
	const showtimeService = new ShowtimeService(new SqliteShowtimeRepository(db, logSink), clock);
	const bookingService = new BookingService(new SqliteBookingRepository(db, logSink), clock);

	return { db, clock, logs, holdService, showtimeService, bookingService };
}

afterEach(() => {
	while (tempDirs.length > 0) {
		const dir = tempDirs.pop();
		if (dir) rmSync(dir, { recursive: true, force: true });
	}
});

describe("Slice 3 — Expiración y recuperación EP-01 (TC-SEAT-004..008, 021, 022)", () => {
	it("TC-SEAT-004: mantiene asientos bloqueados en t0 + 299s y rechaza a sesión B con 409", () => {
		const { db, clock, holdService } = createTestEnv();
		try {
			const holdA = holdService.createHold({
				sessionId: "sess-A",
				showtimeId: "sh-001",
				seatCodes: ["F7", "F8"],
			});
			expect(holdA.hold.status).toBe("RETENIDA");

			clock.advanceBy(299_000);
			try {
				holdService.createHold({
					sessionId: "sess-B",
					showtimeId: "sh-001",
					seatCodes: ["F7"],
				});
				expect.unreachable("Debió fallar con SEAT_UNAVAILABLE");
			} catch (err) {
				expect(err).toBeInstanceOf(DomainError);
				expect((err as DomainError).code).toBe("SEAT_UNAVAILABLE");
				expect((err as DomainError).httpStatus).toBe(409);
				expect((err as DomainError).details).toEqual({ conflictingSeats: ["F7"] });
			}
		} finally {
			db.close();
		}
	});

	it("TC-SEAT-005: en t0 + 300s exactos expira perezosamente el hold de A y permite a B retener F7 y F8", () => {
		const { db, clock, holdService, showtimeService } = createTestEnv();
		try {
			const holdA = holdService.createHold({
				sessionId: "sess-A",
				showtimeId: "sh-001",
				seatCodes: ["F7", "F8"],
			});

			clock.advanceBy(300_000);
			const roomForB = showtimeService.getShowtimeRoom("sh-001", "sess-B");
			const f7 = roomForB.seats.find((s) => s.code === "F7");
			const f8 = roomForB.seats.find((s) => s.code === "F8");
			expect(f7?.state).toBe("DISPONIBLE");
			expect(f8?.state).toBe("DISPONIBLE");

			const bookingA = db
				.prepare("SELECT status FROM bookings WHERE id = ?")
				.get(holdA.hold.holdId) as { status: string };
			expect(bookingA.status).toBe("EXPIRADA");

			const holdB = holdService.createHold({
				sessionId: "sess-B",
				showtimeId: "sh-001",
				seatCodes: ["F7", "F8"],
			});
			expect(holdB.hold.status).toBe("RETENIDA");
			expect(holdB.hold.seats.map((s) => s.code)).toEqual(["F7", "F8"]);
		} finally {
			db.close();
		}
	});

	it("TC-SEAT-006: recupera retención activa en t0 + 120s sin reiniciar expiresAtMs", () => {
		const t0 = Date.parse("2026-12-01T15:00:00.000Z");
		const { db, clock, holdService, showtimeService } = createTestEnv(t0);
		try {
			const holdA = holdService.createHold({
				sessionId: "sess-A",
				showtimeId: "sh-001",
				seatCodes: ["F7", "F8"],
			});
			expect(holdA.hold.expiresAtMs).toBe(t0 + 300_000);

			clock.advanceBy(120_000);
			const roomA = showtimeService.getShowtimeRoom("sh-001", "sess-A");
			expect(roomA.activeHold?.holdId).toBe(holdA.hold.holdId);
			expect(roomA.activeHold?.seatCodes).toEqual(["F7", "F8"]);
			expect(roomA.activeHold?.expiresAtMs).toBe(t0 + 300_000);
		} finally {
			db.close();
		}
	});

	it("TC-SEAT-007: en t0 + 301s devuelve 410 HOLD_EXPIRED al consultar o modificar y permite nueva retención", () => {
		const { db, clock, holdService } = createTestEnv();
		try {
			const holdA = holdService.createHold({
				sessionId: "sess-A",
				showtimeId: "sh-001",
				seatCodes: ["F7", "F8"],
			});

			clock.advanceBy(301_000);

			for (const action of [
				() => holdService.getHold(holdA.hold.holdId, "sess-A"),
				() =>
					holdService.updateHoldSeats({
						holdId: holdA.hold.holdId,
						sessionId: "sess-A",
						seatCodes: ["F7"],
					}),
			]) {
				try {
					action();
					expect.unreachable("Debió lanzar HOLD_EXPIRED");
				} catch (err) {
					expect(err).toBeInstanceOf(DomainError);
					expect((err as DomainError).code).toBe("HOLD_EXPIRED");
					expect((err as DomainError).httpStatus).toBe(410);
				}
			}

			const recreated = holdService.createHold({
				sessionId: "sess-A",
				showtimeId: "sh-001",
				seatCodes: ["F7", "F8"],
			});
			expect(recreated.hold.status).toBe("RETENIDA");
		} finally {
			db.close();
		}
	});

	it("TC-SEAT-008: cancelar explícitamente o crear hold en otra función libera asientos inmediatamente", () => {
		const { db, holdService } = createTestEnv();
		try {
			const hold1 = holdService.createHold({
				sessionId: "sess-A",
				showtimeId: "sh-001",
				seatCodes: ["F7", "F8"],
			});
			const cancelled = holdService.cancelHold(hold1.hold.holdId, "sess-A");
			expect(cancelled).toEqual({
				holdId: hold1.hold.holdId,
				status: "CANCELADA",
				releasedSeatCodes: ["F7", "F8"],
			});

			// B puede retenerlos de inmediato
			const holdB1 = holdService.createHold({
				sessionId: "sess-B",
				showtimeId: "sh-001",
				seatCodes: ["F7", "F8"],
			});
			expect(holdB1.hold.status).toBe("RETENIDA");

			// Caso 2: B crea un nuevo hold en sh-002 -> libera F7 y F8 en sh-001 automáticamente
			const holdB2 = holdService.createHold({
				sessionId: "sess-B",
				showtimeId: "sh-002",
				seatCodes: ["F7"],
			});
			expect(holdB2.hold.showtimeId).toBe("sh-002");

			const holdA2 = holdService.createHold({
				sessionId: "sess-A",
				showtimeId: "sh-001",
				seatCodes: ["F7", "F8"],
			});
			expect(holdA2.hold.status).toBe("RETENIDA");
		} finally {
			db.close();
		}
	});

	it("TC-SEAT-021: recorta expiresAt a starts_at cuando faltan 120s e impide confirmar al alcanzar starts_at", () => {
		const t0 = Date.parse("2026-12-01T15:00:00.000Z");
		const { db, clock, holdService, bookingService } = createTestEnv(t0);
		try {
			db.prepare(
				`INSERT INTO showtimes (id, movie_id, auditorium_id, starts_at_ms, format, base_price_cents, format_surcharge_cents, status)
				 VALUES ('sh-soon', 'mov-001', 'aud-1', ?, '2D', 800, 0, 'DISPONIBLE')`,
			).run(t0 + 120_000);

			const hold = holdService.createHold({
				sessionId: "sess-A",
				showtimeId: "sh-soon",
				seatCodes: ["F7"],
			});
			expect(hold.hold.expiresAtMs).toBe(t0 + 120_000);

			bookingService.selectPaymentMethod({
				holdId: hold.hold.holdId,
				sessionId: "sess-A",
				paymentMethod: "DIGITAL",
			});

			clock.advanceBy(120_000);
			try {
				bookingService.confirmBooking({
					holdId: hold.hold.holdId,
					sessionId: "sess-A",
					idempotencyKey: "k-soon-1",
					simulatedOutcome: "APPROVE",
				});
				expect.unreachable("No debe confirmar tras starts_at");
			} catch (err) {
				expect(err).toBeInstanceOf(DomainError);
				expect(["HOLD_EXPIRED", "SHOWTIME_UNAVAILABLE"]).toContain((err as DomainError).code);
			}

			const occupied = db
				.prepare("SELECT COUNT(*) AS c FROM booking_seats WHERE showtime_id = 'sh-soon'")
				.get() as { c: number };
			expect(occupied.c).toBe(0);
		} finally {
			db.close();
		}
	});

	it("TC-SEAT-022: distingue HOLD_CANCELLED de HOLD_EXPIRED cuando un hold fue reemplazado", () => {
		const { db, holdService, bookingService } = createTestEnv();
		try {
			const hold1 = holdService.createHold({
				sessionId: "sess-A",
				showtimeId: "sh-001",
				seatCodes: ["F7"],
			});
			holdService.createHold({
				sessionId: "sess-A",
				showtimeId: "sh-002",
				seatCodes: ["F7"],
			});

			for (const op of [
				() => holdService.getHold(hold1.hold.holdId, "sess-A"),
				() =>
					holdService.updateHoldSeats({
						holdId: hold1.hold.holdId,
						sessionId: "sess-A",
						seatCodes: ["F8"],
					}),
				() =>
					bookingService.confirmBooking({
						holdId: hold1.hold.holdId,
						sessionId: "sess-A",
						idempotencyKey: "k-cancelled-1",
						simulatedOutcome: "APPROVE",
					}),
			]) {
				try {
					op();
					expect.unreachable("Debió responder HOLD_CANCELLED");
				} catch (err) {
					expect(err).toBeInstanceOf(DomainError);
					expect((err as DomainError).code).toBe("HOLD_CANCELLED");
					expect((err as DomainError).httpStatus).toBe(410);
				}
			}
		} finally {
			db.close();
		}
	});
});
