import type {
	BookingStatus,
	PaymentMethod,
	ProjectionFormat,
	SeatCategory,
	SimulatedPaymentOutcome,
} from "@/shared/domain/constants";

export interface BookingSeatDetail {
	seatId: string;
	code: string;
	category: SeatCategory;
	unitPriceCents: number;
}

export interface HoldPaymentDetail {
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
	seats: BookingSeatDetail[];
	totalCents: number;
	currency: "USD";
	timeZone: "America/Guayaquil";
	expiresAtMs: number;
	remainingSeconds: number;
}

export interface ConfirmedBookingReceipt {
	bookingId: string;
	confirmationCode: string;
	status: "CONFIRMADA" | "CONFIRMADA_EN_CAJA";
	paymentMethod: PaymentMethod;
	movieId: string;
	movieTitle: string;
	showtimeId: string;
	auditoriumId: string;
	auditoriumName: string;
	format: ProjectionFormat;
	startsAtMs: number;
	startsAtIso: string;
	localDate: string;
	localTime: string;
	confirmedAtMs: number;
	confirmedAtIso: string;
	confirmedLocalDateTime: string;
	seats: BookingSeatDetail[];
	totalCents: number;
	currency: "USD";
	timeZone: "America/Guayaquil";
}

export interface SelectPaymentMethodEnvelope {
	hold: HoldPaymentDetail;
	serverNowMs: number;
}

export interface ConfirmedBookingEnvelope {
	booking: ConfirmedBookingReceipt;
}

export interface ConfirmBookingParams {
	holdId: string;
	sessionId: string;
	idempotencyKey: string;
	simulatedOutcome?: SimulatedPaymentOutcome;
	beforeCommitHook?: () => void;
}
