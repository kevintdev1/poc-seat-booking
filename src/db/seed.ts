import type { DatabaseSync } from "node:sqlite";
import type { OmdbEnrichedMovie } from "@/db/omdb-client";
import { ensureDatabaseSchema } from "@/db/schema";
import type { ProjectionFormat, SeatCategory } from "@/shared/domain/constants";

export interface SeedOptions {
	movieCount?: number;
	nowMs?: number;
	reset?: boolean;
	omdbMovies?: readonly OmdbEnrichedMovie[];
}

interface FeaturedMovieSeed {
	id: string;
	title: string;
	synopsis: string;
	genres: string[];
	durationMinutes: number;
	rating: string;
	formats: ProjectionFormat[];
	posterUrl: string | null;
}

const FEATURED_MOVIES: FeaturedMovieSeed[] = [
	{
		id: "mov-001",
		title: "Acción en Dune: Parte Dos",
		synopsis:
			"Paul Atreides se une a Chani y a los Fremen en una campaña decisiva a través del desierto de Arrakis para definir el destino del imperio galáctico.",
		genres: ["Ciencia Ficción", "Acción", "Aventura"],
		durationMinutes: 166,
		rating: "PG-13",
		formats: ["IMAX", "3D", "2D"],
		posterUrl: "/posters/poster-01.svg",
	},
	{
		id: "mov-002",
		title: "El Niño de Córcega",
		synopsis:
			"En una aldea costera del Mediterráneo, un joven aprendiz de proyeccionista descubre una bobina perdida que transforma a toda su comunidad.",
		genres: ["Drama", "Historia"],
		durationMinutes: 124,
		rating: "PG",
		formats: ["2D"],
		posterUrl: "/posters/poster-02.svg",
	},
	{
		id: "mov-003",
		title: "Crónicas de Guayaquil Nocturno",
		synopsis:
			"Tres historias cruzadas a lo largo del malecón durante una noche de tormenta eléctrica revelan secretos guardados por décadas.",
		genres: ["Suspenso", "Drama"],
		durationMinutes: 118,
		rating: "B15",
		formats: ["2D", "3D"],
		posterUrl: "/posters/poster-03.svg",
	},
	{
		id: "mov-004",
		title: "Horizonte Interestelar",
		synopsis:
			"Una tripulación internacional cruza una anomalía gravitacional en busca de un exoplaneta habitable antes del colapso climático.",
		genres: ["Ciencia Ficción", "Aventura"],
		durationMinutes: 152,
		rating: "PG-13",
		formats: ["IMAX", "2D"],
		posterUrl: "/posters/poster-04.svg",
	},
	{
		id: "mov-005",
		title: "Sinfonía del Pacífico",
		synopsis:
			"Una directora de orquesta regresa a su ciudad natal para rescatar el antiguo teatro municipal con un concierto irrepetible.",
		genres: ["Drama", "Música"],
		durationMinutes: 112,
		rating: "ATP",
		formats: ["2D"],
		posterUrl: null,
	},
	{
		id: "mov-006",
		title: "Velocidad en los Andes",
		synopsis:
			"Dos escuderías rivales compiten en una carrera de resistencia por las rutas más altas de la cordillera sudamericana.",
		genres: ["Acción", "Aventura"],
		durationMinutes: 134,
		rating: "PG-13",
		formats: ["IMAX", "3D", "2D"],
		posterUrl: "/posters/poster-05.svg",
	},
	{
		id: "mov-007",
		title: "El Laberinto de Cristal",
		synopsis:
			"Un arquitecto forense investiga una serie de desapariciones en una biblioteca subterránea diseñada con espejos acústicos.",
		genres: ["Suspenso", "Misterio"],
		durationMinutes: 129,
		rating: "B15",
		formats: ["2D", "3D"],
		posterUrl: "/posters/poster-06.svg",
	},
	{
		id: "mov-008",
		title: "Guardianes del Bosque Nublado",
		synopsis:
			"Una aventura animada sobre una bandada de colibríes que emprende un viaje mágico para restaurar el manantial de la montaña.",
		genres: ["Animación", "Aventura"],
		durationMinutes: 98,
		rating: "ATP",
		formats: ["3D", "2D"],
		posterUrl: "/posters/poster-01.svg",
	},
	{
		id: "mov-009",
		title: "Último Tren a Medianoche",
		synopsis:
			"Un detective retirado debe descifrar una conspiración antes de que el expreso transcontinental llegue a su estación final.",
		genres: ["Misterio", "Acción"],
		durationMinutes: 121,
		rating: "PG-13",
		formats: ["2D", "IMAX"],
		posterUrl: "/posters/poster-02.svg",
	},
	{
		id: "mov-010",
		title: "Comedia de Medianoche en el Puerto",
		synopsis:
			"Dos cocineros con temperamentos opuestos heredan el mismo restaurante frente al río y tienen una semana para ganar la crítica.",
		genres: ["Comedia", "Drama"],
		durationMinutes: 105,
		rating: "PG",
		formats: ["2D"],
		posterUrl: "/posters/poster-03.svg",
	},
];

