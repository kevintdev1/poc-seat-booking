/** Contrato JSON compartido; importar con `import type`. Sin código ejecutable. */
// Vocabulario solo de tipos: no declara ni exporta valores inexistentes en runtime.
interface CinemaVocabulary {
  readonly users: { readonly A: "A"; readonly B: "B" };
  readonly kinds: { readonly standard: "standard"; readonly premium: "premium" };
  readonly methods: { readonly digital: "digital"; readonly cash: "cash" };
  readonly results: { readonly success: "success"; readonly failure: "failure" };
}

export type DemoUser = CinemaVocabulary["users"][keyof CinemaVocabulary["users"]];
export type SeatKind = CinemaVocabulary["kinds"][keyof CinemaVocabulary["kinds"]];
export type PaymentMethod = CinemaVocabulary["methods"][keyof CinemaVocabulary["methods"]];
export type PaymentResult = CinemaVocabulary["results"][keyof CinemaVocabulary["results"]];
export type Currency = "USD";

export interface Movie {
  id: string;
  title: string;
  synopsis: string;
  genre: string;
  durationMinutes: number;
  classification: string;
  /** Metadatos opcionales de la selección real; las películas de la primera POC no los necesitan. */
  posterUrl?: string;
  sourceUrl?: string;
  sourceCheckedAt?: string;
}

export interface CinemaFunction {
  id: string;
  movieId: string;
  /** Fecha y hora locales de demostración: YYYY-MM-DD y HH:mm. */
  date: string;
  time: string;
  roomName: string;
  format: string;
  /** Incluye el formato; el precio final de cada asiento lo entrega Seat. */
  basePriceCents: number;
  currency: Currency;
  availableSeats: number;
}

export interface Catalog {
  movies: Movie[];
  functions: CinemaFunction[];
}

export interface Seat {
  /** Identificador opaco, único dentro de la función. */
  id: string;
  row: string;
  number: number;
  kind: SeatKind;
  priceCents: number;
  occupied: boolean;
}

export interface FunctionAvailability {
  function: CinemaFunction;
  seats: Seat[];
  /** Entero monotónico por función; cambia con cada compra confirmada. */
  revision: number;
}

export interface PurchaseRequest {
  /** UUID creado por el cliente; conservarlo al repetir el mismo envío. */
  requestId: string;
  user: DemoUser;
  functionId: string;
  /** Lista no vacía, sin duplicados; no se aceptan precios del cliente. */
  seatIds: string[];
  paymentMethod: PaymentMethod;
  paymentResult: PaymentResult;
}

export type ReservationSeat = Omit<Seat, "occupied">;

export interface ConfirmedReservation {
  id: string;
  user: DemoUser;
  /** Nombre ficticio resuelto por el servidor: Usuario A o Usuario B. */
  name: string;
  functionId: string;
  seats: ReservationSeat[];
  totalCents: number;
  currency: Currency;
  method: PaymentMethod;
  status: "confirmed";
}

export interface CinemaError {
  error: string;
}

/** Nombre SSE → JSON del campo data; no es un envoltorio enviado por HTTP. */
export interface CinemaEventPayloads {
  availability: FunctionAvailability;
  unavailable: CinemaError;
}

export type CinemaEventName = keyof CinemaEventPayloads;

/** Estados de POST /api/cinema/purchases → cuerpo JSON, sin envoltorio. */
export interface PurchaseResponses {
  201: ConfirmedReservation;
  400: CinemaError;
  404: CinemaError;
  409: CinemaError;
  422: CinemaError;
  503: CinemaError;
}
