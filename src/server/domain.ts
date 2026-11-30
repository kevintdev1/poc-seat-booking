// Valores de dominio compartidos por esquema, datos de demostración y reglas.
export const SEAT_TYPE = {
  STANDARD: "estandar",
  PREFERRED: "preferencial",
} as const;
export type SeatType = (typeof SEAT_TYPE)[keyof typeof SEAT_TYPE];

// Supuesto IA (RN-005): el precio es la base de la función más un recargo por tipo de asiento.
export const SEAT_SURCHARGE_CENTS: Record<SeatType, number> = {
  [SEAT_TYPE.STANDARD]: 0,
  [SEAT_TYPE.PREFERRED]: 200,
};

export const SHOWTIME_FORMAT = {
  TWO_D: "2D",
  THREE_D: "3D",
} as const;
export type ShowtimeFormat = (typeof SHOWTIME_FORMAT)[keyof typeof SHOWTIME_FORMAT];

export const BASE_PRICE_CENTS: Record<ShowtimeFormat, number> = {
  [SHOWTIME_FORMAT.TWO_D]: 500,
  [SHOWTIME_FORMAT.THREE_D]: 700,
};

export const RESERVATION_STATUS = {
  CONFIRMED: "confirmada",
  PAYMENT_REJECTED: "pago_rechazado",
} as const;
export type ReservationStatus = (typeof RESERVATION_STATUS)[keyof typeof RESERVATION_STATUS];

export const PAYMENT_METHOD = {
  DIGITAL: "digital",
  BOX_OFFICE: "caja",
} as const;
export type PaymentMethod = (typeof PAYMENT_METHOD)[keyof typeof PAYMENT_METHOD];

// Decisión del equipo (RF-014 dice "mientras realiza su reserva" sin plazo ni regla de abandono):
// el bloqueo NO caduca. Solo lo libera la persona al quitar el asiento o una compra aprobada.
// Se guarda "nunca" en seat_holds.expires_at.
export const HOLD_NEVER_EXPIRES = "nunca";

// Estado de un bloqueo (seat_holds.status). Decisión del equipo (EP-01): entrar en el pago lo pasa a
// "en_pago"; si la persona sale del proceso de compra y vuelve a entrar sin pagar, queda "abandonado":
// bloqueado para siempre y para todos, también para ella.
export const HOLD_STATUS = {
  SELECTED: "seleccionado",
  IN_CHECKOUT: "en_pago",
  ABANDONED: "abandonado",
} as const;

// Estados visibles de un asiento (RF-010).
export const SEAT_STATUS = {
  AVAILABLE: "disponible",
  OCCUPIED: "ocupado",
  SELECTED: "seleccionado",
} as const;
export type SeatStatus = (typeof SEAT_STATUS)[keyof typeof SEAT_STATUS];

// Resultado elegido por la persona al simular el pago digital (RF-025).
export const SIMULATED_RESULT = {
  APPROVED: "aprobado",
  REJECTED: "rechazado",
} as const;
export type SimulatedResult = (typeof SIMULATED_RESULT)[keyof typeof SIMULATED_RESULT];

// Supuesto IA: el pago simulado tarda lo que una pasarela real, para mostrar el estado "procesando".
export const PAYMENT_PROCESSING_MS = 1_500;

// Días de cartelera generados a partir de hoy.
export const SCHEDULE_DAYS = 7;
