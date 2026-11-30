import { describe, expect, it } from "vitest";
import {
	calculateHoldExpiresAt,
	isHoldExpired,
	mapSeatDisplayState,
	validateSeatSelection,
} from "@/features/seats/domain/seat-selection";
import { DomainError } from "@/shared/errors/domain-error";

describe("Slice 1 — Dominio puro: selección de asientos y reglas de retención (TC-SEAT-001..003)", () => {
	const validSeats = new Set(["A1", "A2", "A3", "A4", "A5", "F6", "F7", "F8", "F9", "F10"]);

	it("TC-SEAT-001: rechaza 0 asientos, duplicados, > 8 asientos y códigos inexistentes", () => {
		const invalidSelections: string[][] = [
			[],
			["F7", "F7"],
			["A1", "A2", "A3", "A4", "A5", "F6", "F7", "F8", "F9"],
			["Z99"],
		];

		for (const selection of invalidSelections) {
			try {
				validateSeatSelection(selection, validSeats, 8);
				expect.unreachable("Debió lanzar DomainError INVALID_SEAT_SELECTION");
			} catch (err) {
				expect(err).toBeInstanceOf(DomainError);
				expect((err as DomainError).code).toBe("INVALID_SEAT_SELECTION");
				expect((err as DomainError).httpStatus).toBe(400);
			}
		}

		expect(validateSeatSelection(["F7", "F8"], validSeats, 8)).toEqual(["F7", "F8"]);
	});

	it("TC-SEAT-002: calcula expiresAtMs recortado a startsAt y evalúa borde exacto de expiración", () => {
		const t0 = 1_796_000_000_000;
		const fullTtlExpires = calculateHoldExpiresAt(t0, t0 + 3_600_000, 300);
		expect(fullTtlExpires).toBe(t0 + 300_000);

		const clippedExpires = calculateHoldExpiresAt(t0, t0 + 120_000, 300);
		expect(clippedExpires).toBe(t0 + 120_000);

		expect(isHoldExpired(fullTtlExpires, fullTtlExpires - 1)).toBe(false);
		expect(isHoldExpired(fullTtlExpires, fullTtlExpires)).toBe(true);
		expect(isHoldExpired(fullTtlExpires, fullTtlExpires + 1)).toBe(true);
	});

	it("TC-SEAT-003: mapea estado de asiento e interactividad según propietario de sesión", () => {
		expect(
			mapSeatDisplayState({
				isConfirmed: false,
				holdSessionId: "sess-A",
				currentSessionId: "sess-A",
			}),
		).toEqual({
			state: "SELECCIONADO",
			isInteractive: true,
		});

		expect(
			mapSeatDisplayState({
				isConfirmed: false,
				holdSessionId: "sess-A",
				currentSessionId: "sess-B",
			}),
		).toEqual({
			state: "BLOQUEADO_TEMPORAL",
			isInteractive: false,
		});

		expect(
			mapSeatDisplayState({
				isConfirmed: false,
				holdSessionId: null,
				currentSessionId: "sess-B",
			}),
		).toEqual({
			state: "DISPONIBLE",
			isInteractive: true,
		});

		expect(
			mapSeatDisplayState({
				isConfirmed: true,
				holdSessionId: null,
				currentSessionId: "sess-A",
			}),
		).toEqual({
			state: "OCUPADO",
			isInteractive: false,
		});
	});
});
