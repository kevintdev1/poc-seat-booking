import type { IHoldRepository } from "@/features/seats/domain/hold-repository";
import type { CancelHoldResult, HoldEnvelope } from "@/features/seats/types/hold.types";
import { type ServerClock, systemClock } from "@/shared/clock/server-clock";

export interface HoldServiceOptions {
	holdTtlSeconds: number;
	holdModifyExtendsTtl: boolean;
	maxSeatsPerReservation: number;
}

const DEFAULT_OPTIONS: HoldServiceOptions = {
	holdTtlSeconds: 300,
	holdModifyExtendsTtl: false,
	maxSeatsPerReservation: 8,
};

export class HoldService {
	constructor(
		private readonly repository: IHoldRepository,
		private readonly clock: ServerClock = systemClock,
		private readonly options: HoldServiceOptions = DEFAULT_OPTIONS,
	) {}

	createHold(input: { sessionId: string; showtimeId: string; seatCodes: string[] }): HoldEnvelope {
		const nowMs = this.clock.now();
		const hold = this.repository.createHold({
			sessionId: input.sessionId,
			showtimeId: input.showtimeId,
			seatCodes: input.seatCodes,
			nowMs,
			holdTtlSeconds: this.options.holdTtlSeconds,
			maxSeatsPerReservation: this.options.maxSeatsPerReservation,
		});
		return { hold, serverNowMs: nowMs };
	}

	getHold(holdId: string, sessionId: string): HoldEnvelope {
		const nowMs = this.clock.now();
		const hold = this.repository.getHold(holdId.trim(), sessionId, nowMs);
		return { hold, serverNowMs: nowMs };
	}

	updateHoldSeats(input: { holdId: string; sessionId: string; seatCodes: string[] }): HoldEnvelope {
		const nowMs = this.clock.now();
		const hold = this.repository.updateHoldSeats({
			holdId: input.holdId.trim(),
			sessionId: input.sessionId,
			seatCodes: input.seatCodes,
			nowMs,
			holdTtlSeconds: this.options.holdTtlSeconds,
			holdModifyExtendsTtl: this.options.holdModifyExtendsTtl,
			maxSeatsPerReservation: this.options.maxSeatsPerReservation,
		});
		return { hold, serverNowMs: nowMs };
	}

	cancelHold(holdId: string, sessionId: string): CancelHoldResult {
		const nowMs = this.clock.now();
		return this.repository.cancelHold(holdId.trim(), sessionId, nowMs);
	}
}
