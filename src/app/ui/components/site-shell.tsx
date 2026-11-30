import Link from "next/link";
import type { ReactNode } from "react";
import { Armchair } from "lucide-react";

export function SiteHeader() {
  return (
    <>
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:rounded-sm focus:bg-primary focus:px-4 focus:py-3 focus:text-primary-foreground"
      >
        Saltar al contenido
      </a>
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-page flex-wrap items-center justify-between gap-4 px-4 py-4 md:px-6">
          <Link href="/" className="flex max-w-full min-w-0 items-center gap-3 rounded-sm">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-sm bg-primary text-primary-foreground">
              <Armchair className="size-6" aria-hidden="true" />
            </span>
            <span className="min-w-0 text-lg font-bold break-words">CinemaSeat</span>
          </Link>
          <nav aria-label="Principal">
            <Link
              href="/cartelera"
              className="inline-flex min-h-11 items-center rounded-sm px-3 font-bold text-foreground hover:text-primary"
            >
              Cartelera
            </Link>
          </nav>
        </div>
      </header>
    </>
  );
}

export function SiteShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-svh bg-background">
      <SiteHeader />
      <main id="contenido" tabIndex={-1} className="mx-auto max-w-page px-4 py-8 md:px-6 md:py-12">
        {children}
      </main>
      <footer className="mx-auto max-w-page border-t border-border px-4 py-6 text-sm text-muted-foreground md:px-6">
        CinemaSeat · POC educativa. Pagos simulados: no se cobra nada.
      </footer>
    </div>
  );
}
