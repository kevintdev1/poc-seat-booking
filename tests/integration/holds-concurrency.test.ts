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
import { createManualClock } from "@/shared/clock/server-clock";
import { getServerConfig } from "@/shared/config/env";
import { DomainError } from "@/shared/errors/domain-error";
import { hashSessionId } from "@/shared/logger/structured-logger";

const tempDirs: string[] = [];

function createTempDbPath(prefix: string): string {
	const dir = mkdtempSync(join(tmpdir(), prefix));
	tempDirs.push(dir);
	return join(dir, "concurrency.sqlite");
}

afterEach(() => {
	while (tempDirs.length > 0) {
		const dir = tempDirs.pop();
		if (dir) rmSync(dir, { recursive: true, force: true });
	}
});

describe("Slice 3 — Exclusividad, Concurrencia EP-02 y Auditoría (TC-SEAT-009..012, 014, 015)", () => {
	it("TC-SEAT-009: 10 corridas de 20 sesiones sobre F7 conceden exactamente 1 éxito y 19 conflictos 409", async () => {
		const t0 = Date.parse("2026-12-01T15:00:00.000Z");

		for (let run = 0; run < 10; run++) {
			const dbPath = createTempDbPath(`cinemaseat-ep02-r${run}-`);
			const config = getServerConfig({ CINEMASEAT_DATABASE_PATH: dbPath });
			const setupDb = openDatabase(config);
			ensureDatabaseSchema(setupDb);
			seedDatabase(setupDb, { movieCount: 10, nowMs: t0 });
			setupDb.close();

			const clock = createManualClock(t0);
			const results = await Promise.all(
				Array.from({ length: 20 }, (_, i) =>
					Promise.resolve().then(() => {
						const conn = openDatabase(config);
						try {
							const service = new HoldService(new SqliteHoldRepository(conn), clock);
							service.createHold({
								sessionId: `sess-concurrent-${i}`,
								showtimeId: "sh-001",
								seatCodes: ["F7"],
							});
							return { ok: true as const };
						} catch (err) {
							if (err instanceof DomainError) {
								return {
									ok: false as const,
									code: err.code,
									status: err.httpStatus,
									details: err.details,
								};
							}
							throw err;
						} finally {
							conn.close();
						}
					}),
				),
			);

			const successes = results.filter((r) => r.ok);
			const conflicts = results.filter((r) => !r.ok);
			expect(successes).toHaveLength(1);
			expect(conflicts).toHaveLength(19);
			for (const c of conflicts) {
				if (!c.ok) {
					expect(c.status).toBe(409);
					expect(c.code).toBe("SEAT_UNAVAILABLE");
					expect(c.details).toEqual({ conflictingSeats: ["F7"] });
				}
			}

			const auditDb = openDatabase(config);
			const holdRows = auditDb
				.prepare(
					`SELECT COUNT(*) AS c
					 FROM seat_holds sh
					 INNER JOIN seats s ON s.id = sh.seat_id
					 WHERE sh.showtime_id = 'sh-001' AND s.code = 'F7'`,
				)
				.get() as { c: number };
			expect(holdRows.c).toBe(1);
			auditDb.close();
		}
	});

	it("TC-SEAT-010: contención cruzada [F7, F8] vs [F8, F9] produce 0 bloqueos parciales (10 corridas)", async () => {
		const t0 = Date.parse("2026-12-01T15:00:00.000Z");

		for (let run = 0; run < 10; run++) {
			const dbPath = createTempDbPath(`cinemaseat-cross-${run}-`);
			const config = getServerConfig({ CINEMASEAT_DATABASE_PATH: dbPath });
			const setupDb = openDatabase(config);
			ensureDatabaseSchema(setupDb);
			seedDatabase(setupDb, { movieCount: 10, nowMs: t0 });
			setupDb.close();

			const clock = createManualClock(t0);
			const [resA, resB] = await Promise.all([
				Promise.resolve().then(() => {
					const conn = openDatabase(config);
					try {
						const service = new HoldService(new SqliteHoldRepository(conn), clock);
						return {
							ok: true as const,
							hold: service.createHold({
								sessionId: "sess-A",
								showtimeId: "sh-001",
								seatCodes: ["F7", "F8"],
							}).hold,
						};
					} catch (err) {
						return { ok: false as const, err };
					} finally {
						conn.close();
					}
				}),
				Promise.resolve().then(() => {
					const conn = openDatabase(config);
					try {
						const service = new HoldService(new SqliteHoldRepository(conn), clock);
						return {
							ok: true as const,
							hold: service.createHold({
								sessionId: "sess-B",
								showtimeId: "sh-001",
								seatCodes: ["F8", "F9"],
							}).hold,
						};
					} catch (err) {
						return { ok: false as const, err };
					} finally {
						conn.close();
					}
				}),
			]);

			expect(resA.ok !== resB.ok).toBe(true);
			const loser = resA.ok ? resB : resA;
			if (!loser.ok) {
				expect(loser.err).toBeInstanceOf(DomainError);
				expect((loser.err as DomainError).code).toBe("SEAT_UNAVAILABLE");
				expect((loser.err as DomainError).details).toEqual({ conflictingSeats: ["F8"] });
			}

			const auditDb = openDatabase(config);
			const heldCodes = (
				auditDb
					.prepare(
						`SELECT s.code
						 FROM seat_holds sh
						 INNER JOIN seats s ON s.id = sh.seat_id
						 WHERE sh.showtime_id = 'sh-001'
						 ORDER BY s.code ASC`,
					)
					.all() as Array<{ code: string }>
			).map((r) => r.code);
			expect(heldCodes).toHaveLength(2);
			expect(heldCodes.includes("F7") && heldCodes.includes("F9")).toBe(false);
			auditDb.close();
		}
	});

	it("TC-SEAT-011: modificar asientos mantiene expiresAt original y revierte si hay conflicto", () => {
		const t0 = Date.parse("2026-12-01T15:00:00.000Z");
		const dbPath = createTempDbPath("cinemaseat-mod-");
		const config = getServerConfig({ CINEMASEAT_DATABASE_PATH: dbPath });
		const db = openDatabase(config);
		try {
			ensureDatabaseSchema(db);
			seedDatabase(db, { movieCount: 10, nowMs: t0 });
			const clock = createManualClock(t0);
			const service = new HoldService(new SqliteHoldRepository(db), clock);

			const holdA = service.createHold({
				sessionId: "sess-A",
				showtimeId: "sh-001",
				seatCodes: ["F7", "F8"],
			});
			// Otra sesión ocupa F10
			service.createHold({
				sessionId: "sess-B",
				showtimeId: "sh-001",
				seatCodes: ["F10"],
			});

			// Caso 1: modificar a [F7, F9] en t0 + 60s -> mantiene expiresAt original y libera F8
			clock.advanceBy(60_000);
			const updated = service.updateHoldSeats({
				holdId: holdA.hold.holdId,
				sessionId: "sess-A",
				seatCodes: ["F7", "F9"],
			});
			expect(updated.hold.seats.map((s) => s.code)).toEqual(["F7", "F9"]);
			expect(updated.hold.expiresAtMs).toBe(t0 + 300_000);

			// Caso 2: intentar incluir F10 -> 409 y conserva [F7, F9] intacto
			try {
				service.updateHoldSeats({
					holdId: holdA.hold.holdId,
					sessionId: "sess-A",
					seatCodes: ["F7", "F10"],
				});
				expect.unreachable("Debió fallar por conflicto en F10");
			} catch (err) {
				expect(err).toBeInstanceOf(DomainError);
				expect((err as DomainError).code).toBe("SEAT_UNAVAILABLE");
				expect((err as DomainError).details).toEqual({ conflictingSeats: ["F10"] });
			}

			const afterConflict = service.getHold(holdA.hold.holdId, "sess-A");
			expect(afterConflict.hold.seats.map((s) => s.code)).toEqual(["F7", "F9"]);
		} finally {
			db.close();
		}
	});

	it("TC-SEAT-012: rechaza con 403 HOLD_FORBIDDEN todas las operaciones de otra sesión sobre hold-A", () => {
		const t0 = Date.parse("2026-12-01T15:00:00.000Z");
		const dbPath = createTempDbPath("cinemaseat-forbid-");
		const config = getServerConfig({ CINEMASEAT_DATABASE_PATH: dbPath });
		const db = openDatabase(config);
		try {
			ensureDatabaseSchema(db);
			seedDatabase(db, { movieCount: 10, nowMs: t0 });
			const clock = createManualClock(t0);
			const holdService = new HoldService(new SqliteHoldRepository(db), clock);
			const bookingService = new BookingService(new SqliteBookingRepository(db), clock);

			const holdA = holdService.createHold({
				sessionId: "sess-A",
				showtimeId: "sh-001",
				seatCodes: ["F7"],
			});

			const unauthorizedOps = [
				() => holdService.getHold(holdA.hold.holdId, "sess-B"),
				() =>
					holdService.updateHoldSeats({
						holdId: holdA.hold.holdId,
						sessionId: "sess-B",
						seatCodes: ["F8"],
					}),
				() =>
					bookingService.selectPaymentMethod({
						holdId: holdA.hold.holdId,
						sessionId: "sess-B",
						paymentMethod: "DIGITAL",
					}),
				() => holdService.cancelHold(holdA.hold.holdId, "sess-B"),
				() =>
					bookingService.confirmBooking({
						holdId: holdA.hold.holdId,
						sessionId: "sess-B",
						idempotencyKey: "k-forbid",
						simulatedOutcome: "APPROVE",
					}),
			];

			for (const op of unauthorizedOps) {
				try {
					op();
					expect.unreachable("Debió lanzar HOLD_FORBIDDEN");
				} catch (err) {
					expect(err).toBeInstanceOf(DomainError);
					expect((err as DomainError).code).toBe("HOLD_FORBIDDEN");
					expect((err as DomainError).httpStatus).toBe(403);
				}
			}

			expect(holdService.getHold(holdA.hold.holdId, "sess-A").hold.status).toBe("RETENIDA");
		} finally {
			db.close();
		}
	});

	it("TC-SEAT-014 y TC-SEAT-015: bloquea funciones pasadas/canceladas y emite logs JSON estructurados sin cookie cruda", () => {
		const t0 = Date.parse("2026-12-01T15:00:00.000Z");
		const dbPath = createTempDbPath("cinemaseat-logs-");
		const config = getServerConfig({ CINEMASEAT_DATABASE_PATH: dbPath });
		const db = openDatabase(config);
		try {
			ensureDatabaseSchema(db);
			seedDatabase(db, { movieCount: 10, nowMs: t0 });
			db.prepare(
				`INSERT INTO showtimes (id, movie_id, auditorium_id, starts_at_ms, format, base_price_cents, format_surcharge_cents, status)
				 VALUES ('sh-past', 'mov-001', 'aud-1', ?, '2D', 800, 0, 'DISPONIBLE'),
				        ('sh-cancel', 'mov-001', 'aud-1', ?, '2D', 800, 0, 'CANCELADA')`,
			).run(t0 - 1000, t0 + 3_600_000);

			const clock = createManualClock(t0);
			const logs: string[] = [];
			const holdService = new HoldService(
				new SqliteHoldRepository(db, (line) => logs.push(line)),
				clock,
			);

			for (const badShowtime of ["sh-past", "sh-cancel"]) {
				try {
					holdService.createHold({
						sessionId: "raw-secret-cookie-token-A",
						showtimeId: badShowtime,
						seatCodes: ["F7"],
					});
					expect.unreachable("Debió rechazar SHOWTIME_UNAVAILABLE");
				} catch (err) {
					expect(err).toBeInstanceOf(DomainError);
					expect((err as DomainError).code).toBe("SHOWTIME_UNAVAILABLE");
					expect((err as DomainError).httpStatus).toBe(409);
				}
			}

			const rawTokenA = "raw-secret-cookie-token-A";
			const rawTokenB = "raw-secret-cookie-token-B";
			const hold = holdService.createHold({
				sessionId: rawTokenA,
				showtimeId: "sh-001",
				seatCodes: ["F7"],
			});
			try {
				holdService.createHold({
					sessionId: rawTokenB,
					showtimeId: "sh-001",
					seatCodes: ["F7"],
				});
			} catch {
				// Conflicto esperado
			}
			holdService.updateHoldSeats({
				holdId: hold.hold.holdId,
				sessionId: rawTokenA,
				seatCodes: ["F7", "F8"],
			});
			holdService.cancelHold(hold.hold.holdId, rawTokenA);

			const holdToExpire = holdService.createHold({
				sessionId: rawTokenA,
				showtimeId: "sh-001",
				seatCodes: ["F7"],
			});
			clock.advanceBy(300_000);
			try {
				holdService.getHold(holdToExpire.hold.holdId, rawTokenA);
			} catch {
				// Expiración esperada
			}

			const parsedEvents = logs.map((line) => {
				expect(line).not.toContain(rawTokenA);
				expect(line).not.toContain(rawTokenB);
				return JSON.parse(line) as Record<string, unknown>;
			});

			const eventNames = parsedEvents.map((e) => e.event);
			expect(eventNames).toContain("HOLD_CREATED");
			expect(eventNames).toContain("HOLD_CONFLICT");
			expect(eventNames).toContain("HOLD_MODIFIED");
			expect(eventNames).toContain("HOLD_CANCELLED");
			expect(eventNames).toContain("HOLD_EXPIRED");

			for (const entry of parsedEvents) {
				expect(typeof entry.timestamp).toBe("string");
				expect(typeof entry.showtimeId).toBe("string");
				expect(Array.isArray(entry.seatCodes)).toBe(true);
				expect(typeof entry.httpStatus).toBe("number");
				expect([hashSessionId(rawTokenA), hashSessionId(rawTokenB)]).toContain(entry.sessionHash);
			}
		} finally {
			db.close();
		}
	});
});
