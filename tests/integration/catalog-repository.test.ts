import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { ensureDatabaseSchema } from "@/db/schema";
import { seedDatabase } from "@/db/seed";
import { openDatabase } from "@/db/sqlite";
import { SqliteCatalogRepository } from "@/features/catalog/repositories/sqlite-catalog.repository";
import { CatalogService } from "@/features/catalog/services/catalog.service";
import { SqliteShowtimeRepository } from "@/features/showtimes/repositories/sqlite-showtime.repository";
import { ShowtimeService } from "@/features/showtimes/services/showtime.service";
import { createManualClock } from "@/shared/clock/server-clock";
import { getServerConfig } from "@/shared/config/env";

const tempDirs: string[] = [];

function createTempDb() {
	const dir = mkdtempSync(join(tmpdir(), "cinemaseat-cat-"));
	tempDirs.push(dir);
	const config = getServerConfig({ CINEMASEAT_DATABASE_PATH: join(dir, "test.sqlite") });
	const db = openDatabase(config);
	ensureDatabaseSchema(db);
	return { db, config };
}

afterEach(() => {
	while (tempDirs.length > 0) {
		const dir = tempDirs.pop();
		if (dir) rmSync(dir, { recursive: true, force: true });
	}
});

describe("Slice 2 — Repositorio SQLite, semillas y funciones (TC-CAT-005..009)", () => {
	it("TC-CAT-005: seed determinista genera exactamente 10, 100, 500 y 1000 películas activas con F7 y F8 libres", () => {
		const baseNow = Date.parse("2026-12-01T15:00:00.000Z");
		for (const volume of [10, 100, 500, 1000]) {
			const { db } = createTempDb();
			try {
				seedDatabase(db, { movieCount: volume, nowMs: baseNow });
				const countRow = db
					.prepare("SELECT COUNT(*) AS total FROM movies WHERE status = 'ACTIVA'")
					.get() as { total: number };
				expect(countRow.total).toBe(volume);

				const futureShowtime = db
					.prepare(
						"SELECT id, auditorium_id FROM showtimes WHERE starts_at_ms > ? AND status = 'DISPONIBLE' ORDER BY starts_at_ms ASC LIMIT 1",
					)
					.get(baseNow) as { id: string; auditorium_id: string } | undefined;
				expect(futureShowtime).toBeDefined();
				if (!futureShowtime) continue;

				const seats = db
					.prepare(
						`SELECT s.code
						 FROM seats s
						 WHERE s.auditorium_id = ?
						   AND s.code IN ('F7', 'F8')
						   AND NOT EXISTS (SELECT 1 FROM booking_seats bs WHERE bs.showtime_id = ? AND bs.seat_id = s.id)
						   AND NOT EXISTS (SELECT 1 FROM seat_holds sh WHERE sh.showtime_id = ? AND sh.seat_id = s.id AND sh.expires_at_ms > ?)
						 ORDER BY s.code ASC`,
					)
					.all(
						futureShowtime.auditorium_id,
						futureShowtime.id,
						futureShowtime.id,
						baseNow,
					) as Array<{ code: string }>;
				expect(seats.map((s) => s.code)).toEqual(["F7", "F8"]);
			} finally {
				db.close();
			}
		}
	});

	it("TC-CAT-006: pagina 25 activas excluyendo 3 inactivas sin duplicados ni solapamientos", () => {
		const { db } = createTempDb();
		try {
			const nowMs = Date.parse("2026-12-01T15:00:00.000Z");
			seedDatabase(db, { movieCount: 25, nowMs });
			// Insertar 3 películas inactivas
			const insertInactive = db.prepare(
				`INSERT INTO movies (id, title, title_normalized, synopsis, genres_json, duration_minutes, rating, formats_json, poster_url, status)
				 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'INACTIVA')`,
			);
			for (let i = 1; i <= 3; i++) {
				insertInactive.run(
					`mov-inact-${i}`,
					`Inactiva ${i}`,
					`inactiva ${i}`,
					"Sinopsis",
					JSON.stringify(["Drama"]),
					100,
					"PG-13",
					JSON.stringify(["2D"]),
					null,
				);
			}

			const service = new CatalogService(new SqliteCatalogRepository(db));
			const p1 = service.listMovies({ page: 1, pageSize: 12 });
			const p2 = service.listMovies({ page: 2, pageSize: 12 });
			const p3 = service.listMovies({ page: 3, pageSize: 12 });

			expect(p1.items).toHaveLength(12);
			expect(p2.items).toHaveLength(12);
			expect(p3.items).toHaveLength(1);
			expect(p1.pagination).toEqual({ page: 1, pageSize: 12, totalItems: 25, totalPages: 3 });

			const allIds = [...p1.items, ...p2.items, ...p3.items].map((m) => m.id);
			expect(new Set(allIds).size).toBe(25);
			expect(allIds.some((id) => id.startsWith("mov-inact-"))).toBe(false);
		} finally {
			db.close();
		}
	});

	it("TC-CAT-007: busca sin tildes en español y combina filtros con conjunción AND", () => {
		const { db } = createTempDb();
		try {
			const insert = db.prepare(
				`INSERT INTO movies (id, title, title_normalized, synopsis, genres_json, duration_minutes, rating, formats_json, poster_url, status)
				 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVA')`,
			);
			insert.run(
				"mov-a",
				"Acción en Dune",
				"accion en dune",
				"A",
				JSON.stringify(["Sci-Fi"]),
				130,
				"PG-13",
				JSON.stringify(["IMAX", "2D"]),
				null,
			);
			insert.run(
				"mov-b",
				"Dunkerque",
				"dunkerque",
				"B",
				JSON.stringify(["Bélico"]),
				106,
				"PG-13",
				JSON.stringify(["2D"]),
				null,
			);
			insert.run(
				"mov-c",
				"Dune 2: Córcega",
				"dune 2: corcega",
				"C",
				JSON.stringify(["Sci-Fi"]),
				145,
				"PG-13",
				JSON.stringify(["2D"]),
				null,
			);

			const service = new CatalogService(new SqliteCatalogRepository(db));
			expect(service.listMovies({ q: "accion" }).items.map((m) => m.id)).toEqual(["mov-a"]);
			expect(service.listMovies({ q: "corcega" }).items.map((m) => m.id)).toEqual(["mov-c"]);
			expect(service.listMovies({ q: "dun", genre: "Sci-Fi" }).items.map((m) => m.id)).toEqual([
				"mov-a",
				"mov-c",
			]);
			expect(
				service.listMovies({ q: "dun", genre: "Sci-Fi", format: "IMAX" }).items.map((m) => m.id),
			).toEqual(["mov-a"]);
		} finally {
			db.close();
		}
	});

	it("TC-CAT-008: lista funciones futuras en America/Guayaquil excluyendo pasadas, t0 exacto y canceladas", () => {
		const { db } = createTempDb();
		try {
			const t0 = Date.parse("2026-12-01T15:00:00.000Z"); // 10:00 en Guayaquil
			const clock = createManualClock(t0);

			db.prepare(
				`INSERT INTO movies (id, title, title_normalized, synopsis, genres_json, duration_minutes, rating, formats_json, poster_url, status)
				 VALUES ('mov-1', 'Test Movie', 'test movie', 'Sinopsis', '["Drama"]', 120, 'PG-13', '["2D"]', NULL, 'ACTIVA')`,
			).run();
			db.prepare(
				`INSERT INTO auditoriums (id, name, default_format, rows_count, cols_count)
				 VALUES ('aud-1', 'Sala 1', '2D', 1, 2)`,
			).run();
			db.prepare(
				`INSERT INTO seats (id, auditorium_id, row_label, col_number, code, category, surcharge_cents)
				 VALUES ('s-1', 'aud-1', 'A', 1, 'A1', 'ESTANDAR', 0), ('s-2', 'aud-1', 'A', 2, 'A2', 'ESTANDAR', 0)`,
			).run();

			const insertSh = db.prepare(
				`INSERT INTO showtimes (id, movie_id, auditorium_id, starts_at_ms, format, base_price_cents, format_surcharge_cents, status)
				 VALUES (?, 'mov-1', 'aud-1', ?, '2D', 800, 0, ?)`,
			);
			// Pasada
			insertSh.run("sh-past", t0 - 3_600_000, "DISPONIBLE");
			// Exacto t0 (debe excluirse por starts_at > now)
			insertSh.run("sh-now", t0, "DISPONIBLE");
			// Cancelada futura
			insertSh.run("sh-cancel", t0 + 7_200_000, "CANCELADA");
			// 2026-12-01 23:30 America/Guayaquil -> 2026-12-02T04:30:00Z (agotada futura)
			insertSh.run("sh-day1", Date.parse("2026-12-02T04:30:00.000Z"), "DISPONIBLE");
			// Ocupar los 2 asientos de sh-day1
			db.prepare(
				`INSERT INTO client_sessions (id, created_at_ms, last_seen_at_ms) VALUES ('sess-seed', ?, ?)`,
			).run(t0, t0);
			db.prepare(
				`INSERT INTO bookings (id, session_id, showtime_id, status, payment_method, total_cents, expires_at_ms, confirmation_code, created_at_ms, confirmed_at_ms)
				 VALUES ('bk-full', 'sess-seed', 'sh-day1', 'CONFIRMADA', 'DIGITAL', 1600, ?, 'CS-ABCDEF23', ?, ?)`,
			).run(t0 + 300_000, t0, t0);
			db.prepare(
				`INSERT INTO booking_seats (booking_id, showtime_id, seat_id, seat_code, category, unit_price_cents)
				 VALUES ('bk-full', 'sh-day1', 's-1', 'A1', 'ESTANDAR', 800), ('bk-full', 'sh-day1', 's-2', 'A2', 'ESTANDAR', 800)`,
			).run();
			// 2026-12-02 00:30 America/Guayaquil -> 2026-12-02T05:30:00Z (disponible futura)
			insertSh.run("sh-day2", Date.parse("2026-12-02T05:30:00.000Z"), "DISPONIBLE");

			const service = new ShowtimeService(new SqliteShowtimeRepository(db), clock);
			const allFuture = service.listMovieShowtimes("mov-1");
			expect(allFuture.showtimes.map((s) => s.id)).toEqual(["sh-day1", "sh-day2"]);
			expect(allFuture.showtimes[0]?.status).toBe("AGOTADA");
			expect(allFuture.showtimes[0]?.availableSeats).toBe(0);
			expect(allFuture.showtimes[1]?.status).toBe("DISPONIBLE");
			expect(allFuture.showtimes[1]?.availableSeats).toBe(2);

			const onlyDay1 = service.listMovieShowtimes("mov-1", "2026-12-01");
			expect(onlyDay1.showtimes.map((s) => s.id)).toEqual(["sh-day1"]);
		} finally {
			db.close();
		}
	});

	it("TC-CAT-009: recalcula availableSeats y alterna AGOTADA/DISPONIBLE al retener y liberar último asiento", () => {
		const { db } = createTempDb();
		try {
			const t0 = Date.parse("2026-12-01T15:00:00.000Z");
			const clock = createManualClock(t0);

			db.prepare(
				`INSERT INTO movies (id, title, title_normalized, synopsis, genres_json, duration_minutes, rating, formats_json, poster_url, status)
				 VALUES ('mov-1', 'Last Seat', 'last seat', 'Sinopsis', '["Drama"]', 100, 'PG', '["2D"]', NULL, 'ACTIVA')`,
			).run();
			db.prepare(
				`INSERT INTO auditoriums (id, name, default_format, rows_count, cols_count)
				 VALUES ('aud-1', 'Sala 1', '2D', 1, 1)`,
			).run();
			db.prepare(
				`INSERT INTO seats (id, auditorium_id, row_label, col_number, code, category, surcharge_cents)
				 VALUES ('s-f7', 'aud-1', 'F', 7, 'F7', 'ESTANDAR', 0)`,
			).run();
			db.prepare(
				`INSERT INTO showtimes (id, movie_id, auditorium_id, starts_at_ms, format, base_price_cents, format_surcharge_cents, status)
				 VALUES ('sh-last', 'mov-1', 'aud-1', ?, '2D', 800, 0, 'DISPONIBLE')`,
			).run(t0 + 7_200_000);
			db.prepare(
				`INSERT INTO client_sessions (id, created_at_ms, last_seen_at_ms) VALUES ('sess-a', ?, ?)`,
			).run(t0, t0);

			const service = new ShowtimeService(new SqliteShowtimeRepository(db), clock);
			expect(service.listMovieShowtimes("mov-1").showtimes[0]).toMatchObject({
				availableSeats: 1,
				status: "DISPONIBLE",
			});

			// Retener F7
			db.prepare(
				`INSERT INTO bookings (id, session_id, showtime_id, status, total_cents, expires_at_ms, created_at_ms)
				 VALUES ('hold-1', 'sess-a', 'sh-last', 'RETENIDA', 800, ?, ?)`,
			).run(t0 + 300_000, t0);
			db.prepare(
				`INSERT INTO seat_holds (id, booking_id, showtime_id, seat_id, session_id, expires_at_ms)
				 VALUES ('shold-1', 'hold-1', 'sh-last', 's-f7', 'sess-a', ?)`,
			).run(t0 + 300_000);

			expect(service.listMovieShowtimes("mov-1").showtimes[0]).toMatchObject({
				availableSeats: 0,
				status: "AGOTADA",
			});

			// Expirar por reloj -> debe volver automáticamente a 1 y DISPONIBLE
			clock.advanceBy(300_000);
			expect(service.listMovieShowtimes("mov-1").showtimes[0]).toMatchObject({
				availableSeats: 1,
				status: "DISPONIBLE",
			});
		} finally {
			db.close();
		}
	});
});
