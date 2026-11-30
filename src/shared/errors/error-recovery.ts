import type { ErrorCode } from "@/shared/errors/domain-error";

export interface ErrorRecoverySpec {
	title: string;
	defaultMessage: string;
	actionLabel: string;
	secondaryActionLabel?: string;
}

export const ERROR_RECOVERY_CATALOG: Record<ErrorCode, ErrorRecoverySpec> = {
	INVALID_PAGINATION: {
		title: "Parámetros de página no válidos",
		defaultMessage: "Los parámetros de paginación solicitados no son válidos.",
		actionLabel: "Restablecer filtros",
	},
	INVALID_CATALOG_FILTER: {
		title: "Filtros de cartelera no válidos",
		defaultMessage: "Alguno de los criterios de búsqueda o formato no es válido.",
		actionLabel: "Restablecer filtros",
	},
	INVALID_DATE: {
		title: "Fecha no válida",
		defaultMessage: "La fecha ingresada no corresponde a un día válido en el calendario.",
		actionLabel: "Restablecer filtros",
	},
	MOVIE_NOT_FOUND: {
		title: "Película no disponible",
		defaultMessage: "La película solicitada no existe o ya no está activa en cartelera.",
		actionLabel: "Volver a la cartelera",
	},
	SHOWTIME_NOT_FOUND: {
		title: "Función no encontrada",
		defaultMessage: "La función solicitada no existe en nuestra programación.",
		actionLabel: "Volver a la cartelera",
	},
	HOLD_NOT_FOUND: {
		title: "Retención no encontrada",
		defaultMessage: "No encontramos la retención solicitada.",
		actionLabel: "Volver a la cartelera",
	},
	BOOKING_NOT_FOUND: {
		title: "Comprobante no encontrado",
		defaultMessage: "No encontramos el comprobante de reserva solicitado.",
		actionLabel: "Volver a la cartelera",
	},
	SHOWTIME_UNAVAILABLE: {
		title: "Función no disponible",
		defaultMessage: "Esta función se encuentra agotada, cancelada o ya inició.",
		actionLabel: "Ver otras funciones",
	},
	SEAT_UNAVAILABLE: {
		title: "Asiento ya no disponible",
		defaultMessage: "Uno o más asientos fueron tomados por otra sesión. Actualizamos el mapa.",
		actionLabel: "Elegir otros asientos",
	},
	INVALID_SEAT_SELECTION: {
		title: "Selección fuera de rango",
		defaultMessage: "Debes elegir entre 1 y 8 asientos válidos de esta sala.",
		actionLabel: "Revisar selección",
	},
	HOLD_EXPIRED: {
		title: "Tiempo de retención vencido",
		defaultMessage: "El plazo de retención finalizó y tus asientos fueron liberados.",
		actionLabel: "Volver a seleccionar asientos",
	},
	HOLD_CANCELLED: {
		title: "Retención cancelada o reemplazada",
		defaultMessage: "Esta retención fue cancelada o reemplazada desde otra selección.",
		actionLabel: "Volver a la sala",
		secondaryActionLabel: "Ir a cartelera",
	},
	HOLD_FORBIDDEN: {
		title: "Acceso no autorizado",
		defaultMessage: "Esta reserva pertenece a otra sesión y no puede consultarse desde aquí.",
		actionLabel: "Volver a la cartelera",
	},
	CROSS_ORIGIN_FORBIDDEN: {
		title: "Solicitud bloqueada",
		defaultMessage: "La operación fue bloqueada por validación de origen.",
		actionLabel: "Volver a la cartelera",
	},
	PAYMENT_METHOD_REQUIRED: {
		title: "Selecciona una modalidad de pago",
		defaultMessage: "Elige pago digital simulado o reserva en caja antes de confirmar.",
		actionLabel: "Elegir modalidad",
	},
	INVALID_PAYMENT_METHOD: {
		title: "Modalidad de pago no válida",
		defaultMessage: "La modalidad o escenario de pago elegido no es válido.",
		actionLabel: "Elegir modalidad",
	},
	IDEMPOTENCY_KEY_REQUIRED: {
		title: "Clave de confirmación requerida",
		defaultMessage: "No se pudo validar la clave única de confirmación. Intenta de nuevo.",
		actionLabel: "Reintentar confirmación",
	},
	INVALID_REQUEST_BODY: {
		title: "Solicitud inválida",
		defaultMessage: "Revisa los datos enviados e intenta nuevamente.",
		actionLabel: "Reintentar",
	},
	PAYMENT_DECLINED: {
		title: "Pago simulado rechazado",
		defaultMessage:
			"El pago digital fue rechazado. Tus asientos siguen retenidos mientras el contador siga activo.",
		actionLabel: "Reintentar pago",
		secondaryActionLabel: "Cambiar modalidad",
	},
	PAYMENT_SIMULATION_ERROR: {
		title: "Error técnico en el pago simulado",
		defaultMessage: "Ocurrió un fallo temporal en la simulación. Tus asientos continúan retenidos.",
		actionLabel: "Reintentar pago",
		secondaryActionLabel: "Cambiar modalidad",
	},
	BOOKING_ALREADY_CONFIRMED: {
		title: "Reserva ya confirmada",
		defaultMessage: "Esta reserva ya fue confirmada y no puede modificarse.",
		actionLabel: "Ver comprobante confirmado",
	},
	IDEMPOTENCY_KEY_CONFLICT: {
		title: "Conflicto en la clave de confirmación",
		defaultMessage:
			"Generamos una nueva clave de confirmación para que puedas intentarlo de nuevo.",
		actionLabel: "Reintentar confirmación",
	},
	DATABASE_UNAVAILABLE: {
		title: "Servicio temporalmente no disponible",
		defaultMessage:
			"No pudimos conectar con el servicio. Verifica tu conexión e intenta nuevamente.",
		actionLabel: "Reintentar",
	},
};

export function getErrorRecoverySpec(code: ErrorCode | "NETWORK_ERROR"): ErrorRecoverySpec {
	if (code === "NETWORK_ERROR") {
		return {
			title: "Problema de conexión",
			defaultMessage:
				"No fue posible comunicarse con el servidor. Puedes reintentar sin perder tu progreso.",
			actionLabel: "Reintentar",
		};
	}
	return ERROR_RECOVERY_CATALOG[code];
}
