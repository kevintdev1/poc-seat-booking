"use client";

import { ArrowLeft, Calendar, CreditCard, Info, MapPin, ShieldCheck, Store } from "lucide-react";
import Link from "next/link";
import { useCheckoutFlow } from "@/features/booking/hooks/useCheckoutFlow";
import { ErrorRecoveryAlert } from "@/shared/components/feedback/error-recovery-alert";
import { HoldCountdown } from "@/shared/components/feedback/hold-countdown";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { SelectField } from "@/shared/components/ui/forms/select-field";
import type { SeatCategory } from "@/shared/domain/constants";
import { cn } from "@/shared/lib/utils";
import { formatUsdCents } from "@/shared/money/usd";

export interface CheckoutViewProps {
	holdId: string;
}

const CATEGORY_LABELS: Record<SeatCategory, string> = {
	ESTANDAR: "Estándar",
	PREFERENCIAL: "Preferencial",
	VIP: "VIP",
};

const DIGITAL_OUTCOME_OPTIONS = [
	{ value: "APPROVE", label: "Aprobar pago digital (APPROVE)" },
	{ value: "DECLINE", label: "Simular rechazo bancario (DECLINE)" },
	{ value: "ERROR", label: "Simular error técnico recuperable (ERROR)" },
] as const;

