import { existsSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fetchCuratedOmdbMovies, type OmdbEnrichedMovie } from "@/db/omdb-client";
import { seedDatabase } from "@/db/seed";

function loadLocalEnvIfPresent(): void {
	const envLocalPath = resolve(process.cwd(), ".env.local");
	if (existsSync(envLocalPath) && typeof process.loadEnvFile === "function") {
		try {
			process.loadEnvFile(envLocalPath);
		} catch {
			// Ignorar si ya están cargadas en el entorno
		}
	}
}

function parseMoviesArg(argv: string[]): number {
	const flag = argv.find((arg) => arg.startsWith("--movies="));
	if (!flag) return 12;
	const parsed = Number(flag.split("=")[1]);
	if (!Number.isInteger(parsed) || parsed < 1) {
		throw new Error(`Valor inválido para --movies: ${flag}`);
	}
	return parsed;
}

loadLocalEnvIfPresent();

const argv = process.argv.slice(2);
const movieCount = parseMoviesArg(argv);
const useOmdb = argv.includes("--omdb");
const rawPath = process.env.CINEMASEAT_DATABASE_PATH ?? ".data/cinemaseat.sqlite";
const dbPath = resolve(process.cwd(), rawPath);

let omdbMovies: OmdbEnrichedMovie[] = [];
if (useOmdb) {
	const apiKey = process.env.OMDB_API_KEY?.trim() ?? "";
	if (apiKey.length === 0) {
		console.warn(
			JSON.stringify({
				event: "OMDB_SKIPPED",
				reason: "OMDB_API_KEY no configurada en .env.local; se usará el catálogo local.",
			}),
		);
	} else {
		const fetched = await fetchCuratedOmdbMovies(apiKey, movieCount);
		omdbMovies = fetched.movies;
		if (fetched.warnings.length > 0) {
			console.warn(
				JSON.stringify({
					event: "OMDB_ENRICHMENT_WARNINGS",
					loadedCount: omdbMovies.length,
					warnings: fetched.warnings,
				}),
			);
		}
	}
}

mkdirSync(dirname(dbPath), { recursive: true });
const db = new DatabaseSync(dbPath);
try {
	db.exec("PRAGMA journal_mode = WAL;");
	db.exec("PRAGMA synchronous = FULL;");
	db.exec("PRAGMA foreign_keys = ON;");
	db.exec("PRAGMA busy_timeout = 5000;");
	seedDatabase(db, { movieCount, omdbMovies });
	console.info(
		JSON.stringify({
			event: "SEED_COMPLETED",
			movieCount,
			omdbEnrichedCount: omdbMovies.length,
			dbPath,
		}),
	);
} finally {
	db.close();
}
