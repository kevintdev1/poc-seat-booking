import { describe, expect, it } from "vitest";
import { generateConfirmationCode } from "@/features/booking/domain/confirmation-code";
import { calculateBookingPricing } from "@/features/booking/domain/pricing";
import { formatUsdCents } from "@/shared/money/usd";

describe("Slice 1 — Dominio puro: cálculo determinista en USD y comprobantes (TC-BOOK-001..003)", () => {
	it("TC-BOOK-001: calcula desglose 2D sin errores de punto flotante y formatea USD", () => {
		const result = calculateBookingPricing({ basePriceCents: 1000, formatSurchargeCents: 0 }, [
			{ seatId: "s-f7", code: "F7", category: "ESTANDAR", surchargeCents: 0 },
			{ seatId: "s-f8", code: "F8", category: "PREFERENCIAL", surchargeCents: 250 },
			{ seatId: "s-a1", code: "A1", category: "VIP", surchargeCents: 500 },
		]);

		expect(result.items.map((item) => item.unitPriceCents)).toEqual([1000, 1250, 1500]);
		expect(result.totalCents).toBe(3750);
		expect(formatUsdCents(result.totalCents)).toBe("$37.50");
	});

	it("TC-BOOK-002: calcula desglose IMAX con recargo de formato y categoría VIP", () => {
		const result = calculateBookingPricing({ basePriceCents: 1200, formatSurchargeCents: 400 }, [
			{ seatId: "s-v1", code: "H1", category: "VIP", surchargeCents: 500 },
			{ seatId: "s-v2", code: "H2", category: "VIP", surchargeCents: 500 },
		]);

		expect(result.items.map((item) => item.unitPriceCents)).toEqual([2100, 2100]);
		expect(formatUsdCents(result.items[0]?.unitPriceCents ?? 0)).toBe("$21.00");
		expect(result.totalCents).toBe(4200);
		expect(formatUsdCents(result.totalCents)).toBe("$42.00");
	});

	it("TC-BOOK-003: genera 1000 códigos conformes a ^CS-[A-Z2-9]{8}$ sin colisiones ni caracteres ambiguos", () => {
		const regex = /^CS-[A-Z2-9]{8}$/;
		const forbidden = /[0O1I]/;
		const generated = new Set<string>();

		for (let i = 0; i < 1000; i++) {
			const code = generateConfirmationCode();
			expect(code).toMatch(regex);
			expect(code.slice(3)).not.toMatch(forbidden);
			generated.add(code);
		}

		expect(generated.size).toBe(1000);
	});
});
