"use client";

import { RotateCcw, Search } from "lucide-react";
import { useCatalogFiltersForm } from "@/features/catalog/hooks/useCatalogFiltersForm";
import type { CatalogFiltersFormValues } from "@/features/catalog/schemas/catalog-filters.schema";
import { Button } from "@/shared/components/ui/button";
import { InputField } from "@/shared/components/ui/forms/input-field";
import { SelectField } from "@/shared/components/ui/forms/select-field";
import type { ProjectionFormat } from "@/shared/domain/constants";

export interface CatalogFiltersFormProps {
	initialValues: CatalogFiltersFormValues;
	genres: readonly string[];
	formats: readonly ProjectionFormat[];
	hasActiveFilters: boolean;
	isLoading: boolean;
	onApply: (values: CatalogFiltersFormValues) => void;
	onReset: () => void;
}

export function CatalogFiltersForm({
	initialValues,
	genres,
	formats,
	hasActiveFilters,
	isLoading,
	onApply,
	onReset,
}: CatalogFiltersFormProps) {
	const { register, handleSubmit, onSubmit, handleClear, errors } = useCatalogFiltersForm({
		initialValues,
		onApply,
		onReset,
	});

	const genreOptions = genres.map((genre) => ({ value: genre, label: genre }));
	const formatOptions = formats.map((format) => ({ value: format, label: format }));

	return (
		<form
			onSubmit={handleSubmit(onSubmit)}
			aria-label="Filtrar cartelera de películas"
			className="grid gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-[1fr_200px_160px_auto]"
		>
			<InputField
				id="catalog-search"
				label="Buscar película"
				type="search"
				placeholder="Ej. Dune, Acción, Córcega..."
				error={errors.q?.message}
				{...register("q")}
			/>

			<SelectField
				id="catalog-genre"
				label="Género"
				placeholderOption="Todos los géneros"
				options={genreOptions}
				error={errors.genre?.message}
				{...register("genre", {
					onChange: () => {
						void handleSubmit(onSubmit)();
					},
				})}
			/>

			<SelectField
				id="catalog-format"
				label="Formato"
				placeholderOption="Todos"
				options={formatOptions}
				error={errors.format?.message}
				{...register("format", {
					onChange: () => {
						void handleSubmit(onSubmit)();
					},
				})}
			/>

			<div className="flex items-end gap-2">
				<Button type="submit" disabled={isLoading} className="min-h-10 flex-1 lg:flex-none">
					<Search className="h-4 w-4" aria-hidden="true" />
					<span>Buscar</span>
				</Button>
				{hasActiveFilters ? (
					<Button
						type="button"
						variant="outline"
						onClick={handleClear}
						disabled={isLoading}
						className="min-h-10"
					>
						<RotateCcw className="h-4 w-4" aria-hidden="true" />
						<span>Limpiar</span>
					</Button>
				) : null}
			</div>
		</form>
	);
}
