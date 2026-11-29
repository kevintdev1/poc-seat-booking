"use client";

import { useEffect, useRef, useState } from "react";
import type { CinemaFunction, FunctionAvailability } from "@/app/api/cinema/contracts";

/** Una suscripción por función; no depende de la etapa ni de la selección local. */
export function useAvailability(functionId: string | null, onUpdate: (showing: CinemaFunction) => void) {
  const [snapshot, setSnapshot] = useState<FunctionAvailability | null>(null);
  const [connection, setConnection] = useState({ id: "", live: false });
  const [failure, setFailure] = useState({ id: "", message: "" });
  const [attempt, setAttempt] = useState(0);
  const refresh = () => {
    setConnection({ id: "", live: false });
    setAttempt((value) => value + 1);
  };
  const latest = useRef<FunctionAvailability | null>(null);

  useEffect(() => {
    if (!functionId) return;
    let active = true;
    const abort = new AbortController();
    const url = `/api/cinema/functions/${encodeURIComponent(functionId)}`;
    const apply = (value: FunctionAvailability) => {
      if (!active || value.function?.id !== functionId || !Number.isInteger(value.revision) || !Array.isArray(value.seats)) return false;
      const previous = latest.current;
      // Instantánea válida pero antigua: no reemplazar datos ni anunciar un fallo.
      if (previous?.function.id === functionId && previous.revision > value.revision) return true;
      latest.current = value;
      setSnapshot(value);
      setFailure({ id: functionId, message: "" });
      onUpdate(value.function);
      return true;
    };
    void fetch(url, { cache: "no-store", signal: abort.signal }).then(async (response) => {
      if (!response.ok) throw new Error("availability");
      if (!apply(await response.json())) throw new Error("snapshot");
    }).catch(() => {
      if (active) setFailure({ id: functionId, message: "No se pudo consultar la sala. Vuelve a intentarlo." });
    });

    let events: EventSource | undefined;
    const offline = () => { if (active) setConnection({ id: functionId, live: false }); };
    try {
      events = new EventSource(`${url}/events`);
      events.addEventListener("availability", (event) => {
        try {
          const message = event as MessageEvent<string>;
          if (apply(JSON.parse(message.data))) setConnection({ id: functionId, live: true });
        } catch { offline(); }
      });
      events.addEventListener("unavailable", offline);
      events.onerror = offline;
    } catch { offline(); }
    return () => {
      active = false;
      abort.abort();
      events?.close();
      setConnection({ id: "", live: false });
    };
  }, [functionId, onUpdate, attempt]);

  return {
    availability: snapshot?.function.id === functionId ? snapshot : null,
    live: connection.id === functionId && connection.live,
    error: failure.id === functionId ? failure.message : "",
    refresh,
  };
}
