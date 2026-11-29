import { readCatalog } from "@/server/cinema";
import { cinemaError, cinemaJson } from "./http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET(): Response {
  try { return cinemaJson(readCatalog()); }
  catch (error) { return cinemaError(error); }
}
