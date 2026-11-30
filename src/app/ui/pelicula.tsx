import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";

import { getMovie } from "@/server/catalog";
import { getMovieSchedule } from "@/server/showtimes";
import { Poster } from "@/app/ui/components/poster";
import { SiteShell } from "@/app/ui/components/site-shell";
import { Badge } from "@/app/ui/components/ui/badge";
import { cn } from "cn";
import { formatLongDate, formatPrice, formatTime, formatWeekday, parseId } from "@/app/ui/lib/format";

export async function generateMetadata({ params }: PageProps<"/peliculas/[id]">): Promise<Metadata> {
  const movieId = parseId((await params).id);
  const movie = movieId === undefined ? undefined : getMovie(movieId);
  return { title: movie ? `CinemaSeat | ${movie.title}` : "CinemaSeat | Película no encontrada" };
}

export default async function Pelicula({ params, searchParams }: PageProps<"/peliculas/[id]">) {
  await connection();
  const movieId = parseId((await params).id);
  const movie = movieId === undefined ? undefined : getMovie(movieId);
  if (!movie) notFound();
  const requestedDate = (await searchParams).fecha;
  const schedule = getMovieSchedule(movie.id, typeof requestedDate === "string" ? requestedDate : "");

  return (
    <SiteShell>
      <Link href="/cartelera" className="inline-flex min-h-11 items-center gap-2 text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden="true" />
        Cartelera
      </Link>

      <article aria-labelledby="pelicula-title" className="mt-4 grid gap-6 md:grid-cols-[10rem_minmax(0,1fr)] md:gap-8">
        <Poster movieId={movie.id} title={movie.title} className="max-w-40" />
        <div className="min-w-0">
          <h1 id="pelicula-title" className="font-heading text-hero-mobile leading-tight break-words">{movie.title}</h1>
          <ul className="mt-4 flex flex-wrap gap-2" aria-label="Datos de la película">
            <li><Badge variant="outline" className="h-6 px-3 text-sm">{movie.genre}</Badge></li>
            <li><Badge variant="outline" className="h-6 px-3 text-sm">{movie.durationMinutes} min</Badge></li>
            <li><Badge variant="outline" className="h-6 px-3 text-sm">{movie.rating}</Badge></li>
            <li><Badge variant="outline" className="h-6 px-3 text-sm">{movie.language}</Badge></li>
          </ul>
          <p className="mt-6 max-w-2xl text-lg text-muted-foreground">{movie.synopsis}</p>
        </div>
      </article>

      <section aria-labelledby="funciones-title" className="mt-12">
        <h2 id="funciones-title" className="font-heading text-xl">Funciones</h2>
        <nav aria-label="Fechas" className="mt-6">
          <ul className="flex flex-wrap gap-3 rounded-lg bg-popover p-4">
            {schedule.dates.map((date) => {
              const selected = date === schedule.selectedDate;
              return (
                <li key={date} className="flex-[1_1_4.5rem]">
                  <Link
                    href={`/peliculas/${movie.id}?fecha=${date}`}
                    aria-current={selected ? "date" : undefined}
                    aria-label={formatLongDate(date)}
                    className={cn(
                      "flex min-h-11 flex-col items-center rounded-sm px-2 py-2 hover:text-primary",
                      selected && "bg-primary text-primary-foreground hover:text-primary-foreground",
                    )}
                  >
                    <span className="text-sm capitalize">{formatWeekday(date)}</span>
                    <span className="font-heading text-lg leading-tight">{Number(date.slice(8))}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <h3 className="mt-6 font-bold first-letter:uppercase">{formatLongDate(schedule.selectedDate)}</h3>
        {schedule.showtimes.length === 0 ? (
          <p className="mt-4 text-muted-foreground">No quedan funciones para este día. Elige otra fecha.</p>
        ) : (
          <ul className="mt-4 flex flex-wrap gap-3 border-t border-dashed border-border pt-4">
            {schedule.showtimes.map((showtime) => {
              const soldOut = showtime.available <= 0;
              const label = `${formatTime(showtime.startsAt)} · ${showtime.format} · ${showtime.roomName}`;
              return (
                <li key={showtime.id}>
                  {soldOut ? (
                    <span className="flex min-h-11 flex-col rounded-sm border border-dashed border-border px-4 py-2 text-muted-foreground">
                      <span className="font-bold">{label}</span>
                      <span className="text-sm">Agotada</span>
                    </span>
                  ) : (
                    <Link
                      href={`/funciones/${showtime.id}`}
                      prefetch={false}
                      className="flex min-h-11 flex-col rounded-sm border border-primary px-4 py-2 hover:bg-primary hover:text-primary-foreground"
                    >
                      <span className="font-bold">{label}</span>
                      <span className="text-sm">
                        {`${showtime.available} asientos disponibles · desde ${formatPrice(showtime.basePriceCents)}`}
                      </span>
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </SiteShell>
  );
}
