import { readExperimentalAvailability } from "@/server/experimental-cinema";
import { flowContext } from "@/server/experimental-input";
import { cinemaError, cinemaJson, type CinemaRouteContext } from "../../http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request, context: CinemaRouteContext): Promise<Response> {
  try {
    const { id } = await context.params;
    return cinemaJson(readExperimentalAvailability(id, flowContext(new URL(request.url).searchParams)));
  } catch (error) { return cinemaError(error); }
}
