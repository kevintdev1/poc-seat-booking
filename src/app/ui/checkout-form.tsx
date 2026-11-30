"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { CircleAlert } from "lucide-react";

import type { PaymentMethod, SimulatedResult } from "@/server/domain";
import { Alert, AlertDescription } from "@/app/ui/components/ui/alert";
import { Button } from "@/app/ui/components/ui/button";
import { formatPrice } from "@/app/ui/lib/format";

const ERROR_MESSAGES: Record<string, string> = {
  seleccion_vacia: "No tienes asientos seleccionados. Vuelve a elegirlos en el mapa.",
  proceso_abandonado: "Saliste del proceso de compra y tus asientos quedaron bloqueados. Ya no puedes continuar.",
  funcion_no_disponible: "Esta función ya comenzó y no admite reservas.",
  funcion_no_encontrada: "Esta función ya no existe.",
};
const GENERIC_ERROR = "No pudimos procesar el pago simulado. Inténtalo de nuevo.";

interface Option<T extends string> {
  value: T;
  label: string;
  hint: string;
}

const METHODS: Option<PaymentMethod>[] = [
  { value: "digital", label: "Pago digital", hint: "Pagas ahora en línea (simulado)." },
  { value: "caja", label: "Pago en caja", hint: "Reservas ahora y pagas en el cine antes de la función." },
];
const RESULTS: Option<SimulatedResult>[] = [
  { value: "aprobado", label: "Aprobado", hint: "El pago se acepta." },
  { value: "rechazado", label: "Rechazado", hint: "El pago se rechaza y puedes reintentar." },
];

function RadioGroup<T extends string>({ legend, name, options, value, onChange }: {
  legend: string;
  name: string;
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <fieldset className="min-w-0">
      <legend className="font-bold">{legend}</legend>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {options.map((option) => (
          <label
            key={option.value}
            className="flex min-h-11 cursor-pointer gap-3 rounded-sm border border-border bg-popover p-4 has-checked:border-primary"
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="mt-1 size-4 accent-primary"
            />
            <span className="min-w-0">
              <span className="block font-bold">{option.label}</span>
              <span className="block text-sm text-muted-foreground">{option.hint}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function CheckoutForm({ showtimeId, totalCents }: { showtimeId: number; totalCents: number }) {
  const router = useRouter();
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("digital");
  const [simulatedResult, setSimulatedResult] = useState<SimulatedResult>("aprobado");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/reservas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ showtimeId, paymentMethod, simulatedResult }),
      });
      const body = await response.json().catch(() => ({}));
      if (response.ok) {
        router.push(`/reservas/${body.code}`);
        return;
      }
      setError(ERROR_MESSAGES[body.error] ?? GENERIC_ERROR);
    } catch {
      setError(GENERIC_ERROR);
    }
    setPending(false);
  }

  const action = paymentMethod === "digital" ? `Pagar ${formatPrice(totalCents)}` : "Reservar y pagar en caja";

  return (
    <form onSubmit={submit} className="flex flex-col gap-6">
      <RadioGroup legend="Modalidad de pago" name="paymentMethod" options={METHODS} value={paymentMethod} onChange={setPaymentMethod} />
      {paymentMethod === "digital" && (
        <RadioGroup legend="Resultado del pago simulado" name="simulatedResult" options={RESULTS} value={simulatedResult} onChange={setSimulatedResult} />
      )}
      <p className="text-sm text-muted-foreground">Es una simulación: no pedimos datos de tarjeta ni se cobra nada.</p>

      {error && (
        <Alert variant="destructive" role="alert">
          <CircleAlert aria-hidden="true" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div>
        <Button type="submit" size="lg" disabled={pending} className="h-auto min-h-11 px-6 py-3 text-base">
          {pending ? "Procesando pago…" : action}
        </Button>
        <p role="status" aria-live="polite" className="sr-only">{pending ? "Procesando pago" : ""}</p>
      </div>
    </form>
  );
}
