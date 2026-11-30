"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import {
	type CatalogFiltersFormValues,
	catalogFiltersFormSchema,
} from "@/features/catalog/schemas/catalog-filters.schema";

export interface UseCatalogFiltersFormParams {
	initialValues: CatalogFiltersFormValues;
	onApply: (values: CatalogFiltersFormValues) => void;
	onReset: () => void;
}

export function useCatalogFiltersForm({
	initialValues,
	onApply,
	onReset,
}: UseCatalogFiltersFormParams) {
	const {
		register,
		handleSubmit,
		reset,
		formState: { errors, isSubmitting },
	} = useForm<CatalogFiltersFormValues>({
		resolver: zodResolver(catalogFiltersFormSchema),
		defaultValues: initialValues,
	});

	useEffect(() => {
		reset(initialValues);
	}, [initialValues, reset]);

	const onSubmit = (values: CatalogFiltersFormValues) => {
		onApply({
			q: values.q.trim(),
			genre: values.genre,
			format: values.format,
		});
	};

	const handleClear = () => {
		reset({ q: "", genre: "", format: "" });
		onReset();
	};

	return {
		register,
		handleSubmit,
		onSubmit,
		handleClear,
		errors,
		isSubmitting,
	};
}
