import { purchase, validatePurchase } from "@/server/cinema-purchase";
import { CINEMA_FAILURE, CinemaFailure } from "@/server/cinema";
import { cinemaError, cinemaJson } from "../http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<Response> {
  try {
    let body: unknown;
    try { body = await request.json(); }
    catch { throw new CinemaFailure(CINEMA_FAILURE.invalid); }
    return cinemaJson(purchase(validatePurchase(body)), 201);
  } catch (error) { return cinemaError(error); }
}
