import type { ICatalogRepository } from "@/features/catalog/domain/catalog-repository";
import {
	calculatePaginationMeta,
	normalizePagination,
	type PaginationOptions,
} from "@/features/catalog/domain/pagination";
import { validateCatalogFilters } from "@/features/catalog/domain/search-normalization";
import type { CatalogPageResult, MovieDetail } from "@/features/catalog/types/catalog.types";
import { DomainError } from "@/shared/errors/domain-error";

export interface ListMoviesParams {
	page?: unknown;
	pageSize?: unknown;
	q?: string | null;
	genre?: string | null;
	format?: string | null;
}

export class CatalogService {
	constructor(
		private readonly repository: ICatalogRepository,
		private readonly paginationOptions: PaginationOptions = {
			defaultPageSize: 12,
			maxPageSize: 24,
		},
	) {}

	listMovies(params: ListMoviesParams = {}): CatalogPageResult {
		const pagination = normalizePagination(
			{ page: params.page, pageSize: params.pageSize },
			this.paginationOptions,
		);
		const filters = validateCatalogFilters({
			q: params.q,
			genre: params.genre,
			format: params.format,
		});

		const { items, totalItems } = this.repository.listActiveMovies({
			page: pagination.page,
			pageSize: pagination.pageSize,
			offset: pagination.offset,
			qNormalized: filters.qNormalized,
			genre: filters.genre,
			format: filters.format,
		});

		const meta = calculatePaginationMeta(totalItems, pagination.page, pagination.pageSize);
		const availableFilters = this.repository.getAvailableFilters();

		return {
			items,
			pagination: {
				page: meta.page,
				pageSize: meta.pageSize,
				totalItems: meta.totalItems,
				totalPages: meta.totalPages,
			},
			filters: availableFilters,
		};
	}

	getMovieById(movieId: string): MovieDetail {
		const trimmedId = movieId.trim();
		if (trimmedId.length === 0) {
			throw new DomainError("MOVIE_NOT_FOUND", 404, "La película solicitada no existe.");
		}
		const movie = this.repository.findActiveMovieById(trimmedId);
		if (!movie) {
			throw new DomainError(
				"MOVIE_NOT_FOUND",
				404,
				"La película solicitada no está disponible en cartelera.",
			);
		}
		return movie;
	}
}
