import type { ProjectionFormat } from "@/shared/domain/constants";

export interface MovieSummary {
	id: string;
	title: string;
	genres: string[];
	durationMinutes: number;
	rating: string;
	formats: ProjectionFormat[];
	posterUrl: string | null;
}

export interface MovieDetail extends MovieSummary {
	synopsis: string;
}

export interface CatalogPaginationResult {
	page: number;
	pageSize: number;
	totalItems: number;
	totalPages: number;
}

export interface CatalogFiltersMetadata {
	genres: string[];
	formats: ProjectionFormat[];
}

export interface CatalogPageResult {
	items: MovieSummary[];
	pagination: CatalogPaginationResult;
	filters: CatalogFiltersMetadata;
}

export interface ListMoviesQuery {
	page: number;
	pageSize: number;
	offset: number;
	qNormalized?: string;
	genre?: string;
	format?: ProjectionFormat;
}
