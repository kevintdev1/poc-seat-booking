import type { DemoUser } from "@/app/api/cinema/contracts";

interface DemoProfile { name: string; email: string }
/** Solo presentación: nunca se incluye en PurchaseRequest ni se persiste. */
export const DEMO_PROFILES: Record<DemoUser, DemoProfile> = {
  A: { name: "Ana Demo", email: "ana.demo@example.test" },
  B: { name: "Bruno Demo", email: "bruno.demo@example.test" },
};
