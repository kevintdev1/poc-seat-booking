import { z } from "zod";
import type { ProjectionFormat } from "@/shared/domain/constants";

const OMDB_BASE_URL = "https://www.omdbapi.com/";
const ALLOWED_POSTER_HOSTS = new Set(["m.media-amazon.com", "ia.media-imdb.com"]);
const DEFAULT_TIMEOUT_MS = 8_000;

export const CURATED_OMDB_IMDB_IDS = [
	"tt15239678", // Dune: Part Two
	"tt3896198", // Guardians of the Galaxy Vol. 2
	"tt0816692", // Interstellar
	"tt15398776", // Oppenheimer
	"tt9362722", // Spider-Man: Across the Spider-Verse
	"tt1375666", // Inception
	"tt0468569", // The Dark Knight
	"tt6751668", // Parasite
	"tt1392190", // Mad Max: Fury Road
	"tt2543164", // Arrival
	"tt1856101", // Blade Runner 2049
	"tt0245429", // Spirited Away
	"tt0133093", // The Matrix
	"tt0110912", // Pulp Fiction
	"tt0172495", // Gladiator
	"tt0120737", // The Lord of the Rings: The Fellowship of the Ring
	"tt0167260", // The Lord of the Rings: The Return of the King
	"tt0111161", // The Shawshank Redemption
	"tt4154796", // Avengers: Endgame
	"tt7286456", // Joker
	"tt1160419", // Dune
	"tt1745960", // Top Gun: Maverick
	"tt2582802", // Whiplash
	"tt0482571", // The Prestige
] as const;

const omdbRawResponseSchema = z.object({
	Response: z.enum(["True", "False"]),
	Error: z.string().optional(),
	Title: z.string().optional(),
	Plot: z.string().optional(),
	Genre: z.string().optional(),
	Runtime: z.string().optional(),
	Rated: z.string().optional(),
	Poster: z.string().optional(),
});

export interface OmdbEnrichedMovie {
	title: string;
	synopsis: string;
	genres: string[];
	durationMinutes: number;
	rating: string;
	formats: ProjectionFormat[];
	posterUrl: string | null;
}

