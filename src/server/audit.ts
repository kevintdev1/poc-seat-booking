import "server-only";

// Registro de operaciones con hora en la terminal del servidor: evidencia de EP-01 y EP-02.
// Solo se registra el prefijo de la sesión anónima, nunca datos personales.
export function audit(event: string, details: Record<string, string | number>): void {
  const fields = Object.entries(details).map(([key, value]) => `${key}=${value}`).join(" ");
  console.info(`[cinemaseat] ${new Date().toISOString()} ${event} ${fields}`);
}

export const sessionTag = (sessionId: string) => sessionId.slice(0, 8);
