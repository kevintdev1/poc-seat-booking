import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { GET as getMovieDetail } from "@/app/api/movies/[movieId]/route";
import { GET as getMovieShowtimes } from "@/app/api/movies/[movieId]/showtimes/route";
import { GET as getMovies } from "@/app/api/movies/route";
import { GET as getShowtimeRoom } from "@/app/api/showtimes/[showtimeId]/route";
import { ensureDatabaseSchema } from "@/db/schema";
import { seedDatabase } from "@/db/seed";
import { openDatabase } from "@/db/sqlite";
import { getServerConfig } from "@/shared/config/env";

const tempDirs: string[] = [];
const prevDbPath = process.env.CINEMASEAT_DATABASE_PATH;

function setupSeededDb(movieCount: number) {
	const dir = mkdtempSync(join(tmpdir(), "cinemaseat-api-cat-"));
	tempDirs.push(dir);
	const dbPath = join(dir, "api-cat.sqlite");
	process.env.CINEMASEAT_DATABASE_PATH = dbPath;

	const db = openDatabase(getServerConfig({ CINEMASEAT_DATABASE_PATH: dbPath }));
	ensureDatabaseSchema(db);
	seedDatabase(db, { movieCount });
	db.close();
	return dbPath;
}

afterEach(() => {
	if (prevDbPath === undefined) {
		delete process.env.CINEMASEAT_DATABASE_PATH;
	} else {
		process.env.CINEMASEAT_DATABASE_PATH = prevDbPath;
	}
	while (tempDirs.length > 0) {
		const dir = tempDirs.pop();
		if (dir) rmSync(dir, { recursive: true, force: true });
	}
});

