import type { IBookingRepository } from "@/features/booking/domain/booking-repository";
import type {
	ConfirmBookingParams,
	ConfirmedBookingEnvelope,
	SelectPaymentMethodEnvelope,
} from "@/features/booking/types/booking.types";
import { type ServerClock, systemClock } from "@/shared/clock/server-clock";
import type { PaymentMethod } from "@/shared/domain/constants";

export class BookingService {
	constructor(
		private readonly repository: IBookingRepository,
		private readonly clock: ServerClock = systemClock,
	) {}

	selectPaymentMethod(input: {
		holdId: string;
		sessionId: string;
		paymentMethod: PaymentMethod;
	}): SelectPaymentMethodEnvelope {
		const nowMs = this.clock.now();
		const hold = this.repository.selectPaymentMethod({
			holdId: input.holdId.trim(),
			sessionId: input.sessionId,
			paymentMethod: input.paymentMethod,
			nowMs,
		});
		return { hold, serverNowMs: nowMs };
	}

	confirmBooking(params: ConfirmBookingParams): ConfirmedBookingEnvelope {
		const nowMs = this.clock.now();
		const booking = this.repository.confirmBooking({
			holdId: params.holdId.trim(),
			sessionId: params.sessionId,
			idempotencyKey: params.idempotencyKey,
			simulatedOutcome: params.simulatedOutcome,
			nowMs,
			beforeCommitHook: params.beforeCommitHook,
		});
		return { booking };
	}

	getConfirmedBooking(bookingId: string, sessionId: string): ConfirmedBookingEnvelope {
		const booking = this.repository.getConfirmedBooking(bookingId.trim(), sessionId);
		return { booking };
	}
}
