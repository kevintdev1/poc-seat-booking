// Formatos visibles en español; los valores llegan del servidor como texto local o centavos.
const currency = new Intl.NumberFormat("es-EC", { style: "currency", currency: "USD" });

export function formatPrice(cents: number): string {
  return currency.format(cents / 100);
}

// "2026-11-29" o "2026-11-29 19:30" → Date local sin depender de la zona del navegador.
function parseLocal(value: string): Date {
  return new Date(`${value.slice(0, 10)}T${value.slice(11, 16) || "00:00"}`);
}

export function formatLongDate(value: string): string {
  return new Intl.DateTimeFormat("es-EC", { weekday: "long", day: "numeric", month: "long" }).format(parseLocal(value));
}

export function formatWeekday(value: string): string {
  return new Intl.DateTimeFormat("es-EC", { weekday: "short" }).format(parseLocal(value));
}

// Hora local de un instante ISO (vencimiento de bloqueos).
export function formatClock(iso: string): string {
  return new Date(iso).toLocaleTimeString("es-EC", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
}

// El dominio guarda "estandar" sin tilde; la interfaz lo muestra bien escrito.
export function formatSeatType(type: string): string {
  return type === "estandar" ? "estándar" : type;
}

export function formatTime(value: string): string {
  return value.slice(11, 16);
}

// Ids de ruta o JSON: solo enteros positivos; cualquier otra cosa se trata como inexistente.
export function parseId(value: unknown): number | undefined {
  if (typeof value === "number") return Number.isSafeInteger(value) && value > 0 ? value : undefined;
  return typeof value === "string" && /^[1-9]\d{0,8}$/u.test(value) ? Number(value) : undefined;
}
