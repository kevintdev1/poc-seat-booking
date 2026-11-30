import { DomainError } from "@/shared/errors/domain-error";

export const CINEMA_TIMEZONE = "America/Guayaquil" as const;
// Ecuador (America/Guayaquil) mantiene UTC-5 fijo todo el año (sin horario de verano).
const GUAYAQUIL_UTC_OFFSET_HOURS = 5;
const DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

export interface GuayaquilDateRange {
	date: string;
	startUtcMs: number;
	endUtcMs: number;
}

export function parseGuayaquilDateRange(rawDate: string): GuayaquilDateRange {
	const match = DATE_REGEX.exec(rawDate);
	if (!match) {
		throw new DomainError("INVALID_DATE", 400, "La fecha debe tener el formato válido YYYY-MM-DD.");
	}

	const year = Number(match[1]);
	const month = Number(match[2]);
	const day = Number(match[3]);

	if (month < 1 || month > 12 || day < 1 || day > 31) {
		throw new DomainError("INVALID_DATE", 400, "La fecha solicitada no existe en el calendario.");
	}

	const candidate = new Date(Date.UTC(year, month - 1, day));
	if (
		candidate.getUTCFullYear() !== year ||
		candidate.getUTCMonth() !== month - 1 ||
		candidate.getUTCDate() !== day
	) {
		throw new DomainError("INVALID_DATE", 400, "La fecha solicitada no existe en el calendario.");
	}

	const startUtcMs = Date.UTC(year, month - 1, day, GUAYAQUIL_UTC_OFFSET_HOURS, 0, 0, 0);
	const endUtcMs = Date.UTC(year, month - 1, day + 1, GUAYAQUIL_UTC_OFFSET_HOURS, 0, 0, 0);

	return {
		date: rawDate,
		startUtcMs,
		endUtcMs,
	};
}

export function toGuayaquilDateKey(epochMs: number): string {
	const shifted = new Date(epochMs - GUAYAQUIL_UTC_OFFSET_HOURS * 3_600_000);
	const year = shifted.getUTCFullYear();
	const month = String(shifted.getUTCMonth() + 1).padStart(2, "0");
	const day = String(shifted.getUTCDate()).padStart(2, "0");
	return `${year}-${month}-${day}`;
}

export function formatGuayaquilDate(epochMs: number): string {
	return new Intl.DateTimeFormat("es-EC", {
		timeZone: CINEMA_TIMEZONE,
		weekday: "short",
		day: "2-digit",
		month: "short",
		year: "numeric",
	}).format(new Date(epochMs));
}

export function formatGuayaquilTime(epochMs: number): string {
	return new Intl.DateTimeFormat("es-EC", {
		timeZone: CINEMA_TIMEZONE,
		hour: "2-digit",
		minute: "2-digit",
		hour12: false,
	}).format(new Date(epochMs));
}

export function formatGuayaquilDateTime(epochMs: number): string {
	return `${formatGuayaquilDate(epochMs)} · ${formatGuayaquilTime(epochMs)}`;
}
