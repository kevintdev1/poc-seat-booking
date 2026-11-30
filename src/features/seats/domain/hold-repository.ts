import type { CancelHoldResult, HoldDetail } from "@/features/seats/types/hold.types";

export interface CreateHoldRepoParams {
	sessionId: string;
	showtimeId: string;
	seatCodes: string[];
	nowMs: number;
	holdTtlSeconds: number;
	maxSeatsPerReservation: number;
}

export interface UpdateHoldSeatsRepoParams {
	holdId: string;
	sessionId: string;
	seatCodes: string[];
	nowMs: number;
	holdTtlSeconds: number;
	holdModifyExtendsTtl: boolean;
	maxSeatsPerReservation: number;
}

export interface IHoldRepository {
	createHold(params: CreateHoldRepoParams): HoldDetail;
	getHold(holdId: string, sessionId: string, nowMs: number): HoldDetail;
	updateHoldSeats(params: UpdateHoldSeatsRepoParams): HoldDetail;
	cancelHold(holdId: string, sessionId: string, nowMs: number): CancelHoldResult;
}
