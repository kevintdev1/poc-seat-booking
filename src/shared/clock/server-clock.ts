export interface ServerClock {
	now(): number;
}

export const systemClock: ServerClock = {
	now: () => Date.now(),
};

export function createManualClock(initialMs: number): ServerClock & {
	advanceBy(ms: number): void;
	set(ms: number): void;
} {
	let current = initialMs;
	return {
		now: () => current,
		advanceBy(ms: number) {
			current += ms;
		},
		set(ms: number) {
			current = ms;
		},
	};
}
