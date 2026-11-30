import "server-only";
import type { DemoUser } from "@/app/api/cinema/contracts";
import { SCENARIO, type CatalogSize, type ExperimentalPurchaseRequest, type ExperimentalSelectionRequest, type Scenario } from "@/app/api/cinema/experimental-contracts";

export const EXPERIMENTAL_FAILURE = { invalid: "invalid", missing: "missing", conflict: "conflict", payment: "payment" } as const;
type Failure = (typeof EXPERIMENTAL_FAILURE)[keyof typeof EXPERIMENTAL_FAILURE];
export class ExperimentalFailure extends Error {
  constructor(readonly reason: Failure) { super(reason); }
}
export function fail(reason: Failure): never { throw new ExperimentalFailure(reason); }
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const nonempty = (value: unknown): value is string => typeof value === "string" && value.trim().length > 0;
const isUUID = (value: unknown): value is string => typeof value === "string" && uuid.test(value);

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) fail("invalid");
  return value as Record<string, unknown>;
}
function exact(input: Record<string, unknown>, required: string[], optional: string[] = []): void {
  if (required.some((key) => !Object.hasOwn(input, key)) || Object.keys(input).some((key) => !required.includes(key) && !optional.includes(key))) fail("invalid");
}
const selectionFields = ["user", "flowId", "functionId", "seatIds"];
function parseSelection(input: Record<string, unknown>, allowEmpty: boolean): ExperimentalSelectionRequest {
  if ((input.user !== "A" && input.user !== "B") || !isUUID(input.flowId) || !nonempty(input.functionId) ||
    !Array.isArray(input.seatIds) || (!allowEmpty && input.seatIds.length === 0) || input.seatIds.length > 36 ||
    !input.seatIds.every(nonempty) || new Set(input.seatIds).size !== input.seatIds.length) fail("invalid");
  return { user: input.user, flowId: input.flowId.toLowerCase(), functionId: input.functionId, seatIds: [...input.seatIds].sort() };
}
export function selectionInput(value: unknown, allowEmpty = true): ExperimentalSelectionRequest {
  const input = record(value);
  exact(input, selectionFields);
  return parseSelection(input, allowEmpty);
}
export function purchaseInput(value: unknown): ExperimentalPurchaseRequest {
  const input = record(value);
  exact(input, [...selectionFields, "requestId", "paymentMethod", "paymentResult"], ["validationId"]);
  const selection = parseSelection(input, false);
  if (!isUUID(input.requestId) || (input.paymentMethod !== "digital" && input.paymentMethod !== "cash") ||
    (input.paymentResult !== "success" && input.paymentResult !== "failure") ||
    (Object.hasOwn(input, "validationId") && !isUUID(input.validationId))) fail("invalid");
  return { ...selection, requestId: input.requestId.toLowerCase(), paymentMethod: input.paymentMethod, paymentResult: input.paymentResult,
    ...(typeof input.validationId === "string" ? { validationId: input.validationId.toLowerCase() } : {}) };
}
function queryKeys(query: URLSearchParams, allowed: string[]): void {
  for (const key of query.keys()) if (!allowed.includes(key) || query.getAll(key).length !== 1) fail("invalid");
}
export interface FlowContext { user?: DemoUser; flowId?: string }
export function flowContext(query: URLSearchParams): FlowContext {
  queryKeys(query, ["user", "flowId"]);
  if (query.size === 0) return {};
  const user = query.get("user");
  const flowId = query.get("flowId");
  if ((user !== "A" && user !== "B") || !isUUID(flowId)) fail("invalid");
  return { user, flowId: flowId.toLowerCase() };
}
export interface CatalogQuery { scenario: Scenario; catalogSize: CatalogSize }
export function catalogQuery(query: URLSearchParams): CatalogQuery {
  queryKeys(query, ["scenario", "catalogSize"]);
  const scenario = query.get("scenario") ?? SCENARIO.STUCK;
  const size = query.get("catalogSize") ?? "10";
  if (!Object.values(SCENARIO).includes(scenario as Scenario) || (size !== "10" && size !== "50")) fail("invalid");
  return { scenario: scenario as Scenario, catalogSize: Number(size) as CatalogSize };
}
