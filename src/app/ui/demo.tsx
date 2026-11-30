"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { DemoUser, PaymentMethod, PaymentResult } from "@/app/api/cinema/contracts";
import { SCENARIO, type Scenario, type CatalogSize, type ExperimentalCatalog, type ExperimentalAvailability, type ExperimentalValidation, type ExperimentalPurchaseRequest, type ExperimentalReservation } from "@/app/api/cinema/experimental-contracts";
import { DEMO_PROFILES } from "./demo-profile";
import { Button } from "@/app/ui/components/ui/button";
import { MovieCatalog, MovieDetails } from "./demo-catalog";
import { Confirmation, Payment, Review } from "./demo-checkout";
import { SeatMap } from "./demo-seats";
import { useAvailability } from "./demo-availability";
import { STAGE, TITLES, type Stage } from "./demo-utils";
import { catalogWithLiveAvailability } from "./demo-experimental-catalog";

interface DemoProps { user: DemoUser; scenario: Scenario; catalogSize: CatalogSize; flowId: string; onHome: () => void }
export function Demo({ user, scenario, catalogSize, flowId, onHome }: DemoProps) {
  const [stage, setStage] = useState<Stage>(STAGE.catalog);
  const [catalog, setCatalog] = useState<ExperimentalCatalog | null>(null);
  const [loading, setLoading] = useState(true);
  const [timing, setTiming] = useState<{ fetchStartedAt: number; dataReadyAt: number; domReadyAt: number | null }>({ fetchStartedAt: 0, dataReadyAt: 0, domReadyAt: null });
  const recordCatalogCommit = useCallback((at: number) => { setTiming((current) => current.domReadyAt === null ? { ...current, domReadyAt: at } : current); }, []);
  const [selectionPending, setSelectionPending] = useState(false);
  const selecting = useRef(false);
  const [validating, setValidating] = useState(false);
  const [validation, setValidation] = useState<ExperimentalValidation | null>(null);
  const validationSending = useRef(false);
  const race = scenario === SCENARIO.RACE;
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
  const request = useRef<ExperimentalPurchaseRequest | null>(null);
  const [uncertain, setUncertain] = useState(false);
  const [message, setMessage] = useState("");
  const [reservation, setReservation] = useState<ExperimentalReservation | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => { heading.current?.focus(); }, [stage]);
  useEffect(() => {
    const abort = new AbortController();
    const fetchStartedAt = performance.now();
    void fetch(`/api/cinema?scenario=${scenario}&catalogSize=${catalogSize}`, { cache: "no-store", signal: abort.signal }).then(async (response) => {
      if (!response.ok) throw new Error("catalog");
      const value: ExperimentalCatalog = await response.json();
      if (!Array.isArray(value.movies) || value.movies.length !== catalogSize || !Array.isArray(value.functions) || value.scenario !== scenario || value.functions.some((item) => item.scenario !== scenario)) throw new Error("catalog");
      if (!abort.signal.aborted) { setTiming({ fetchStartedAt, dataReadyAt: performance.now(), domReadyAt: null }); setCatalog(value); setCatalogError(false); }
    }).catch(() => { if (!abort.signal.aborted) setCatalogError(true); })
      .finally(() => { if (!abort.signal.aborted) setLoading(false); });
    return () => abort.abort();
  }, [reload, scenario, catalogSize]);

  const { availability, live, error: availabilityError, refresh, accept } = useAvailability(stage === STAGE.confirmed ? null : functionId, scenario, user, flowId);
  const displayCatalog = catalogWithLiveAvailability(catalog, availability);
  const movie = catalog?.movies.find((item) => item.id === movieId);
  const showing = availability?.function ?? catalog?.functions.find((item) => item.id === functionId);
  // Solo los bloqueos del recorrido actual son operables; jamás recuperar abandonados.
  const selected = scenario === SCENARIO.STUCK ? availability?.seats.filter((seat) => seat.selected && seat.ownedByCurrentFlow).map((seat) => seat.id) ?? [] : functionId ? selections[functionId] ?? [] : [];
  const seats = availability?.seats.filter((seat) => selected.includes(seat.id)) ?? [];
  const conflicts = seats.some((seat) => seat.occupied || (seat.blocked && !seat.ownedByCurrentFlow));
  const canSubmit = selected.length > 0 && seats.length === selected.length && !conflicts;
  const locked = busy || uncertain || selectionPending || validating;

  async function toggle(id: string) {
    if (!functionId || locked || selecting.current) return;
    const seat = availability?.seats.find((item) => item.id === id);
    if (!seat || (seat.blocked && !seat.ownedByCurrentFlow) || (seat.occupied && !selected.includes(id))) return;
    const seatIds = selected.includes(id) ? selected.filter((value) => value !== id) : [...selected, id];
    setValidation(null); setMessage("");
    if (scenario !== SCENARIO.STUCK) {
      setSelections((current) => ({ ...current, [functionId]: seatIds }));
      return;
    }
    selecting.current = true; setSelectionPending(true);
    try {
      const response = await fetch("/api/cinema/selections", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ user, flowId, functionId, seatIds }), cache: "no-store" });
      if (!response.ok) {
        setMessage(response.status === 409 ? "Conflicto: ese asiento está bloqueado u ocupado. No liberamos tu selección anterior." : "No se pudo guardar la selección. Consultamos el estado del servidor; no liberamos asientos.");
        refresh(); return;
      }
      const value: ExperimentalAvailability = await response.json();
      if (!accept(value)) throw new Error("selection");
    } catch {
      setMessage("Respuesta de selección desconocida. Consultamos el servidor antes de seguir; los bloqueos no se liberan."); refresh();
    } finally { selecting.current = false; setSelectionPending(false); }
  }
  async function validate() {
    if (!race || !functionId || !canSubmit || validationSending.current) return;
    validationSending.current = true; setValidating(true); setValidation(null); setMessage("");
    try {
      const response = await fetch("/api/cinema/validate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ user, flowId, functionId, seatIds: [...selected].sort() }), cache: "no-store" });
      if (!response.ok) { setMessage(response.status === 409 ? "La validación encontró un conflicto. No hay bloqueo ni compra. Modifica los asientos o elige otra función." : "No se pudo validar. No hay compra; vuelve a abrir la revisión para reintentar."); return; }
      const value: ExperimentalValidation = await response.json();
      if (!value.validationId || value.user !== user || value.functionId !== functionId || JSON.stringify([...value.seatIds].sort()) !== JSON.stringify([...selected].sort())) throw new Error("validation");
      setValidation(value);
    } catch { setMessage("No recibimos la validación. No se envió ningún pago. Cierra y abre la revisión para reintentar."); }
    finally { validationSending.current = false; setValidating(false); }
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
    if (sending.current || selectionPending || validating || !functionId || (!uncertain && (!canSubmit || (race && !validation)))) return;
    sending.current = true; setBusy(true); setMessage("");
    // Una respuesta perdida no habilita una segunda compra con otra clave.
    const payload = request.current ?? { requestId: crypto.randomUUID(), user, flowId, functionId, seatIds: [...selected].sort(), paymentMethod: method, paymentResult: result, ...(race && validation ? { validationId: validation.validationId } : {}) };
    request.current = payload;
    try {
      const response = await fetch("/api/cinema/purchases", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload), cache: "no-store" });
      if (response.status === 201) {
        const confirmation: ExperimentalReservation = await response.json();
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
        if (!race && (response.status === 409 || response.status === 404)) refresh();
        if (response.status === 409 || response.status === 404) setValidation(null);
      } else {
        setUncertain(true);
        setMessage("El resultado del pago no está disponible. Reenvía la misma solicitud cuando vuelva la conexión.");
      }
    } catch {
      setUncertain(true); setMessage("Se perdió la comunicación. El pago puede haberse confirmado; reenvía la misma solicitud para comprobarlo.");
    } finally { sending.current = false; setBusy(false); }
  }

  return <section className="demo-stack py-8 md:py-12" aria-labelledby="demo-title">
    <p className="font-mono text-sm text-primary">LABORATORIO / Usuario {user} · {DEMO_PROFILES[user].name} / SIN PAGOS REALES</p>
    <div className="demo-notice"><strong>{scenario === SCENARIO.STUCK ? "1 · Bloqueo abandonado" : race ? "2 · Doble compra" : "3 · Catálogo sin paginar"}</strong><p>{scenario === SCENARIO.STUCK ? "Fallo deliberado: selección persistente sin expiración ni recuperación. Volver al inicio abandona el recorrido: A y B verán sus butacas seleccionadas y bloqueadas, sin poder retomar ni pagar." : race ? "Fallo deliberado: disponibilidad consultada una vez al elegir función, sin SSE ni refresco. Abre la revisión en A y B antes de confirmar: cada validación permite comprar sin volver a comprobar exclusividad." : "Se muestran todas las películas del tamaño elegido, sin paginación ni lentitud artificial. Las compras mantienen exclusividad normal."}</p></div>
    <div><Button variant="outline" disabled={locked} onClick={onHome}>Volver al inicio</Button></div>
    <h1 ref={heading} id="demo-title" tabIndex={-1} className="font-heading text-xl">{TITLES[stage]}</h1>
    <ol className="demo-progress" aria-label="Etapas de compra">{([STAGE.catalog, STAGE.details, STAGE.seats, STAGE.summary, STAGE.payment, STAGE.confirmed] as const).map((item, index) => <li key={item} aria-current={stage === item ? "step" : undefined}>{index + 1}. {({ catalog: "Cartelera", details: "Función", seats: "Asientos", summary: "Resumen", payment: "Pago", confirmed: "Confirmación" })[item]}</li>)}</ol>
    {stage !== STAGE.catalog && stage !== STAGE.confirmed && <div><Button variant="outline" disabled={locked} onClick={back}>← Volver {stage === STAGE.details ? "a cartelera" : stage === STAGE.seats ? "a funciones" : stage === STAGE.summary ? "al mapa" : "al resumen"}</Button></div>}
    {functionId && !race && stage !== STAGE.confirmed && <div className="demo-availability">
      <div role="status" aria-live="polite"><p className={availabilityError ? "text-destructive" : live ? "text-success" : "text-info"}><span aria-hidden="true">{availabilityError ? "×" : live ? "●" : "↻"} </span>{availabilityError ? "No pudimos actualizar la sala" : live ? "Se actualiza automáticamente" : availability ? "Sin conexión en vivo · Reconectando…" : "Conectando con tu sala…"}</p><p className="text-sm text-muted-foreground">{availabilityError || (live ? "Recibiendo disponibilidad del servidor. Comprobamos tus asientos otra vez al pagar." : "Tu selección se conserva. Los últimos datos pueden haber cambiado; puedes actualizar.")}</p></div>
      <Button variant="ghost" onClick={refresh} disabled={locked}>Actualizar</Button>
    </div>}
    {message && <p className="demo-notice text-destructive" role="alert">{message}</p>}
    {conflicts && (stage === STAGE.summary || stage === STAGE.payment) && !uncertain && <p className="demo-notice text-destructive" role="alert">Hay asientos seleccionados que otra sesión ocupó. Tu intención se conserva; quítalos del resumen o vuelve al mapa para modificarlos.</p>}
    {stage === STAGE.catalog && (loading ? <p role="status">Cargando cartelera…</p> : catalogError ? <div className="demo-notice demo-stack"><p role="alert">No se pudo cargar la cartelera. Comprueba la conexión y reintenta.</p><Button onClick={reloadCatalog}>Reintentar cartelera</Button></div> : displayCatalog && <MovieCatalog key={timing.fetchStartedAt} {...timing} onCommit={recordCatalogCommit} catalog={displayCatalog} query={query} genre={genre} onQuery={setQuery} onGenre={setGenre} onMovie={chooseMovie} onRefresh={reloadCatalog} />)}
    {stage === STAGE.details && movie && displayCatalog && <MovieDetails movie={movie} functions={displayCatalog.functions.filter((item) => item.movieId === movieId)} date={date} functionId={functionId} onDate={(value) => { setDate(value); if (showing?.date !== value) setFunctionId(null); }} onFunction={(id) => { setValidation(null); setFunctionId(id); setMessage(""); }} onContinue={() => setStage(STAGE.seats)} />}
    {(stage === STAGE.seats || stage === STAGE.summary || stage === STAGE.payment) && !availability && <div className="demo-stack"><p role="status">{availabilityError ? "La sala no está disponible. Reintenta o elige otra función." : "Cargando distribución de la sala…"}</p>{!race && <Button variant="outline" onClick={refresh}>Reintentar sala</Button>}</div>}
    {stage === STAGE.seats && availability && <SeatMap availability={availability} pending={locked} selected={selected} onToggle={toggle} onContinue={() => setStage(STAGE.summary)} />}
    {(stage === STAGE.summary || stage === STAGE.payment) && movie && showing && availability && <div className="demo-columns">
      <Review race={race} movie={movie} showing={showing} seats={seats} onRemove={locked ? undefined : toggle} />
      {stage === STAGE.summary ? <div className="demo-stack"><h2 className="text-lg font-bold">Antes de pagar</h2><p className="text-muted-foreground">Puedes quitar asientos aquí o volver al mapa sin perder tu selección. No se confirma ninguna reserva hasta completar el pago simulado.</p><Button disabled={locked || !canSubmit} onClick={() => setStage(STAGE.payment)}>Continuar al pago</Button><Button variant="outline" disabled={locked} onClick={() => setStage(STAGE.seats)}>Modificar asientos</Button></div> : <Payment race={race} validating={validating} validation={validation} onValidate={validate} user={user} movie={movie} showing={showing} seats={seats} onSeats={() => setStage(STAGE.seats)} method={method} result={result} busy={busy} uncertain={uncertain} canSubmit={canSubmit} onMethod={setMethod} onResult={setResult} onSubmit={submit} />}
    </div>}
    {stage === STAGE.confirmed && reservation && movie && showing && <Confirmation reservation={reservation} movie={movie} showing={showing} onRestart={onHome} />}
  </section>;
}
