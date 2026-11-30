import { DomainError } from "@/shared/errors/domain-error";

export interface PaginationOptions {
	defaultPageSize: number;
	maxPageSize: number;
}

export interface RawPaginationInput {
	page?: unknown;
	pageSize?: unknown;
}

export interface NormalizedPagination {
	page: number;
	pageSize: number;
	offset: number;
}

export interface PaginationMeta extends NormalizedPagination {
	totalItems: number;
	totalPages: number;
}

function parseStrictPositiveInt(value: unknown): number | null {
	if (typeof value === "number") {
		if (!Number.isInteger(value) || value < 1) {
			return null;
		}
		return value;
	}

	if (typeof value === "string") {
		const trimmed = value.trim();
		if (!/^\d+$/.test(trimmed)) {
			return null;
		}
		const parsed = Number(trimmed);
		if (!Number.isSafeInteger(parsed) || parsed < 1) {
			return null;
		}
		return parsed;
	}

	return null;
}

export function normalizePagination(
	input: RawPaginationInput,
	options: PaginationOptions = { defaultPageSize: 12, maxPageSize: 24 },
): NormalizedPagination {
	let page = 1;
	if (input.page !== undefined && input.page !== null && input.page !== "") {
		const parsedPage = parseStrictPositiveInt(input.page);
		if (parsedPage === null) {
			throw new DomainError(
				"INVALID_PAGINATION",
				400,
				"El parámetro page debe ser un número entero mayor o igual a 1.",
			);
		}
		page = parsedPage;
	}

	let pageSize = options.defaultPageSize;
	if (input.pageSize !== undefined && input.pageSize !== null && input.pageSize !== "") {
		const parsedPageSize = parseStrictPositiveInt(input.pageSize);
		if (parsedPageSize === null || parsedPageSize > options.maxPageSize) {
			throw new DomainError(
				"INVALID_PAGINATION",
				400,
				`El parámetro pageSize debe ser un número entero entre 1 y ${options.maxPageSize}.`,
			);
		}
		pageSize = parsedPageSize;
	}

	return {
		page,
		pageSize,
		offset: (page - 1) * pageSize,
	};
}

export function calculatePaginationMeta(
	totalItems: number,
	page: number,
	pageSize: number,
): PaginationMeta {
	const safeTotal = Math.max(0, totalItems);
	const totalPages = safeTotal === 0 ? 0 : Math.ceil(safeTotal / pageSize);
	return {
		page,
		pageSize,
		totalItems: safeTotal,
		totalPages,
		offset: (page - 1) * pageSize,
	};
}
