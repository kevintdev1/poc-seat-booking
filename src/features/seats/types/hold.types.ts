import type {
	BookingStatus,
	PaymentMethod,
	ProjectionFormat,
	SeatCategory,
} from "@/shared/domain/constants";

export interface HoldSeatDetail {
	seatId: string;
	code: string;
	rowLabel: string;
	colNumber: number;
	category: SeatCategory;
	unitPriceCents: number;
}

export interface HoldDetail {
	holdId: string;
	showtimeId: string;
	movieId: string;
	movieTitle: string;
	auditoriumId: string;
	auditoriumName: string;
	startsAtMs: number;
	startsAtIso: string;
	localDate: string;
	localTime: string;
	format: ProjectionFormat;
	status: BookingStatus;
	paymentMethod: PaymentMethod | null;
	seats: HoldSeatDetail[];
	totalCents: number;
	currency: "USD";
	timeZone: "America/Guayaquil";
	expiresAtMs: number;
	remainingSeconds: number;
}

export interface HoldEnvelope {
	hold: HoldDetail;
	serverNowMs: number;
}

export interface CancelHoldResult {
	holdId: string;
	status: "CANCELADA";
	releasedSeatCodes: string[];
}
