import { PROJECTION_FORMATS, type ProjectionFormat } from "@/shared/domain/constants";
import { DomainError } from "@/shared/errors/domain-error";

export const MAX_CATALOG_QUERY_LENGTH = 100;

export interface RawCatalogFilterInput {
	q?: string | null;
	genre?: string | null;
	format?: string | null;
}

export interface ValidatedCatalogFilters {
	q: string | undefined;
	qNormalized: string | undefined;
	genre: string | undefined;
	format: ProjectionFormat | undefined;
}

export function normalizeSpanishSearchText(value: string): string {
	return value
		.trim()
		.normalize("NFD")
		.replace(/\p{Diacritic}/gu, "")
		.toLowerCase();
}

export function escapeSqlLikePattern(value: string): string {
	return value.replaceAll("\\", "\\\\").replaceAll("%", "\\%").replaceAll("_", "\\_");
}

function isProjectionFormat(value: string): value is ProjectionFormat {
	return (PROJECTION_FORMATS as readonly string[]).includes(value);
}

export function validateCatalogFilters(input: RawCatalogFilterInput): ValidatedCatalogFilters {
	const rawQ = input.q ?? "";
	const trimmedQ = rawQ.trim();
	if (trimmedQ.length > MAX_CATALOG_QUERY_LENGTH) {
		throw new DomainError(
			"INVALID_CATALOG_FILTER",
			400,
			`El término de búsqueda no puede superar ${MAX_CATALOG_QUERY_LENGTH} caracteres.`,
		);
	}

	const rawFormat = (input.format ?? "").trim();
	let format: ProjectionFormat | undefined;
	if (rawFormat.length > 0) {
		if (!isProjectionFormat(rawFormat)) {
			throw new DomainError(
				"INVALID_CATALOG_FILTER",
				400,
				`El formato debe ser uno de: ${PROJECTION_FORMATS.join(", ")}.`,
			);
		}
		format = rawFormat;
	}

	const trimmedGenre = (input.genre ?? "").trim();
	if (trimmedGenre.length > MAX_CATALOG_QUERY_LENGTH) {
		throw new DomainError(
			"INVALID_CATALOG_FILTER",
			400,
			`El género no puede superar ${MAX_CATALOG_QUERY_LENGTH} caracteres.`,
		);
	}

	return {
		q: trimmedQ.length > 0 ? trimmedQ : undefined,
		qNormalized: trimmedQ.length > 0 ? normalizeSpanishSearchText(trimmedQ) : undefined,
		genre: trimmedGenre.length > 0 ? trimmedGenre : undefined,
		format,
	};
}
