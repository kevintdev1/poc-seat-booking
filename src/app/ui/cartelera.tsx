import Link from "next/link";
import { connection } from "next/server";
import type { Metadata } from "next";
import { Search } from "lucide-react";

import { getCatalog } from "@/server/catalog";
import { Poster } from "@/app/ui/components/poster";
import { SiteShell } from "@/app/ui/components/site-shell";
import { Button } from "@/app/ui/components/ui/button";
import { Input } from "@/app/ui/components/ui/input";
import { Label } from "@/app/ui/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/app/ui/components/ui/select";

export const metadata: Metadata = { title: "CinemaSeat | Cartelera" };

const ALL_GENRES = "todos";

function firstValue(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

export default async function Cartelera({ searchParams }: PageProps<"/cartelera">) {
  await connection();
  const params = await searchParams;
  const query = firstValue(params.q);
  const selectedGenre = firstValue(params.genero);
  const genre = selectedGenre === ALL_GENRES ? "" : selectedGenre;
  const { movies, genres } = getCatalog({ query, genre });
  const filtered = query !== "" || genre !== "";

  return (
    <SiteShell>
      <section aria-labelledby="cartelera-title">
        <p className="mb-2 font-mono text-sm text-primary">En cartelera</p>
        <h1 id="cartelera-title" className="font-heading text-hero-mobile leading-tight md:text-hero">Cartelera</h1>

        <form action="/cartelera" className="mt-8 flex flex-wrap items-end gap-4" role="search">
          <div className="min-w-0 flex-[1_1_16rem]">
            <Label htmlFor="q" className="mb-2">Título</Label>
            <Input id="q" name="q" type="search" defaultValue={query} placeholder="Busca una película" className="h-11" />
          </div>
          <div className="min-w-0 flex-[1_1_12rem]">
            <Label htmlFor="genero" className="mb-2">Género</Label>
            <Select name="genero" defaultValue={genre || ALL_GENRES}>
              <SelectTrigger id="genero" className="h-11! w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_GENRES}>Todos los géneros</SelectItem>
                {genres.map((name) => (
                  <SelectItem key={name} value={name}>{name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button type="submit" size="lg" className="h-11 px-5 text-base">
            <Search aria-hidden="true" />
            Buscar
          </Button>
        </form>

        <p role="status" className="mt-6 text-sm text-muted-foreground">
          {`${movies.length} ${movies.length === 1 ? "película" : "películas"}`
            + (filtered ? (movies.length === 1 ? " encontrada" : " encontradas") : "")}
        </p>

        {movies.length === 0 ? (
          <div className="mt-6 rounded-md border border-border bg-card p-6">
            <p className="font-bold">No encontramos películas con esos criterios.</p>
            <p className="mt-2 text-muted-foreground">Prueba con otra palabra del título o elige otro género.</p>
            <Link href="/cartelera" className="mt-4 inline-flex min-h-11 items-center font-bold text-primary underline-offset-4 hover:underline">
              Ver toda la cartelera
            </Link>
          </div>
        ) : (
          <ul className="mt-6 grid grid-cols-[repeat(auto-fill,minmax(min(100%,10rem),1fr))] gap-6">
            {movies.map((movie) => (
              <li key={movie.id} className="min-w-0">
                <Link href={`/peliculas/${movie.id}`} className="group block rounded-sm">
                  <Poster movieId={movie.id} title={movie.title} className="transition-opacity group-hover:opacity-80" />
                  <h2 className="mt-3 font-bold break-words uppercase group-hover:text-primary">{movie.title}</h2>
                  <p className="text-sm text-muted-foreground">
                    {movie.genre} · {movie.durationMinutes} min · {movie.rating}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </SiteShell>
  );
}
