"use client";

import { Calendar, CheckCircle2, Film, MapPin, Ticket } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type {
	ConfirmedBookingEnvelope,
	ConfirmedBookingReceipt,
} from "@/features/booking/types/booking.types";
import { ErrorRecoveryAlert } from "@/shared/components/feedback/error-recovery-alert";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import type { SeatCategory } from "@/shared/domain/constants";
import type { ErrorCode } from "@/shared/errors/domain-error";
import { formatUsdCents } from "@/shared/money/usd";

export interface BookingReceiptViewProps {
	bookingId: string;
}

const CATEGORY_LABELS: Record<SeatCategory, string> = {
	ESTANDAR: "Estándar",
	PREFERENCIAL: "Preferencial",
	VIP: "VIP",
};

export function BookingReceiptView({ bookingId }: BookingReceiptViewProps) {
	const [receipt, setReceipt] = useState<ConfirmedBookingReceipt | null>(null);
	const [isLoading, setIsLoading] = useState(true);
	const [errorState, setErrorState] = useState<{
		code: ErrorCode | "NETWORK_ERROR";
		message?: string;
	} | null>(null);

	const loadReceipt = useCallback(async () => {
		setIsLoading(true);
		setErrorState(null);
		try {
			const res = await fetch(`/api/bookings/${encodeURIComponent(bookingId)}`, {
				cache: "no-store",
				headers: { Accept: "application/json" },
			});
			const payload = (await res.json()) as Partial<ConfirmedBookingEnvelope> & {
				error?: { code: ErrorCode; message: string };
			};
			if (!res.ok || !payload.booking) {
				setReceipt(null);
				setErrorState({
					code: payload.error?.code ?? "BOOKING_NOT_FOUND",
					message: payload.error?.message,
				});
				return;
			}
			setReceipt(payload.booking);
		} catch {
			setErrorState({ code: "NETWORK_ERROR" });
		} finally {
			setIsLoading(false);
		}
	}, [bookingId]);

	useEffect(() => {
		void loadReceipt();
	}, [loadReceipt]);

	if (isLoading) {
		return (
			<div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
				Cargando comprobante confirmado...
			</div>
		);
	}

	if (errorState || !receipt) {
		return (
			<div className="mx-auto max-w-3xl space-y-4">
				<h1 className="text-2xl font-bold text-foreground">Comprobante de reserva</h1>
				<ErrorRecoveryAlert
					code={errorState?.code ?? "BOOKING_NOT_FOUND"}
					message={errorState?.message}
					actionHref={errorState?.code === "NETWORK_ERROR" ? undefined : "/"}
					actionLabel={
						errorState?.code === "NETWORK_ERROR" ? "Reintentar" : "Volver a la cartelera"
					}
					onAction={errorState?.code === "NETWORK_ERROR" ? () => void loadReceipt() : undefined}
				/>
			</div>
		);
	}

	return (
		<div className="mx-auto max-w-3xl space-y-6">
			<div className="flex flex-col gap-3 rounded-xl border border-emerald-500/40 bg-emerald-950/30 p-5 sm:flex-row sm:items-center sm:justify-between">
				<div className="flex items-start gap-3">
					<CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-300" aria-hidden="true" />
					<div className="space-y-1">
						<h1 className="text-2xl font-bold tracking-tight text-foreground">
							Reserva confirmada
						</h1>
						<p className="text-sm text-emerald-100">
							{receipt.status === "CONFIRMADA_EN_CAJA"
								? "Presenta este código en taquilla. Tus asientos ya quedaron ocupados definitivamente."
								: "Tu pago simulado fue aprobado y tus entradas quedaron consolidadas."}
						</p>
					</div>
				</div>
				<Badge className="self-start sm:self-center">{receipt.status}</Badge>
			</div>

			<Card>
				<CardHeader className="border-b border-border pb-5">
					<div className="flex flex-wrap items-center justify-between gap-4">
						<div>
							<p className="text-xs font-medium text-muted-foreground">Código de confirmación</p>
							<p
								data-testid="confirmation-code"
								className="mt-1 text-3xl font-bold tracking-wider tabular-nums text-primary"
							>
								{receipt.confirmationCode}
							</p>
						</div>
						<div className="text-left sm:text-right">
							<p className="text-xs font-medium text-muted-foreground">Modalidad</p>
							<p className="mt-1 text-sm font-semibold text-foreground">{receipt.paymentMethod}</p>
						</div>
					</div>
				</CardHeader>

				<CardContent className="space-y-6 pt-5">
					<div className="grid gap-4 sm:grid-cols-2">
						<div className="space-y-1.5">
							<p className="text-xs font-medium text-muted-foreground">Película</p>
							<CardTitle className="flex items-center gap-2 text-lg">
								<Film className="h-4 w-4 text-primary" aria-hidden="true" />
								<span>{receipt.movieTitle}</span>
							</CardTitle>
							<Badge variant="outline">{receipt.format}</Badge>
						</div>

						<div className="space-y-1.5 text-sm">
							<p className="text-xs font-medium text-muted-foreground">Función y sala</p>
							<p className="flex items-center gap-1.5 text-foreground">
								<MapPin className="h-4 w-4 text-primary" aria-hidden="true" />
								<span>{receipt.auditoriumName}</span>
							</p>
							<p className="flex items-center gap-1.5 tabular-nums text-muted-foreground">
								<Calendar className="h-4 w-4 text-primary" aria-hidden="true" />
								<span>
									{receipt.localDate} · {receipt.localTime} (America/Guayaquil)
								</span>
							</p>
						</div>
					</div>

					<div className="space-y-2">
						<h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
							<Ticket className="h-4 w-4 text-primary" aria-hidden="true" />
							<span>Asientos confirmados ({receipt.seats.length})</span>
						</h2>
						<ul className="divide-y divide-border rounded-lg border border-border bg-background/60">
							{receipt.seats.map((seat) => (
								<li
									key={seat.seatId}
									className="flex items-center justify-between px-4 py-2.5 text-sm"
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
					</div>

					<div className="flex flex-wrap items-baseline justify-between gap-2 border-t border-border pt-4">
						<span className="text-base font-semibold text-foreground">Importe total (USD)</span>
						<span
							data-testid="receipt-total"
							className="text-2xl font-bold tabular-nums text-primary"
						>
							{formatUsdCents(receipt.totalCents)}
						</span>
					</div>

					<div className="rounded-lg border border-border bg-background/50 p-3 text-xs text-muted-foreground space-y-1">
						<p>
							<strong className="text-foreground">Confirmado (America/Guayaquil):</strong>{" "}
							<span className="tabular-nums">{receipt.confirmedLocalDateTime}</span>
						</p>
						<p>
							<strong className="text-foreground">Marca temporal UTC:</strong>{" "}
							<span data-testid="confirmed-at-utc" className="tabular-nums">
								{receipt.confirmedAtIso}
							</span>
						</p>
					</div>

					<div className="flex flex-wrap gap-3 pt-2">
						<Button asChild size="lg">
							<Link href="/">Explorar más películas</Link>
						</Button>
						<Button asChild variant="outline" size="lg">
							<Link href={`/movies/${receipt.movieId}`}>Ver detalle de la película</Link>
						</Button>
					</div>
				</CardContent>
			</Card>
		</div>
	);
}
