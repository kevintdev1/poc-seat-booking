import type { ExperimentalValidation } from "@/app/api/cinema/experimental-contracts";
import { useRef, useState } from "react";
import type { CinemaFunction, ConfirmedReservation, DemoUser, Movie, PaymentMethod, PaymentResult, Seat } from "@/app/api/cinema/contracts";
import { Button } from "@/app/ui/components/ui/button";
import { Card, CardContent } from "@/app/ui/components/ui/card";
import { functionLabel, money, seatName } from "./demo-utils";
import { Selection } from "./demo-seats";
import { Input } from "@/app/ui/components/ui/input";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/app/ui/components/ui/dialog";
import { DEMO_PROFILES } from "./demo-profile";

interface ReviewProps {
  movie: Movie;
  showing: CinemaFunction;
  seats: Seat[];
  onRemove?: (id: string) => void;
  race?: boolean;
}
export function Review({ movie, showing, seats, onRemove, race }: ReviewProps) {
  return <Card className="border border-border"><CardContent className="demo-stack">
    <h2 className="text-lg font-bold">{movie.title}</h2><p>{functionLabel(showing)}</p>
    <Selection seats={seats} onRemove={onRemove} />
    {!seats.length && <p>Tu selección está vacía. Vuelve al mapa para elegir asientos.</p>}
    <p className="demo-total">Total: {money(seats.reduce((sum, seat) => sum + seat.priceCents, 0))}</p>
    <p className="text-sm text-muted-foreground">Precios finales en USD, formato incluido. {race ? "El servidor calcula el importe; en este escenario la confirmación usa la validación previa sin comprobar exclusividad otra vez." : "El servidor valida disponibilidad y calcula el importe autorizado al confirmar."}</p>
  </CardContent></Card>;
}

interface PaymentProps {
  race: boolean;
  validating: boolean;
  validation: ExperimentalValidation | null;
  onValidate: () => Promise<void>;
  user: DemoUser;
  movie: Movie;
  showing: CinemaFunction;
  seats: Seat[];
  onSeats: () => void;
  method: PaymentMethod;
  result: PaymentResult;
  busy: boolean;
  uncertain: boolean;
  canSubmit: boolean;
  onMethod: (value: PaymentMethod) => void;
  onResult: (value: PaymentResult) => void;
  onSubmit: () => Promise<void>;
}
export function Payment({ race, validating, validation, onValidate, user, movie, showing, seats, onSeats, method, result, busy, uncertain, canSubmit, onMethod, onResult, onSubmit }: PaymentProps) {
  const [open, setOpen] = useState(false);
  const cancel = useRef<HTMLButtonElement>(null);
  const profile = DEMO_PROFILES[user];
  async function confirm() {
    if (busy || validating || !canSubmit || (race && !validation)) return;
    await onSubmit();
    setOpen(false);
  }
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
    {uncertain ? <Button disabled={busy} onClick={() => void onSubmit()}>{busy ? "Comprobando pago…" : "Reenviar la misma solicitud"}</Button> : <Dialog open={open} onOpenChange={(value) => { if (!busy) { setOpen(value); if (value && race) void onValidate(); } }}>
      <DialogTrigger asChild><Button disabled={busy || !canSubmit}>Confirmar pago simulado</Button></DialogTrigger>
      <DialogContent className="cinema-demo demo-payment-dialog" showCloseButton={false}
        onOpenAutoFocus={(event) => { event.preventDefault(); cancel.current?.focus(); }}
        onEscapeKeyDown={(event) => { if (busy) event.preventDefault(); }}
        onPointerDownOutside={(event) => { if (busy) event.preventDefault(); }}>
        <DialogTitle>Revisa antes de pagar</DialogTitle>
        <DialogDescription>Perfil ficticio precargado. No se envían el nombre ni el correo y no hay cobros reales.</DialogDescription>
        {race && <div className="demo-notice" role="status">{validating ? "Validando disponibilidad…" : validation ? <><strong className="text-success">✓ Validación exitosa · sin bloqueo ni cobro</strong><p>Confirmación deliberadamente sin revalidar exclusividad. Mantén ambos diálogos abiertos antes de confirmar A y B para observar la doble compra.</p><p className="font-mono text-sm break-words">Validación: {validation.validationId}</p></> : "Sin validación exitosa: no puedes confirmar. Cierra y abre la revisión para reintentar o modifica la selección."}</div>}
        <div className="demo-stack">
          <div><label htmlFor="payment-name">Nombre de demostración · Usuario {user}</label><Input id="payment-name" value={profile.name} readOnly /></div>
          <div><label htmlFor="payment-email">Correo de demostración</label><Input id="payment-email" type="email" value={profile.email} readOnly /></div>
        </div>
        <div className="demo-ticket demo-stack"><h3 className="text-lg font-bold">{movie.title}</h3><p>{functionLabel(showing)}</p>
          <p><span className="text-muted-foreground">Asientos: </span>{seats.map(seatName).join(", ")}</p>
          <p>{method === "digital" ? "Pago digital simulado" : "Pago en caja simulado"} · {result === "success" ? "Simular éxito" : "Simular fallo"}</p>
          <p className="demo-total">Total: {money(seats.reduce((sum, seat) => sum + seat.priceCents, 0))}</p>
        </div>
        {!canSubmit && <div className="demo-stack text-destructive" role="alert"><p>× La disponibilidad cambió. Vuelve a los asientos y quita los ocupados antes de confirmar.</p><Button variant="outline" disabled={busy} onClick={() => { setOpen(false); onSeats(); }}>Volver a los asientos</Button></div>}
        <p className="text-sm text-muted-foreground">Solo la respuesta de éxito confirma la reserva. Cancelar no envía el pago.</p>
        <div className="demo-actions">
          <DialogClose asChild><Button ref={cancel} variant="outline" disabled={busy}>Cancelar</Button></DialogClose>
          <Button disabled={busy || validating || !canSubmit || (race && !validation)} onClick={() => void confirm()}>{busy ? "Enviando pago…" : "Pagar y confirmar"}</Button>
        </div>
        <DialogClose asChild><Button className="demo-dialog-close" variant="ghost" aria-label="Cerrar revisión de pago" disabled={busy}>×</Button></DialogClose>
      </DialogContent>
    </Dialog>}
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
    {reservation.seats.some((seat) => "confirmationCount" in seat && typeof seat.confirmationCount === "number") && <p role="status">Evidencia del servidor: {reservation.seats.map((seat) => `${seatName(seat)}: ${"confirmationCount" in seat && typeof seat.confirmationCount === "number" ? seat.confirmationCount : "no informado"} confirmaciones`).join("; ")}</p>}
    <p className="text-sm text-muted-foreground">Confirmación de demostración. No es una entrada oficial ni un cobro real.</p>
    <Button onClick={onRestart}>Volver al inicio · nuevo recorrido</Button>
  </CardContent></Card>;
}
