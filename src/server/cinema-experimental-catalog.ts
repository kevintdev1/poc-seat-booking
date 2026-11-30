import type { Movie } from "../app/api/cinema/contracts";
import { REAL_MOVIES } from "./cinema-real-catalog";

/** Catálogo estático educativo: diez originales y cuarenta títulos históricos, no cartelera vigente.
 * Procedencia y hashes: docs/sources/catalogo-experimental-50.md. Sin E/S ni retrasos artificiales.
 */
export const EXPERIMENTAL_MOVIES: Movie[] = [
  ...REAL_MOVIES,
  {
    "id": "real-amores-perros",
    "title": "Amores perros",
    "synopsis": "Un choque en Ciudad de México cruza vidas marcadas por el amor, la violencia y sus consecuencias.",
    "genre": "Drama / Suspenso",
    "durationMinutes": 154,
    "classification": "No verificada",
    "posterUrl": "/posters/experimental/amores-perros.webp",
    "sourceUrl": "https://cineya.lat/mx/pelicula/amores-perros/",
    "sourceCheckedAt": "2026-11-30"
  },
  {
    "id": "real-el-secreto-de-sus-ojos",
    "title": "El secreto de sus ojos",
    "synopsis": "Al escribir sobre un antiguo asesinato, un investigador jubilado vuelve a enfrentarse a sus recuerdos y dudas.",
    "genre": "Drama / Misterio",
    "durationMinutes": 124,
    "classification": "No verificada",
    "posterUrl": "/posters/experimental/el-secreto-de-sus-ojos.webp",
    "sourceUrl": "https://cineya.lat/mx/pelicula/el-secreto-de-sus-ojos/",
    "sourceCheckedAt": "2026-11-30"
  },
  {
    "id": "real-sicario-el-dia-del-soldado",
    "title": "Sicario: El día del soldado",
    "synopsis": "Un agente federal y un operativo clandestino llevan la guerra contra el narcotráfico hacia un terreno cada vez más brutal.",
    "genre": "Acción / Crimen",
    "durationMinutes": 122,
    "classification": "No verificada",
    "posterUrl": "/posters/experimental/sicario-el-dia-del-soldado.webp",
    "sourceUrl": "https://cineya.lat/mx/pelicula/sicario-el-dia-del-soldado/",
    "sourceCheckedAt": "2026-11-30"
  },
  {
    "id": "real-babel",
    "title": "Babel",
    "synopsis": "Un incidente enlaza las vidas de personas de distintos continentes y revela las distancias que las separan.",
    "genre": "Drama",
    "durationMinutes": 143,
    "classification": "No verificada",
    "posterUrl": "/posters/experimental/babel.webp",
    "sourceUrl": "https://cineya.lat/mx/pelicula/babel/",
    "sourceCheckedAt": "2026-11-30"
  },
  {
    "id": "real-el-hoyo",
    "title": "El hoyo",
    "synopsis": "En una prisión vertical, la comida desciende por niveles y convierte la supervivencia en un conflicto entre sus habitantes.",
    "genre": "Ciencia Ficción / Misterio / Terror",
    "durationMinutes": 95,
    "classification": "No verificada",
    "posterUrl": "/posters/experimental/el-hoyo.webp",
    "sourceUrl": "https://cineya.lat/mx/pelicula/el-hoyo/",
    "sourceCheckedAt": "2026-11-30"
  },
  {
    "id": "real-rec",
    "title": "[•REC]",
    "synopsis": "Una reportera acompaña a un equipo de emergencias y queda atrapada en un edificio donde se propaga el terror.",
    "genre": "Misterio / Suspenso / Terror",
    "durationMinutes": 75,
    "classification": "No verificada",
    "posterUrl": "/posters/experimental/rec.webp",
    "sourceUrl": "https://cineya.lat/mx/pelicula/rec/",
    "sourceCheckedAt": "2026-11-30"
  },
  {
    "id": "real-la-sociedad-de-la-nieve",
    "title": "La sociedad de la nieve",
    "synopsis": "Tras un accidente aéreo en los Andes, los supervivientes deben organizarse para resistir en condiciones extremas.",
    "genre": "Aventura / Drama",
    "durationMinutes": 145,
    "classification": "No verificada",
    "posterUrl": "/posters/experimental/la-sociedad-de-la-nieve.webp",
    "sourceUrl": "https://cineya.lat/mx/pelicula/la-sociedad-de-la-nieve/",
    "sourceCheckedAt": "2026-11-30"
  },
  {
    "id": "real-roma",
    "title": "Roma",
    "synopsis": "La vida de una trabajadora del hogar y la familia que la emplea cambia en el México de los años setenta.",
    "genre": "Drama",
    "durationMinutes": 134,
    "classification": "No verificada",
    "posterUrl": "/posters/experimental/roma.webp",
    "sourceUrl": "https://cineya.lat/mx/pelicula/roma/",
    "sourceCheckedAt": "2026-11-30"
  },
  {
    "id": "real-el-mexicano",
    "title": "El mexicano",
    "synopsis": "Un guitarrista armado vuelve a una trama de intrigas y violencia en la que distintas fuerzas buscan aprovecharse de él.",
    "genre": "Acción / Crimen / Suspenso",
    "durationMinutes": 97,
    "classification": "No verificada",
    "posterUrl": "/posters/experimental/el-mexicano.webp",
    "sourceUrl": "https://cineya.lat/mx/pelicula/el-mexicano/",
    "sourceCheckedAt": "2026-11-30"
  },
  {
    "id": "real-el-orfanato",
    "title": "El orfanato",
    "synopsis": "El regreso de una mujer al hogar de su infancia se transforma en una búsqueda angustiosa cuando desaparece su hijo.",
    "genre": "Drama / Misterio / Terror",
    "durationMinutes": 105,
    "classification": "No verificada",
    "posterUrl": "/posters/experimental/el-orfanato.webp",
    "sourceUrl": "https://cineya.lat/mx/pelicula/el-orfanato/",
    "sourceCheckedAt": "2026-11-30"
  },
  {
    "id": "real-cadena-perpetua",
    "title": "Cadena perpetua",
    "synopsis": "Un banquero condenado injustamente encuentra en la amistad una forma de resistir la vida en prisión.",
    "genre": "Drama",
    "durationMinutes": 136,
    "classification": "No verificada",
    "posterUrl": "/posters/experimental/cadena-perpetua.webp",
    "sourceUrl": "https://cineya.lat/mx/pelicula/cadena-perpetua/",
    "sourceCheckedAt": "2026-11-30"
  },
  {
    "id": "real-el-caballero-oscuro",
    "title": "El caballero oscuro",
    "synopsis": "Batman, Gordon y Harvey Dent intentan frenar el crimen de Gotham mientras el Joker pone a prueba sus límites.",
    "genre": "Crimen / Suspenso",
    "durationMinutes": 152,
    "classification": "No verificada",
    "posterUrl": "/posters/experimental/el-caballero-oscuro.webp",
    "sourceUrl": "https://cineya.lat/mx/pelicula/el-caballero-oscuro/",
    "sourceCheckedAt": "2026-11-30"
  },
  {
    "id": "real-todo-sobre-mi-madre",
    "title": "Todo sobre mi madre",
    "synopsis": "Después de perder a su hijo, Manuela viaja a Barcelona y reconstruye su vida junto a otras mujeres.",
    "genre": "Comedia / Drama",
    "durationMinutes": 97,
    "classification": "No verificada",
    "posterUrl": "/posters/experimental/todo-sobre-mi-madre.webp",
    "sourceUrl": "https://cineya.lat/mx/pelicula/todo-sobre-mi-madre/",
    "sourceCheckedAt": "2026-11-30"
  },
  {
    "id": "real-el-infierno",
    "title": "El infierno",
    "synopsis": "Un hombre deportado regresa a su pueblo y termina atrapado en la violencia y la corrupción del narcotráfico.",
    "genre": "Comedia / Crimen / Drama",
    "durationMinutes": 148,
    "classification": "No verificada",
    "posterUrl": "/posters/experimental/el-infierno.webp",
    "sourceUrl": "https://cineya.lat/mx/pelicula/el-infierno/",
    "sourceCheckedAt": "2026-11-30"
  },
  {
    "id": "real-origen",
    "title": "Origen",
    "synopsis": "Un especialista en robar secretos dentro de los sueños acepta una misión que exige cambiar las reglas de su oficio.",
    "genre": "Aventura / Ciencia Ficción / Suspenso",
    "durationMinutes": 148,
    "classification": "No verificada",
    "posterUrl": "/posters/experimental/origen.webp",
    "sourceUrl": "https://cineya.lat/mx/pelicula/origen/",
    "sourceCheckedAt": "2026-11-30"
  },
  {
    "id": "real-el-padrino",
    "title": "El padrino",
    "synopsis": "El atentado contra un jefe mafioso arrastra a su hijo Michael hacia el negocio familiar que pretendía evitar.",
    "genre": "Crimen / Drama",
    "durationMinutes": 175,
    "classification": "No verificada",
    "posterUrl": "/posters/experimental/el-padrino.webp",
    "sourceUrl": "https://cineya.lat/mx/pelicula/el-padrino/",
    "sourceCheckedAt": "2026-11-30"
  },
  {
    "id": "real-el-club-de-la-lucha",
    "title": "El club de la lucha",
    "synopsis": "Un hombre descontento con su vida crea con un nuevo amigo un club clandestino que pronto escapa a su control.",
    "genre": "Crimen / Drama / Suspenso",
    "durationMinutes": 139,
    "classification": "No verificada",
    "posterUrl": "/posters/experimental/el-club-de-la-lucha.webp",
    "sourceUrl": "https://cineya.lat/mx/pelicula/el-club-de-la-lucha/",
    "sourceCheckedAt": "2026-11-30"
  },
  {
    "id": "real-forrest-gump",
    "title": "Forrest Gump",
    "synopsis": "Un hombre de mirada inocente atraviesa grandes cambios de su país sin perder los vínculos que guían su vida.",
    "genre": "Drama / Romance",
    "durationMinutes": 142,
    "classification": "No verificada",
    "posterUrl": "/posters/experimental/forrest-gump.webp",
    "sourceUrl": "https://cineya.lat/mx/pelicula/forrest-gump/",
    "sourceCheckedAt": "2026-11-30"
  },
  {
    "id": "real-interstellar",
    "title": "Interstellar",
    "synopsis": "Con la Tierra al límite, un antiguo piloto emprende una expedición espacial en busca de un futuro para la humanidad.",
    "genre": "Aventura / Ciencia Ficción",
    "durationMinutes": 168,
    "classification": "No verificada",
    "posterUrl": "/posters/experimental/interstellar.webp",
    "sourceUrl": "https://cineya.lat/mx/pelicula/interstellar/",
    "sourceCheckedAt": "2026-11-30"
  },
  {
    "id": "real-el-senor-de-los-anillos-el-retorno-del-rey",
    "title": "El señor de los anillos: El retorno del rey",
    "synopsis": "Mientras se decide la guerra por la Tierra Media, la misión de destruir el Anillo llega a su etapa final.",
    "genre": "Aventura / Fantasía",
    "durationMinutes": 200,
    "classification": "No verificada",
    "posterUrl": "/posters/experimental/el-senor-de-los-anillos-el-retorno-del-rey.webp",
    "sourceUrl": "https://cineya.lat/mx/pelicula/el-senor-de-los-anillos-el-retorno-del-rey/",
    "sourceCheckedAt": "2026-11-30"
  },
  {
    "id": "real-el-senor-de-los-anillos-la-comunidad-del-anillo",
    "title": "El señor de los anillos: La comunidad del anillo",
    "synopsis": "Frodo deja la Comarca con una compañía de aliados para impedir que un anillo poderoso regrese a su dueño.",
    "genre": "Aventura / Fantasía",
    "durationMinutes": 178,
    "classification": "No verificada",
    "posterUrl": "/posters/experimental/el-senor-de-los-anillos-la-comunidad-del-anillo.webp",
    "sourceUrl": "https://cineya.lat/mx/pelicula/el-senor-de-los-anillos-la-comunidad-del-anillo/",
    "sourceCheckedAt": "2026-11-30"
  },
  {
    "id": "real-nueve-reinas",
    "title": "Nueve reinas",
    "synopsis": "Dos estafadores recién asociados intentan cerrar en un solo día un negocio que promete una fortuna.",
    "genre": "Crimen / Drama / Suspenso",
    "durationMinutes": 115,
    "classification": "No verificada",
    "posterUrl": "/posters/experimental/nueve-reinas.webp",
    "sourceUrl": "https://cineya.lat/mx/pelicula/nueve-reinas/",
    "sourceCheckedAt": "2026-11-30"
  },
  {
    "id": "real-celda-211",
    "title": "Celda 211",
    "synopsis": "Un funcionario queda aislado durante un motín en su primer día de trabajo y debe improvisar para sobrevivir.",
    "genre": "Acción / Crimen / Drama",
    "durationMinutes": 107,
    "classification": "No verificada",
    "posterUrl": "/posters/experimental/celda-211.webp",
    "sourceUrl": "https://cineya.lat/mx/pelicula/celda-211/",
    "sourceCheckedAt": "2026-11-30"
  },
  {
    "id": "real-licencia-para-matar",
    "title": "Licencia para matar",
    "synopsis": "Bond emprende una venganza personal contra el criminal que ha atacado a la familia de un amigo.",
    "genre": "Acción / Aventura / Suspenso",
    "durationMinutes": 127,
    "classification": "No verificada",
    "posterUrl": "/posters/experimental/licencia-para-matar.webp",
    "sourceUrl": "https://cineya.lat/mx/pelicula/licencia-para-matar/",
    "sourceCheckedAt": "2026-11-30"
  },
  {
    "id": "real-el-senor-de-los-anillos-las-dos-torres",
    "title": "El señor de los anillos: Las dos torres",
    "synopsis": "La Comunidad se divide y sus integrantes afrontan nuevas batallas mientras Frodo y Sam avanzan hacia Mordor.",
    "genre": "Aventura / Fantasía",
    "durationMinutes": 179,
    "classification": "No verificada",
    "posterUrl": "/posters/experimental/el-senor-de-los-anillos-las-dos-torres.webp",
    "sourceUrl": "https://cineya.lat/mx/pelicula/el-senor-de-los-anillos-las-dos-torres/",
    "sourceCheckedAt": "2026-11-30"
  },
  {
    "id": "real-seven",
    "title": "Seven",
    "synopsis": "Dos detectives siguen los rastros de un asesino que convierte sus crímenes en un desafío cada vez más perturbador.",
    "genre": "Crimen / Misterio",
    "durationMinutes": 126,
    "classification": "No verificada",
    "posterUrl": "/posters/experimental/seven.webp",
    "sourceUrl": "https://cineya.lat/mx/pelicula/seven/",
    "sourceCheckedAt": "2026-11-30"
  },
  {
    "id": "real-durante-la-tormenta",
    "title": "Durante la tormenta",
    "synopsis": "Al salvar a un niño a través de una conexión temporal, Vera altera su presente y lucha por recuperar a su hija.",
    "genre": "Drama / Fantasía / Misterio",
    "durationMinutes": 129,
    "classification": "No verificada",
    "posterUrl": "/posters/experimental/durante-la-tormenta.webp",
    "sourceUrl": "https://cineya.lat/mx/pelicula/durante-la-tormenta/",
    "sourceCheckedAt": "2026-11-30"
  },
  {
    "id": "real-la-lista-de-schindler",
    "title": "La lista de Schindler",
    "synopsis": "Un empresario que se beneficia de la guerra acaba usando su posición para salvar vidas durante el Holocausto.",
    "genre": "Drama / Historia",
    "durationMinutes": 196,
    "classification": "No verificada",
    "posterUrl": "/posters/experimental/la-lista-de-schindler.webp",
    "sourceUrl": "https://cineya.lat/mx/pelicula/la-lista-de-schindler/",
    "sourceCheckedAt": "2026-11-30"
  },
  {
    "id": "real-la-ley-de-herodes",
    "title": "La ley de Herodes",
    "synopsis": "El nuevo alcalde de un pueblo descubre las ventajas del abuso de poder y abandona sus supuestas buenas intenciones.",
    "genre": "Comedia / Crimen / Drama",
    "durationMinutes": 122,
    "classification": "No verificada",
    "posterUrl": "/posters/experimental/la-ley-de-herodes.webp",
    "sourceUrl": "https://cineya.lat/mx/pelicula/la-ley-de-herodes/",
    "sourceCheckedAt": "2026-11-30"
  },
  {
    "id": "real-el-caballero-oscuro-la-leyenda-renace",
    "title": "El caballero oscuro: La leyenda renace",
    "synopsis": "La llegada de Bane obliga a Bruce Wayne a salir de su retiro para defender una Gotham amenazada.",
    "genre": "Crimen / Suspenso",
    "durationMinutes": 164,
    "classification": "No verificada",
    "posterUrl": "/posters/experimental/el-caballero-oscuro-la-leyenda-renace.webp",
    "sourceUrl": "https://cineya.lat/mx/pelicula/el-caballero-oscuro-la-leyenda-renace/",
    "sourceCheckedAt": "2026-11-30"
  },
  {
    "id": "real-django-desencadenado",
    "title": "Django desencadenado",
    "synopsis": "Un hombre liberado de la esclavitud aprende el oficio de cazarrecompensas y busca rescatar a su esposa.",
    "genre": "Drama / Western",
    "durationMinutes": 165,
    "classification": "No verificada",
    "posterUrl": "/posters/experimental/django-desencadenado.webp",
    "sourceUrl": "https://cineya.lat/mx/pelicula/django-desencadenado/",
    "sourceCheckedAt": "2026-11-30"
  },
  {
    "id": "real-el-silencio-de-los-corderos",
    "title": "El silencio de los corderos",
    "synopsis": "Una aprendiz del FBI recurre a un preso brillante y peligroso para comprender a otro asesino.",
    "genre": "Crimen / Drama / Terror",
    "durationMinutes": 118,
    "classification": "No verificada",
    "posterUrl": "/posters/experimental/el-silencio-de-los-corderos.webp",
    "sourceUrl": "https://cineya.lat/mx/pelicula/el-silencio-de-los-corderos/",
    "sourceCheckedAt": "2026-11-30"
  },
  {
    "id": "real-salvar-al-soldado-ryan",
    "title": "Salvar al soldado Ryan",
    "synopsis": "Tras el desembarco en Normandía, una unidad recibe la misión de localizar a un soldado cuyos hermanos han muerto.",
    "genre": "Drama / Guerra",
    "durationMinutes": 169,
    "classification": "No verificada",
    "posterUrl": "/posters/experimental/salvar-al-soldado-ryan.webp",
    "sourceUrl": "https://cineya.lat/mx/pelicula/salvar-al-soldado-ryan/",
    "sourceCheckedAt": "2026-11-30"
  },
  {
    "id": "real-malditos-bastardos",
    "title": "Malditos bastardos",
    "synopsis": "Un grupo de soldados y una agente encubierta preparan una operación contra los dirigentes nazis.",
    "genre": "Drama / Guerra",
    "durationMinutes": 146,
    "classification": "No verificada",
    "posterUrl": "/posters/experimental/malditos-bastardos.webp",
    "sourceUrl": "https://cineya.lat/mx/pelicula/malditos-bastardos/",
    "sourceCheckedAt": "2026-11-30"
  },
  {
    "id": "real-el-imperio-contraataca",
    "title": "El imperio contraataca",
    "synopsis": "Luke y sus aliados continúan la resistencia contra el Imperio mientras afrontan nuevas amenazas y separaciones.",
    "genre": "Aventura / Ciencia Ficción / Fantasía",
    "durationMinutes": 127,
    "classification": "No verificada",
    "posterUrl": "/posters/experimental/el-imperio-contraataca.webp",
    "sourceUrl": "https://cineya.lat/mx/pelicula/el-imperio-contraataca/",
    "sourceCheckedAt": "2026-11-30"
  },
  {
    "id": "real-la-guerra-de-las-galaxias",
    "title": "La guerra de las galaxias",
    "synopsis": "Un joven granjero responde a la petición de auxilio de una princesa y se une a la lucha contra el Imperio.",
    "genre": "Acción / Aventura / Fantasía",
    "durationMinutes": 125,
    "classification": "No verificada",
    "posterUrl": "/posters/experimental/la-guerra-de-las-galaxias.webp",
    "sourceUrl": "https://cineya.lat/mx/pelicula/la-guerra-de-las-galaxias/",
    "sourceCheckedAt": "2026-11-30"
  },
  {
    "id": "real-la-milla-verde",
    "title": "La milla verde",
    "synopsis": "Un funcionario del corredor de la muerte descubre un don inexplicable en uno de los presos bajo su custodia.",
    "genre": "Crimen / Drama / Fantasía",
    "durationMinutes": 188,
    "classification": "No verificada",
    "posterUrl": "/posters/experimental/la-milla-verde.webp",
    "sourceUrl": "https://cineya.lat/mx/pelicula/la-milla-verde/",
    "sourceCheckedAt": "2026-11-30"
  },
  {
    "id": "real-infiltrados",
    "title": "Infiltrados",
    "synopsis": "La lucha contra el crimen organizado enfrenta a hombres que ocultan su identidad a quienes los rodean.",
    "genre": "Crimen / Drama / Suspenso",
    "durationMinutes": 151,
    "classification": "No verificada",
    "posterUrl": "/posters/experimental/infiltrados.webp",
    "sourceUrl": "https://cineya.lat/mx/pelicula/infiltrados/",
    "sourceCheckedAt": "2026-11-30"
  },
  {
    "id": "real-joker",
    "title": "Joker",
    "synopsis": "Arthur Fleck intenta encontrar su lugar en una sociedad que lo rechaza y se hunde en una transformación violenta.",
    "genre": "Drama",
    "durationMinutes": 121,
    "classification": "No verificada",
    "posterUrl": "/posters/experimental/joker.webp",
    "sourceUrl": "https://cineya.lat/mx/pelicula/joker/",
    "sourceCheckedAt": "2026-11-30"
  },
  {
    "id": "real-uno-de-los-nuestros",
    "title": "Uno de los nuestros",
    "synopsis": "Henry Hill crece fascinado por los gánsteres de su barrio y descubre el precio de formar parte de su mundo.",
    "genre": "Crimen / Drama",
    "durationMinutes": 145,
    "classification": "No verificada",
    "posterUrl": "/posters/experimental/uno-de-los-nuestros.webp",
    "sourceUrl": "https://cineya.lat/mx/pelicula/uno-de-los-nuestros/",
    "sourceCheckedAt": "2026-11-30"
  }
];
