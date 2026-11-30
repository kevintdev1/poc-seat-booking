import { readExperimentalAvailability } from "@/server/experimental-cinema";
import { fail, flowContext } from "@/server/experimental-input";
import type { CinemaEventName, CinemaEventPayloads } from "../../../contracts";
import { cinemaError, type CinemaRouteContext } from "../../../http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request, context: CinemaRouteContext): Promise<Response> {
  try {
    const { id } = await context.params;
    const viewer = flowContext(new URL(request.url).searchParams);
    const initial = readExperimentalAvailability(id, viewer);
    // Carrera deliberada: nunca se abre SSE para estas funciones.
    if (initial.function.scenario === "race") fail("conflict");
    const encoder = new TextEncoder();
    let dispose = () => {};
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        let stopped = false;
        let timer: ReturnType<typeof setInterval> | undefined = undefined;
        let revision = initial.revision;
        function send<Name extends CinemaEventName>(name: Name, data: CinemaEventPayloads[Name]) {
          controller.enqueue(encoder.encode(`event: ${name}\ndata: ${JSON.stringify(data)}\n\n`));
        }
        function cleanup() {
          if (stopped) return;
          stopped = true;
          clearInterval(timer);
          request.signal.removeEventListener("abort", onAbort);
        }
        function onAbort() {
          cleanup();
          controller.close();
        }
        dispose = cleanup;
        request.signal.addEventListener("abort", onAbort, { once: true });
        if (request.signal.aborted) { onAbort(); return; }
        send("availability", initial);
        // Se consulta SQLite compartido, sin conexión retenida ni bus de memoria.
        // Si hay contrapresión no se acumulan instantáneas: la siguiente lee el estado actual.
        timer = setInterval(() => {
          if (stopped || (controller.desiredSize ?? 0) <= 0) return;
          try {
            const snapshot = readExperimentalAvailability(id, viewer);
            if (snapshot.revision !== revision) {
              send("availability", snapshot);
              revision = snapshot.revision;
            }
          } catch {
            send("unavailable", { error: "Disponibilidad no disponible" });
            cleanup();
            controller.close();
          }
        }, 750);
        timer.unref();
      },
      cancel() { dispose(); },
    });
    return new Response(stream, {
      headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-store" },
    });
  } catch (error) { return cinemaError(error); }
}
