import { z } from "zod";
import { MAX_CATALOG_QUERY_LENGTH } from "@/features/catalog/domain/search-normalization";

export const catalogFiltersFormSchema = z.object({
	q: z
		.string()
		.max(
			MAX_CATALOG_QUERY_LENGTH,
			`La búsqueda no puede superar ${MAX_CATALOG_QUERY_LENGTH} caracteres.`,
		),
	genre: z.string(),
	format: z.enum(["", "2D", "3D", "IMAX"]),
});

export type CatalogFiltersFormValues = z.infer<typeof catalogFiltersFormSchema>;
