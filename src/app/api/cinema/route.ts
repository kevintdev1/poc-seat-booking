import { readExperimentalCatalog } from "@/server/experimental-cinema";
import { catalogQuery } from "@/server/experimental-input";
import { cinemaError, cinemaJson } from "./http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET(request: Request): Response {
  try { return cinemaJson(readExperimentalCatalog(catalogQuery(new URL(request.url).searchParams))); }
  catch (error) { return cinemaError(error); }
}
