import type { SeatDisplayState } from "@/shared/domain/constants";
import { DomainError } from "@/shared/errors/domain-error";

export function validateSeatSelection(
	seatCodes: readonly string[],
	validSeatCodes: ReadonlySet<string>,
	maxSeatsPerReservation = 8,
): string[] {
	if (seatCodes.length === 0) {
		throw new DomainError(
			"INVALID_SEAT_SELECTION",
			400,
			"Debes seleccionar al menos 1 asiento para continuar.",
		);
	}

	if (seatCodes.length > maxSeatsPerReservation) {
		throw new DomainError(
			"INVALID_SEAT_SELECTION",
			400,
			`Puedes seleccionar un máximo de ${maxSeatsPerReservation} asientos por reserva.`,
		);
	}

	const seen = new Set<string>();
	const normalized: string[] = [];

	for (const rawCode of seatCodes) {
		const code = rawCode.trim();
		if (code.length === 0 || !validSeatCodes.has(code)) {
			throw new DomainError(
				"INVALID_SEAT_SELECTION",
				400,
				`El asiento "${rawCode}" no pertenece a la sala de esta función.`,
			);
		}
		if (seen.has(code)) {
			throw new DomainError(
				"INVALID_SEAT_SELECTION",
				400,
				`El asiento "${code}" está duplicado en la selección.`,
			);
		}
		seen.add(code);
		normalized.push(code);
	}

	return normalized;
}

export function calculateHoldExpiresAt(
	nowMs: number,
	startsAtMs: number,
	holdTtlSeconds = 300,
): number {
	return Math.min(nowMs + holdTtlSeconds * 1000, startsAtMs);
}

export function isHoldExpired(expiresAtMs: number, nowMs: number): boolean {
	return nowMs >= expiresAtMs;
}

export function mapSeatDisplayState(input: {
	isConfirmed: boolean;
	holdSessionId: string | null;
	currentSessionId: string;
}): { state: SeatDisplayState; isInteractive: boolean } {
	if (input.isConfirmed) {
		return { state: "OCUPADO", isInteractive: false };
	}

	if (input.holdSessionId !== null) {
		if (input.holdSessionId === input.currentSessionId) {
			return { state: "SELECCIONADO", isInteractive: true };
		}
		return { state: "BLOQUEADO_TEMPORAL", isInteractive: false };
	}

	return { state: "DISPONIBLE", isInteractive: true };
}
