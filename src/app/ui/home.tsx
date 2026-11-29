import { Armchair, ArrowRight, Ticket } from "lucide-react";

import { Button } from "@/app/ui/components/ui/button";

export default function Home() {
  return (
    <div className="min-h-svh bg-background">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:rounded-sm focus:bg-primary focus:px-4 focus:py-3 focus:text-primary-foreground"
      >
        Saltar al contenido
      </a>
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-page flex-wrap items-center justify-between gap-4 px-4 py-6 md:px-6">
          <div className="flex max-w-full min-w-0 flex-wrap items-center gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-sm bg-primary text-primary-foreground">
              <Armchair className="size-6" aria-hidden="true" />
            </span>
            <span className="min-w-0 text-lg font-bold break-words">CinemaSeat</span>
          </div>
          <span className="font-mono text-xs text-muted-foreground">POC educativa</span>
        </div>
      </header>

      <main id="contenido" tabIndex={-1} className="mx-auto max-w-page px-4 md:px-6">
        <section aria-labelledby="inicio-title" className="max-w-4xl py-8 md:py-12">
          <p className="mb-4 font-bold text-primary">Bienvenido a CinemaSeat</p>
          <h1 id="inicio-title" className="max-w-3xl font-heading text-hero-mobile leading-tight break-words md:text-hero">Tu lugar en el cine.</h1>
          <p className="mt-6 max-w-2xl text-lg text-muted-foreground">
            Un espacio para descubrir historias y, muy pronto, elegir dónde vivirlas.
          </p>
          <Button
            asChild
            size="lg"
            className="mt-8 h-auto min-h-11 max-w-full rounded-sm px-6 py-3 text-base whitespace-normal hover:bg-primary focus-visible:ring-0"
          >
            <a href="#proyecto">
              <span className="min-w-0 text-left break-words">Conoce el proyecto</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </a>
          </Button>
        </section>

        <section
          id="proyecto"
          tabIndex={-1}
          aria-labelledby="proyecto-title"
          className="flex min-w-0 flex-col gap-4 rounded-md border border-border bg-card p-6 md:flex-row md:gap-6"
        >
          <Ticket className="size-8 shrink-0 text-primary" aria-hidden="true" />
          <div className="min-w-0">
            <h2 id="proyecto-title" className="text-lg font-bold">El cine, paso a paso.</h2>
            <p className="mt-2 max-w-3xl text-muted-foreground">
              Esta es la primera pantalla de nuestra POC de reserva de entradas.
              La cartelera y las reservas todavía están en construcción.
            </p>
          </div>
        </section>

        <footer className="mt-8 border-t border-border py-6 text-sm text-muted-foreground">
          CinemaSeat · Un proyecto para aprender construyendo.
        </footer>
      </main>
    </div>
  );
}
