import "server-only";

import { withDatabase } from "./db";

export interface Movie {
  id: number;
  title: string;
  synopsis: string;
  genre: string;
  durationMinutes: number;
  rating: string;
  language: string;
}

export interface CatalogFilters {
  query: string;
  genre: string;
}

export interface Catalog {
  movies: Movie[];
  genres: string[];
}

const MOVIE_COLUMNS = "id, title, synopsis, genre, duration_minutes AS durationMinutes, rating, language";

// Supuesto IA (RF-003): búsqueda por título con LIKE de SQLite, que solo ignora
// mayúsculas en ASCII: "órbita" no encuentra "Órbita" y "orbita" tampoco.
export function getCatalog({ query, genre }: CatalogFilters): Catalog {
  return withDatabase((database) => {
    const movies = database.prepare(
      `SELECT ${MOVIE_COLUMNS} FROM movies
       WHERE (?1 = '' OR title LIKE '%' || ?1 || '%') AND (?2 = '' OR genre = ?2)
       ORDER BY title`,
    ).all(query, genre) as unknown as Movie[];
    const genres = (database.prepare("SELECT DISTINCT genre FROM movies ORDER BY genre").all() as { genre: string }[])
      .map((row) => row.genre);
    return { movies: movies.map((movie) => ({ ...movie })), genres };
  });
}

export function getMovie(id: number): Movie | undefined {
  return withDatabase((database) => {
    const movie = database.prepare(`SELECT ${MOVIE_COLUMNS} FROM movies WHERE id = ?`).get(id) as Movie | undefined;
    return movie && { ...movie };
  });
}
