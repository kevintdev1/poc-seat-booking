"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Catalog, CinemaFunction, ConfirmedReservation, DemoUser, PaymentMethod, PaymentResult, PurchaseRequest } from "@/app/api/cinema/contracts";
import { Button } from "@/app/ui/components/ui/button";
import { MovieCatalog, MovieDetails } from "./demo-catalog";
import { Confirmation, Payment, Review } from "./demo-checkout";
import { SeatMap } from "./demo-seats";
import { useAvailability } from "./demo-availability";
import { STAGE, TITLES, type Stage } from "./demo-utils";

export function Demo({ user }: { user: DemoUser }) {
  const [stage, setStage] = useState<Stage>(STAGE.catalog);
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [loading, setLoading] = useState(true);
  const [catalogError, setCatalogError] = useState(false);
  const [reload, setReload] = useState(0);
  const [query, setQuery] = useState("");
  const [genre, setGenre] = useState("");
  const [movieId, setMovieId] = useState<string | null>(null);
  const [date, setDate] = useState("");
  const [functionId, setFunctionId] = useState<string | null>(null);
  const [selections, setSelections] = useState<Record<string, string[]>>({});
  const [method, setMethod] = useState<PaymentMethod>("digital");
  const [result, setResult] = useState<PaymentResult>("success");
  const [busy, setBusy] = useState(false);
  const sending = useRef(false);
  const request = useRef<PurchaseRequest | null>(null);
  const [uncertain, setUncertain] = useState(false);
  const [message, setMessage] = useState("");
  const [reservation, setReservation] = useState<ConfirmedReservation | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => { heading.current?.focus(); }, [stage]);
  useEffect(() => {
    const abort = new AbortController();
    void fetch("/api/cinema", { cache: "no-store", signal: abort.signal }).then(async (response) => {
      if (!response.ok) throw new Error("catalog");
      const value: Catalog = await response.json();
      if (!Array.isArray(value.movies) || !Array.isArray(value.functions)) throw new Error("catalog");
      if (!abort.signal.aborted) { setCatalog(value); setCatalogError(false); }
    }).catch(() => { if (!abort.signal.aborted) setCatalogError(true); })
      .finally(() => { if (!abort.signal.aborted) setLoading(false); });
    return () => abort.abort();
  }, [reload]);

  const updateFunction = useCallback((showing: CinemaFunction) => {
    setCatalog((current) => current ? { ...current, functions: current.functions.map((item) => item.id === showing.id ? showing : item) } : current);
  }, []);
  const { availability, live, error: availabilityError, refresh } = useAvailability(stage === STAGE.confirmed ? null : functionId, updateFunction);
  const movie = catalog?.movies.find((item) => item.id === movieId);
  const showing = availability?.function ?? catalog?.functions.find((item) => item.id === functionId);
  const selected = functionId ? selections[functionId] ?? [] : [];
  const seats = availability?.seats.filter((seat) => selected.includes(seat.id)) ?? [];
  const conflicts = seats.some((seat) => seat.occupied);
  const canSubmit = selected.length > 0 && seats.length === selected.length && !conflicts;
  const locked = busy || uncertain;

  function toggle(id: string) {
    if (!functionId || locked) return;
    setSelections((current) => {
      const previous = current[functionId] ?? [];
      return { ...current, [functionId]: previous.includes(id) ? previous.filter((value) => value !== id) : [...previous, id] };
    });
    setMessage("");
  }
  function reloadCatalog() { setLoading(true); setReload((value) => value + 1); }
  function chooseMovie(id: string) {
    if (movieId !== id) {
      setFunctionId(null);
      setDate(catalog?.functions.find((item) => item.movieId === id)?.date ?? "");
    }
    setMovieId(id); setMessage(""); setStage(STAGE.details);
  }
  function back() {
    if (locked) return;
    const previous: Partial<Record<Stage, Stage>> = { details: STAGE.catalog, seats: STAGE.details, summary: STAGE.seats, payment: STAGE.summary };
    const next = previous[stage];
    if (next) setStage(next);
  }
  async function submit() {
    if (sending.current || !functionId || (!canSubmit && !uncertain)) return;
    sending.current = true; setBusy(true); setMessage("");
    // Una respuesta perdida no habilita una segunda compra con otra clave.
    const payload = request.current ?? { requestId: crypto.randomUUID(), user, functionId, seatIds: [...selected].sort(), paymentMethod: method, paymentResult: result };
    request.current = payload;
    try {
      const response = await fetch("/api/cinema/purchases", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload), cache: "no-store" });
      if (response.status === 201) {
        const confirmation: ConfirmedReservation = await response.json();
        if (confirmation.status !== "confirmed" || !Array.isArray(confirmation.seats)) throw new Error("confirmation");
        setReservation(confirmation); setUncertain(false); request.current = null; setStage(STAGE.confirmed);
        return;
      }
      if ([400, 404, 409, 422].includes(response.status)) {
        request.current = null; setUncertain(false);
        const messages: Record<number, string> = {
          400: "No se pudo validar la solicitud. Revisa tu selección y vuelve a intentarlo.",
          404: "La función o algún asiento ya no está disponible. Revisa el mapa o elige otra función.",
          409: "No se confirmó la compra: algún asiento está ocupado. Conservamos tu selección; vuelve al mapa y quita los asientos en conflicto.",
          422: "El pago simulado falló. No se confirmó ni ocupó ningún asiento. Conservamos tu selección: elige simular éxito o modifica tu compra.",
        };
        setMessage(messages[response.status]);
        if (response.status === 409 || response.status === 404) refresh();
      } else {
        setUncertain(true);
        setMessage("El resultado del pago no está disponible. Reenvía la misma solicitud cuando vuelva la conexión.");
      }
    } catch {
      setUncertain(true); setMessage("Se perdió la comunicación. El pago puede haberse confirmado; reenvía la misma solicitud para comprobarlo.");
    } finally { sending.current = false; setBusy(false); }
  }

  return <section className="demo-stack py-8 md:py-12" aria-labelledby="demo-title">
    <p className="font-mono text-sm text-primary">DEMOSTRACIÓN / SIN PAGOS REALES</p>
    <h1 ref={heading} id="demo-title" tabIndex={-1} className="font-heading text-xl">{TITLES[stage]}</h1>
    <ol className="demo-progress" aria-label="Etapas de compra">{([STAGE.catalog, STAGE.details, STAGE.seats, STAGE.summary, STAGE.payment, STAGE.confirmed] as const).map((item, index) => <li key={item} aria-current={stage === item ? "step" : undefined}>{index + 1}. {({ catalog: "Cartelera", details: "Función", seats: "Asientos", summary: "Resumen", payment: "Pago", confirmed: "Confirmación" })[item]}</li>)}</ol>
    {stage !== STAGE.catalog && stage !== STAGE.confirmed && <div><Button variant="outline" disabled={locked} onClick={back}>← Volver {stage === STAGE.details ? "a cartelera" : stage === STAGE.seats ? "a funciones" : stage === STAGE.summary ? "al mapa" : "al resumen"}</Button></div>}
    {functionId && stage !== STAGE.confirmed && <div className="demo-availability">
      <div role="status" aria-live="polite"><p className={availabilityError ? "text-destructive" : live ? "text-success" : "text-info"}><span aria-hidden="true">{availabilityError ? "×" : live ? "●" : "↻"} </span>{availabilityError ? "No pudimos actualizar la sala" : live ? "Se actualiza automáticamente" : availability ? "Sin conexión en vivo · Reconectando…" : "Conectando con tu sala…"}</p><p className="text-sm text-muted-foreground">{availabilityError || (live ? "Disponibilidad al día. Comprobamos tus asientos otra vez al pagar." : "Tu selección se conserva. Los últimos datos pueden haber cambiado; puedes actualizar.")}</p></div>
      <Button variant="ghost" onClick={refresh} disabled={busy}>Actualizar</Button>
    </div>}
    {message && <p className="demo-notice text-destructive" role="alert">{message}</p>}
    {conflicts && (stage === STAGE.summary || stage === STAGE.payment) && !uncertain && <p className="demo-notice text-destructive" role="alert">Hay asientos seleccionados que otra sesión ocupó. Tu intención se conserva; quítalos del resumen o vuelve al mapa para modificarlos.</p>}
    {stage === STAGE.catalog && (loading ? <p role="status">Cargando cartelera…</p> : catalogError ? <div className="demo-notice demo-stack"><p role="alert">No se pudo cargar la cartelera. Comprueba la conexión y reintenta.</p><Button onClick={reloadCatalog}>Reintentar cartelera</Button></div> : catalog && <MovieCatalog catalog={catalog} query={query} genre={genre} onQuery={setQuery} onGenre={setGenre} onMovie={chooseMovie} onRefresh={reloadCatalog} />)}
    {stage === STAGE.details && movie && catalog && <MovieDetails movie={movie} functions={catalog.functions.filter((item) => item.movieId === movieId)} date={date} functionId={functionId} onDate={(value) => { setDate(value); if (showing?.date !== value) setFunctionId(null); }} onFunction={(id) => { setFunctionId(id); setMessage(""); }} onContinue={() => setStage(STAGE.seats)} />}
    {(stage === STAGE.seats || stage === STAGE.summary || stage === STAGE.payment) && !availability && <div className="demo-stack"><p role="status">{availabilityError ? "La sala no está disponible. Reintenta o elige otra función." : "Cargando distribución de la sala…"}</p><Button variant="outline" onClick={refresh}>Reintentar sala</Button></div>}
    {stage === STAGE.seats && availability && <SeatMap availability={availability} selected={selected} onToggle={toggle} onContinue={() => setStage(STAGE.summary)} />}
    {(stage === STAGE.summary || stage === STAGE.payment) && movie && showing && availability && <div className="demo-columns">
      <Review movie={movie} showing={showing} seats={seats} onRemove={locked ? undefined : toggle} />
      {stage === STAGE.summary ? <div className="demo-stack"><h2 className="text-lg font-bold">Antes de pagar</h2><p className="text-muted-foreground">Puedes quitar asientos aquí o volver al mapa sin perder tu selección. No se confirma ninguna reserva hasta completar el pago simulado.</p><Button disabled={!canSubmit} onClick={() => setStage(STAGE.payment)}>Continuar al pago</Button><Button variant="outline" onClick={() => setStage(STAGE.seats)}>Modificar asientos</Button></div> : <Payment user={user} movie={movie} showing={showing} seats={seats} onSeats={() => setStage(STAGE.seats)} method={method} result={result} busy={busy} uncertain={uncertain} canSubmit={canSubmit} onMethod={setMethod} onResult={setResult} onSubmit={submit} />}
    </div>}
    {stage === STAGE.confirmed && reservation && movie && showing && <Confirmation reservation={reservation} movie={movie} showing={showing} onRestart={() => { setReservation(null); setSelections({}); setFunctionId(null); setMovieId(null); setMessage(""); setStage(STAGE.catalog); reloadCatalog(); }} />}
  </section>;
}
