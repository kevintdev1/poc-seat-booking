import { validateExperimentalSeats } from "@/server/experimental-cinema";
import { selectionInput, fail } from "@/server/experimental-input";
import { cinemaError, cinemaJson } from "../http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<Response> {
  try {
    let body: unknown;
    try { body = await request.json(); }
    catch { fail("invalid"); }
    return cinemaJson(validateExperimentalSeats(selectionInput(body, false)), 200);
  } catch (error) { return cinemaError(error); }
}
