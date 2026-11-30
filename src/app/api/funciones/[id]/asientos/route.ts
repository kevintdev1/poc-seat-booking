import { getSeatMap } from "@/server/seats";
import { readSessionId } from "@/server/session";
import { errorResponse, json, parseId } from "@/app/api/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// RF-009, RF-010: mapa de asientos con el estado visto por esta sesión. Se consulta periódicamente.
export async function GET(_request: Request, { params }: RouteContext<"/api/funciones/[id]/asientos">) {
  try {
    const showtimeId = parseId((await params).id);
    const map = showtimeId === undefined ? undefined : getSeatMap(showtimeId, await readSessionId());
    return map ? json(map) : json({ error: "funcion_no_encontrada" }, 404);
  } catch {
    return errorResponse();
  }
}
