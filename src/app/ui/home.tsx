"use client";

import { useEffect, useRef, useState } from "react";
import { Armchair, ArrowRight, Ticket } from "lucide-react";
import type { DemoUser } from "@/app/api/cinema/contracts";
import { Button } from "@/app/ui/components/ui/button";
import { Demo } from "./demo";

export default function Home() {
  const [started, setStarted] = useState(false);
  const [user, setUser] = useState<DemoUser | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (!user) heading.current?.focus(); }, [started, user]);

  return (
    <div className="cinema-demo min-h-svh bg-background">
      <a href="#contenido" className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:rounded-sm focus:bg-primary focus:px-4 focus:py-3 focus:text-primary-foreground">Saltar al contenido</a>
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-page flex-wrap items-center justify-between gap-4 px-4 py-6 md:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-sm bg-primary text-primary-foreground"><Armchair className="size-6" aria-hidden="true" /></span>
            <span className="text-lg font-bold">CinemaSeat</span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <span className="font-mono text-sm">{user ? `Usuario ${user} · sesión de esta pestaña` : "POC educativa"}</span>
            <a className="demo-link" href="/" target="_blank" rel="noopener noreferrer">Abrir otra pestaña ↗</a>
          </div>
        </div>
      </header>
      <main id="contenido" tabIndex={-1} className="mx-auto max-w-page px-4 md:px-6">
        {user ? <Demo user={user} /> : started ? (
          <section className="demo-stack py-8 md:py-12" aria-labelledby="user-title">
            <p className="font-mono text-sm text-primary">DEMOSTRACIÓN / IDENTIDAD FICTICIA</p>
            <h1 ref={heading} tabIndex={-1} id="user-title" className="font-heading text-xl">Elige tu usuario</h1>
            <p className="max-w-2xl text-muted-foreground">Sin registro ni datos personales. Cada pestaña elige su usuario y sus asientos de forma independiente; todas consultan las mismas salas.</p>
            <div className="demo-actions">
              <Button onClick={() => setUser("A")}>Usuario A</Button>
              <Button variant="outline" onClick={() => setUser("B")}>Usuario B</Button>
            </div>
            <Button variant="outline" onClick={() => setStarted(false)}>Volver al inicio</Button>
          </section>
        ) : (
          <>
            <section aria-labelledby="inicio-title" className="max-w-4xl py-8 md:py-12">
              <p className="mb-4 font-bold text-primary">Bienvenido a CinemaSeat</p>
              <h1 ref={heading} tabIndex={-1} id="inicio-title" className="max-w-3xl font-heading text-hero-mobile leading-tight break-words md:text-hero">Tu lugar en el cine.</h1>
              <p className="mt-6 max-w-2xl text-lg text-muted-foreground">Descubre una historia, elige tu butaca y completa una compra de demostración.</p>
              <div className="demo-actions mt-8">
                <Button onClick={() => setStarted(true)}>Comenzar demostración <ArrowRight aria-hidden="true" /></Button>
                <Button asChild variant="outline"><a href="#proyecto">Conoce el proyecto</a></Button>
              </div>
            </section>
            <section id="proyecto" tabIndex={-1} aria-labelledby="proyecto-title" className="flex min-w-0 gap-4 rounded-md border border-border bg-card p-6">
              <Ticket className="size-8 shrink-0 text-primary" aria-hidden="true" />
              <div><h2 id="proyecto-title" className="text-lg font-bold">El cine, paso a paso.</h2><p className="mt-2 max-w-3xl text-muted-foreground">Películas reales e historias ficticias de la primera POC. Funciones, precios e identidades de demostración. Pagos digitales y en caja simulados, sin dinero real. Elegir asientos no los bloquea: su disponibilidad se valida al confirmar.</p></div>
            </section>
          </>
        )}
        <footer className="mt-8 border-t border-border py-6 text-sm text-muted-foreground">CinemaSeat · Un proyecto para aprender construyendo. Funciones y pagos de demostración.</footer>
      </main>
    </div>
  );
}
