import { withAppDatabase } from "@/db/app-db";
import { CatalogExplorer } from "@/features/catalog/components/catalog-explorer";
import { SqliteCatalogRepository } from "@/features/catalog/repositories/sqlite-catalog.repository";
import type { CatalogFiltersFormValues } from "@/features/catalog/schemas/catalog-filters.schema";
import { CatalogService } from "@/features/catalog/services/catalog.service";
import type { CatalogPageResult } from "@/features/catalog/types/catalog.types";
import { PROJECTION_FORMATS, type ProjectionFormat } from "@/shared/domain/constants";
import { DomainError, type ErrorCode } from "@/shared/errors/domain-error";

export const dynamic = "force-dynamic";

interface HomePageProps {
	searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function firstParam(value: string | string[] | undefined): string {
	return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

function toSafeFormat(value: string): "" | ProjectionFormat {
	return (PROJECTION_FORMATS as readonly string[]).includes(value)
		? (value as ProjectionFormat)
		: "";
}

export default async function HomePage({ searchParams }: HomePageProps) {
	const raw = await searchParams;
	const rawPage = firstParam(raw.page);
	const rawPageSize = firstParam(raw.pageSize);
	const rawQ = firstParam(raw.q);
	const rawGenre = firstParam(raw.genre);
	const rawFormat = firstParam(raw.format);

	let initialData: CatalogPageResult | null = null;
	let initialError: { code: ErrorCode; message: string } | null = null;

	try {
		initialData = withAppDatabase((db, config) => {
			const service = new CatalogService(new SqliteCatalogRepository(db), {
				defaultPageSize: config.defaultPageSize,
				maxPageSize: config.maxPageSize,
			});
			return service.listMovies({
				page: rawPage || undefined,
				pageSize: rawPageSize || undefined,
				q: rawQ || undefined,
				genre: rawGenre || undefined,
				format: rawFormat || undefined,
			});
		});
	} catch (error) {
		if (error instanceof DomainError) {
			initialError = { code: error.code, message: error.message };
		} else {
			initialError = {
				code: "DATABASE_UNAVAILABLE",
				message: "No fue posible cargar la cartelera en este momento.",
			};
		}
	}

	const initialQuery: CatalogFiltersFormValues = {
		q: rawQ,
		genre: rawGenre,
		format: toSafeFormat(rawFormat),
	};

	return (
		<main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
			<section className="space-y-2">
				<h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
					Cartelera en salas
				</h1>
				<p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
					Explora las funciones programadas en Guayaquil, elige tus asientos con bloqueo temporal de
					5 minutos y confirma tu reserva al instante.
				</p>
			</section>

			<CatalogExplorer
				initialData={initialData}
				initialQuery={initialQuery}
				initialError={initialError}
			/>
		</main>
	);
}
