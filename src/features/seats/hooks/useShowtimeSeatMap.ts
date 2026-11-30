"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type {
	PaymentMethod,
	ProjectionFormat,
	SeatCategory,
	SeatDisplayState,
	ShowtimeStatus,
} from "@/shared/domain/constants";
import type { ErrorCode } from "@/shared/errors/domain-error";

export interface RoomSeatItem {
	seatId: string;
	code: string;
	rowLabel: string;
	colNumber: number;
	category: SeatCategory;
	unitPriceCents: number;
	state: SeatDisplayState;
}

export interface RoomActiveHold {
	holdId: string;
	showtimeId: string;
	status: "RETENIDA";
	seatCodes: string[];
	paymentMethod: PaymentMethod | null;
	totalCents: number;
	expiresAtMs: number;
	remainingSeconds: number;
}

export interface RoomPayload {
	showtime: {
		id: string;
		movieId: string;
		movieTitle: string;
		auditoriumId: string;
		auditoriumName: string;
		startsAtMs: number;
		startsAtIso: string;
		localDate: string;
		localTime: string;
		format: ProjectionFormat;
		basePriceCents: number;
		formatSurchargeCents: number;
		capacity: number;
		availableSeats: number;
		status: ShowtimeStatus;
	};
	auditorium: {
		id: string;
		name: string;
		defaultFormat: ProjectionFormat;
		rowsCount: number;
		colsCount: number;
		capacity: number;
	};
	currency: "USD";
	timeZone: "America/Guayaquil";
	serverNowMs: number;
	seats: RoomSeatItem[];
	activeHold: RoomActiveHold | null;
}

export interface RoomErrorState {
	code: ErrorCode | "NETWORK_ERROR";
	message?: string;
	conflictingSeats?: string[];
}

export interface UseShowtimeSeatMapParams {
	showtimeId: string;
	syncIntervalMs: number;
	maxSeats: number;
}

