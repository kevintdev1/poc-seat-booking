import Image from "next/image";
import { useCallback, useState } from "react";
import type { Catalog, CinemaFunction, Movie } from "@/app/api/cinema/contracts";
import { Button } from "@/app/ui/components/ui/button";
import { Input } from "@/app/ui/components/ui/input";
import { Card, CardContent } from "@/app/ui/components/ui/card";
import { functionLabel, money, normalize } from "./demo-utils";

/** Conserva el cartel original para registros sin imagen o errores de carga. */
function Poster({ movie, priority = false, onImage }: { movie: Movie; priority?: boolean; onImage?: () => void }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  if (movie.posterUrl && failedSrc !== movie.posterUrl) return <Image className="demo-poster" src={movie.posterUrl} width={320} height={480} alt={`Cartel de ${movie.title}`} priority={priority} onLoad={onImage} onError={() => { setFailedSrc(movie.posterUrl ?? null); onImage?.(); }} />;
  return <div className="demo-poster-fallback" role="img" aria-label={`Cartel no disponible: ${movie.title}`}><OriginalPoster id={movie.id} />{movie.posterUrl && <span>Cartel no disponible</span>}</div>;
}

function OriginalPoster({ id }: { id: string }) {
  const variant = Array.from(id).reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % 2;
  return <svg className="demo-poster" viewBox="0 0 160 240" aria-hidden="true" focusable="false">
    <rect width="160" height="240" fill="var(--secondary)" />
    <circle cx={variant ? 80 : 105} cy={variant ? 110 : 75} r={variant ? 60 : 44} fill={variant ? "var(--info)" : "var(--primary)"} />
    {variant ? <><circle cx="80" cy="110" r="44" fill="var(--background)" /><path d="M0 200L160 110V240H0Z" fill="var(--primary)" /></> : <><path d="M0 200L70 85L160 230V240H0Z" fill="var(--background)" /><path d="M0 230L85 150L160 240H0Z" fill="var(--info)" /></>}
    <path d="M16 16H44M16 16V44M144 224H116M144 224V196" stroke="var(--foreground)" fill="none" />
  </svg>;
}

interface CatalogProps {
  catalog: Catalog;
  query: string;
  genre: string;
  onQuery: (value: string) => void;
  onGenre: (value: string) => void;
  onMovie: (id: string) => void;
  onRefresh: () => void;
  fetchStartedAt: number;
  dataReadyAt: number;
  domReadyAt: number | null;
  onCommit: (at: number) => void;
}
export function MovieCatalog({ catalog, query, genre, onQuery, onGenre, onMovie, onRefresh, fetchStartedAt, dataReadyAt, domReadyAt, onCommit }: CatalogProps) {
  const [images, setImages] = useState({ count: 0, lastAt: 0 });
  const measureCommit = useCallback((node: HTMLDivElement | null) => { if (node) onCommit(performance.now()); }, [onCommit]);
  const onImage = useCallback(() => { const lastAt = performance.now(); setImages((current) => ({ count: current.count + 1, lastAt })); }, []);
  const visible = catalog.movies.filter((movie) => normalize(movie.title).includes(normalize(query)) && (!genre || genre === movie.genre));
  function cards(movies: Movie[]) {
    return <div className="demo-catalog">{movies.map((movie) => <article key={movie.id} className="demo-movie-card">
      <button className="demo-poster-button" onClick={() => onMovie(movie.id)} aria-label={`Ver película y funciones: ${movie.title}`}><Poster movie={movie} onImage={onImage} /></button>
      <div className="demo-stack"><p className="text-xs text-muted-foreground">{movie.genre} · {movie.durationMinutes} min</p><h3 className="text-lg font-bold">{movie.title}</h3>
        <p className="text-sm text-muted-foreground">{movie.classification} · {catalog.functions.filter((showing) => showing.movieId === movie.id).length} funciones demo</p>
        <Button variant="outline" onClick={() => onMovie(movie.id)} aria-label={`Elegir función: ${movie.title}`}>Ver funciones <span aria-hidden="true">→</span></Button>
      </div>
    </article>)}</div>;
  }
  return <div ref={measureCommit} className="demo-stack demo-catalog-section">
    <aside className="demo-notice" aria-label="Medición real del catálogo"><strong>{catalog.movies.length} películas · sin paginación</strong><p>Solicitud + JSON: {(dataReadyAt - fetchStartedAt).toFixed(1)} ms · Datos a primera inserción DOM: {domReadyAt === null ? "midiendo…" : `${Math.max(0, domReadyAt - dataReadyAt).toFixed(1)} ms`}</p><p>Eventos de imagen (carga/error): {images.count}{images.count > 0 && ` · último a ${(images.lastAt - fetchStartedAt).toFixed(1)} ms desde la solicitud`}</p><p className="text-sm text-muted-foreground">Método: performance.now(), respuesta JSON, inserción real del DOM y eventos de imagen observados. No mide pintura completa ni descarga de carteles fuera de pantalla; imágenes normales bajo demanda. No se garantiza lentitud: si es rápido, estos son los tiempos reales.</p></aside>
    <div className="demo-catalog-intro"><div><p className="text-sm font-bold text-primary">LA EXPERIENCIA CINEMASEAT</p><h2 className="font-heading text-xl">Catálogo real de demostración</h2></div><p className="text-muted-foreground">Explora títulos reales y elige una función de prueba.<br />Funciones y precios de demostración, no cartelera comercial vigente.</p></div>
    <div className="demo-filters">
      <div><label htmlFor="movie-search">Buscar película</label><Input id="movie-search" type="search" value={query} onChange={(event) => onQuery(event.target.value)} placeholder="Por título" /></div>
      <div><label htmlFor="movie-genre">Género</label><select id="movie-genre" value={genre} onChange={(event) => onGenre(event.target.value)}><option value="">Todos los géneros</option>{[...new Set(catalog.movies.map((movie) => movie.genre))].map((value) => <option key={value}>{value}</option>)}</select></div>
      <Button variant="outline" onClick={onRefresh}>Actualizar cartelera</Button>
      <Button variant="outline" onClick={() => { onQuery(""); onGenre(""); }}>Limpiar filtros</Button>
    </div>
    <p role="status" className="text-sm text-muted-foreground">{visible.length} películas encontradas · Elige una para ver sus horarios.</p>
    {!visible.length && <Card><CardContent className="demo-stack"><h2 className="text-lg font-bold">{catalog.movies.length ? "Sin resultados" : "La cartelera está vacía"}</h2><p>Prueba otra búsqueda o actualiza la cartelera.</p><Button variant="outline" onClick={() => { onQuery(""); onGenre(""); }}>Limpiar filtros</Button></CardContent></Card>}
    <section className="demo-stack" aria-labelledby="sourced-title"><h2 id="sourced-title" className="text-lg font-bold">Selección de películas reales</h2>{cards(visible)}</section>
  </div>;
}

