"use client";

import { Calendar, Clock, MapPin, Ticket } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import type { ShowtimeSummary } from "@/features/showtimes/types/showtime.types";
import { ErrorRecoveryAlert } from "@/shared/components/feedback/error-recovery-alert";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import type { ErrorCode } from "@/shared/errors/domain-error";
import { formatUsdCents } from "@/shared/money/usd";

export interface MovieShowtimesListProps {
	movieId: string;
	initialShowtimes: ShowtimeSummary[];
}

export function MovieShowtimesList({ movieId, initialShowtimes }: MovieShowtimesListProps) {
	const [showtimes, setShowtimes] = useState<ShowtimeSummary[]>(initialShowtimes);
	const [selectedDate, setSelectedDate] = useState<string>("");
	const [isLoading, setIsLoading] = useState(false);
	const [errorState, setErrorState] = useState<{
		code: ErrorCode | "NETWORK_ERROR";
		message?: string;
	} | null>(null);

	const availableDates = useMemo(() => {
		const dates = new Set(initialShowtimes.map((st) => st.localDate));
		return [...dates].sort();
	}, [initialShowtimes]);

	const handleSelectDate = async (date: string) => {
		setSelectedDate(date);
		setIsLoading(true);
		setErrorState(null);
		try {
			const query = date ? `?date=${encodeURIComponent(date)}` : "";
			const res = await fetch(`/api/movies/${encodeURIComponent(movieId)}/showtimes${query}`, {
				cache: "no-store",
			});
			const payload = (await res.json()) as {
				showtimes?: ShowtimeSummary[];
				error?: { code: ErrorCode; message: string };
			};
			if (!res.ok) {
				setErrorState({
					code: payload.error?.code ?? "DATABASE_UNAVAILABLE",
					message: payload.error?.message,
				});
				return;
			}
			setShowtimes(payload.showtimes ?? []);
		} catch {
			setErrorState({ code: "NETWORK_ERROR" });
		} finally {
			setIsLoading(false);
		}
	};

	return (
		<section aria-labelledby="funciones-heading" className="space-y-4">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div>
					<h2 id="funciones-heading" className="text-xl font-semibold text-foreground">
						Funciones programadas
					</h2>
					<p className="text-xs text-muted-foreground">
						Horarios en hora local de Guayaquil (America/Guayaquil) · Precios base en USD
					</p>
				</div>

				{availableDates.length > 0 ? (
					<fieldset className="flex flex-wrap gap-2 border-0 p-0">
						<legend className="sr-only">Filtrar funciones por fecha</legend>
						<Button
							type="button"
							size="sm"
							variant={selectedDate === "" ? "default" : "outline"}
							onClick={() => void handleSelectDate("")}
							disabled={isLoading}
						>
							Todas las fechas
						</Button>
						{availableDates.map((date) => (
							<Button
								key={date}
								type="button"
								size="sm"
								variant={selectedDate === date ? "default" : "outline"}
								onClick={() => void handleSelectDate(date)}
								disabled={isLoading}
							>
								<Calendar className="h-3.5 w-3.5" aria-hidden="true" />
								<span className="tabular-nums">{date}</span>
							</Button>
						))}
					</fieldset>
				) : null}
			</div>

			{errorState ? (
				<ErrorRecoveryAlert
					code={errorState.code}
					message={errorState.message}
					onAction={() => void handleSelectDate("")}
				/>
			) : null}

			{!errorState && showtimes.length === 0 ? (
				<div className="rounded-xl border border-dashed border-border bg-card/60 p-8 text-center">
					<p className="text-sm text-muted-foreground">
						No hay funciones futuras disponibles para la fecha seleccionada.
					</p>
					{selectedDate ? (
						<Button
							type="button"
							variant="outline"
							size="sm"
							className="mt-3"
							onClick={() => void handleSelectDate("")}
						>
							Ver todas las fechas
						</Button>
					) : null}
				</div>
			) : null}

			{!errorState && showtimes.length > 0 ? (
				<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
					{showtimes.map((showtime) => {
						const isAvailable = showtime.status === "DISPONIBLE" && showtime.availableSeats > 0;
						const effectiveBasePrice = showtime.basePriceCents + showtime.formatSurchargeCents;

						return (
							<article
								key={showtime.id}
								data-testid={`showtime-card-${showtime.id}`}
								className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-card p-4"
							>
								<div className="space-y-2.5">
									<div className="flex items-center justify-between gap-2">
										<Badge variant="outline">{showtime.format}</Badge>
										<Badge variant={isAvailable ? "default" : "destructive"}>
											{isAvailable ? "Disponible" : "Agotada"}
										</Badge>
									</div>

									<div className="flex items-baseline justify-between gap-2">
										<p className="text-2xl font-bold tabular-nums text-foreground">
											{showtime.localTime}
										</p>
										<p className="text-sm font-semibold tabular-nums text-primary">
											Desde {formatUsdCents(effectiveBasePrice)}
										</p>
									</div>

									<div className="space-y-1 text-xs text-muted-foreground">
										<p className="flex items-center gap-1.5">
											<Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
											<span className="tabular-nums">{showtime.localDate}</span>
										</p>
										<p className="flex items-center gap-1.5">
											<MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
											<span>{showtime.auditoriumName}</span>
										</p>
										<p className="flex items-center gap-1.5">
											<Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
											<span className="tabular-nums">
												{showtime.availableSeats} de {showtime.capacity} asientos disponibles
											</span>
										</p>
									</div>
								</div>

								{isAvailable ? (
									<Button asChild className="w-full">
										<Link href={`/showtimes/${showtime.id}`}>
											<Ticket className="h-4 w-4" aria-hidden="true" />
											<span>Elegir asientos</span>
										</Link>
									</Button>
								) : (
									<Button type="button" variant="secondary" disabled className="w-full">
										Función agotada
									</Button>
								)}
							</article>
						);
					})}
				</div>
			) : null}
		</section>
	);
}
