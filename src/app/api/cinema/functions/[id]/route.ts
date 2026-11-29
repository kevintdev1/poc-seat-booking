import { readAvailability } from "@/server/cinema";
import { cinemaError, cinemaJson, type CinemaRouteContext } from "../../http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: CinemaRouteContext): Promise<Response> {
  try {
    const { id } = await context.params;
    return cinemaJson(readAvailability(id));
  } catch (error) { return cinemaError(error); }
}