const GENRE_POOL = [
	"Acción",
	"Ciencia Ficción",
	"Drama",
	"Comedia",
	"Suspenso",
	"Aventura",
	"Animación",
	"Misterio",
	"Historia",
] as const;

const RATING_POOL = ["ATP", "PG", "PG-13", "B15"] as const;

const FORMAT_COMBINATIONS: readonly (readonly ProjectionFormat[])[] = [
	["2D"],
	["2D", "3D"],
	["IMAX", "2D"],
	["IMAX", "3D", "2D"],
];

const TITLE_PREFIXES = [
	"Crónica",
	"Misión",
	"Sombras",
	"Ecos",
	"Código",
	"Horizonte",
	"Órbita",
	"Legado",
	"Frontera",
	"Pulso",
] as const;

const TITLE_SUBJECTS = [
	"del Pacífico",
	"de Córcega",
	"en Acción",
	"de Cristal",
	"del Solsticio",
	"Nocturno",
	"Estelar",
	"de los Andes",
	"en Órbita",
	"del Puerto",
] as const;

function normalizeTitle(title: string): string {
	return title
		.trim()
		.normalize("NFD")
		.replace(/\p{Diacritic}/gu, "")
		.toLowerCase();
}

function rowLetter(index: number): string {
	return String.fromCharCode(65 + index);
}

function getSeatCategoryAndSurcharge(
	rowIndex: number,
	totalRows: number,
): { category: SeatCategory; surchargeCents: number } {
	if (rowIndex >= totalRows - 2) {
		return { category: "VIP", surchargeCents: 500 };
	}
	if (rowIndex >= Math.floor(totalRows / 2)) {
		return { category: "PREFERENCIAL", surchargeCents: 250 };
	}
	return { category: "ESTANDAR", surchargeCents: 0 };
}

function createAuditoriumWithSeats(
	db: DatabaseSync,
	id: string,
	name: string,
	defaultFormat: ProjectionFormat,
	rowsCount: number,
	colsCount: number,
): void {
	db.prepare(
		`INSERT INTO auditoriums (id, name, default_format, rows_count, cols_count)
		 VALUES (?, ?, ?, ?, ?)`,
	).run(id, name, defaultFormat, rowsCount, colsCount);

	const insertSeat = db.prepare(
		`INSERT INTO seats (id, auditorium_id, row_label, col_number, code, category, surcharge_cents)
		 VALUES (?, ?, ?, ?, ?, ?, ?)`,
	);

	for (let r = 0; r < rowsCount; r++) {
		const rowLabel = rowLetter(r);
		const { category, surchargeCents } = getSeatCategoryAndSurcharge(r, rowsCount);
		for (let c = 1; c <= colsCount; c++) {
			const code = `${rowLabel}${c}`;
			insertSeat.run(`${id}-${code}`, id, rowLabel, c, code, category, surchargeCents);
		}
	}
}

