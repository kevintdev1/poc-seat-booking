import Link from "next/link";
import { ArrowRight, Ticket } from "lucide-react";

import { SiteHeader } from "@/app/ui/components/site-shell";
import { Button } from "@/app/ui/components/ui/button";

export default function Home() {
  return (
    <div className="min-h-svh bg-background">
      <SiteHeader />

      <main id="contenido" tabIndex={-1} className="mx-auto max-w-page px-4 md:px-6">
        <section aria-labelledby="inicio-title" className="max-w-4xl py-8 md:py-12">
          <p className="mb-4 font-bold text-primary">Bienvenido a CinemaSeat</p>
          <h1 id="inicio-title" className="max-w-3xl font-heading text-hero-mobile leading-tight break-words md:text-hero">Tu lugar en el cine.</h1>
          <p className="mt-6 max-w-2xl text-lg text-muted-foreground">
            Descubre la cartelera, elige tu función y aparta tu butaca.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Button
              asChild
              size="lg"
              className="h-auto min-h-11 max-w-full rounded-sm px-6 py-3 text-base whitespace-normal hover:bg-primary focus-visible:ring-0"
            >
              <Link href="/cartelera">
                <span className="min-w-0 text-left break-words">Ver cartelera</span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
            <a href="#proyecto" className="inline-flex min-h-11 items-center rounded-sm px-2 font-bold text-primary underline-offset-4 hover:underline">
              Conoce el proyecto
            </a>
          </div>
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
              CinemaSeat es una POC educativa: el recorrido sigue al pie de la letra requisitos
              ambiguos para mostrar qué ocurre cuando nadie los aclara. Los pagos son simulados.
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
