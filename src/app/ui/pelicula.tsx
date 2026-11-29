import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";

import { getMovie } from "@/server/catalog";
import { Poster } from "@/app/ui/components/poster";
import { SiteShell } from "@/app/ui/components/site-shell";
import { Badge } from "@/app/ui/components/ui/badge";
import { parseId } from "@/app/ui/lib/format";

export async function generateMetadata({ params }: PageProps<"/peliculas/[id]">): Promise<Metadata> {
  const movieId = parseId((await params).id);
  const movie = movieId === undefined ? undefined : getMovie(movieId);
  return { title: movie ? `CinemaSeat | ${movie.title}` : "CinemaSeat | Película no encontrada" };
}

export default async function Pelicula({ params }: PageProps<"/peliculas/[id]">) {
  await connection();
  const movieId = parseId((await params).id);
  const movie = movieId === undefined ? undefined : getMovie(movieId);
  if (!movie) notFound();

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
    </SiteShell>
  );
}
