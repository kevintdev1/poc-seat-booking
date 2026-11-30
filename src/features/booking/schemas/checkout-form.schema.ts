import { z } from "zod";
import { PAYMENT_METHODS } from "@/shared/domain/constants";

export const checkoutFormSchema = z.object({
	paymentMethod: z.enum(PAYMENT_METHODS, {
		message: "Debes elegir una modalidad de pago para continuar.",
	}),
	digitalOutcome: z.enum(["APPROVE", "DECLINE", "ERROR"]),
});

export type CheckoutFormValues = z.infer<typeof checkoutFormSchema>;
