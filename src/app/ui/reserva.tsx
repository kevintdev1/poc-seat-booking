import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import type { Metadata } from "next";
import { CircleAlert, CircleCheck } from "lucide-react";

import { getReservation } from "@/server/reservations";
import { readSessionId } from "@/server/session";
import { SeatSummary } from "@/app/ui/components/seat-summary";
import { SiteShell } from "@/app/ui/components/site-shell";
import { Alert, AlertDescription, AlertTitle } from "@/app/ui/components/ui/alert";
import { Button } from "@/app/ui/components/ui/button";
import { formatClock, formatLongDate, formatPrice, formatTime } from "@/app/ui/lib/format";

export const metadata: Metadata = { title: "CinemaSeat | Tu reserva" };

export default async function Reserva({ params }: PageProps<"/reservas/[codigo]">) {
  await connection();
  const { codigo } = await params;
  const reservation = /^CS-[A-Z0-9]{6}$/u.test(codigo) ? getReservation(codigo, await readSessionId()) : undefined;
  if (!reservation) notFound();

  const rejected = reservation.status === "pago_rechazado";
  const boxOffice = reservation.paymentMethod === "caja";
  const title = rejected ? "El pago fue rechazado" : boxOffice ? "Reserva confirmada" : "Compra confirmada";

  return (
    <SiteShell>
      <Alert variant={rejected ? "destructive" : "default"} className="max-w-3xl p-4">
        {rejected ? <CircleAlert aria-hidden="true" /> : <CircleCheck className="text-success" aria-hidden="true" />}
        <AlertTitle className="text-lg">
          <h1>{title}</h1>
        </AlertTitle>
        <AlertDescription className="text-base">
          {rejected
            ? reservation.holdExpiresAt
              ? `No se cobró nada. Tus asientos siguen apartados hasta las ${formatClock(reservation.holdExpiresAt)}.`
              : "No se cobró nada. Tus asientos ya no están apartados."
            : boxOffice
              ? `Paga ${formatPrice(reservation.totalCents)} en la caja del cine antes de la función y muestra este código.`
              : "El pago digital simulado fue aprobado. Muestra este código al entrar a la sala."}
        </AlertDescription>
      </Alert>

      <section aria-labelledby="reserva-title" className="mt-6 max-w-3xl rounded-md border border-border bg-card p-6">
        <p className="text-sm text-muted-foreground">Código de reserva</p>
        <p className="font-mono text-xl font-bold tracking-widest text-primary">{reservation.code}</p>
        <h2 id="reserva-title" className="mt-4 text-lg font-bold">{reservation.movieTitle}</h2>
        <p className="text-muted-foreground first-letter:uppercase">
          {`${formatLongDate(reservation.startsAt)} · ${formatTime(reservation.startsAt)} · ${reservation.roomName} · ${reservation.format}`}
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          {`Modalidad: ${boxOffice ? "pago en caja" : "pago digital"} · Estado: ${reservation.status.replace("_", " ")}`}
        </p>
        <SeatSummary seats={reservation.seats} totalCents={reservation.totalCents} />
      </section>

      <div className="mt-6 flex flex-wrap gap-3">
        {rejected && reservation.holdExpiresAt && (
          <Button asChild size="lg" className="h-auto min-h-11 px-6 py-3 text-base">
            <Link href={`/funciones/${reservation.showtimeId}/compra`}>Intentar de nuevo</Link>
          </Button>
        )}
        <Button asChild variant="outline" size="lg" className="h-auto min-h-11 px-6 py-3 text-base">
          <Link href="/cartelera">Volver a la cartelera</Link>
        </Button>
      </div>
    </SiteShell>
  );
}
