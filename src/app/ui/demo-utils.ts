import type { CinemaFunction, Seat } from "@/app/api/cinema/contracts";

export const STAGE = { catalog: "catalog", details: "details", seats: "seats", summary: "summary", payment: "payment", confirmed: "confirmed" } as const;
export type Stage = (typeof STAGE)[keyof typeof STAGE];
export const TITLES: Record<Stage, string> = {
  catalog: "Elige tu próxima historia", details: "Película y función", seats: "Encuentra tu lugar",
  summary: "Revisa tu selección", payment: "Pago simulado", confirmed: "Reserva confirmada",
};
export const money = (cents: number) => new Intl.NumberFormat("es", { style: "currency", currency: "USD" }).format(cents / 100);
export const seatName = (seat: Pick<Seat, "row" | "number">) => `${seat.row}${seat.number}`;
export const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("es");
export const functionLabel = (showing: CinemaFunction) => `${showing.date} · ${showing.time} · ${showing.roomName} · ${showing.format}`;
