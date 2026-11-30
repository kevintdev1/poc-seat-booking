import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import type { Metadata } from "next";
import { ArrowLeft, CircleAlert } from "lucide-react";

import { PURCHASE_STEP, getSeatMap, visitPurchaseStep } from "@/server/seats";
import { readSessionId } from "@/server/session";
import { getShowtime } from "@/server/showtimes";
import { AbandonedNotice } from "@/app/ui/components/abandoned-notice";
import { SiteShell } from "@/app/ui/components/site-shell";
import { SeatMap } from "@/app/ui/seat-map";
import { Alert, AlertDescription, AlertTitle } from "@/app/ui/components/ui/alert";
import { Button } from "@/app/ui/components/ui/button";
import { formatLongDate, formatPrice, formatTime, parseId } from "@/app/ui/lib/format";

async function loadShowtime(params: PageProps<"/funciones/[id]">["params"]) {
  const showtimeId = parseId((await params).id);
  return showtimeId === undefined ? undefined : getShowtime(showtimeId);
}

export async function generateMetadata({ params }: PageProps<"/funciones/[id]">): Promise<Metadata> {
  const showtime = await loadShowtime(params);
  return { title: showtime ? `CinemaSeat | ${showtime.movieTitle} · ${formatTime(showtime.startsAt)}` : "CinemaSeat | Función no encontrada" };
}

export default async function Funcion({ params }: PageProps<"/funciones/[id]">) {
  await connection();
  const showtime = await loadShowtime(params);
  if (!showtime) notFound();
  const sessionId = await readSessionId();
  // EP-01: volver al mapa tras haber entrado en el pago, sin pagar, abandona los asientos.
  const abandoned = sessionId && !showtime.hasStarted
    ? visitPurchaseStep(showtime.id, sessionId, PURCHASE_STEP.SEATS)
    : [];
  const seatMap = showtime.hasStarted ? undefined : getSeatMap(showtime.id, sessionId);

  const details = [
    ["Fecha", formatLongDate(showtime.startsAt)],
    ["Hora", formatTime(showtime.startsAt)],
    ["Sala", `${showtime.roomName} · ${showtime.rows} filas de ${showtime.seatsPerRow} asientos`],
    ["Formato", showtime.format],
    ["Precio", `${formatPrice(showtime.basePriceCents)}; preferencial +${formatPrice(showtime.preferredSurchargeCents)}`],
    ["Disponibles", `${Math.max(showtime.available, 0)} de ${showtime.capacity}`],
  ];

  return (
    <SiteShell>
      <Link
        href={`/peliculas/${showtime.movieId}?fecha=${showtime.startsAt.slice(0, 10)}`}
        className="inline-flex min-h-11 items-center gap-2 text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Funciones de {showtime.movieTitle}
      </Link>

      <section aria-labelledby="funcion-title" className="mt-4">
        <p className="font-mono text-sm text-primary">Función</p>
        <h1 id="funcion-title" className="mt-2 font-heading text-hero-mobile leading-tight break-words">{showtime.movieTitle}</h1>
        <dl className="mt-6 grid grid-cols-[repeat(auto-fill,minmax(min(100%,12rem),1fr))] gap-4 rounded-md border border-border bg-card p-6">
          {details.map(([term, value]) => (
            <div key={term} className="min-w-0">
              <dt className="text-sm text-muted-foreground">{term}</dt>
              <dd className="font-bold break-words first-letter:uppercase">{value}</dd>
            </div>
          ))}
        </dl>

        {showtime.hasStarted && (
          <Alert variant="destructive" className="mt-6">
            <CircleAlert aria-hidden="true" />
            <AlertTitle>Esta función ya comenzó</AlertTitle>
            <AlertDescription>No admite reservas. Vuelve a las funciones de la película y elige otro horario.</AlertDescription>
          </Alert>
        )}
      </section>

      {abandoned.length > 0 && <AbandonedNotice seats={abandoned} />}

      {seatMap && (
        <SeatMap
          initialMap={seatMap}
          continueAction={(
            <Button asChild size="lg" className="h-11 px-5 text-base">
              <Link href={`/funciones/${showtime.id}/compra`} prefetch={false}>Continuar al pago</Link>
            </Button>
          )}
        />
      )}
    </SiteShell>
  );
}