export function CheckoutView({ holdId }: CheckoutViewProps) {
	const {
		hold,
		serverNowMs,
		isLoading,
		isUpdatingMethod,
		isConfirming,
		loadError,
		actionError,
		selectedMethod,
		paymentSectionRef,
		register,
		handleSubmit,
		errors,
		loadHold,
		handleSelectPaymentMethod,
		executeConfirmation,
		handleExpire,
		focusPaymentSelector,
		retryConfirm,
	} = useCheckoutFlow(holdId);

	if (isLoading) {
		return (
			<div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
				Verificando vigencia de tu retención y calculando resumen...
			</div>
		);
	}

	if (loadError || !hold) {
		const code = loadError?.code ?? "HOLD_NOT_FOUND";
		const actionHref =
			code === "BOOKING_ALREADY_CONFIRMED"
				? `/bookings/${encodeURIComponent(loadError?.bookingId ?? holdId)}`
				: "/";
		const actionLabel =
			code === "HOLD_EXPIRED"
				? "Volver a seleccionar asientos"
				: code === "BOOKING_ALREADY_CONFIRMED"
					? "Ver comprobante confirmado"
					: "Volver a la cartelera";

		return (
			<div className="mx-auto max-w-3xl space-y-5">
				<h1 className="text-2xl font-bold text-foreground">Resumen y pago</h1>
				<ErrorRecoveryAlert
					code={code}
					message={loadError?.message}
					actionHref={code === "NETWORK_ERROR" ? undefined : actionHref}
					actionLabel={code === "NETWORK_ERROR" ? "Reintentar" : actionLabel}
					onAction={code === "NETWORK_ERROR" ? () => void loadHold() : undefined}
				/>
			</div>
		);
	}

	return (
		<div className="space-y-6">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<Link
					href={`/showtimes/${hold.showtimeId}`}
					className="inline-flex items-center gap-1.5 rounded-md py-1 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
				>
					<ArrowLeft className="h-4 w-4" aria-hidden="true" />
					<span>Modificar asientos</span>
				</Link>

				<HoldCountdown
					expiresAtMs={hold.expiresAtMs}
					serverNowMs={serverNowMs}
					onExpire={handleExpire}
				/>
			</div>

			<header className="space-y-1">
				<h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
					Resumen de reserva y pago simulado
				</h1>
				<p className="text-sm text-muted-foreground">
					Revisa tus asientos y elige cómo completar la confirmación dentro del plazo vigente.
				</p>
			</header>

			{actionError ? (
				<ErrorRecoveryAlert
					code={actionError.code}
					message={actionError.message}
					actionHref={
						actionError.code === "BOOKING_ALREADY_CONFIRMED"
							? `/bookings/${encodeURIComponent(actionError.bookingId ?? hold.holdId)}`
							: undefined
					}
					onAction={
						actionError.code === "PAYMENT_DECLINED" ||
						actionError.code === "PAYMENT_SIMULATION_ERROR" ||
						actionError.code === "NETWORK_ERROR" ||
						actionError.code === "IDEMPOTENCY_KEY_CONFLICT"
							? retryConfirm
							: actionError.code === "PAYMENT_METHOD_REQUIRED" ||
									actionError.code === "INVALID_PAYMENT_METHOD"
								? focusPaymentSelector
								: undefined
					}
					onSecondaryAction={
						actionError.code === "PAYMENT_DECLINED" ||
						actionError.code === "PAYMENT_SIMULATION_ERROR"
							? focusPaymentSelector
							: undefined
					}
				/>
			) : null}

			<div className="grid gap-6 lg:grid-cols-[1fr_380px]">
				<form
					onSubmit={handleSubmit(executeConfirmation)}
					className="space-y-6"
					aria-label="Formulario de pago simulado"
				>
					<div className="flex items-start gap-3 rounded-xl border border-primary/35 bg-primary/10 p-4 text-sm text-foreground">
						<Info className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
						<p>
							<strong>Entorno de pago simulado (POC):</strong> Esta confirmación se procesa
							localmente en el servidor sin pasarelas bancarias externas. No se solicitan datos
							reales de tarjetas ni códigos CVV.
						</p>
					</div>

					<fieldset ref={paymentSectionRef} className="space-y-3">
						<legend className="text-base font-semibold text-foreground">
							Modalidad de pago simulado
						</legend>

						<div className="grid gap-3 sm:grid-cols-2">
							<label
								htmlFor="method-digital"
								className={cn(
									"flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors",
									selectedMethod === "DIGITAL"
										? "border-primary bg-primary/10"
										: "border-border bg-card hover:border-primary/50",
								)}
							>
								<input
									id="method-digital"
									name="paymentMethod"
									type="radio"
									value="DIGITAL"
									checked={selectedMethod === "DIGITAL"}
									disabled={isConfirming}
									className="mt-1 h-4 w-4 accent-primary"
									onChange={() => void handleSelectPaymentMethod("DIGITAL")}
								/>
								<div className="space-y-1">
									<span className="flex items-center gap-2 font-semibold text-foreground">
										<CreditCard className="h-4 w-4 text-primary" aria-hidden="true" />
										Pago digital simulado
									</span>
									<span className="block text-xs text-muted-foreground">
										Simula aprobación, rechazo o error técnico sin ingresar tarjetas reales.
									</span>
								</div>
							</label>

							<label
								htmlFor="method-box-office"
								className={cn(
									"flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors",
									selectedMethod === "EN_CAJA"
										? "border-primary bg-primary/10"
										: "border-border bg-card hover:border-primary/50",
								)}
							>
								<input
									id="method-box-office"
									name="paymentMethod"
									type="radio"
									value="EN_CAJA"
									checked={selectedMethod === "EN_CAJA"}
									disabled={isConfirming}
									className="mt-1 h-4 w-4 accent-primary"
									onChange={() => void handleSelectPaymentMethod("EN_CAJA")}
								/>
								<div className="space-y-1">
									<span className="flex items-center gap-2 font-semibold text-foreground">
										<Store className="h-4 w-4 text-primary" aria-hidden="true" />
										Pago en caja (taquilla)
									</span>
									<span className="block text-xs text-muted-foreground">
										Emite comprobante confirmado en caja y ocupa definitivamente los asientos.
									</span>
								</div>
							</label>
						</div>

						{errors.paymentMethod ? (
							<p role="alert" className="text-xs font-medium text-red-400">
								{errors.paymentMethod.message}
							</p>
						) : null}
					</fieldset>

					{selectedMethod === "DIGITAL" ? (
						<div className="rounded-xl border border-border bg-card p-4">
							<SelectField
								id="digital-outcome-select"
								label="Escenario de simulación digital"
								options={DIGITAL_OUTCOME_OPTIONS}
								disabled={isConfirming}
								{...register("digitalOutcome")}
							/>
						</div>
					) : null}

					<div className="flex flex-wrap items-center gap-3 pt-2">
						<Button
							type="submit"
							size="lg"
							disabled={isConfirming || isUpdatingMethod}
							data-testid="confirm-purchase-btn"
							className="min-h-11 flex-1 sm:flex-none"
						>
							<ShieldCheck className="h-5 w-5" aria-hidden="true" />
							<span>
								{isConfirming
									? "Procesando confirmación..."
									: selectedMethod === "EN_CAJA"
										? "Emitir comprobante en caja"
										: "Confirmar compra"}
							</span>
						</Button>

						<Button asChild type="button" variant="outline" size="lg">
							<Link href={`/showtimes/${hold.showtimeId}`}>Modificar asientos</Link>
						</Button>
					</div>
				</form>

				<aside aria-label="Detalle del pedido">
					<Card>
						<CardHeader className="space-y-2">
							<div className="flex items-center justify-between gap-2">
								<Badge variant="outline">{hold.format}</Badge>
								<Badge variant="secondary">
									{selectedMethod
										? selectedMethod === "DIGITAL"
											? "Modalidad: DIGITAL"
											: "Modalidad: EN_CAJA"
										: "Sin modalidad"}
								</Badge>
							</div>
							<CardTitle className="text-xl">{hold.movieTitle}</CardTitle>
							<div className="space-y-1 text-xs text-muted-foreground">
								<p className="flex items-center gap-1.5">
									<MapPin className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
									<span>{hold.auditoriumName}</span>
								</p>
								<p className="flex items-center gap-1.5 tabular-nums">
									<Calendar className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
									<span>
										{hold.localDate} · {hold.localTime} (America/Guayaquil)
									</span>
								</p>
							</div>
						</CardHeader>
						<CardContent className="space-y-4">
							<ul className="divide-y divide-border rounded-lg border border-border bg-background/60">
								{hold.seats.map((seat) => (
									<li
										key={seat.seatId}
										className="flex items-center justify-between px-3 py-2.5 text-sm"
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
								<span className="text-sm font-medium text-muted-foreground">Total a pagar</span>
								<span
									data-testid="checkout-total"
									className="text-2xl font-bold tabular-nums text-primary"
								>
									{formatUsdCents(hold.totalCents)}
								</span>
							</div>
						</CardContent>
					</Card>
				</aside>
			</div>
		</div>
	);
}
