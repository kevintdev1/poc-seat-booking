import type { Catalog, CinemaFunction, Movie } from "@/app/api/cinema/contracts";
import { Button } from "@/app/ui/components/ui/button";
import { Input } from "@/app/ui/components/ui/input";
import { Card, CardContent } from "@/app/ui/components/ui/card";
import { functionLabel, money, normalize } from "./demo-utils";

/** Cartel geométrico local, determinado por el identificador, sin recursos externos. */
function Poster({ id }: { id: string }) {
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
}
export function MovieCatalog({ catalog, query, genre, onQuery, onGenre, onMovie, onRefresh }: CatalogProps) {
  const visible = catalog.movies.filter((movie) => normalize(movie.title).includes(normalize(query)) && (!genre || genre === movie.genre));
  return <div className="demo-stack">
    <div className="demo-filters">
      <div><label htmlFor="movie-search">Buscar película</label><Input id="movie-search" type="search" value={query} onChange={(event) => onQuery(event.target.value)} placeholder="Por título" /></div>
      <div><label htmlFor="movie-genre">Género</label><select id="movie-genre" value={genre} onChange={(event) => onGenre(event.target.value)}><option value="">Todos los géneros</option>{[...new Set(catalog.movies.map((movie) => movie.genre))].map((value) => <option key={value}>{value}</option>)}</select></div>
      <Button variant="outline" onClick={onRefresh}>Actualizar cartelera</Button>
    </div>
    <p role="status" className="text-muted-foreground">{visible.length} películas. Conteos de la última consulta; al elegir una función conectamos su disponibilidad.</p>
    {!visible.length && <Card><CardContent className="demo-stack"><h2 className="text-lg font-bold">{catalog.movies.length ? "Sin resultados" : "La cartelera está vacía"}</h2><p>Prueba otra búsqueda o actualiza la cartelera.</p><Button variant="outline" onClick={() => { onQuery(""); onGenre(""); }}>Limpiar filtros</Button></CardContent></Card>}
    <div className="demo-catalog">
      {visible.map((movie) => <article key={movie.id} className="demo-stack">
        <Poster id={movie.id} />
        <div><p className="font-mono text-xs text-info">PELÍCULA FICTICIA</p><h2 className="mt-2 text-lg font-bold uppercase">{movie.title}</h2></div>
        <p className="text-muted-foreground">{movie.genre} · {movie.durationMinutes} min · {movie.classification}</p>
        <p>{movie.synopsis}</p>
        <p className="text-sm text-muted-foreground">{catalog.functions.filter((showing) => showing.movieId === movie.id).length} funciones · {catalog.functions.filter((showing) => showing.movieId === movie.id).reduce((sum, showing) => sum + showing.availableSeats, 0)} asientos disponibles en total</p>
        <Button onClick={() => onMovie(movie.id)} aria-label={`Ver película y funciones: ${movie.title}`}>Ver funciones</Button>
      </article>)}
    </div>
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
    <article className="demo-stack"><Poster id={movie.id} /><h2 className="font-heading text-xl">{movie.title}</h2><p className="text-muted-foreground">{movie.genre} · {movie.durationMinutes} minutos · {movie.classification}</p><p>{movie.synopsis}</p></article>
    <Card className="border border-border"><CardContent className="demo-stack">
      <h2 className="text-lg font-bold">Elige fecha y horario</h2>
      <p className="text-sm text-muted-foreground">Horarios locales ficticios. El formato está incluido en el precio base; cada butaca muestra su precio final.</p>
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
