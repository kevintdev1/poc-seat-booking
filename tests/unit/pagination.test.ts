import { describe, expect, it } from "vitest";
import { calculatePaginationMeta, normalizePagination } from "@/features/catalog/domain/pagination";
import {
	escapeSqlLikePattern,
	normalizeSpanishSearchText,
	validateCatalogFilters,
} from "@/features/catalog/domain/search-normalization";
import { parseGuayaquilDateRange } from "@/shared/date/guayaquil-date";
import { DomainError } from "@/shared/errors/domain-error";

describe("Slice 1 — Dominio puro: paginación, búsqueda y fechas (TC-CAT-001..004, 021, 022)", () => {
	it("TC-CAT-001: normaliza parámetros vacíos a page=1, pageSize=12, offset=0", () => {
		expect(normalizePagination({}, { defaultPageSize: 12, maxPageSize: 24 })).toEqual({
			page: 1,
			pageSize: 12,
			offset: 0,
		});
	});

	it("TC-CAT-002: calcula metadatos de paginación para totalItems=25 y totalItems=0", () => {
		expect(calculatePaginationMeta(25, 1, 12)).toEqual({
			page: 1,
			pageSize: 12,
			totalItems: 25,
			totalPages: 3,
			offset: 0,
		});
		expect(calculatePaginationMeta(25, 2, 12)).toEqual({
			page: 2,
			pageSize: 12,
			totalItems: 25,
			totalPages: 3,
			offset: 12,
		});
		expect(calculatePaginationMeta(25, 3, 12)).toEqual({
			page: 3,
			pageSize: 12,
			totalItems: 25,
			totalPages: 3,
			offset: 24,
		});
		expect(calculatePaginationMeta(0, 1, 12)).toEqual({
			page: 1,
			pageSize: 12,
			totalItems: 0,
			totalPages: 0,
			offset: 0,
		});
	});

	it("TC-CAT-003: rechaza parámetros inválidos de paginación con DomainError INVALID_PAGINATION", () => {
		const invalidCases = [
			{ page: 0 },
			{ page: -2 },
			{ page: 1.5 },
			{ page: "abc" },
			{ pageSize: 0 },
			{ pageSize: -1 },
			{ pageSize: 25 },
			{ pageSize: "100" },
		];

		for (const input of invalidCases) {
			expect(() => normalizePagination(input, { defaultPageSize: 12, maxPageSize: 24 })).toThrow(
				DomainError,
			);
			try {
				normalizePagination(input, { defaultPageSize: 12, maxPageSize: 24 });
			} catch (err) {
				expect(err).toBeInstanceOf(DomainError);
				expect((err as DomainError).code).toBe("INVALID_PAGINATION");
				expect((err as DomainError).httpStatus).toBe(400);
			}
		}
	});

	it("TC-CAT-004: normaliza búsqueda sin tildes en español y escapa comodines LIKE", () => {
		expect(normalizeSpanishSearchText("  Acción 100% _test'  ")).toBe("accion 100% _test'");
		expect(normalizeSpanishSearchText("El Niño de Córcega")).toBe("el nino de corcega");
		expect(escapeSqlLikePattern(normalizeSpanishSearchText("  Acción 100% _test\\ '  "))).toBe(
			"accion 100\\% \\_test\\\\ '",
		);
	});

	it("TC-CAT-021: valida filtros de catálogo rechazando formato inválido o q > 100 chars", () => {
		expect(validateCatalogFilters({ q: "   " })).toEqual({
			q: undefined,
			qNormalized: undefined,
			genre: undefined,
			format: undefined,
		});

		expect(
			validateCatalogFilters({ q: " Acción ", genre: "Ciencia Ficción", format: "IMAX" }),
		).toEqual({
			q: "Acción",
			qNormalized: "accion",
			genre: "Ciencia Ficción",
			format: "IMAX",
		});

		for (const invalid of [{ format: "4DX" }, { q: "a".repeat(101) }]) {
			try {
				validateCatalogFilters(invalid);
				expect.unreachable("Debió lanzar DomainError");
			} catch (err) {
				expect(err).toBeInstanceOf(DomainError);
				expect((err as DomainError).code).toBe("INVALID_CATALOG_FILTER");
				expect((err as DomainError).httpStatus).toBe(400);
			}
		}
	});

	it("TC-CAT-022: calcula rango epoch UTC para fecha en America/Guayaquil y rechaza fechas inexistentes", () => {
		const range = parseGuayaquilDateRange("2026-12-01");
		expect(range).toEqual({
			date: "2026-12-01",
			startUtcMs: Date.parse("2026-12-01T05:00:00.000Z"),
			endUtcMs: Date.parse("2026-12-02T05:00:00.000Z"),
		});

		for (const invalidDate of ["2026-02-30", "2026-13-01", "abc", "2026-1-1", ""]) {
			try {
				parseGuayaquilDateRange(invalidDate);
				expect.unreachable(`Debió rechazar fecha inválida: ${invalidDate}`);
			} catch (err) {
				expect(err).toBeInstanceOf(DomainError);
				expect((err as DomainError).code).toBe("INVALID_DATE");
				expect((err as DomainError).httpStatus).toBe(400);
			}
		}
	});
});