export function useShowtimeSeatMap({
	showtimeId,
	syncIntervalMs,
	maxSeats,
}: UseShowtimeSeatMapParams) {
	const [room, setRoom] = useState<RoomPayload | null>(null);
	const [isInitialLoading, setIsInitialLoading] = useState(true);
	const [isMutating, setIsMutating] = useState(false);
	const [errorState, setErrorState] = useState<RoomErrorState | null>(null);
	const [highlightedConflicts, setHighlightedConflicts] = useState<string[]>([]);
	const isMutatingRef = useRef(false);

	const fetchRoom = useCallback(
		async (options: { silent?: boolean } = {}) => {
			try {
				const res = await fetch(`/api/showtimes/${encodeURIComponent(showtimeId)}`, {
					cache: "no-store",
					headers: { Accept: "application/json" },
				});
				const payload = (await res.json()) as RoomPayload & {
					error?: { code: ErrorCode; message: string };
				};
				if (!res.ok) {
					if (!options.silent) {
						setErrorState({
							code: payload.error?.code ?? "DATABASE_UNAVAILABLE",
							message: payload.error?.message,
						});
					}
					return null;
				}
				setRoom(payload);
				if (!options.silent) {
					setIsInitialLoading(false);
				}
				return payload;
			} catch {
				// RC-028: fallos de red durante polling silencioso no lanzan excepciones no capturadas
				if (!options.silent) {
					setErrorState({ code: "NETWORK_ERROR" });
					setIsInitialLoading(false);
				}
				return null;
			}
		},
		[showtimeId],
	);

	// Carga inicial + polling cada 5000ms + refresco al recuperar foco (RF-013, RC-009, RC-028)
	useEffect(() => {
		void fetchRoom();

		const timer = window.setInterval(() => {
			if (!isMutatingRef.current) {
				void fetchRoom({ silent: true });
			}
		}, syncIntervalMs);

		const handleFocus = () => {
			if (!isMutatingRef.current) {
				void fetchRoom({ silent: true });
			}
		};

		window.addEventListener("focus", handleFocus);
		return () => {
			window.clearInterval(timer);
			window.removeEventListener("focus", handleFocus);
		};
	}, [fetchRoom, syncIntervalMs]);

	const toggleSeat = useCallback(
		async (seat: RoomSeatItem) => {
			if (!room || isMutatingRef.current) return;
			if (seat.state === "OCUPADO" || seat.state === "BLOQUEADO_TEMPORAL") return;

			const currentHold = room.activeHold;
			const currentCodes = currentHold?.seatCodes ?? [];
			const isSelected = currentCodes.includes(seat.code);

			if (!isSelected && currentCodes.length >= maxSeats) {
				setErrorState({
					code: "INVALID_SEAT_SELECTION",
					message: `Puedes seleccionar un máximo de ${maxSeats} asientos por reserva.`,
				});
				return;
			}

			isMutatingRef.current = true;
			setIsMutating(true);
			setErrorState(null);
			setHighlightedConflicts([]);

			try {
				if (isSelected) {
					const remaining = currentCodes.filter((code) => code !== seat.code);
					if (remaining.length === 0 && currentHold) {
						// RF-052: deseleccionar el último asiento cancela la retención inmediatamente
						const res = await fetch(`/api/holds/${encodeURIComponent(currentHold.holdId)}`, {
							method: "DELETE",
						});
						if (!res.ok) {
							const errPayload = (await res.json()) as {
								error?: { code: ErrorCode; message: string };
							};
							setErrorState({
								code: errPayload.error?.code ?? "DATABASE_UNAVAILABLE",
								message: errPayload.error?.message,
							});
						} else {
							toast.info(`Asiento ${seat.code} liberado.`);
						}
						await fetchRoom({ silent: true });
						return;
					}

					if (currentHold) {
						const res = await fetch(`/api/holds/${encodeURIComponent(currentHold.holdId)}/seats`, {
							method: "PUT",
							headers: { "Content-Type": "application/json" },
							body: JSON.stringify({ seatCodes: remaining }),
						});
						if (!res.ok) {
							const errPayload = (await res.json()) as {
								error?: {
									code: ErrorCode;
									message: string;
									details?: { conflictingSeats?: string[] };
								};
							};
							const conflicts = errPayload.error?.details?.conflictingSeats ?? [];
							setHighlightedConflicts(conflicts);
							setErrorState({
								code: errPayload.error?.code ?? "DATABASE_UNAVAILABLE",
								message: errPayload.error?.message,
								conflictingSeats: conflicts,
							});
						}
						await fetchRoom({ silent: true });
						return;
					}
				} else {
					const nextCodes = [...currentCodes, seat.code];
					const res = currentHold
						? await fetch(`/api/holds/${encodeURIComponent(currentHold.holdId)}/seats`, {
								method: "PUT",
								headers: { "Content-Type": "application/json" },
								body: JSON.stringify({ seatCodes: nextCodes }),
							})
						: await fetch("/api/holds", {
								method: "POST",
								headers: { "Content-Type": "application/json" },
								body: JSON.stringify({ showtimeId, seatCodes: nextCodes }),
							});

					if (!res.ok) {
						const errPayload = (await res.json()) as {
							error?: {
								code: ErrorCode;
								message: string;
								details?: { conflictingSeats?: string[] };
							};
						};
						const conflicts = errPayload.error?.details?.conflictingSeats ?? [];
						setHighlightedConflicts(conflicts);
						setErrorState({
							code: errPayload.error?.code ?? "DATABASE_UNAVAILABLE",
							message: errPayload.error?.message,
							conflictingSeats: conflicts,
						});
					}
					// RC-023: refresco inmediato tras mutación o conflicto (<= 1s)
					await fetchRoom({ silent: true });
				}
			} catch {
				setErrorState({ code: "NETWORK_ERROR" });
			} finally {
				isMutatingRef.current = false;
				setIsMutating(false);
			}
		},
		[fetchRoom, maxSeats, room, showtimeId],
	);

	const cancelActiveHold = useCallback(async () => {
		const currentHold = room?.activeHold;
		if (!currentHold || isMutatingRef.current) return;

		isMutatingRef.current = true;
		setIsMutating(true);
		setErrorState(null);
		try {
			const res = await fetch(`/api/holds/${encodeURIComponent(currentHold.holdId)}`, {
				method: "DELETE",
			});
			if (!res.ok) {
				const errPayload = (await res.json()) as {
					error?: { code: ErrorCode; message: string };
				};
				setErrorState({
					code: errPayload.error?.code ?? "DATABASE_UNAVAILABLE",
					message: errPayload.error?.message,
				});
			} else {
				toast.info("Retención cancelada y asientos liberados.");
			}
			await fetchRoom({ silent: true });
		} catch {
			setErrorState({ code: "NETWORK_ERROR" });
		} finally {
			isMutatingRef.current = false;
			setIsMutating(false);
		}
	}, [fetchRoom, room?.activeHold]);

	const handleHoldExpired = useCallback(() => {
		setErrorState({
			code: "HOLD_EXPIRED",
			message: "El tiempo de retención venció y tus asientos fueron liberados.",
		});
		void fetchRoom({ silent: true });
	}, [fetchRoom]);

	const clearErrorAndRefresh = useCallback(() => {
		setErrorState(null);
		setHighlightedConflicts([]);
		void fetchRoom();
	}, [fetchRoom]);

	return {
		room,
		isInitialLoading,
		isMutating,
		errorState,
		highlightedConflicts,
		toggleSeat,
		cancelActiveHold,
		handleHoldExpired,
		clearErrorAndRefresh,
	};
}
