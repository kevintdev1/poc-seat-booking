import "server-only";

import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";

// Supuesto IA: sin autenticación (excluida), cada navegador se identifica con una
// cookie anónima. Solo sirve para saber de quién es cada bloqueo y reserva.
const SESSION_COOKIE = "cinemaseat_sesion";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/u;

export async function readSessionId(): Promise<string | undefined> {
  const value = (await cookies()).get(SESSION_COOKIE)?.value;
  return value && UUID.test(value) ? value : undefined;
}

// Solo en Route Handlers o Server Actions: Next no permite escribir cookies al renderizar.
export async function ensureSessionId(): Promise<string> {
  const existing = await readSessionId();
  if (existing) return existing;
  const sessionId = randomUUID();
  (await cookies()).set(SESSION_COOKIE, sessionId, { httpOnly: true, sameSite: "lax", path: "/" });
  return sessionId;
}
