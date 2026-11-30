import { z } from "zod";
import { PAYMENT_METHODS, SIMULATED_PAYMENT_OUTCOMES } from "@/shared/domain/constants";

export const selectPaymentMethodSchema = z.strictObject({
	paymentMethod: z.enum(PAYMENT_METHODS),
});

export const confirmBookingSchema = z.strictObject({
	simulatedOutcome: z.enum(SIMULATED_PAYMENT_OUTCOMES).optional(),
});

export type SelectPaymentMethodInput = z.infer<typeof selectPaymentMethodSchema>;
export type ConfirmBookingInput = z.infer<typeof confirmBookingSchema>;
