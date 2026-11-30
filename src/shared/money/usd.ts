export const CINEMA_CURRENCY = "USD" as const;

export function calculateSeatUnitPriceCents(
	basePriceCents: number,
	formatSurchargeCents: number,
	categorySurchargeCents: number,
): number {
	if (
		!Number.isInteger(basePriceCents) ||
		!Number.isInteger(formatSurchargeCents) ||
		!Number.isInteger(categorySurchargeCents) ||
		basePriceCents < 0 ||
		formatSurchargeCents < 0 ||
		categorySurchargeCents < 0
	) {
		throw new RangeError("Los precios en centavos deben ser enteros mayores o iguales a cero.");
	}
	return basePriceCents + formatSurchargeCents + categorySurchargeCents;
}

export function formatUsdCents(cents: number): string {
	if (!Number.isInteger(cents) || cents < 0) {
		throw new RangeError("El monto en centavos USD debe ser un entero mayor o igual a cero.");
	}
	const dollars = Math.trunc(cents / 100);
	const remainder = cents % 100;
	return `$${dollars}.${String(remainder).padStart(2, "0")}`;
}
