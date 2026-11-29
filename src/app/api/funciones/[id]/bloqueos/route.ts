import { HOLD_ERROR, holdSeat, releaseSeats } from "@/server/seats";
import { ensureSessionId, readSessionId } from "@/server/session";
import { errorResponse, invalidRequest, json, noContent, parseId, readJson } from "@/app/api/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const STATUS_BY_ERROR = {
  [HOLD_ERROR.SHOWTIME_NOT_FOUND]: 404,
  [HOLD_ERROR.SEAT_NOT_FOUND]: 404,
  [HOLD_ERROR.SHOWTIME_UNAVAILABLE]: 409,
  [HOLD_ERROR.SEAT_OCCUPIED]: 409,
};

// RF-011, RF-014: bloquea un asiento para esta sesión durante el TTL acordado.
export async function POST(request: Request, { params }: RouteContext<"/api/funciones/[id]/bloqueos">) {
  try {
    const showtimeId = parseId((await params).id);
    const seatId = parseId((await readJson(request))?.seatId);
    if (showtimeId === undefined || seatId === undefined) return invalidRequest();

    const result = holdSeat(showtimeId, seatId, await ensureSessionId());
    return result.ok
      ? json({ seatId, expiresAt: result.expiresAt }, 201)
      : json({ error: result.error }, STATUS_BY_ERROR[result.error]);
  } catch {
    return errorResponse();
  }
}

// RF-012: ?seatId=N quita un asiento; sin parámetro quita toda la selección propia.
export async function DELETE(request: Request, { params }: RouteContext<"/api/funciones/[id]/bloqueos">) {
  try {
    const showtimeId = parseId((await params).id);
    const rawSeatId = new URL(request.url).searchParams.get("seatId");
    const seatId = rawSeatId === null ? undefined : parseId(rawSeatId);
    if (showtimeId === undefined || (rawSeatId !== null && seatId === undefined)) return invalidRequest();

    const sessionId = await readSessionId();
    if (sessionId) releaseSeats(showtimeId, sessionId, seatId);
    return noContent();
  } catch {
    return errorResponse();
  }
}
