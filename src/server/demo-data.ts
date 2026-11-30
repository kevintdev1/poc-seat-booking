// Datos de demostración originales: títulos y sinopsis ficticios, sin activos de terceros.
export interface DemoMovie {
  title: string;
  synopsis: string;
  genre: string;
  durationMinutes: number;
  rating: string;
  language: string;
}

export interface DemoRoom {
  name: string;
  rows: number;
  seatsPerRow: number;
}

export const DEMO_MOVIES: DemoMovie[] = [
  { title: "La última función", genre: "Drama", durationMinutes: 112, rating: "+12", language: "Subtitulada",
    synopsis: "Un proyeccionista recorre los pueblos de la sierra con un cine itinerante que está por desaparecer." },
  { title: "Marea alta", genre: "Suspenso", durationMinutes: 104, rating: "+15", language: "Doblada",
    synopsis: "Una guardavidas descubre que alguien manipula los avisos de oleaje de su playa." },
  { title: "Pequeños gigantes", genre: "Animación", durationMinutes: 95, rating: "Todo público", language: "Doblada",
    synopsis: "Un grupo de hormigas organiza la mudanza más grande de la historia del jardín." },
  { title: "Órbita cero", genre: "Ciencia ficción", durationMinutes: 128, rating: "+12", language: "Subtitulada",
    synopsis: "La tripulación de una estación de carga duda de todo cuando el reloj de a bordo empieza a adelantarse." },
  { title: "Risas en el ático", genre: "Comedia", durationMinutes: 99, rating: "+7", language: "Doblada",
    synopsis: "Tres hermanos heredan una casa con un inquilino que nadie recuerda haber aceptado." },
  { title: "Sombras del páramo", genre: "Terror", durationMinutes: 101, rating: "+18", language: "Subtitulada",
    synopsis: "Unos montañistas encuentran un refugio que solo aparece en mapas de hace un siglo." },
  { title: "El cartógrafo", genre: "Aventura", durationMinutes: 117, rating: "+7", language: "Doblada",
    synopsis: "Una joven cartógrafa sigue un mapa incompleto a través de la Amazonía." },
  { title: "Ruido blanco", genre: "Drama", durationMinutes: 108, rating: "+15", language: "Subtitulada",
    synopsis: "Un locutor nocturno recibe llamadas de oyentes que describen el día siguiente." },
  { title: "Velocidad terminal", genre: "Acción", durationMinutes: 121, rating: "+12", language: "Doblada",
    synopsis: "Una mensajera en motocicleta tiene una hora para cruzar la ciudad con un paquete que todos quieren." },
  { title: "Cartas a Quito", genre: "Romance", durationMinutes: 106, rating: "+12", language: "Subtitulada",
    synopsis: "Dos desconocidos se escriben mediante notas que dejan en un libro de biblioteca." },
  { title: "Volcanes", genre: "Documental", durationMinutes: 88, rating: "Todo público", language: "Subtitulada",
    synopsis: "Un año junto a quienes vigilan los volcanes de los Andes." },
  { title: "El robo del siglo pasado", genre: "Comedia", durationMinutes: 97, rating: "+12", language: "Doblada",
    synopsis: "Un grupo de jubilados planea devolver la pintura que robaron hace cincuenta años." },
];

export const DEMO_ROOMS: DemoRoom[] = [
  { name: "Sala 1", rows: 8, seatsPerRow: 12 },
  { name: "Sala 2", rows: 7, seatsPerRow: 10 },
  { name: "Sala 3", rows: 6, seatsPerRow: 8 },
];

// Horarios diarios por sala.
export const DEMO_SLOTS = ["12:00", "14:30", "17:00", "19:30", "22:00"];

// Supuesto IA: las dos últimas filas de cada sala son preferenciales.
export const PREFERRED_ROWS = 2;