export function redactApiKey(text: string, apiKey?: string): string {
	let sanitized = text.replace(/([?&]apikey=)[^&\s"'`]+/gi, "$1[REDACTED]");
	if (apiKey && apiKey.trim().length > 0) {
		sanitized = sanitized.replaceAll(apiKey.trim(), "[REDACTED]");
	}
	return sanitized;
}

export function sanitizeOmdbPosterUrl(rawPoster: string | undefined): string | null {
	if (!rawPoster || rawPoster.trim().length === 0 || rawPoster.trim().toUpperCase() === "N/A") {
		return null;
	}

	try {
		const parsed = new URL(rawPoster.trim());
		if (parsed.protocol !== "https:") {
			return null;
		}
		if (!ALLOWED_POSTER_HOSTS.has(parsed.hostname.toLowerCase())) {
			return null;
		}
		return parsed.toString();
	} catch {
		return null;
	}
}

function parseRuntimeMinutes(rawRuntime: string | undefined): number {
	const match = /(\d+)/.exec(rawRuntime ?? "");
	const parsed = match ? Number(match[1]) : 120;
	return Number.isInteger(parsed) && parsed > 0 ? parsed : 120;
}

function parseGenres(rawGenre: string | undefined): string[] {
	if (!rawGenre || rawGenre.trim().toUpperCase() === "N/A") {
		return ["Drama"];
	}
	const list = rawGenre
		.split(",")
		.map((part) => part.trim())
		.filter((part) => part.length > 0 && part.toUpperCase() !== "N/A");
	return list.length > 0 ? list : ["Drama"];
}

function deriveFormats(index: number): ProjectionFormat[] {
	const patterns: ProjectionFormat[][] = [
		["IMAX", "3D", "2D"],
		["3D", "2D"],
		["IMAX", "2D"],
		["2D"],
	];
	return patterns[index % patterns.length] ?? ["2D"];
}

export interface FetchOmdbMovieOptions {
	apiKey: string;
	imdbId: string;
	index?: number;
	fetchImpl?: typeof fetch;
	timeoutMs?: number;
}

export async function fetchOmdbMovieByImdbId({
	apiKey,
	imdbId,
	index = 0,
	fetchImpl = fetch,
	timeoutMs = DEFAULT_TIMEOUT_MS,
}: FetchOmdbMovieOptions): Promise<OmdbEnrichedMovie> {
	const trimmedKey = apiKey.trim();
	if (trimmedKey.length === 0) {
		throw new Error("OMDB_API_KEY no está configurada en el entorno de servidor.");
	}

	const cleanImdbId = imdbId.trim();
	if (!/^tt\d{6,10}$/.test(cleanImdbId)) {
		throw new Error("Identificador IMDb inválido.");
	}

	const url = new URL(OMDB_BASE_URL);
	url.searchParams.set("i", cleanImdbId);
	url.searchParams.set("plot", "short");
	url.searchParams.set("apikey", trimmedKey);

	let response: Response;
	try {
		response = await fetchImpl(url.toString(), {
			method: "GET",
			headers: { Accept: "application/json" },
			signal: AbortSignal.timeout(timeoutMs),
		});
	} catch (error) {
		const rawMessage = error instanceof Error ? error.message : "Error de red al consultar OMDb";
		throw new Error(`No fue posible consultar OMDb: ${redactApiKey(rawMessage, trimmedKey)}`);
	}

	if (!response.ok) {
		throw new Error(`OMDb respondió con estado HTTP ${response.status}.`);
	}

	const rawJson: unknown = await response.json();
	const parsed = omdbRawResponseSchema.safeParse(rawJson);
	if (!parsed.success) {
		throw new Error("La respuesta de OMDb no cumple el esquema esperado.");
	}

	if (parsed.data.Response === "False") {
		const safeReason = redactApiKey(parsed.data.Error ?? "Error desconocido", trimmedKey);
		throw new Error(`OMDb rechazó la solicitud: ${safeReason}`);
	}

	const title = parsed.data.Title?.trim();
	if (!title) {
		throw new Error("La respuesta de OMDb no incluyó título.");
	}

	const rawPlot = parsed.data.Plot?.trim();
	const synopsis =
		rawPlot && rawPlot.toUpperCase() !== "N/A"
			? rawPlot
			: "Película en cartelera de CinemaSeat con funciones programadas en Guayaquil.";

	const rawRated = parsed.data.Rated?.trim();
	const rating = rawRated && rawRated.toUpperCase() !== "N/A" ? rawRated : "PG-13";

	return {
		title,
		synopsis,
		genres: parseGenres(parsed.data.Genre),
		durationMinutes: parseRuntimeMinutes(parsed.data.Runtime),
		rating,
		formats: deriveFormats(index),
		posterUrl: sanitizeOmdbPosterUrl(parsed.data.Poster),
	};
}

export async function fetchCuratedOmdbMovies(
	apiKey: string,
	maxCount: number,
	fetchImpl: typeof fetch = fetch,
): Promise<{ movies: OmdbEnrichedMovie[]; warnings: string[] }> {
	const ids = CURATED_OMDB_IMDB_IDS.slice(0, Math.max(0, maxCount));
	const movies: OmdbEnrichedMovie[] = [];
	const warnings: string[] = [];
	const batchSize = 6;

	for (let start = 0; start < ids.length; start += batchSize) {
		const batch = ids.slice(start, start + batchSize);
		const results = await Promise.all(
			batch.map(async (imdbId, offset) => {
				try {
					const movie = await fetchOmdbMovieByImdbId({
						apiKey,
						imdbId,
						index: start + offset,
						fetchImpl,
					});
					return { ok: true as const, movie };
				} catch (error) {
					const safeMsg = redactApiKey(
						error instanceof Error ? error.message : "Error al cargar película desde OMDb",
						apiKey,
					);
					return { ok: false as const, warning: `${imdbId}: ${safeMsg}` };
				}
			}),
		);

		let invalidKeyDetected = false;
		for (const result of results) {
			if (result.ok) {
				movies.push(result.movie);
			} else {
				warnings.push(result.warning);
				if (/invalid api key|401/i.test(result.warning)) {
					invalidKeyDetected = true;
				}
			}
		}

		if (invalidKeyDetected) {
			break;
		}
	}

	return { movies, warnings };
}
