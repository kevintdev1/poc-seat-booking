import type { Seat } from "@/app/api/cinema/contracts";
import type { ExperimentalAvailability } from "@/app/api/cinema/experimental-contracts";
import { SCENARIO } from "@/app/api/cinema/experimental-contracts";
import { Button } from "@/app/ui/components/ui/button";
import { Card, CardContent } from "@/app/ui/components/ui/card";
import { cn } from "cn";
import { functionLabel, money, seatName } from "./demo-utils";

interface SeatMapProps {
  availability: ExperimentalAvailability;
  pending: boolean;
  selected: string[];
  onToggle: (id: string) => void;
  onContinue: () => void;
}
export function SeatMap({ availability, selected, pending, onToggle, onContinue }: SeatMapProps) {
  const rows = [...new Set(availability.seats.map((seat) => seat.row))].sort();
  const chosen = availability.seats.filter((seat) => selected.includes(seat.id));
  const conflicts = chosen.filter((seat) => seat.occupied);
  return <Card className="border border-border"><CardContent className="demo-stack">
    <h2 className="text-lg font-bold">{availability.function.roomName}</h2>
    <p>{functionLabel(availability.function)} · {availability.function.availableSeats} asientos disponibles</p>
    <p className="text-muted-foreground">Pulsa una butaca para elegirla o quitarla. {availability.function.scenario === SCENARIO.STUCK ? "La selección se guarda en el servidor. Al abandonar queda bloqueada incluso para el mismo usuario; solo este recorrido puede modificarla." : availability.function.scenario === SCENARIO.RACE ? "Instantánea inicial sin actualizaciones. Se valida al abrir la revisión, sin bloquear; la confirmación no vuelve a comprobar exclusividad." : "Selección local sin bloqueo; la confirmación comprueba exclusividad."}</p>
    <div className="demo-screen" aria-hidden="true" /><p className="text-center text-sm text-muted-foreground">Pantalla</p>
    <div className="demo-actions demo-seat-legend text-sm" aria-label="Leyenda de asientos"><span className="demo-state-available">□ Disponible</span><span className="demo-state-selected">✓ Seleccionado · 🔒 Bloqueado por abandono</span><span className="demo-state-occupied">× Ocupado</span><span className="demo-state-conflict">✓ × En conflicto: puedes quitarlo</span></div>
    <p id="seat-help" className="text-sm text-muted-foreground">Si no cabe, desplaza solo el mapa. Con teclado: enfoca el mapa y usa las flechas para desplazar; Tab recorre las butacas.</p>
    <div className="demo-seat-scroll" role="region" tabIndex={0} aria-label="Mapa de asientos desplazable" aria-describedby="seat-help">
      <div className="demo-seat-rows">{rows.map((row) => <div key={row} className="demo-seat-row" role="group" aria-label={`Fila ${row}`}>
        <span className="demo-row-label" aria-hidden="true">{row}</span>
        {availability.seats.filter((seat) => seat.row === row).sort((a, b) => a.number - b.number).map((seat) => {
          const abandoned = seat.selected && seat.blocked && !seat.ownedByCurrentFlow;
          const pressed = selected.includes(seat.id);
          const status = abandoned ? "seleccionado, bloqueado por abandono; no se puede quitar, retomar ni pagar" : seat.occupied ? (pressed ? "seleccionado en conflicto, ocupado; pulsa para quitar" : "ocupado") : pressed ? "seleccionado" : "disponible";
          return <Button key={seat.id} variant="outline" className={cn("demo-seat", !seat.occupied && !pressed && "demo-state-available", pressed && "demo-seat-selected demo-state-selected", seat.occupied && "demo-seat-occupied demo-state-occupied", pressed && seat.occupied && "demo-state-conflict", abandoned && "demo-seat-abandoned")} disabled={pending || abandoned || (seat.occupied && !pressed)} aria-pressed={pressed || abandoned} aria-label={`Fila ${seat.row}, asiento ${seat.number}, ${status}, ${seat.kind === "premium" ? "premium" : "estándar"}, ${money(seat.priceCents)}`} onClick={() => onToggle(seat.id)}>
            <span>{abandoned ? "🔒 " : pressed ? "✓ " : ""}{seat.occupied ? "× " : ""}{seatName(seat)}<small>{abandoned ? "Bloqueado" : seat.kind === "premium" ? "Premium" : "Estándar"}</small></span>
          </Button>;
        })}
      </div>)}</div>
    </div>
    <div className="demo-actions text-sm" aria-label="Tarifas finales">{[...new Map(availability.seats.map((seat) => [`${seat.kind}-${seat.priceCents}`, seat])).values()].map((seat) => <span key={`${seat.kind}-${seat.priceCents}`}>{seat.kind === "premium" ? "Premium" : "Estándar"}: {money(seat.priceCents)} · {availability.function.format}</span>)}</div>
    {pending && <p role="status">Guardando selección en el servidor…</p>}
    <p role="status" aria-live="polite" aria-atomic="true">Asientos seleccionados: {selected.length} · Total: {money(chosen.reduce((sum, seat) => sum + seat.priceCents, 0))}</p>
    {!!conflicts.length && <p className="demo-notice text-destructive" role="alert">Otra sesión ocupó {conflicts.map(seatName).join(", ")}. Conservamos tu intención: quita esos asientos antes de continuar.</p>}
    <Button disabled={pending || !selected.length || !!conflicts.length} onClick={onContinue}>Revisar selección</Button>
  </CardContent></Card>;
}

interface SelectionProps {
  seats: Seat[];
  onRemove?: (id: string) => void;
}
export function Selection({ seats, onRemove }: SelectionProps) {
  return <ul className="demo-stack" aria-label="Asientos elegidos">{seats.map((seat) => <li key={seat.id} className="demo-selection-item">
    <span><strong className={seat.occupied ? "demo-state-conflict" : "demo-state-selected"}>{seat.occupied ? "✓ × " : "✓ "}{seatName(seat)} · {seat.occupied ? "Ocupado, en conflicto" : "Seleccionado"}</strong><span className="block text-sm text-muted-foreground">{seat.kind === "premium" ? "Premium" : "Estándar"} · {money(seat.priceCents)}</span></span>
    {onRemove && <Button variant="outline" onClick={() => onRemove(seat.id)} aria-label={`Quitar asiento ${seatName(seat)}`}>Quitar</Button>}
  </li>)}</ul>;
}
