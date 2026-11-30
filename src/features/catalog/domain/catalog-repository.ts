import type {
	CatalogFiltersMetadata,
	ListMoviesQuery,
	MovieDetail,
	MovieSummary,
} from "@/features/catalog/types/catalog.types";

export interface ICatalogRepository {
	listActiveMovies(query: ListMoviesQuery): {
		items: MovieSummary[];
		totalItems: number;
	};
	getAvailableFilters(): CatalogFiltersMetadata;
	findActiveMovieById(movieId: string): MovieDetail | null;
}
