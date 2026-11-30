"use client";

import { Clock } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/shared/lib/utils";

export interface HoldCountdownProps {
	expiresAtMs: number;
	serverNowMs: number;
	onExpire?: () => void;
	className?: string;
}

export function formatCountdownMmSs(remainingSeconds: number): string {
	const safe = Math.max(0, Math.floor(remainingSeconds));
	const minutes = Math.floor(safe / 60);
	const seconds = safe % 60;
	return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function HoldCountdown({
	expiresAtMs,
	serverNowMs,
	onExpire,
	className,
}: HoldCountdownProps) {
	const [clockOffsetMs] = useState(() => serverNowMs - Date.now());
	const computeRemaining = () =>
		Math.max(0, Math.ceil((expiresAtMs - (Date.now() + clockOffsetMs)) / 1000));
	const [remainingSeconds, setRemainingSeconds] = useState<number>(computeRemaining);

	useEffect(() => {
		let expiredNotified = false;
		const tick = () => {
			const next = Math.max(0, Math.ceil((expiresAtMs - (Date.now() + clockOffsetMs)) / 1000));
			setRemainingSeconds(next);
			if (next <= 0 && !expiredNotified) {
				expiredNotified = true;
				onExpire?.();
			}
		};

		tick();
		const interval = window.setInterval(tick, 1000);
		return () => window.clearInterval(interval);
	}, [expiresAtMs, clockOffsetMs, onExpire]);

	const isUrgent = remainingSeconds <= 60;

	return (
		<div
			data-testid="hold-countdown"
			aria-live="polite"
			className={cn(
				"inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-sm font-semibold tabular-nums",
				isUrgent
					? "border-amber-400/60 bg-amber-950/50 text-amber-200"
					: "border-primary/40 bg-primary/10 text-primary",
				className,
			)}
		>
			<Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
			<span>Tiempo restante: {formatCountdownMmSs(remainingSeconds)}</span>
		</div>
	);
}