export function seedDatabase(db: DatabaseSync, options: SeedOptions = {}): void {
	const movieCount = options.movieCount ?? 12;
	const nowMs = options.nowMs ?? Date.now();
	const reset = options.reset ?? true;

	ensureDatabaseSchema(db);

	db.exec("BEGIN IMMEDIATE;");
	try {
		if (reset) {
			db.exec(`
				DELETE FROM payment_attempts;
				DELETE FROM booking_seats;
				DELETE FROM seat_holds;
				DELETE FROM bookings;
				DELETE FROM client_sessions;
				DELETE FROM showtimes;
				DELETE FROM seats;
				DELETE FROM auditoriums;
				DELETE FROM movies;
			`);
		}

		// 3 salas: Sala 1 (8x10=80, IMAX), Sala 2 (10x20=200, 3D para pruebas RC-004), Sala 3 (8x10=80, 2D)
		createAuditoriumWithSeats(db, "aud-1", "Sala 1 IMAX", "IMAX", 8, 10);
		createAuditoriumWithSeats(db, "aud-2", "Sala 2 RealD 3D", "3D", 10, 20);
		createAuditoriumWithSeats(db, "aud-3", "Sala 3 Clásica", "2D", 8, 10);

		const insertMovie = db.prepare(
			`INSERT INTO movies (id, title, title_normalized, synopsis, genres_json, duration_minutes, rating, formats_json, poster_url, status)
			 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
		);

		const omdbMovies = options.omdbMovies ?? [];
		const omdbPosterPool = omdbMovies
			.map((m) => m.posterUrl)
			.filter((url): url is string => typeof url === "string" && url.length > 0);
		const movieIds: string[] = [];
		for (let i = 0; i < movieCount; i++) {
			const omdbMovie = omdbMovies[i];
			const featured = FEATURED_MOVIES[i];
			if (omdbMovie) {
				const id = featured?.id ?? `mov-${String(i + 1).padStart(4, "0")}`;
				const resolvedPoster =
					omdbMovie.posterUrl ??
					omdbPosterPool[i % Math.max(1, omdbPosterPool.length)] ??
					`/posters/poster-0${(i % 6) + 1}.svg`;
				insertMovie.run(
					id,
					omdbMovie.title,
					normalizeTitle(omdbMovie.title),
					omdbMovie.synopsis,
					JSON.stringify(omdbMovie.genres),
					omdbMovie.durationMinutes,
					omdbMovie.rating,
					JSON.stringify(omdbMovie.formats),
					resolvedPoster,
					"ACTIVA",
				);
				movieIds.push(id);
			} else if (featured) {
				insertMovie.run(
					featured.id,
					featured.title,
					normalizeTitle(featured.title),
					featured.synopsis,
					JSON.stringify(featured.genres),
					featured.durationMinutes,
					featured.rating,
					JSON.stringify(featured.formats),
					featured.posterUrl,
					"ACTIVA",
				);
				movieIds.push(featured.id);
			} else {
				const num = i + 1;
				const id = `mov-${String(num).padStart(4, "0")}`;
				const prefix = TITLE_PREFIXES[i % TITLE_PREFIXES.length] ?? "Crónica";
				const subject =
					TITLE_SUBJECTS[Math.floor(i / TITLE_PREFIXES.length) % TITLE_SUBJECTS.length] ??
					"del Pacífico";
				const title = `${prefix} ${subject} ${num}`;
				const primaryGenre = GENRE_POOL[i % GENRE_POOL.length] ?? "Drama";
				const secondaryGenre = GENRE_POOL[(i + 3) % GENRE_POOL.length] ?? "Aventura";
				const genres =
					primaryGenre === secondaryGenre ? [primaryGenre] : [primaryGenre, secondaryGenre];
				const formats = FORMAT_COMBINATIONS[i % FORMAT_COMBINATIONS.length] ?? ["2D"];
				const durationMinutes = 92 + ((i * 7) % 85);
				const rating = RATING_POOL[i % RATING_POOL.length] ?? "PG-13";
				const posterIndex = (i % 6) + 1;
				const posterUrl =
					omdbPosterPool.length > 0
						? (omdbPosterPool[i % omdbPosterPool.length] ?? `/posters/poster-0${posterIndex}.svg`)
						: `/posters/poster-0${posterIndex}.svg`;

				insertMovie.run(
					id,
					title,
					normalizeTitle(title),
					`Producción cinematográfica número ${num} proyectada en cartelera de CinemaSeat con sonido envolvente y horarios en Guayaquil.`,
					JSON.stringify(genres),
					durationMinutes,
					rating,
					JSON.stringify(formats),
					posterUrl,
					"ACTIVA",
				);
				movieIds.push(id);
			}
		}

		// Alinear horarios futuros a horas limpias en America/Guayaquil (UTC-5)
		const baseHourMs = Math.ceil(nowMs / 3_600_000) * 3_600_000 + 2 * 3_600_000;
		const insertShowtime = db.prepare(
			`INSERT INTO showtimes (id, movie_id, auditorium_id, starts_at_ms, format, base_price_cents, format_surcharge_cents, status)
			 VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
		);

		// Funciones deterministas para mov-001 (garantiza sh-001, sh-002 con F7 y F8 libres + sh-soldout agotada)
		if (movieIds[0]) {
			insertShowtime.run(
				"sh-001",
				movieIds[0],
				"aud-1",
				baseHourMs,
				"IMAX",
				1000,
				400,
				"DISPONIBLE",
			);
			insertShowtime.run(
				"sh-002",
				movieIds[0],
				"aud-2",
				baseHourMs + 3 * 3_600_000,
				"3D",
				900,
				200,
				"DISPONIBLE",
			);
			insertShowtime.run(
				"sh-003",
				movieIds[0],
				"aud-3",
				baseHourMs + 26 * 3_600_000,
				"2D",
				800,
				0,
				"DISPONIBLE",
			);
			insertShowtime.run(
				"sh-soldout",
				movieIds[0],
				"aud-3",
				baseHourMs + 5 * 3_600_000,
				"2D",
				800,
				0,
				"DISPONIBLE",
			);

			// Sembrar algunos asientos ocupados en sh-001 (dejando F7 y F8 siempre libres) y llenar sh-soldout
			db.prepare(
				"INSERT INTO client_sessions (id, created_at_ms, last_seen_at_ms) VALUES ('sess-seed-system', ?, ?)",
			).run(nowMs, nowMs);

			db.prepare(
				`INSERT INTO bookings (id, session_id, showtime_id, status, payment_method, total_cents, expires_at_ms, confirmation_code, created_at_ms, confirmed_at_ms)
				 VALUES ('bk-seed-001', 'sess-seed-system', 'sh-001', 'CONFIRMADA', 'DIGITAL', 4200, ?, 'CS-SEED2345', ?, ?)`,
			).run(nowMs + 300_000, nowMs, nowMs);

			const insertBookingSeat = db.prepare(
				`INSERT INTO booking_seats (booking_id, showtime_id, seat_id, seat_code, category, unit_price_cents)
				 VALUES (?, ?, ?, ?, ?, ?)`,
			);
			for (const code of ["A1", "A2", "B5"]) {
				insertBookingSeat.run("bk-seed-001", "sh-001", `aud-1-${code}`, code, "ESTANDAR", 1400);
			}

			// Llenar todos los asientos de aud-3 para sh-soldout
			const aud3Seats = db
				.prepare(
					"SELECT id, code, category, surcharge_cents FROM seats WHERE auditorium_id = 'aud-3'",
				)
				.all() as unknown as Array<{
				id: string;
				code: string;
				category: SeatCategory;
				surcharge_cents: number;
			}>;
			let soldOutTotal = 0;
			for (const seat of aud3Seats) {
				soldOutTotal += 800 + seat.surcharge_cents;
			}
			db.prepare(
				`INSERT INTO bookings (id, session_id, showtime_id, status, payment_method, total_cents, expires_at_ms, confirmation_code, created_at_ms, confirmed_at_ms)
				 VALUES ('bk-seed-soldout', 'sess-seed-system', 'sh-soldout', 'CONFIRMADA', 'DIGITAL', ?, ?, 'CS-FULL2345', ?, ?)`,
			).run(soldOutTotal, nowMs + 300_000, nowMs, nowMs);
			for (const seat of aud3Seats) {
				insertBookingSeat.run(
					"bk-seed-soldout",
					"sh-soldout",
					seat.id,
					seat.code,
					seat.category,
					800 + seat.surcharge_cents,
				);
			}
		}

		// Funciones futuras para el resto de películas (al menos las primeras 25 películas tienen 2 funciones, y todas al menos 1)
		for (let i = 1; i < movieIds.length; i++) {
			const movieId = movieIds[i];
			if (!movieId) continue;
			const audIndex = i % 3;
			const auditoriumId = audIndex === 0 ? "aud-1" : audIndex === 1 ? "aud-2" : "aud-3";
			const format: ProjectionFormat = audIndex === 0 ? "IMAX" : audIndex === 1 ? "3D" : "2D";
			const basePrice = format === "IMAX" ? 1000 : format === "3D" ? 900 : 800;
			const formatSurcharge = format === "IMAX" ? 400 : format === "3D" ? 200 : 0;
			const startsAt = baseHourMs + ((i % 12) + 1) * 3_600_000;

			insertShowtime.run(
				`sh-m${String(i + 1).padStart(4, "0")}-1`,
				movieId,
				auditoriumId,
				startsAt,
				format,
				basePrice,
				formatSurcharge,
				"DISPONIBLE",
			);

			if (i < 25) {
				insertShowtime.run(
					`sh-m${String(i + 1).padStart(4, "0")}-2`,
					movieId,
					"aud-3",
					startsAt + 24 * 3_600_000,
					"2D",
					800,
					0,
					"DISPONIBLE",
				);
			}
		}

		db.exec("COMMIT;");
	} catch (error) {
		try {
			db.exec("ROLLBACK;");
		} catch {
			// Ignorar si ya revertida
		}
		throw error;
	}
}
