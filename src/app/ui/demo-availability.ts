"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { DemoUser } from "@/app/api/cinema/contracts";
import { SCENARIO, type Scenario, type ExperimentalAvailability } from "@/app/api/cinema/experimental-contracts";

/** El contexto incluye el recorrido: ignorar respuestas de una identidad anterior. */
export function useAvailability(functionId: string | null, scenario: Scenario, user?: DemoUser, flowId?: string) {
  const key = JSON.stringify([functionId, scenario, user, flowId]);
  const [snapshot, setSnapshot] = useState<{ key: string; value: ExperimentalAvailability } | null>(null);
  const [connection, setConnection] = useState({ key: "", live: false });
  const [failure, setFailure] = useState({ key: "", message: "" });
  const [attempt, setAttempt] = useState(0);
  const latest = useRef<{ key: string; value: ExperimentalAvailability } | null>(null);
  const context = useRef("");
  const accept = useCallback((value: ExperimentalAvailability) => {
    if (context.current !== key || value.function?.id !== functionId || value.function.scenario !== scenario || !Number.isInteger(value.revision) || !Array.isArray(value.seats)) return false;
    const previous = latest.current;
    if (previous?.key === key && previous.value.revision > value.revision) return true;
    latest.current = { key, value };
    setSnapshot({ key, value });
    setFailure({ key, message: "" });
    return true;
  }, [key, functionId, scenario]);
  const refresh = () => { if (scenario !== SCENARIO.RACE) setAttempt((value) => value + 1); };

  useEffect(() => {
    context.current = key;
    if (!functionId) return;
    let active = true;
    const abort = new AbortController();
    const params = new URLSearchParams();
    if (user) params.set("user", user);
    if (flowId) params.set("flowId", flowId);
    const base = `/api/cinema/functions/${encodeURIComponent(functionId)}`;
    const query = params.size ? `?${params}` : "";
    void fetch(`${base}${query}`, { cache: "no-store", signal: abort.signal }).then(async (response) => {
      if (!response.ok) throw new Error("availability");
      const value: ExperimentalAvailability = await response.json();
      if (active && !accept(value)) throw new Error("snapshot");
    }).catch(() => {
      if (active) setFailure({ key, message: "No se pudo consultar la sala. Elige otra función o vuelve al inicio." });
    });
    let events: EventSource | undefined;
    const offline = () => { if (active) setConnection({ key, live: false }); };
    if (scenario !== SCENARIO.RACE) {
      try {
        events = new EventSource(`${base}/events${query}`);
        events.addEventListener("availability", (event) => {
          if (!active) return;
          try {
            if (accept(JSON.parse((event as MessageEvent<string>).data))) setConnection({ key, live: true });
          } catch { offline(); }
        });
        events.addEventListener("unavailable", offline);
        events.onerror = offline;
      } catch { offline(); }
    }
    return () => {
      active = false;
      context.current = "";
      abort.abort();
      events?.close();
    };
  }, [key, functionId, scenario, user, flowId, accept, attempt]);

  return {
    availability: snapshot?.key === key ? snapshot.value : null,
    live: connection.key === key && connection.live,
    error: failure.key === key ? failure.message : "",
    refresh,
    accept,
  };
}