interface DetailsProps {
  movie: Movie;
  functions: CinemaFunction[];
  date: string;
  functionId: string | null;
  onDate: (value: string) => void;
  onFunction: (id: string) => void;
  onContinue: () => void;
}
export function MovieDetails({ movie, functions, date, functionId, onDate, onFunction, onContinue }: DetailsProps) {
  const dates = [...new Set(functions.map((showing) => showing.date))].sort();
  return <div className="demo-columns">
    <article className="demo-stack demo-movie-detail"><Poster key={movie.id} movie={movie} priority /><div className="demo-stack"><p className="text-sm font-bold text-primary">PELÍCULA REAL · FUNCIÓN DEMO</p><h2 className="font-heading text-xl">{movie.title}</h2><p className="text-muted-foreground">{movie.genre} · {movie.durationMinutes} minutos · {movie.classification}</p><p>{movie.synopsis}</p>
      {movie.sourceUrl && <p className="text-sm text-muted-foreground"><a className="demo-link" href={movie.sourceUrl} target="_blank" rel="noopener noreferrer">Fuente de la película y cartel ↗</a>{movie.sourceCheckedAt && <span className="block">Consultada: {movie.sourceCheckedAt}</span>}</p>}
    </div></article>
    <Card className="border border-border"><CardContent className="demo-stack">
      <h2 className="text-lg font-bold">Elige fecha y horario</h2>
      <p className="text-sm text-muted-foreground">Funciones y precios de demostración. El formato está incluido en el precio base; cada butaca muestra su precio final.</p>
      {!dates.length && <p>No hay funciones para esta película. Vuelve a la cartelera para elegir otra.</p>}
      <div role="group" aria-label="Fecha de la función" className="demo-actions">{dates.map((value) => <Button variant={date === value ? "default" : "outline"} key={value} aria-pressed={date === value} onClick={() => onDate(value)}>{value}</Button>)}</div>
      <div role="group" aria-label="Horario y sala" className="demo-stack">{functions.filter((showing) => showing.date === date).map((showing) => <Button className="demo-function" key={showing.id} variant={showing.id === functionId ? "default" : "outline"} aria-pressed={showing.id === functionId} onClick={() => onFunction(showing.id)}>
        <span>{functionLabel(showing)}<br /><span className="font-normal">Desde {money(showing.basePriceCents)} · {showing.availableSeats} disponibles</span></span>
      </Button>)}</div>
      {date && !functions.some((showing) => showing.date === date) && <p>Sin funciones para esta fecha. Elige otra fecha.</p>}
      <Button disabled={!functions.some((showing) => showing.id === functionId && showing.date === date)} onClick={onContinue}>Ver sala y asientos</Button>
    </CardContent></Card>
  </div>;
}
