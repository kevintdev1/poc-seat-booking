import type { Catalog, CinemaFunction, ConfirmedReservation, DemoUser, FunctionAvailability, PurchaseRequest, Seat } from "./contracts";

export const SCENARIO = { STUCK: "stuck", RACE: "race", CATALOG: "catalog" } as const;
export type Scenario = (typeof SCENARIO)[keyof typeof SCENARIO];
export const CATALOG_SIZE = { SMALL: 10, LARGE: 50 } as const;
export type CatalogSize = (typeof CATALOG_SIZE)[keyof typeof CATALOG_SIZE];

export interface ExperimentalFunction extends CinemaFunction {
  scenario: Scenario;
}

export interface ExperimentalCatalog extends Omit<Catalog, "functions"> {
  scenario: Scenario;
  catalogSize: CatalogSize;
  functions: ExperimentalFunction[];
}

export interface ExperimentalSeat extends Seat {
  selected: boolean;
  blocked: boolean;
  selectedBy: DemoUser | null;
  /** Solo indica pertenencia al recorrido consultante; nunca revela el token de otro recorrido. */
  ownedByCurrentFlow: boolean;
  /** Permite observar la doble asignación deliberada del escenario 2. */
  confirmationCount: number;
}

export interface ExperimentalAvailability extends Omit<FunctionAvailability, "function" | "seats"> {
  function: ExperimentalFunction;
  seats: ExperimentalSeat[];
}

export interface ExperimentalSelectionRequest {
  user: DemoUser;
  flowId: string;
  functionId: string;
  seatIds: string[];
}

export interface ExperimentalValidation {
  validationId: string;
  user: DemoUser;
  functionId: string;
  seatIds: string[];
  totalCents: number;
  currency: "USD";
}

export interface ExperimentalPurchaseRequest extends PurchaseRequest {
  flowId: string;
  /** Obligatorio solo para funciones de carrera; validación previa, no bloqueo. */
  validationId?: string;
}

export interface ExperimentalReservation extends ConfirmedReservation {
  scenario: Scenario;
}

/**
 * GET /api/cinema?scenario=stuck|race|catalog&catalogSize=10|50 → ExperimentalCatalog.
 * GET /api/cinema/functions/[id]?user=A|B&flowId=UUID → ExperimentalAvailability.
 * POST /api/cinema/selections (ExperimentalSelectionRequest) → 200 ExperimentalAvailability.
 * POST /api/cinema/validate (ExperimentalSelectionRequest) → 200 ExperimentalValidation.
 * POST /api/cinema/purchases (ExperimentalPurchaseRequest) → 201 ExperimentalReservation.
 * GET /api/cinema/functions/[id]/events → SSE solo fuera de race; race responde409 JSON.
 * Errores: {error:string},400entrada,404recurso,409conflicto,422pago fallido,503infraestructura.
 * Configuración exclusiva del servidor: CINEMASEAT_EXPERIMENTAL_DATABASE_PATH,
 * predeterminado .data/cinemaseat-experimental.sqlite. Nunca se recibe por HTTP.
 */
