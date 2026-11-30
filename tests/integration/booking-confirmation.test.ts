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

function createTempDbPath(prefix: string): string {
	const dir = mkdtempSync(join(tmpdir(), prefix));
	tempDirs.push(dir);
	return join(dir, "booking.sqlite");
}

afterEach(() => {
	while (tempDirs.length > 0) {
		const dir = tempDirs.pop();
		if (dir) rmSync(dir, { recursive: true, force: true });
	}
});

describe("Slice 3 — Confirmación atómica de reservas, pago simulado e idempotencia (TC-BOOK-004..009, 021)", () => {
	it("TC-BOOK-004: confirma DIGITAL APPROVE congelando precios y ocupando asientos permanentemente", () => {
		const t0 = Date.parse("2026-12-01T15:00:00.000Z");
		const config = getServerConfig({ CINEMASEAT_DATABASE_PATH: createTempDbPath("bk-004-") });
		const db = openDatabase(config);
		try {
			ensureDatabaseSchema(db);
			seedDatabase(db, { movieCount: 10, nowMs: t0 });
			const clock = createManualClock(t0);
			const holdService = new HoldService(new SqliteHoldRepository(db), clock);
			const bookingService = new BookingService(new SqliteBookingRepository(db), clock);
			const showtimeService = new ShowtimeService(new SqliteShowtimeRepository(db), clock);

			const hold = holdService.createHold({
				sessionId: "sess-A",
				showtimeId: "sh-001",
				seatCodes: ["F7", "F8"],
			});
			bookingService.selectPaymentMethod({
				holdId: hold.hold.holdId,
				sessionId: "sess-A",
				paymentMethod: "DIGITAL",
			});

			const receipt = bookingService.confirmBooking({
				holdId: hold.hold.holdId,
				sessionId: "sess-A",
				idempotencyKey: "k-001",
				simulatedOutcome: "APPROVE",
			});

			expect(receipt.booking.status).toBe("CONFIRMADA");
			expect(receipt.booking.confirmationCode).toMatch(/^CS-[A-Z2-9]{8}$/);
			expect(receipt.booking.seats.map((s) => s.code)).toEqual(["F7", "F8"]);
			expect(receipt.booking.totalCents).toBe(hold.hold.totalCents);

			const holdsCount = db
				.prepare("SELECT COUNT(*) AS c FROM seat_holds WHERE booking_id = ?")
				.get(hold.hold.holdId) as { c: number };
			expect(holdsCount.c).toBe(0);

			const room = showtimeService.getShowtimeRoom("sh-001", "sess-B");
			expect(room.seats.find((s) => s.code === "F7")?.state).toBe("OCUPADO");
			expect(room.seats.find((s) => s.code === "F8")?.state).toBe("OCUPADO");
		} finally {
			db.close();
		}
	});

	it("TC-BOOK-005: confirma EN_CAJA ISSUE_BOX_OFFICE ocupando definitivamente los asientos (DP-05)", () => {
		const t0 = Date.parse("2026-12-01T15:00:00.000Z");
		const config = getServerConfig({ CINEMASEAT_DATABASE_PATH: createTempDbPath("bk-005-") });
		const db = openDatabase(config);
		try {
			ensureDatabaseSchema(db);
			seedDatabase(db, { movieCount: 10, nowMs: t0 });
			const clock = createManualClock(t0);
			const holdService = new HoldService(new SqliteHoldRepository(db), clock);
			const bookingService = new BookingService(new SqliteBookingRepository(db), clock);

			const hold = holdService.createHold({
				sessionId: "sess-A",
				showtimeId: "sh-001",
				seatCodes: ["F7"],
			});
			bookingService.selectPaymentMethod({
				holdId: hold.hold.holdId,
				sessionId: "sess-A",
				paymentMethod: "EN_CAJA",
			});

			const receipt = bookingService.confirmBooking({
				holdId: hold.hold.holdId,
				sessionId: "sess-A",
				idempotencyKey: "k-002",
				simulatedOutcome: "ISSUE_BOX_OFFICE",
			});

			expect(receipt.booking.status).toBe("CONFIRMADA_EN_CAJA");
			expect(receipt.booking.confirmationCode).toMatch(/^CS-[A-Z2-9]{8}$/);

			const confirmedRows = db
				.prepare("SELECT COUNT(*) AS c FROM booking_seats WHERE booking_id = ?")
				.get(hold.hold.holdId) as { c: number };
			expect(confirmedRows.c).toBe(1);
		} finally {
			db.close();
		}
	});

	it("TC-BOOK-006: DECLINE y ERROR mantienen hold activo permitiendo reintento exitoso con APPROVE", () => {
		const t0 = Date.parse("2026-12-01T15:00:00.000Z");
		const config = getServerConfig({ CINEMASEAT_DATABASE_PATH: createTempDbPath("bk-006-") });
		const db = openDatabase(config);
		try {
			ensureDatabaseSchema(db);
			seedDatabase(db, { movieCount: 10, nowMs: t0 });
			const clock = createManualClock(t0);
			const holdService = new HoldService(new SqliteHoldRepository(db), clock);
			const bookingService = new BookingService(new SqliteBookingRepository(db), clock);

			const hold = holdService.createHold({
				sessionId: "sess-A",
				showtimeId: "sh-001",
				seatCodes: ["F7", "F8"],
			});
			bookingService.selectPaymentMethod({
				holdId: hold.hold.holdId,
				sessionId: "sess-A",
				paymentMethod: "DIGITAL",
			});

			clock.advanceBy(60_000);
			try {
				bookingService.confirmBooking({
					holdId: hold.hold.holdId,
					sessionId: "sess-A",
					idempotencyKey: "k-decline",
					simulatedOutcome: "DECLINE",
				});
				expect.unreachable("Debió fallar con PAYMENT_DECLINED");
			} catch (err) {
				expect(err).toBeInstanceOf(DomainError);
				expect((err as DomainError).code).toBe("PAYMENT_DECLINED");
				expect((err as DomainError).httpStatus).toBe(422);
			}

			try {
				bookingService.confirmBooking({
					holdId: hold.hold.holdId,
					sessionId: "sess-A",
					idempotencyKey: "k-error",
					simulatedOutcome: "ERROR",
				});
				expect.unreachable("Debió fallar con PAYMENT_SIMULATION_ERROR");
			} catch (err) {
				expect(err).toBeInstanceOf(DomainError);
				expect((err as DomainError).code).toBe("PAYMENT_SIMULATION_ERROR");
				expect((err as DomainError).httpStatus).toBe(502);
			}

			expect(holdService.getHold(hold.hold.holdId, "sess-A").hold.status).toBe("RETENIDA");
			const occupiedBeforeRetry = db
				.prepare("SELECT COUNT(*) AS c FROM booking_seats WHERE booking_id = ?")
				.get(hold.hold.holdId) as { c: number };
			expect(occupiedBeforeRetry.c).toBe(0);

			clock.advanceBy(30_000);
			const approved = bookingService.confirmBooking({
				holdId: hold.hold.holdId,
				sessionId: "sess-A",
				idempotencyKey: "k-approve",
				simulatedOutcome: "APPROVE",
			});
			expect(approved.booking.status).toBe("CONFIRMADA");
			expect(approved.booking.seats.map((s) => s.code)).toEqual(["F7", "F8"]);
		} finally {
			db.close();
		}
	});

	it("TC-BOOK-007: confirmar en borde exacto t0 + 300s responde 410 HOLD_EXPIRED sin ocupar asientos", () => {
		const t0 = Date.parse("2026-12-01T15:00:00.000Z");
		const config = getServerConfig({ CINEMASEAT_DATABASE_PATH: createTempDbPath("bk-007-") });
		const db = openDatabase(config);
		try {
			ensureDatabaseSchema(db);
			seedDatabase(db, { movieCount: 10, nowMs: t0 });
			const clock = createManualClock(t0);
			const holdService = new HoldService(new SqliteHoldRepository(db), clock);
			const bookingService = new BookingService(new SqliteBookingRepository(db), clock);

			const hold = holdService.createHold({
				sessionId: "sess-A",
				showtimeId: "sh-001",
				seatCodes: ["F7", "F8"],
			});
			bookingService.selectPaymentMethod({
				holdId: hold.hold.holdId,
				sessionId: "sess-A",
				paymentMethod: "DIGITAL",
			});

			clock.advanceBy(300_000);
			try {
				bookingService.confirmBooking({
					holdId: hold.hold.holdId,
					sessionId: "sess-A",
					idempotencyKey: "k-expired",
					simulatedOutcome: "APPROVE",
				});
				expect.unreachable("Debió fallar con HOLD_EXPIRED");
			} catch (err) {
				expect(err).toBeInstanceOf(DomainError);
				expect((err as DomainError).code).toBe("HOLD_EXPIRED");
				expect((err as DomainError).httpStatus).toBe(410);
			}

			const statusRow = db
				.prepare("SELECT status FROM bookings WHERE id = ?")
				.get(hold.hold.holdId) as { status: string };
			expect(statusRow.status).toBe("EXPIRADA");
			const seatRows = db
				.prepare("SELECT COUNT(*) AS c FROM booking_seats WHERE booking_id = ?")
				.get(hold.hold.holdId) as { c: number };
			expect(seatRows.c).toBe(0);
		} finally {
			db.close();
		}
	});

	it("TC-BOOK-008: 5 confirmaciones concurrentes con igual Idempotency-Key devuelven idéntico comprobante y 1 reserva", async () => {
		const t0 = Date.parse("2026-12-01T15:00:00.000Z");
		const dbPath = createTempDbPath("bk-008-");
		const config = getServerConfig({ CINEMASEAT_DATABASE_PATH: dbPath });
		const setupDb = openDatabase(config);
		ensureDatabaseSchema(setupDb);
		seedDatabase(setupDb, { movieCount: 10, nowMs: t0 });
		const clock = createManualClock(t0);
		const hold = new HoldService(new SqliteHoldRepository(setupDb), clock).createHold({
			sessionId: "sess-A",
			showtimeId: "sh-001",
			seatCodes: ["F7"],
		});
		new BookingService(new SqliteBookingRepository(setupDb), clock).selectPaymentMethod({
			holdId: hold.hold.holdId,
			sessionId: "sess-A",
			paymentMethod: "DIGITAL",
		});
		setupDb.close();

		const responses = await Promise.all(
			Array.from({ length: 5 }, () =>
				Promise.resolve().then(() => {
					const conn = openDatabase(config);
					try {
						return new BookingService(new SqliteBookingRepository(conn), clock).confirmBooking({
							holdId: hold.hold.holdId,
							sessionId: "sess-A",
							idempotencyKey: "k-same",
							simulatedOutcome: "APPROVE",
						});
					} finally {
						conn.close();
					}
				}),
			),
		);

		const codes = new Set(responses.map((r) => r.booking.confirmationCode));
		expect(codes.size).toBe(1);

		const auditDb = openDatabase(config);
		const countRow = auditDb
			.prepare("SELECT COUNT(*) AS c FROM booking_seats WHERE booking_id = ?")
			.get(hold.hold.holdId) as { c: number };
		expect(countRow.c).toBe(1);
		auditDb.close();
	});

	it("TC-BOOK-009: fallo inyectado antes de COMMIT ejecuta ROLLBACK total sin ocupación parcial", () => {
		const t0 = Date.parse("2026-12-01T15:00:00.000Z");
		const config = getServerConfig({ CINEMASEAT_DATABASE_PATH: createTempDbPath("bk-009-") });
		const db = openDatabase(config);
		try {
			ensureDatabaseSchema(db);
			seedDatabase(db, { movieCount: 10, nowMs: t0 });
			const clock = createManualClock(t0);
			const holdService = new HoldService(new SqliteHoldRepository(db), clock);
			const repo = new SqliteBookingRepository(db);
			const bookingService = new BookingService(repo, clock);

			const hold = holdService.createHold({
				sessionId: "sess-A",
				showtimeId: "sh-001",
				seatCodes: ["F7", "F8"],
			});
			bookingService.selectPaymentMethod({
				holdId: hold.hold.holdId,
				sessionId: "sess-A",
				paymentMethod: "DIGITAL",
			});

			expect(() =>
				bookingService.confirmBooking({
					holdId: hold.hold.holdId,
					sessionId: "sess-A",
					idempotencyKey: "k-fail-tx",
					simulatedOutcome: "APPROVE",
					beforeCommitHook: () => {
						throw new Error("Simulated mid-transaction disk failure");
					},
				}),
			).toThrow(/Simulated mid-transaction/);

			const bookingRow = db
				.prepare("SELECT status, confirmation_code FROM bookings WHERE id = ?")
				.get(hold.hold.holdId) as { status: string; confirmation_code: string | null };
			expect(bookingRow.status).toBe("RETENIDA");
			expect(bookingRow.confirmation_code).toBeNull();

			const bookingSeatsCount = db
				.prepare("SELECT COUNT(*) AS c FROM booking_seats WHERE booking_id = ?")
				.get(hold.hold.holdId) as { c: number };
			expect(bookingSeatsCount.c).toBe(0);
		} finally {
			db.close();
		}
	});

	it("TC-BOOK-021: rechaza con 409 IDEMPOTENCY_KEY_CONFLICT al reutilizar clave en otra reserva o con otro resultado", () => {
		const t0 = Date.parse("2026-12-01T15:00:00.000Z");
		const config = getServerConfig({ CINEMASEAT_DATABASE_PATH: createTempDbPath("bk-021-") });
		const db = openDatabase(config);
		try {
			ensureDatabaseSchema(db);
			seedDatabase(db, { movieCount: 10, nowMs: t0 });
			const clock = createManualClock(t0);
			const holdService = new HoldService(new SqliteHoldRepository(db), clock);
			const bookingService = new BookingService(new SqliteBookingRepository(db), clock);

			const hold1 = holdService.createHold({
				sessionId: "sess-A",
				showtimeId: "sh-001",
				seatCodes: ["F7"],
			});
			bookingService.selectPaymentMethod({
				holdId: hold1.hold.holdId,
				sessionId: "sess-A",
				paymentMethod: "DIGITAL",
			});
			bookingService.confirmBooking({
				holdId: hold1.hold.holdId,
				sessionId: "sess-A",
				idempotencyKey: "k-used",
				simulatedOutcome: "APPROVE",
			});

			// Caso 2: mismo hold con distinto outcome -> 409 IDEMPOTENCY_KEY_CONFLICT
			try {
				bookingService.confirmBooking({
					holdId: hold1.hold.holdId,
					sessionId: "sess-A",
					idempotencyKey: "k-used",
					simulatedOutcome: "DECLINE",
				});
				expect.unreachable("Debió fallar con IDEMPOTENCY_KEY_CONFLICT");
			} catch (err) {
				expect(err).toBeInstanceOf(DomainError);
				expect((err as DomainError).code).toBe("IDEMPOTENCY_KEY_CONFLICT");
				expect((err as DomainError).httpStatus).toBe(409);
			}

			// Caso 1: otra reserva hold-2 reutilizando k-used -> 409 IDEMPOTENCY_KEY_CONFLICT
			const hold2 = holdService.createHold({
				sessionId: "sess-A",
				showtimeId: "sh-001",
				seatCodes: ["F8"],
			});
			bookingService.selectPaymentMethod({
				holdId: hold2.hold.holdId,
				sessionId: "sess-A",
				paymentMethod: "DIGITAL",
			});
			try {
				bookingService.confirmBooking({
					holdId: hold2.hold.holdId,
					sessionId: "sess-A",
					idempotencyKey: "k-used",
					simulatedOutcome: "APPROVE",
				});
				expect.unreachable("Debió fallar con IDEMPOTENCY_KEY_CONFLICT");
			} catch (err) {
				expect(err).toBeInstanceOf(DomainError);
				expect((err as DomainError).code).toBe("IDEMPOTENCY_KEY_CONFLICT");
				expect((err as DomainError).httpStatus).toBe(409);
			}

			expect(holdService.getHold(hold2.hold.holdId, "sess-A").hold.status).toBe("RETENIDA");
		} finally {
			db.close();
		}
	});
});
