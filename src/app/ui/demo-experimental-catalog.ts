import type { ExperimentalAvailability, ExperimentalCatalog } from "@/app/api/cinema/experimental-contracts";

/** Proyecta la función viva sin mutar el catálogo ni actualizar el caso de carrera. */
export function catalogWithLiveAvailability(catalog: ExperimentalCatalog | null, availability: ExperimentalAvailability | null): ExperimentalCatalog | null {
  if (!catalog || catalog.scenario === "race" || !availability || availability.function.scenario !== catalog.scenario) return catalog;
  return { ...catalog, functions: catalog.functions.map((showing) => showing.id === availability.function.id ? availability.function : showing) };
}
