export { parseId } from "@/app/ui/lib/format";

// Utilidades HTTP compartidas por los Route Handlers: JSON sin caché y errores genéricos.
const NO_STORE = { "Cache-Control": "no-store" };

export function json(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: NO_STORE });
}

export function noContent(): Response {
  return new Response(null, { status: 204, headers: NO_STORE });
}

export function errorResponse(): Response {
  return json({ error: "error_interno" }, 500);
}

export function invalidRequest(): Response {
  return json({ error: "solicitud_invalida" }, 400);
}

export async function readJson(request: Request): Promise<Record<string, unknown> | undefined> {
  try {
    const body: unknown = await request.json();
    return typeof body === "object" && body !== null && !Array.isArray(body)
      ? (body as Record<string, unknown>)
      : undefined;
  } catch {
    return undefined;
  }
}
