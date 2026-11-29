"use client";

import { useEffect, useState, type ReactNode } from "react";
import { CircleAlert } from "lucide-react";
import { cn } from "cn";

import type { SeatMap as SeatMapData, SeatView } from "@/server/seats";
import { Alert, AlertDescription } from "@/app/ui/components/ui/alert";
import { Button } from "@/app/ui/components/ui/button";
import { formatPrice } from "@/app/ui/lib/format";

// Decisión del equipo (RF-008, RNF-006): consulta periódica en lugar de tiempo real.
const POLL_INTERVAL_MS = 5_000;

const ERROR_MESSAGES: Record<string, string> = {
  asiento_ocupado: "Ese asiento acaba de ocuparse. Elige otro.",
  funcion_no_disponible: "Esta función ya comenzó y no admite reservas.",
  asiento_no_encontrado: "Ese asiento no existe en esta sala.",
  funcion_no_encontrada: "Esta función ya no existe.",
};
const GENERIC_ERROR = "No pudimos actualizar tu selección. Inténtalo de nuevo.";

function seatLabel(seat: SeatView) {
  const state = { disponible: "disponible", ocupado: "ocupado", seleccionado: "seleccionado" }[seat.status];
  return `Fila ${seat.row}, asiento ${seat.number}, ${seat.type}, ${state}, ${formatPrice(seat.priceCents)}`;
}

async function fetchMap(endpoint: string): Promise<SeatMapData> {
  const response = await fetch(`${endpoint}/asientos`, { cache: "no-store" });
  if (!response.ok) throw new Error(String(response.status));
  return response.json();
}

function formatExpiry(iso: string) {
  return new Date(iso).toLocaleTimeString("es-EC", { hour: "2-digit", minute: "2-digit" });
}

interface SeatMapProps {
  initialMap: SeatMapData;
  // Acción para continuar con la selección; se omite mientras no exista el paso siguiente.
  continueAction?: ReactNode;
}

export function SeatMap({ initialMap, continueAction }: SeatMapProps) {
  const [map, setMap] = useState(initialMap);
  const [pendingSeat, setPendingSeat] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const endpoint = `/api/funciones/${initialMap.showtimeId}`;

  useEffect(() => {
    const timer = setInterval(() => {
      fetchMap(endpoint)
        .then(setMap)
        .catch(() => setError("No pudimos actualizar la disponibilidad. Seguiremos intentándolo."));
    }, POLL_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [endpoint]);

  async function change(request: Promise<Response>, seatId: number | null) {
    setPendingSeat(seatId ?? -1);
    setError(null);
    try {
      const response = await request;
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        setError(ERROR_MESSAGES[body.error] ?? GENERIC_ERROR);
      }
      setMap(await fetchMap(endpoint));
    } catch {
      setError(GENERIC_ERROR);
    } finally {
      setPendingSeat(null);
    }
  }

  function toggle(seat: SeatView) {
    const request = seat.status === "seleccionado"
      ? fetch(`${endpoint}/bloqueos?seatId=${seat.id}`, { method: "DELETE" })
      : fetch(`${endpoint}/bloqueos`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ seatId: seat.id }),
      });
    void change(request, seat.id);
  }

  const rows = Map.groupBy(map.seats, (seat) => seat.row);
  const selected = map.seats.filter((seat) => seat.status === "seleccionado");
  const total = selected.reduce((sum, seat) => sum + seat.priceCents, 0);
  const preferredSeat = map.seats.find((seat) => seat.type === "preferencial");

  return (
    <section aria-labelledby="asientos-title" className="mt-8 rounded-lg border border-border bg-card p-4 md:p-6">
      <h2 id="asientos-title" className="font-heading text-xl">Elige tus asientos</h2>
      <p className="mt-2 text-sm text-muted-foreground">
        Pulsa una butaca para seleccionarla o quitarla. La disponibilidad se actualiza cada pocos segundos.
      </p>

      <div className="mx-auto mt-6 h-2 max-w-[340px] rounded-lg bg-foreground" aria-hidden="true" />
      <p className="mt-2 text-center text-sm text-muted-foreground" aria-hidden="true">Pantalla</p>

      <ul className="mt-4 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm" aria-label="Leyenda de asientos">
        <li>□ Número: disponible</li>
        <li>✓ Seleccionado</li>
        <li>× Ocupado</li>
        {preferredSeat && <li><span className="border-b-4 border-info px-1">N</span> Preferencial</li>}
      </ul>

      <p id="mapa-ayuda" className="mt-4 text-sm text-muted-foreground">
        Si el mapa no cabe, desplázalo horizontalmente. Tab recorre las butacas.
      </p>
      <div
        role="region"
        tabIndex={0}
        aria-label="Mapa de asientos desplazable"
        aria-describedby="mapa-ayuda"
        className="mt-2 overflow-x-auto p-2"
      >
        <div
          role="group"
          aria-label="Asientos de la sala"
          className="mx-auto grid w-max items-center gap-1.5"
          style={{ gridTemplateColumns: `auto repeat(${map.seatsPerRow}, minmax(2.75rem, auto))` }}
        >
          {[...rows].map(([row, seats]) => [
            <span key={`fila-${row}`} className="pr-2 font-mono text-sm text-muted-foreground" aria-hidden="true">{row}</span>,
            ...seats.map((seat) => {
              const occupied = seat.status === "ocupado";
              const isSelected = seat.status === "seleccionado";
              return (
                <button
                  key={seat.id}
                  type="button"
                  disabled={occupied || pendingSeat !== null}
                  aria-pressed={occupied ? undefined : isSelected}
                  aria-label={seatLabel(seat)}
                  onClick={() => toggle(seat)}
                  className={cn(
                    "min-h-11 min-w-11 rounded-sm border px-1 text-sm whitespace-nowrap",
                    seat.type === "preferencial" && "border-b-4 border-b-info",
                    isSelected && "border-primary bg-primary text-primary-foreground",
                    occupied && "border-dashed border-border bg-background text-muted-foreground",
                    !isSelected && !occupied && "border-border bg-popover hover:border-primary disabled:opacity-60",
                  )}
                >
                  {occupied ? "×" : isSelected ? `✓${seat.number}` : seat.number}
                </button>
              );
            }),
          ])}
        </div>
      </div>

      {error && (
        <Alert variant="destructive" className="mt-4" role="alert">
          <CircleAlert aria-hidden="true" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="mt-6 flex flex-col gap-4 border-t border-border pt-4">
        <p role="status" aria-live="polite" aria-atomic="true" className="font-bold">
          {selected.length === 0
            ? "Asientos seleccionados: 0."
            : `Asientos seleccionados: ${selected.length} · ${selected.map((seat) => `${seat.row}${seat.number}`).join(", ")} · Total ${formatPrice(total)}`}
        </p>
        {map.holdExpiresAt && (
          <p className="text-sm text-muted-foreground">
            Apartamos tus asientos hasta las <span suppressHydrationWarning>{formatExpiry(map.holdExpiresAt)}</span>.
            Después se liberan automáticamente.
          </p>
        )}
        <div className="flex flex-wrap gap-3">
          {selected.length > 0 && continueAction}
          <Button
            type="button"
            variant="outline"
            size="lg"
            className="h-11 px-5 text-base"
            disabled={selected.length === 0 || pendingSeat !== null}
            onClick={() => void change(fetch(`${endpoint}/bloqueos`, { method: "DELETE" }), null)}
          >
            Quitar selección
          </Button>
        </div>
      </div>
    </section>
  );
}
