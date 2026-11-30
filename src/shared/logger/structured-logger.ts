import { createHash } from "node:crypto";

export interface StructuredEvent {
	event: string;
	showtimeId?: string;
	seatCodes?: string[];
	httpStatus?: number;
	sessionId?: string;
	metadata?: Record<string, unknown>;
}

export function hashSessionId(sessionId: string): string {
	return createHash("sha256").update(sessionId).digest("hex").slice(0, 12);
}

export function logStructuredEvent(
	input: StructuredEvent,
	sink: (line: string) => void = (line) => console.info(line),
	nowMs: number = Date.now(),
): void {
	const record: Record<string, unknown> = {
		timestamp: new Date(nowMs).toISOString(),
		event: input.event,
		...(input.showtimeId ? { showtimeId: input.showtimeId } : {}),
		...(input.seatCodes ? { seatCodes: input.seatCodes } : {}),
		...(input.httpStatus !== undefined ? { httpStatus: input.httpStatus } : {}),
		...(input.sessionId ? { sessionHash: hashSessionId(input.sessionId) } : {}),
		...(input.metadata ? { metadata: input.metadata } : {}),
	};

	sink(JSON.stringify(record));
}
