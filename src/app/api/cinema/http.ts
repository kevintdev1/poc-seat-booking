import { CINEMA_FAILURE, CinemaFailure } from "@/server/cinema";
import type { CinemaError } from "./contracts";

export function cinemaJson(value: unknown, status = 200): Response {
  return Response.json(value, { status, headers: { "Cache-Control": "no-store" } });
}

export function cinemaError(error: unknown): Response {
  if (error instanceof CinemaFailure) {
    switch (error.reason) {
      case CINEMA_FAILURE.invalid: return cinemaJson({ error: "Solicitud de compra inválida" } satisfies CinemaError, 400);
      case CINEMA_FAILURE.missing: return cinemaJson({ error: "Función o asiento no encontrado" } satisfies CinemaError, 404);
      case CINEMA_FAILURE.conflict: return cinemaJson({ error: "Conflicto de compra: revisa los asientos y la solicitud" } satisfies CinemaError, 409);
      case CINEMA_FAILURE.payment: return cinemaJson({ error: "El pago simulado no fue exitoso" } satisfies CinemaError, 422);
    }
  }
  return cinemaJson({ error: "Servicio no disponible" } satisfies CinemaError, 503);
}

export type CinemaRouteContext = { params: Promise<{ id: string }> };
