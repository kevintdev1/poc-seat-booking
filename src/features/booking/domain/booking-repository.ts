import type {
	ConfirmedBookingReceipt,
	HoldPaymentDetail,
} from "@/features/booking/types/booking.types";
import type { PaymentMethod, SimulatedPaymentOutcome } from "@/shared/domain/constants";

export interface SelectPaymentMethodRepoParams {
	holdId: string;
	sessionId: string;
	paymentMethod: PaymentMethod;
	nowMs: number;
}

export interface ConfirmBookingRepoParams {
	holdId: string;
	sessionId: string;
	idempotencyKey: string;
	simulatedOutcome?: SimulatedPaymentOutcome;
	nowMs: number;
	beforeCommitHook?: () => void;
}

export interface IBookingRepository {
	selectPaymentMethod(params: SelectPaymentMethodRepoParams): HoldPaymentDetail;
	confirmBooking(params: ConfirmBookingRepoParams): ConfirmedBookingReceipt;
	getConfirmedBooking(bookingId: string, sessionId: string): ConfirmedBookingReceipt;
}
