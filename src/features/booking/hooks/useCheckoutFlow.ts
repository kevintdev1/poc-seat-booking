"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import {
	type CheckoutFormValues,
	checkoutFormSchema,
} from "@/features/booking/schemas/checkout-form.schema";
import type {
	ConfirmedBookingEnvelope,
	HoldPaymentDetail,
} from "@/features/booking/types/booking.types";
import type { PaymentMethod, SimulatedPaymentOutcome } from "@/shared/domain/constants";
import type { ErrorCode } from "@/shared/errors/domain-error";

export interface CheckoutErrorState {
	code: ErrorCode | "NETWORK_ERROR";
	message?: string;
	bookingId?: string;
}

function generateClientIdempotencyKey(): string {
	if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
		return crypto.randomUUID();
	}
	return `idem-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

export function useCheckoutFlow(holdId: string) {
	const router = useRouter();
	const [hold, setHold] = useState<HoldPaymentDetail | null>(null);
	const [serverNowMs, setServerNowMs] = useState<number>(() => Date.now());
	const [isLoading, setIsLoading] = useState(true);
	const [isUpdatingMethod, setIsUpdatingMethod] = useState(false);
	const [isConfirming, setIsConfirming] = useState(false);
	const [loadError, setLoadError] = useState<CheckoutErrorState | null>(null);
	const [actionError, setActionError] = useState<CheckoutErrorState | null>(null);

	const isConfirmingRef = useRef(false);
	const idempotencyKeyRef = useRef<string>(generateClientIdempotencyKey());
	const paymentSectionRef = useRef<HTMLFieldSetElement | null>(null);

	const {
		control,
		register,
		handleSubmit,
		setValue,
		formState: { errors },
	} = useForm<CheckoutFormValues>({
		resolver: zodResolver(checkoutFormSchema),
		defaultValues: {
			paymentMethod: undefined as unknown as PaymentMethod,
			digitalOutcome: "APPROVE",
		},
	});

	const selectedMethod = useWatch({ control, name: "paymentMethod" });
	const selectedDigitalOutcome = useWatch({ control, name: "digitalOutcome" });

	const loadHold = useCallback(async () => {
		setIsLoading(true);
		setLoadError(null);
		try {
			const res = await fetch(`/api/holds/${encodeURIComponent(holdId)}`, {
				cache: "no-store",
				headers: { Accept: "application/json" },
			});
			const payload = (await res.json()) as {
				hold?: HoldPaymentDetail;
				serverNowMs?: number;
				error?: { code: ErrorCode; message: string; details?: { bookingId?: string } };
			};
			if (!res.ok || !payload.hold) {
				setHold(null);
				setLoadError({
					code: payload.error?.code ?? "DATABASE_UNAVAILABLE",
					message: payload.error?.message,
					bookingId: payload.error?.details?.bookingId,
				});
				return;
			}
			setHold(payload.hold);
			setServerNowMs(payload.serverNowMs ?? Date.now());
			if (payload.hold.paymentMethod) {
				setValue("paymentMethod", payload.hold.paymentMethod, { shouldValidate: true });
			}
		} catch {
			setLoadError({ code: "NETWORK_ERROR" });
		} finally {
			setIsLoading(false);
		}
	}, [holdId, setValue]);

	useEffect(() => {
		void loadHold();
	}, [loadHold]);

	const handleSelectPaymentMethod = useCallback(
		async (method: PaymentMethod) => {
			if (!hold || isUpdatingMethod || isConfirmingRef.current) return;
			setValue("paymentMethod", method, { shouldValidate: true });
			setActionError(null);
			setIsUpdatingMethod(true);
			// Cambiar modalidad inicia un nuevo intento de pago -> nueva clave de idempotencia
			idempotencyKeyRef.current = generateClientIdempotencyKey();

			try {
				const res = await fetch(`/api/holds/${encodeURIComponent(hold.holdId)}/payment-method`, {
					method: "PATCH",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ paymentMethod: method }),
				});
				const payload = (await res.json()) as {
					hold?: HoldPaymentDetail;
					serverNowMs?: number;
					error?: { code: ErrorCode; message: string; details?: { bookingId?: string } };
				};
				if (!res.ok || !payload.hold) {
					const errCode = payload.error?.code ?? "DATABASE_UNAVAILABLE";
					if (errCode === "HOLD_EXPIRED" || errCode === "HOLD_CANCELLED") {
						setHold(null);
						setLoadError({ code: errCode, message: payload.error?.message });
					} else {
						setActionError({
							code: errCode,
							message: payload.error?.message,
							bookingId: payload.error?.details?.bookingId,
						});
					}
					return;
				}
				setHold(payload.hold);
				setServerNowMs(payload.serverNowMs ?? Date.now());
			} catch {
				setActionError({ code: "NETWORK_ERROR" });
			} finally {
				setIsUpdatingMethod(false);
			}
		},
		[hold, isUpdatingMethod, setValue],
	);

	const executeConfirmation = useCallback(
		async (values: CheckoutFormValues) => {
			if (!hold || isConfirmingRef.current) return;

			isConfirmingRef.current = true;
			setIsConfirming(true);
			setActionError(null);

			try {
				// Asegurar que la modalidad esté sincronizada en servidor si aún no se persistió
				if (hold.paymentMethod !== values.paymentMethod) {
					const patchRes = await fetch(
						`/api/holds/${encodeURIComponent(hold.holdId)}/payment-method`,
						{
							method: "PATCH",
							headers: { "Content-Type": "application/json" },
							body: JSON.stringify({ paymentMethod: values.paymentMethod }),
						},
					);
					if (!patchRes.ok) {
						const errData = (await patchRes.json()) as {
							error?: { code: ErrorCode; message: string };
						};
						setActionError({
							code: errData.error?.code ?? "DATABASE_UNAVAILABLE",
							message: errData.error?.message,
						});
						return;
					}
				}

				const simulatedOutcome: SimulatedPaymentOutcome =
					values.paymentMethod === "EN_CAJA" ? "ISSUE_BOX_OFFICE" : values.digitalOutcome;

				const res = await fetch(`/api/holds/${encodeURIComponent(hold.holdId)}/confirm`, {
					method: "POST",
					headers: {
						"Content-Type": "application/json",
						"Idempotency-Key": idempotencyKeyRef.current,
					},
					body: JSON.stringify({ simulatedOutcome }),
				});

				const payload = (await res.json()) as ConfirmedBookingEnvelope & {
					error?: { code: ErrorCode; message: string; details?: { bookingId?: string } };
				};

				if (!res.ok) {
					const errCode = payload.error?.code ?? "DATABASE_UNAVAILABLE";
					if (errCode === "HOLD_EXPIRED" || errCode === "HOLD_CANCELLED") {
						setHold(null);
						setLoadError({ code: errCode, message: payload.error?.message });
						return;
					}

					if (
						errCode === "PAYMENT_DECLINED" ||
						errCode === "PAYMENT_SIMULATION_ERROR" ||
						errCode === "IDEMPOTENCY_KEY_CONFLICT"
					) {
						// Nuevo intento tras rechazo/error simulado usa nueva clave para permitir cambiar resultado simulado
						idempotencyKeyRef.current = generateClientIdempotencyKey();
					}

					setActionError({
						code: errCode,
						message: payload.error?.message,
						bookingId: payload.error?.details?.bookingId,
					});
					return;
				}

				toast.success(`Reserva confirmada: ${payload.booking.confirmationCode}`);
				router.push(`/bookings/${encodeURIComponent(payload.booking.bookingId)}`);
			} catch {
				// RF-059: ante fallo de red conservamos la misma Idempotency-Key para reintento seguro
				setActionError({ code: "NETWORK_ERROR" });
			} finally {
				isConfirmingRef.current = false;
				setIsConfirming(false);
			}
		},
		[hold, router],
	);

	const handleExpire = useCallback(() => {
		setHold(null);
		setLoadError({
			code: "HOLD_EXPIRED",
			message: "El tiempo de retención venció antes de confirmar el pago.",
		});
	}, []);

	const focusPaymentSelector = useCallback(() => {
		setActionError(null);
		paymentSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
		const firstRadio =
			paymentSectionRef.current?.querySelector<HTMLInputElement>('input[type="radio"]');
		firstRadio?.focus();
	}, []);

	const retryConfirm = useCallback(() => {
		void handleSubmit(executeConfirmation)();
	}, [executeConfirmation, handleSubmit]);

	return {
		hold,
		serverNowMs,
		isLoading,
		isUpdatingMethod,
		isConfirming,
		loadError,
		actionError,
		selectedMethod,
		selectedDigitalOutcome,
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
	};
}
