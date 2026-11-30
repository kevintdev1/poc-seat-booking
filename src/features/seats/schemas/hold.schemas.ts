import { z } from "zod";

export const createHoldSchema = z.strictObject({
	showtimeId: z.string().trim().min(1, "La función es obligatoria."),
	seatCodes: z.array(z.string().trim().min(1, "El código de asiento es obligatorio.")),
});

export const updateHoldSeatsSchema = z.strictObject({
	seatCodes: z.array(z.string().trim().min(1, "El código de asiento es obligatorio.")),
});

export type CreateHoldInput = z.infer<typeof createHoldSchema>;
export type UpdateHoldSeatsInput = z.infer<typeof updateHoldSeatsSchema>;
