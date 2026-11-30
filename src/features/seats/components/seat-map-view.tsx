"use client";

import { ArrowLeft, Calendar, Check, Clock, MapPin, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { SeatLegend } from "@/features/seats/components/seat-legend";
import { type RoomSeatItem, useShowtimeSeatMap } from "@/features/seats/hooks/useShowtimeSeatMap";
import { ErrorRecoveryAlert } from "@/shared/components/feedback/error-recovery-alert";
import { HoldCountdown } from "@/shared/components/feedback/hold-countdown";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import type { SeatCategory, SeatDisplayState } from "@/shared/domain/constants";
import { cn } from "@/shared/lib/utils";
import { formatUsdCents } from "@/shared/money/usd";

export interface SeatMapViewProps {
	showtimeId: string;
	syncIntervalMs: number;
	maxSeats: number;
}

const STATE_LABELS: Record<SeatDisplayState, string> = {
	DISPONIBLE: "Disponible",
	SELECCIONADO: "Seleccionado por ti",
	BLOQUEADO_TEMPORAL: "Bloqueado temporalmente por otra sesión",
	OCUPADO: "Ocupado",
};

const CATEGORY_LABELS: Record<SeatCategory, string> = {
	ESTANDAR: "Estándar",
	PREFERENCIAL: "Preferencial",
	VIP: "VIP",
};

export function SeatMapView({ showtimeId, syncIntervalMs, maxSeats }: SeatMapViewProps) {
	const {
		room,
		isInitialLoading,
		isMutating,
		errorState,
		highlightedConflicts,
		toggleSeat,
		cancelActiveHold,
		handleHoldExpired,
		clearErrorAndRefresh,
	} = useShowtimeSeatMap({ showtimeId, syncIntervalMs, maxSeats });

	const rows = useMemo(() => {
		if (!room) return [];
		const grouped = new Map<string, RoomSeatItem[]>();
		for (const seat of room.seats) {
			const list = grouped.get(seat.rowLabel) ?? [];
			list.push(seat);
			grouped.set(seat.rowLabel, list);
		}
		return [...grouped.entries()];
	}, [room]);

	const selectedSeatDetails = useMemo(() => {
		if (!room?.activeHold) return [];
		const codeSet = new Set(room.activeHold.seatCodes);
		return room.seats.filter((seat) => codeSet.has(seat.code));
	}, [room]);

	if (isInitialLoading && !room) {
		return (
			<div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
				Cargando mapa de sala y disponibilidad en tiempo real...
			</div>
		);
	}

	if (!room) {
		return (
			<ErrorRecoveryAlert
				code={errorState?.code ?? "SHOWTIME_NOT_FOUND"}
				message={errorState?.message}
				actionHref="/"
				actionLabel="Volver a la cartelera"
			/>
		);
	}

	const { showtime, auditorium, activeHold } = room;
	const isShowtimeOpen = showtime.status === "DISPONIBLE" || Boolean(activeHold);

	return (
		<div className="space-y-6">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<Link
					href={`/movies/${showtime.movieId}`}
					className="inline-flex items-center gap-1.5 rounded-md py-1 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
				>
					<ArrowLeft className="h-4 w-4" aria-hidden="true" />
					<span>Volver a funciones</span>
				</Link>

				{activeHold ? (
					<HoldCountdown
						key={activeHold.holdId}
						expiresAtMs={activeHold.expiresAtMs}
						serverNowMs={room.serverNowMs}
						onExpire={handleHoldExpired}
					/>
				) : null}
			</div>

			<header className="space-y-3 rounded-xl border border-border bg-card p-5">
				<div className="flex flex-wrap items-center gap-2">
					<Badge variant="outline">{showtime.format}</Badge>
					<Badge variant={showtime.availableSeats > 0 ? "default" : "destructive"}>
						{showtime.availableSeats} de {auditorium.capacity} disponibles
					</Badge>
				</div>
				<h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
					{showtime.movieTitle}
				</h1>
				<div className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-muted-foreground">
					<span className="inline-flex items-center gap-1.5">
						<MapPin className="h-4 w-4 text-primary" aria-hidden="true" />
						{auditorium.name}
					</span>
					<span className="inline-flex items-center gap-1.5 tabular-nums">
						<Calendar className="h-4 w-4 text-primary" aria-hidden="true" />
						{showtime.localDate} · {showtime.localTime} (America/Guayaquil)
					</span>
				</div>
			</header>

			{errorState ? (
				<ErrorRecoveryAlert
					code={errorState.code}
					message={errorState.message}
					onAction={clearErrorAndRefresh}
				/>
			) : null}

			{!isShowtimeOpen ? (
				<ErrorRecoveryAlert
					code="SHOWTIME_UNAVAILABLE"
					actionHref={`/movies/${showtime.movieId}`}
					actionLabel="Ver otras funciones"
				/>
			) : null}

			<div className="grid gap-6 lg:grid-cols-[1fr_340px]">
				<section aria-label="Mapa de asientos de la sala" className="space-y-4 min-w-0">
					<SeatLegend />

					<div className="rounded-xl border border-border bg-card p-4 sm:p-6">
						<div className="mb-6 flex flex-col items-center gap-2">
							<div
								aria-hidden="true"
								className="h-2 w-4/5 max-w-md rounded-full bg-gradient-to-r from-primary/20 via-primary to-primary/20"
							/>
							<p className="text-xs font-semibold tracking-widest text-muted-foreground">
								PANTALLA
							</p>
						</div>

						<div className="w-full overflow-x-auto pb-2">
							<div className="inline-flex min-w-full flex-col items-center gap-2">
								{rows.map(([rowLabel, rowSeats]) => {
									const rowCategory = rowSeats[0]?.category ?? "ESTANDAR";
									const rowUnitPrice = rowSeats[0]?.unitPriceCents ?? 0;

									return (
										<div key={rowLabel} className="flex items-center gap-2">
											<span
												aria-hidden="true"
												className="w-6 shrink-0 text-center text-xs font-semibold text-muted-foreground"
											>
												{rowLabel}
											</span>

											<div className="flex items-center gap-1.5">
												{rowSeats.map((seat) => {
													const isInteractive =
														(seat.state === "DISPONIBLE" || seat.state === "SELECCIONADO") &&
														isShowtimeOpen;
													const isSelected = seat.state === "SELECCIONADO";
													const isConflict = highlightedConflicts.includes(seat.code);
													const ariaLabel = `Asiento ${seat.code}, ${CATEGORY_LABELS[seat.category]}, ${formatUsdCents(seat.unitPriceCents)}, ${STATE_LABELS[seat.state]}`;

													return (
														<button
															key={seat.seatId}
															type="button"
															data-testid={`seat-${seat.code}`}
															data-seat-state={seat.state}
															disabled={!isInteractive || isMutating}
															aria-label={ariaLabel}
															aria-pressed={isSelected}
															onClick={() => void toggleSeat(seat)}
															className={cn(
																"flex min-h-[28px] min-w-[28px] items-center justify-center rounded border text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background sm:min-h-[36px] sm:min-w-[36px] sm:text-xs",
																seat.state === "DISPONIBLE" &&
																	"border-emerald-400/70 bg-emerald-950/40 text-emerald-100 hover:border-primary hover:bg-primary/20",
																seat.state === "SELECCIONADO" &&
																	"border-primary bg-primary text-primary-foreground",
																seat.state === "BLOQUEADO_TEMPORAL" &&
																	"cursor-not-allowed border-dashed border-amber-400 bg-amber-950/50 text-amber-200",
																seat.state === "OCUPADO" &&
																	"cursor-not-allowed border-border bg-secondary text-muted-foreground opacity-70",
																isConflict && "ring-2 ring-red-400",
															)}
														>
															{seat.state === "SELECCIONADO" ? (
																<span className="inline-flex items-center gap-0.5">
																	<Check className="h-3 w-3 stroke-[3]" aria-hidden="true" />
																	<span className="sr-only">{seat.code}</span>
																</span>
															) : seat.state === "BLOQUEADO_TEMPORAL" ? (
																<Clock className="h-3 w-3" aria-hidden="true" />
															) : seat.state === "OCUPADO" ? (
																<X className="h-3 w-3" aria-hidden="true" />
															) : (
																<span>{seat.code}</span>
															)}
														</button>
													);
												})}
											</div>

											<span className="hidden w-28 shrink-0 text-left text-xs text-muted-foreground tabular-nums md:inline">
												{CATEGORY_LABELS[rowCategory]} · {formatUsdCents(rowUnitPrice)}
											</span>
										</div>
									);
								})}
							</div>
						</div>
					</div>
				</section>

				<aside aria-label="Resumen de selección" className="space-y-4">
					<Card>
						<CardHeader>
							<CardTitle className="text-lg">Tu selección</CardTitle>
							<p className="text-xs text-muted-foreground">
								Máximo {maxSeats} asientos por reserva. Precios calculados en servidor (USD).
							</p>
						</CardHeader>
						<CardContent className="space-y-4">
							{selectedSeatDetails.length === 0 || !activeHold ? (
								<p className="rounded-lg border border-dashed border-border p-4 text-center text-sm text-muted-foreground">
									Selecciona uno o más asientos disponibles en el mapa para iniciar tu retención
									temporal.
								</p>
							) : (
								<>
									<ul className="divide-y divide-border rounded-lg border border-border bg-background/60">
										{selectedSeatDetails.map((seat) => (
											<li
												key={seat.seatId}
												className="flex items-center justify-between px-3 py-2 text-sm"
											>
												<div>
													<span className="font-semibold text-foreground">{seat.code}</span>
													<span className="ml-2 text-xs text-muted-foreground">
														{CATEGORY_LABELS[seat.category]}
													</span>
												</div>
												<span className="font-medium tabular-nums text-foreground">
													{formatUsdCents(seat.unitPriceCents)}
												</span>
											</li>
										))}
									</ul>

									<div className="flex items-baseline justify-between border-t border-border pt-3">
										<span className="text-sm font-medium text-muted-foreground">
											Total estimado
										</span>
										<span
											data-testid="seat-selection-total"
											className="text-xl font-bold tabular-nums text-primary"
										>
											{formatUsdCents(activeHold.totalCents)}
										</span>
									</div>

									<div className="flex flex-col gap-2">
										<Button asChild className="w-full" size="lg">
											<Link href={`/checkout/${activeHold.holdId}`}>
												Continuar al resumen y pago
											</Link>
										</Button>
										<Button
											type="button"
											variant="outline"
											size="sm"
											disabled={isMutating}
											onClick={() => void cancelActiveHold()}
										>
											<Trash2 className="h-4 w-4" aria-hidden="true" />
											<span>Cancelar retención</span>
										</Button>
									</div>
								</>
							)}
						</CardContent>
					</Card>
				</aside>
			</div>
		</div>
	);
}
