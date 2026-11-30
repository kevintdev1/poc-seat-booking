export const PROJECTION_FORMATS = ["2D", "3D", "IMAX"] as const;
export type ProjectionFormat = (typeof PROJECTION_FORMATS)[number];

export const SEAT_CATEGORIES = ["ESTANDAR", "PREFERENCIAL", "VIP"] as const;
export type SeatCategory = (typeof SEAT_CATEGORIES)[number];

export const MOVIE_STATUSES = ["ACTIVA", "INACTIVA"] as const;
export type MovieStatus = (typeof MOVIE_STATUSES)[number];

export const SHOWTIME_STATUSES = ["DISPONIBLE", "AGOTADA", "FINALIZADA", "CANCELADA"] as const;
export type ShowtimeStatus = (typeof SHOWTIME_STATUSES)[number];

export const SEAT_DISPLAY_STATES = [
	"DISPONIBLE",
	"SELECCIONADO",
	"BLOQUEADO_TEMPORAL",
	"OCUPADO",
] as const;
export type SeatDisplayState = (typeof SEAT_DISPLAY_STATES)[number];

export const BOOKING_STATUSES = [
	"RETENIDA",
	"CONFIRMADA",
	"CONFIRMADA_EN_CAJA",
	"EXPIRADA",
	"CANCELADA",
] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const PAYMENT_METHODS = ["DIGITAL", "EN_CAJA"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const SIMULATED_PAYMENT_OUTCOMES = [
	"APPROVE",
	"DECLINE",
	"ERROR",
	"ISSUE_BOX_OFFICE",
] as const;
export type SimulatedPaymentOutcome = (typeof SIMULATED_PAYMENT_OUTCOMES)[number];
