import type { DatabaseSync, SQLInputValue } from "node:sqlite";
import type { ICatalogRepository } from "@/features/catalog/domain/catalog-repository";
import { escapeSqlLikePattern } from "@/features/catalog/domain/search-normalization";
import type {
	CatalogFiltersMetadata,
	ListMoviesQuery,
	MovieDetail,
	MovieSummary,
} from "@/features/catalog/types/catalog.types";
import { PROJECTION_FORMATS, type ProjectionFormat } from "@/shared/domain/constants";

interface MovieRow {
	id: string;
	title: string;
	synopsis?: string;
	genres_json: string;
	duration_minutes: number;
	rating: string;
	formats_json: string;
	poster_url: string | null;
}

function parseJsonArray<T>(raw: string): T[] {
	const parsed: unknown = JSON.parse(raw);
	return Array.isArray(parsed) ? (parsed as T[]) : [];
}

function mapRowToSummary(row: MovieRow): MovieSummary {
	return {
		id: row.id,
		title: row.title,
		genres: parseJsonArray<string>(row.genres_json),
		durationMinutes: row.duration_minutes,
		rating: row.rating,
		formats: parseJsonArray<ProjectionFormat>(row.formats_json),
		posterUrl: row.poster_url,
	};
}

export class SqliteCatalogRepository implements ICatalogRepository {
	constructor(private readonly db: DatabaseSync) {}

	listActiveMovies(query: ListMoviesQuery): { items: MovieSummary[]; totalItems: number } {
		const conditions: string[] = ["m.status = 'ACTIVA'"];
		const params: SQLInputValue[] = [];

		if (query.qNormalized) {
			conditions.push("m.title_normalized LIKE ? ESCAPE '\\'");
			params.push(`%${escapeSqlLikePattern(query.qNormalized)}%`);
		}

		if (query.genre) {
			conditions.push("EXISTS (SELECT 1 FROM json_each(m.genres_json) WHERE value = ?)");
			params.push(query.genre);
		}

		if (query.format) {
			conditions.push("EXISTS (SELECT 1 FROM json_each(m.formats_json) WHERE value = ?)");
			params.push(query.format);
		}

		const whereClause = conditions.join(" AND ");

		const countRow = this.db
			.prepare(`SELECT COUNT(*) AS total FROM movies m WHERE ${whereClause}`)
			.get(...params) as unknown as { total: number } | undefined;

		const totalItems = countRow?.total ?? 0;
		if (totalItems === 0) {
			return { items: [], totalItems: 0 };
		}

		const rows = this.db
			.prepare(
				`SELECT m.id, m.title, m.genres_json, m.duration_minutes, m.rating, m.formats_json, m.poster_url
				 FROM movies m
				 WHERE ${whereClause}
				 ORDER BY m.title_normalized ASC, m.id ASC
				 LIMIT ? OFFSET ?`,
			)
			.all(...params, query.pageSize, query.offset) as unknown as MovieRow[];

		return {
			items: rows.map(mapRowToSummary),
			totalItems,
		};
	}

	getAvailableFilters(): CatalogFiltersMetadata {
		const genreRows = this.db
			.prepare(
				`SELECT DISTINCT j.value AS genre
				 FROM movies m, json_each(m.genres_json) j
				 WHERE m.status = 'ACTIVA'
				 ORDER BY j.value ASC`,
			)
			.all() as unknown as Array<{ genre: string }>;

		const formatRows = this.db
			.prepare(
				`SELECT DISTINCT j.value AS format
				 FROM movies m, json_each(m.formats_json) j
				 WHERE m.status = 'ACTIVA'`,
			)
			.all() as unknown as Array<{ format: string }>;

		const availableSet = new Set(formatRows.map((row) => row.format));
		const formats = PROJECTION_FORMATS.filter((fmt) => availableSet.has(fmt));

		return {
			genres: genreRows.map((row) => row.genre),
			formats,
		};
	}

	findActiveMovieById(movieId: string): MovieDetail | null {
		const row = this.db
			.prepare(
				`SELECT id, title, synopsis, genres_json, duration_minutes, rating, formats_json, poster_url
				 FROM movies
				 WHERE id = ? AND status = 'ACTIVA'`,
			)
			.get(movieId) as unknown as MovieRow | undefined;

		if (!row) {
			return null;
		}

		return {
			...mapRowToSummary(row),
			synopsis: row.synopsis ?? "",
		};
	}
}