describe("Slice 4 — Contratos HTTP de cartelera y funciones (TC-CAT-010..016, 023)", () => {
	it("TC-CAT-010: GET /api/movies sobre 1000 películas devuelve 12 ítems, totalPages=84 y payload <= 32 KiB", async () => {
		setupSeededDb(1000);
		const res = await getMovies(new Request("http://127.0.0.1:3000/api/movies"));
		expect(res.status).toBe(200);
		const rawBody = await res.text();
		expect(Buffer.byteLength(rawBody, "utf8")).toBeLessThanOrEqual(32 * 1024);

		const json = JSON.parse(rawBody) as {
			items: unknown[];
			pagination: { page: number; pageSize: number; totalItems: number; totalPages: number };
		};
		expect(json.items).toHaveLength(12);
		expect(json.pagination).toEqual({
			page: 1,
			pageSize: 12,
			totalItems: 1000,
			totalPages: 84,
		});
	});

	it("TC-CAT-011: rechaza paginación y filtros inválidos con 400", async () => {
		setupSeededDb(10);

		for (const qs of ["?page=0", "?pageSize=25", "?page=foo"]) {
			const res = await getMovies(new Request(`http://127.0.0.1:3000/api/movies${qs}`));
			expect(res.status).toBe(400);
			const body = (await res.json()) as { error: { code: string } };
			expect(body.error.code).toBe("INVALID_PAGINATION");
		}

		for (const qs of ["?format=4DX", `?q=${"a".repeat(101)}`]) {
			const res = await getMovies(new Request(`http://127.0.0.1:3000/api/movies${qs}`));
			expect(res.status).toBe(400);
			const body = (await res.json()) as { error: { code: string } };
			expect(body.error.code).toBe("INVALID_CATALOG_FILTER");
		}
	});

	it("TC-CAT-012: página fuera de rango o búsqueda sin coincidencias responde 200 con items=[]", async () => {
		setupSeededDb(10);

		const resPage = await getMovies(
			new Request("http://127.0.0.1:3000/api/movies?page=5&pageSize=12"),
		);
		expect(resPage.status).toBe(200);
		const jsonPage = (await resPage.json()) as {
			items: unknown[];
			pagination: { totalItems: number };
		};
		expect(jsonPage.items).toEqual([]);
		expect(jsonPage.pagination.totalItems).toBe(10);

		const resEmpty = await getMovies(
			new Request("http://127.0.0.1:3000/api/movies?q=no-existe-xyz"),
		);
		expect(resEmpty.status).toBe(200);
		const jsonEmpty = (await resEmpty.json()) as {
			items: unknown[];
			pagination: { totalItems: number };
		};
		expect(jsonEmpty.items).toEqual([]);
		expect(jsonEmpty.pagination.totalItems).toBe(0);
	});

	it("TC-CAT-013: GET /api/movies/[movieId] retorna detalle completo con o sin póster", async () => {
		setupSeededDb(10);

		const res1 = await getMovieDetail(new Request("http://127.0.0.1:3000/api/movies/mov-001"), {
			params: Promise.resolve({ movieId: "mov-001" }),
		});
		expect(res1.status).toBe(200);
		const body1 = (await res1.json()) as {
			movie: {
				id: string;
				title: string;
				synopsis: string;
				durationMinutes: number;
				posterUrl: string | null;
			};
		};
		expect(body1.movie.id).toBe("mov-001");
		expect(body1.movie.durationMinutes).toBeGreaterThan(0);
		expect(body1.movie.posterUrl).toBeTruthy();

		// mov-005 en el seed tiene posterUrl: null
		const res5 = await getMovieDetail(new Request("http://127.0.0.1:3000/api/movies/mov-005"), {
			params: Promise.resolve({ movieId: "mov-005" }),
		});
		expect(res5.status).toBe(200);
		const body5 = (await res5.json()) as { movie: { id: string; posterUrl: string | null } };
		expect(body5.movie.id).toBe("mov-005");
		expect(body5.movie.posterUrl).toBeNull();
	});

	it("TC-CAT-014: película inactiva, película 404 y función 404 devuelven 404 determinista", async () => {
		const dbPath = setupSeededDb(10);
		const db = openDatabase(getServerConfig({ CINEMASEAT_DATABASE_PATH: dbPath }));
		db.prepare(
			`INSERT INTO movies (id, title, title_normalized, synopsis, genres_json, duration_minutes, rating, formats_json, poster_url, status)
			 VALUES ('mov-inactiva', 'Oculta', 'oculta', 'No activa', '["Drama"]', 90, 'PG', '["2D"]', NULL, 'INACTIVA')`,
		).run();
		db.close();

		const r1 = await getMovieDetail(new Request("http://127.0.0.1:3000/api/movies/mov-inactiva"), {
			params: Promise.resolve({ movieId: "mov-inactiva" }),
		});
		expect(r1.status).toBe(404);
		expect(((await r1.json()) as { error: { code: string } }).error.code).toBe("MOVIE_NOT_FOUND");

		const r2 = await getMovieDetail(new Request("http://127.0.0.1:3000/api/movies/mov-404"), {
			params: Promise.resolve({ movieId: "mov-404" }),
		});
		expect(r2.status).toBe(404);
		expect(((await r2.json()) as { error: { code: string } }).error.code).toBe("MOVIE_NOT_FOUND");

		const r3 = await getMovieShowtimes(
			new Request("http://127.0.0.1:3000/api/movies/mov-404/showtimes"),
			{ params: Promise.resolve({ movieId: "mov-404" }) },
		);
		expect(r3.status).toBe(404);
		expect(((await r3.json()) as { error: { code: string } }).error.code).toBe("MOVIE_NOT_FOUND");

		const r4 = await getShowtimeRoom(new Request("http://127.0.0.1:3000/api/showtimes/sh-404"), {
			params: Promise.resolve({ showtimeId: "sh-404" }),
		});
		expect(r4.status).toBe(404);
		expect(((await r4.json()) as { error: { code: string } }).error.code).toBe(
			"SHOWTIME_NOT_FOUND",
		);
	});

	it("TC-CAT-015: vectores SQLi en q y genre no alteran datos ni producen 500", async () => {
		setupSeededDb(100);
		const sqliRes = await getMovies(
			new Request(
				`http://127.0.0.1:3000/api/movies?q=${encodeURIComponent("' OR 1=1 --")}&genre=${encodeURIComponent("'; DROP TABLE movies; --")}`,
			),
		);
		expect(sqliRes.status).toBe(200);
		expect(((await sqliRes.json()) as { items: unknown[] }).items).toEqual([]);

		const checkRes = await getMovies(new Request("http://127.0.0.1:3000/api/movies"));
		expect(checkRes.status).toBe(200);
		expect(
			((await checkRes.json()) as { pagination: { totalItems: number } }).pagination.totalItems,
		).toBe(100);
	});

	it("TC-CAT-016 y TC-CAT-023: sala reporta capacidad, disponibles sin caché y rechaza fechas inválidas", async () => {
		const dbPath = setupSeededDb(10);
		const now = Date.now();
		const db = openDatabase(getServerConfig({ CINEMASEAT_DATABASE_PATH: dbPath }));
		// sh-001 ya tiene 3 asientos ocupados (A1, A2, B5); añadimos 2 ocupados + 2 retenidos vigentes + 1 expirado => 80 - 5 - 2 = 73
		db.prepare(
			`INSERT INTO booking_seats (booking_id, showtime_id, seat_id, seat_code, category, unit_price_cents)
			 VALUES ('bk-seed-001', 'sh-001', 'aud-1-A3', 'A3', 'ESTANDAR', 1400),
			        ('bk-seed-001', 'sh-001', 'aud-1-A4', 'A4', 'ESTANDAR', 1400)`,
		).run();
		db.prepare(
			`INSERT INTO bookings (id, session_id, showtime_id, status, total_cents, expires_at_ms, created_at_ms)
			 VALUES ('hold-live', 'sess-seed-system', 'sh-001', 'RETENIDA', 2800, ?, ?),
			        ('hold-dead', 'sess-seed-system', 'sh-001', 'RETENIDA', 1400, ?, ?)`,
		).run(now + 120_000, now, now - 10_000, now - 310_000);
		db.prepare(
			`INSERT INTO seat_holds (id, booking_id, showtime_id, seat_id, session_id, expires_at_ms)
			 VALUES ('sh-live-1', 'hold-live', 'sh-001', 'aud-1-B1', 'sess-seed-system', ?),
			        ('sh-live-2', 'hold-live', 'sh-001', 'aud-1-B2', 'sess-seed-system', ?),
			        ('sh-dead-1', 'hold-dead', 'sh-001', 'aud-1-B3', 'sess-seed-system', ?)`,
		).run(now + 120_000, now + 120_000, now - 10_000);
		db.close();

		const roomRes = await getShowtimeRoom(
			new Request("http://127.0.0.1:3000/api/showtimes/sh-001"),
			{ params: Promise.resolve({ showtimeId: "sh-001" }) },
		);
		expect(roomRes.status).toBe(200);
		expect(roomRes.headers.get("cache-control")).toBe("no-store");
		const room = (await roomRes.json()) as {
			currency: string;
			timeZone: string;
			showtime: { capacity: number; availableSeats: number };
		};
		expect(room.currency).toBe("USD");
		expect(room.timeZone).toBe("America/Guayaquil");
		expect(room.showtime.capacity).toBe(80);
		expect(room.showtime.availableSeats).toBe(73);

		const badDateRes = await getMovieShowtimes(
			new Request("http://127.0.0.1:3000/api/movies/mov-001/showtimes?date=2026-02-30"),
			{ params: Promise.resolve({ movieId: "mov-001" }) },
		);
		expect(badDateRes.status).toBe(400);
		expect(((await badDateRes.json()) as { error: { code: string } }).error.code).toBe(
			"INVALID_DATE",
		);
	});
});
