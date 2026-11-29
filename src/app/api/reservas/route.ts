import { PAYMENT_METHOD, SIMULATED_RESULT, type PaymentMethod, type SimulatedResult } from "@/server/domain";
import { CHECKOUT_ERROR, checkout } from "@/server/reservations";
import { readSessionId } from "@/server/session";
import { errorResponse, invalidRequest, json, parseId, readJson } from "@/app/api/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const STATUS_BY_ERROR = {
  [CHECKOUT_ERROR.SHOWTIME_NOT_FOUND]: 404,
  [CHECKOUT_ERROR.SHOWTIME_UNAVAILABLE]: 409,
  [CHECKOUT_ERROR.EMPTY_SELECTION]: 409,
  [CHECKOUT_ERROR.SEATS_UNAVAILABLE]: 409,
};

const METHODS: unknown[] = Object.values(PAYMENT_METHOD);
const RESULTS: unknown[] = Object.values(SIMULATED_RESULT);

// RF-015, RF-023 a RF-027: paga la selección vigente de la sesión con la modalidad elegida.
export async function POST(request: Request) {
  try {
    const body = await readJson(request);
    const showtimeId = parseId(body?.showtimeId);
    const paymentMethod = body?.paymentMethod;
    const simulatedResult = body?.simulatedResult ?? SIMULATED_RESULT.APPROVED;
    if (showtimeId === undefined || !METHODS.includes(paymentMethod) || !RESULTS.includes(simulatedResult)) {
      return invalidRequest();
    }

    const sessionId = await readSessionId();
    if (!sessionId) return json({ error: CHECKOUT_ERROR.EMPTY_SELECTION }, 409);

    const result = await checkout(showtimeId, sessionId, paymentMethod as PaymentMethod, simulatedResult as SimulatedResult);
    return result.ok
      ? json({ code: result.code, status: result.status }, 201)
      : json({ error: result.error }, STATUS_BY_ERROR[result.error]);
  } catch {
    return errorResponse();
  }
}
