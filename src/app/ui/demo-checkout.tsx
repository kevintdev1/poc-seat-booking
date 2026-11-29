import type { CinemaFunction, ConfirmedReservation, Movie, PaymentMethod, PaymentResult, Seat } from "@/app/api/cinema/contracts";
import { Button } from "@/app/ui/components/ui/button";
import { Card, CardContent } from "@/app/ui/components/ui/card";
import { functionLabel, money, seatName } from "./demo-utils";
import { Selection } from "./demo-seats";

interface ReviewProps {
  movie: Movie;
  showing: CinemaFunction;
  seats: Seat[];
  onRemove?: (id: string) => void;
}
export function Review({ movie, showing, seats, onRemove }: ReviewProps) {
  return <Card className="border border-border"><CardContent className="demo-stack">
    <h2 className="text-lg font-bold">{movie.title}</h2><p>{functionLabel(showing)}</p>
    <Selection seats={seats} onRemove={onRemove} />
    {!seats.length && <p>Tu selección está vacía. Vuelve al mapa para elegir asientos.</p>}
    <p className="border-t border-border pt-4 text-lg font-bold">Total: {money(seats.reduce((sum, seat) => sum + seat.priceCents, 0))}</p>
    <p className="text-sm text-muted-foreground">Precios finales en USD, formato incluido. El servidor valida disponibilidad y calcula el importe autorizado al confirmar.</p>
  </CardContent></Card>;
}

interface PaymentProps {
  method: PaymentMethod;
  result: PaymentResult;
  busy: boolean;
  uncertain: boolean;
  canSubmit: boolean;
  onMethod: (value: PaymentMethod) => void;
  onResult: (value: PaymentResult) => void;
  onSubmit: () => void;
}
export function Payment({ method, result, busy, uncertain, canSubmit, onMethod, onResult, onSubmit }: PaymentProps) {
  return <Card className="border border-border"><CardContent className="demo-stack">
    <h2 className="text-lg font-bold">Sin dinero real ni datos bancarios</h2>
    <fieldset disabled={busy || uncertain} className="demo-stack"><legend className="mb-3 font-bold">Modalidad de pago simulado</legend>
      <div className="demo-actions">{([{ value: "digital", label: "Pago digital" }, { value: "cash", label: "Pago en caja" }] as const).map((option) => <label className="demo-radio" key={option.value}><input type="radio" name="method" value={option.value} checked={method === option.value} onChange={() => onMethod(option.value)} />{option.label}</label>)}</div>
    </fieldset>
    <fieldset disabled={busy || uncertain} className="demo-stack"><legend className="mb-3 font-bold">Resultado de la simulación</legend>
      <div className="demo-actions">{([{ value: "success", label: "Simular éxito" }, { value: "failure", label: "Simular fallo" }] as const).map((option) => <label className="demo-radio" key={option.value}><input type="radio" name="result" value={option.value} checked={result === option.value} onChange={() => onResult(option.value)} />{option.label}</label>)}</div>
    </fieldset>
    {uncertain && <p className="demo-notice text-info" role="status">No sabemos si el servidor confirmó el pago. Reenvía exactamente la misma solicitud para obtener su resultado sin duplicarla. Conservamos la selección y los datos del envío hasta resolverlo.</p>}
    <p className="text-sm text-muted-foreground">Solo un pago simulado exitoso confirma todos los asientos. Un fallo no confirma ni ocupa ninguno.</p>
    <Button disabled={busy || (!canSubmit && !uncertain)} onClick={onSubmit}>{busy ? "Enviando pago…" : uncertain ? "Reenviar la misma solicitud" : "Confirmar pago simulado"}</Button>
  </CardContent></Card>;
}

interface ConfirmationProps {
  reservation: ConfirmedReservation;
  movie: Movie;
  showing: CinemaFunction;
  onRestart: () => void;
}
export function Confirmation({ reservation, movie, showing, onRestart }: ConfirmationProps) {
  return <Card className="border border-success"><CardContent className="demo-stack">
    <p className="text-lg font-bold text-success" role="status">✓ Pago simulado exitoso · Reserva confirmada</p>
    <h2 className="font-heading text-xl">{movie.title}</h2><p>{functionLabel(showing)}</p>
    <dl className="demo-stack">
      <div><dt className="text-muted-foreground">Reserva</dt><dd className="font-mono break-words">{reservation.id}</dd></div>
      <div><dt className="text-muted-foreground">Identidad ficticia</dt><dd>{reservation.name}</dd></div>
      <div><dt className="text-muted-foreground">Modalidad</dt><dd>{reservation.method === "digital" ? "Digital simulado" : "En caja simulado"}</dd></div>
      <div><dt className="text-muted-foreground">Asientos confirmados y ocupados</dt><dd>{reservation.seats.map((seat) => `${seatName(seat)} · ${seat.kind === "premium" ? "Premium" : "Estándar"} · ${money(seat.priceCents)}`).join("; ")}</dd></div>
      <div><dt className="text-muted-foreground">Total confirmado por el servidor</dt><dd className="text-lg font-bold">{money(reservation.totalCents)}</dd></div>
    </dl>
    <p className="text-sm text-muted-foreground">Confirmación de demostración. No es una entrada oficial ni un cobro real.</p>
    <Button onClick={onRestart}>Volver a cartelera · nueva selección</Button>
  </CardContent></Card>;
}
