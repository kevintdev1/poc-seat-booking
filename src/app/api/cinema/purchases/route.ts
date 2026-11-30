import { purchaseExperimental } from "@/server/experimental-cinema";
import { purchaseInput, fail } from "@/server/experimental-input";
import { cinemaError, cinemaJson } from "../http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<Response> {
  try {
    let body: unknown;
    try { body = await request.json(); }
    catch { fail("invalid"); }
    return cinemaJson(purchaseExperimental(purchaseInput(body)), 201);
  } catch (error) { return cinemaError(error); }
}
