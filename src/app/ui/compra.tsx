import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import type { Metadata } from "next";
import { ArrowLeft, CircleAlert } from "lucide-react";

import { getCheckout } from "@/server/reservations";
import { PURCHASE_STEP, visitPurchaseStep } from "@/server/seats";
import { readSessionId } from "@/server/session";
import { getShowtime } from "@/server/showtimes";
import { CheckoutForm } from "@/app/ui/checkout-form";
import { AbandonedNotice } from "@/app/ui/components/abandoned-notice";
import { SeatSummary } from "@/app/ui/components/seat-summary";
import { SiteShell } from "@/app/ui/components/site-shell";
import { Alert, AlertDescription, AlertTitle } from "@/app/ui/components/ui/alert";
import { formatLongDate, formatTime, parseId } from "@/app/ui/lib/format";

export const metadata: Metadata = { title: "CinemaSeat | Resumen y pago" };

export default async function Compra({ params }: PageProps<"/funciones/[id]/compra">) {
  await connection();
  const showtimeId = parseId((await params).id);
  const showtime = showtimeId === undefined ? undefined : getShowtime(showtimeId);
  if (!showtime) notFound();
  const sessionId = await readSessionId();
  // EP-01: entrar marca los asientos "en_pago"; volver a entrar sin haber pagado los abandona.
  const abandoned = sessionId && !showtime.hasStarted
    ? visitPurchaseStep(showtime.id, sessionId, PURCHASE_STEP.CHECKOUT)
    : [];
  const checkout = getCheckout(showtime.id, sessionId);

  return (
    <SiteShell>
      <Link href={`/funciones/${showtime.id}`} prefetch={false} className="inline-flex min-h-11 items-center gap-2 text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden="true" />
        Volver a los asientos
      </Link>

      <h1 className="mt-4 font-heading text-hero-mobile leading-tight">Resumen y pago</h1>

      {abandoned.length > 0 && <AbandonedNotice seats={abandoned} />}

      {abandoned.length > 0 && checkout.seats.length === 0 ? null : showtime.hasStarted || checkout.seats.length === 0 ? (
        <Alert variant="destructive" className="mt-6">
          <CircleAlert aria-hidden="true" />
          <AlertTitle>{showtime.hasStarted ? "Esta función ya comenzó" : "No tienes asientos seleccionados"}</AlertTitle>
          <AlertDescription>
            {showtime.hasStarted
              ? "No admite reservas. Elige otro horario."
              : "Todavía no elegiste asientos o los quitaste. Vuelve al mapa de la sala."}
          </AlertDescription>
        </Alert>
      ) : (
        <div className="mt-6 grid items-start gap-6 md:grid-cols-2">
          <section aria-labelledby="resumen-title" className="rounded-md border border-border bg-card p-6">
            <h2 id="resumen-title" className="text-lg font-bold">{showtime.movieTitle}</h2>
            <p className="text-muted-foreground first-letter:uppercase">
              {`${formatLongDate(showtime.startsAt)} · ${formatTime(showtime.startsAt)} · ${showtime.roomName} · ${showtime.format}`}
            </p>
            <SeatSummary seats={checkout.seats} totalCents={checkout.totalCents} />
            <p className="mt-4 text-sm text-muted-foreground">Apartamos tus asientos mientras realizas tu reserva.</p>
          </section>

          <section aria-labelledby="pago-title" className="rounded-md border border-border bg-card p-6">
            <h2 id="pago-title" className="mb-4 text-lg font-bold">Pago</h2>
            <CheckoutForm showtimeId={showtime.id} totalCents={checkout.totalCents} />
          </section>
        </div>
      )}
    </SiteShell>
  );
}
