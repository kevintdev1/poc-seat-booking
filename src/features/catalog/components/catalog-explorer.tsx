"use client";

import { ChevronLeft, ChevronRight, Film } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { CatalogFiltersForm } from "@/features/catalog/components/catalog-filters-form";
import { MovieCard } from "@/features/catalog/components/movie-card";
import type { CatalogFiltersFormValues } from "@/features/catalog/schemas/catalog-filters.schema";
import type { CatalogPageResult } from "@/features/catalog/types/catalog.types";
import { ErrorRecoveryAlert } from "@/shared/components/feedback/error-recovery-alert";
import { Button } from "@/shared/components/ui/button";
import type { ErrorCode } from "@/shared/errors/domain-error";

export interface CatalogExplorerProps {
	initialData: CatalogPageResult | null;
	initialQuery: CatalogFiltersFormValues;
	initialError?: { code: ErrorCode; message: string } | null;
}

export function CatalogExplorer({
	initialData,
	initialQuery,
	initialError = null,
}: CatalogExplorerProps) {
	const router = useRouter();
	const [data, setData] = useState<CatalogPageResult | null>(initialData);
	const [query, setQuery] = useState<CatalogFiltersFormValues>(initialQuery);
	const [page, setPage] = useState<number>(initialData?.pagination.page ?? 1);
	const [isLoading, setIsLoading] = useState(false);
	const [errorState, setErrorState] = useState<{
		code: ErrorCode | "NETWORK_ERROR";
		message?: string;
	} | null>(initialError);

	const hasActiveFilters = useMemo(
		() => Boolean(query.q.trim() || query.genre || query.format),
		[query],
	);

	const fetchPage = useCallback(
		async (nextQuery: CatalogFiltersFormValues, nextPage: number) => {
			setIsLoading(true);
			setErrorState(null);

			const params = new URLSearchParams();
			params.set("page", String(nextPage));
			params.set("pageSize", String(data?.pagination.pageSize ?? 12));
			if (nextQuery.q.trim()) params.set("q", nextQuery.q.trim());
			if (nextQuery.genre) params.set("genre", nextQuery.genre);
			if (nextQuery.format) params.set("format", nextQuery.format);

			const urlParams = new URLSearchParams();
			if (nextPage > 1) urlParams.set("page", String(nextPage));
			if (nextQuery.q.trim()) urlParams.set("q", nextQuery.q.trim());
			if (nextQuery.genre) urlParams.set("genre", nextQuery.genre);
			if (nextQuery.format) urlParams.set("format", nextQuery.format);
			const nextUrl = urlParams.toString() ? `/?${urlParams.toString()}` : "/";
			router.replace(nextUrl, { scroll: false });

			try {
				const res = await fetch(`/api/movies?${params.toString()}`, {
					headers: { Accept: "application/json" },
				});
				const payload = (await res.json()) as CatalogPageResult & {
					error?: { code: ErrorCode; message: string };
				};
				if (!res.ok) {
					setErrorState({
						code: payload.error?.code ?? "DATABASE_UNAVAILABLE",
						message: payload.error?.message,
					});
					return;
				}
				setData(payload);
				setQuery(nextQuery);
				setPage(payload.pagination.page);
			} catch {
				setErrorState({ code: "NETWORK_ERROR" });
			} finally {
				setIsLoading(false);
			}
		},
		[data?.pagination.pageSize, router],
	);

	const handleApplyFilters = useCallback(
		(values: CatalogFiltersFormValues) => {
			// RF-047: siempre reiniciar a página 1 al cambiar búsqueda o filtros
			void fetchPage(values, 1);
		},
		[fetchPage],
	);

	const handleResetFilters = useCallback(() => {
		const empty: CatalogFiltersFormValues = { q: "", genre: "", format: "" };
		void fetchPage(empty, 1);
	}, [fetchPage]);

	const pagination = data?.pagination;
	const items = data?.items ?? [];

	return (
		<div className="space-y-6">
			<CatalogFiltersForm
				initialValues={query}
				genres={data?.filters.genres ?? []}
				formats={data?.filters.formats ?? ["2D", "3D", "IMAX"]}
				hasActiveFilters={hasActiveFilters}
				isLoading={isLoading}
				onApply={handleApplyFilters}
				onReset={handleResetFilters}
			/>

			{errorState ? (
				<ErrorRecoveryAlert
					code={errorState.code}
					message={errorState.message}
					onAction={handleResetFilters}
				/>
			) : null}

			{!errorState && pagination ? (
				<div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
					<p aria-live="polite">
						{pagination.totalItems === 0
							? "0 películas encontradas"
							: `Mostrando ${items.length} de ${pagination.totalItems} películas en cartelera`}
					</p>
					{pagination.totalPages > 0 ? (
						<p className="tabular-nums">
							Página {pagination.page} de {pagination.totalPages}
						</p>
					) : null}
				</div>
			) : null}

			{!errorState && items.length === 0 ? (
				<section
					data-testid="catalog-empty-state"
					className="flex flex-col items-center justify-center gap-4 rounded-xl border border-dashed border-border bg-card/60 px-6 py-14 text-center"
				>
					<span className="flex h-12 w-12 items-center justify-center rounded-full bg-secondary text-primary">
						<Film className="h-6 w-6" aria-hidden="true" />
					</span>
					<div className="space-y-1">
						<h2 className="text-lg font-semibold text-foreground">
							No encontramos películas con estos criterios
						</h2>
						<p className="max-w-md text-sm text-muted-foreground">
							Prueba con otro título o limpia los filtros activos para explorar toda la cartelera.
						</p>
					</div>
					<Button type="button" onClick={handleResetFilters}>
						Limpiar filtros
					</Button>
				</section>
			) : null}

			{!errorState && items.length > 0 ? (
				<>
					<section
						aria-label="Resultados de cartelera"
						className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4"
					>
						{items.map((movie) => (
							<MovieCard key={movie.id} movie={movie} />
						))}
					</section>

					{pagination && pagination.totalPages > 1 ? (
						<nav
							aria-label="Paginación de cartelera"
							className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5"
						>
							<Button
								type="button"
								variant="outline"
								disabled={isLoading || page <= 1}
								onClick={() => void fetchPage(query, page - 1)}
							>
								<ChevronLeft className="h-4 w-4" aria-hidden="true" />
								<span>Anterior</span>
							</Button>

							<span className="text-sm font-medium tabular-nums text-muted-foreground">
								Página {pagination.page} de {pagination.totalPages}
							</span>

							<Button
								type="button"
								variant="outline"
								disabled={isLoading || page >= pagination.totalPages}
								onClick={() => void fetchPage(query, page + 1)}
							>
								<span>Siguiente</span>
								<ChevronRight className="h-4 w-4" aria-hidden="true" />
							</Button>
						</nav>
					) : null}
				</>
			) : null}
		</div>
	);
}
