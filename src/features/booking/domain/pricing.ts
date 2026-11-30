import type { SeatCategory } from "@/shared/domain/constants";
import { calculateSeatUnitPriceCents, formatUsdCents } from "@/shared/money/usd";

export interface ShowtimePricingInput {
	basePriceCents: number;
	formatSurchargeCents: number;
}

export interface SeatPricingInput {
	seatId: string;
	code: string;
	category: SeatCategory;
	surchargeCents: number;
}

export interface PricedSeatItem {
	seatId: string;
	code: string;
	category: SeatCategory;
	unitPriceCents: number;
	formattedUnitPrice: string;
}

export interface BookingPricingSummary {
	items: PricedSeatItem[];
	totalCents: number;
	formattedTotal: string;
}

export function calculateBookingPricing(
	showtime: ShowtimePricingInput,
	seats: readonly SeatPricingInput[],
): BookingPricingSummary {
	let totalCents = 0;
	const items: PricedSeatItem[] = seats.map((seat) => {
		const unitPriceCents = calculateSeatUnitPriceCents(
			showtime.basePriceCents,
			showtime.formatSurchargeCents,
			seat.surchargeCents,
		);
		totalCents += unitPriceCents;
		return {
			seatId: seat.seatId,
			code: seat.code,
			category: seat.category,
			unitPriceCents,
			formattedUnitPrice: formatUsdCents(unitPriceCents),
		};
	});

	return {
		items,
		totalCents,
		formattedTotal: formatUsdCents(totalCents),
	};
}
