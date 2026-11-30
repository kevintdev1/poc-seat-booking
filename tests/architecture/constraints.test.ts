import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { createManualClock } from "@/shared/clock/server-clock";
import { getServerConfig } from "@/shared/config/env";
import { DomainError, toSafeHttpError } from "@/shared/errors/domain-error";
import { hashSessionId, logStructuredEvent } from "@/shared/logger/structured-logger";

const rootDir = resolve(import.meta.dirname, "../..");

describe("Restricciones del stack y base configurable (RES-001..RES-005, RES-009)", () => {
	it("TC-RES-001: respeta versiones acordadas de Next.js 16.4.6, React 19.3, TS 5, Tailwind 4.3.3, Radix, Zod y React Hook Form", async () => {
		const pkg = JSON.parse(readFileSync(join(rootDir, "package.json"), "utf8")) as {
			packageManager?: string;
			dependencies: Record<string, string>;
			devDependencies: Record<string, string>;
		};

		expect(pkg.packageManager).toMatch(/^pnpm@/);
		expect(pkg.dependencies.next).toBe("16.4.6");
		expect(pkg.dependencies.react).toBe("19.3.0");
		expect(pkg.dependencies["react-dom"]).toBe("19.3.0");
		expect(pkg.dependencies.zod).toBeDefined();
		expect(pkg.dependencies["react-hook-form"]).toBeDefined();
		expect(pkg.dependencies["@hookform/resolvers"]).toBeDefined();
		expect(pkg.dependencies["radix-ui"]).toBeDefined();
		expect(pkg.dependencies["server-only"]).toBeDefined();
		expect(pkg.devDependencies.tailwindcss).toBe("4.3.3");
		expect(pkg.devDependencies.typescript).toMatch(/^\^?5\./);
		expect(pkg.devDependencies["@biomejs/biome"]).toBeDefined();

		const { default: nextConfig } = await import("../../next.config");
		expect(nextConfig.output).not.toBe("export");
		expect(existsSync(join(rootDir, "components.json"))).toBe(true);
	});

	it("TC-RES-002: usa exclusivamente node:sqlite sin ORM ni drivers externos y aísla BD con server-only", () => {
		const pkg = JSON.parse(readFileSync(join(rootDir, "package.json"), "utf8")) as {
			dependencies: Record<string, string>;
			devDependencies: Record<string, string>;
		};
		const allDeps = { ...pkg.dependencies, ...pkg.devDependencies };
		for (const forbidden of [
			"drizzle-orm",
			"drizzle-kit",
			"prisma",
			"@prisma/client",
			"better-sqlite3",
			"sqlite3",
			"mysql2",
			"pg",
		]) {
			expect(allDeps[forbidden]).toBeUndefined();
		}

		const sqliteModule = readFileSync(join(rootDir, "src/db/sqlite.ts"), "utf8");
		expect(sqliteModule).toContain('import "server-only"');
		expect(sqliteModule).toContain('from "node:sqlite"');
		expect(sqliteModule).toContain("PRAGMA foreign_keys = ON;");
		expect(sqliteModule).toContain("BEGIN IMMEDIATE;");
	});

	it("TC-RES-002b: rechaza configurar la base SQLite dentro de public/ y valida parámetros con Zod", () => {
		expect(() =>
			getServerConfig({ CINEMASEAT_DATABASE_PATH: "public/cinemaseat.sqlite" }, rootDir),
		).toThrow(/public/);

		expect(() =>
			getServerConfig(
				{ CINEMASEAT_DEFAULT_PAGE_SIZE: "30", CINEMASEAT_MAX_PAGE_SIZE: "24" },
				rootDir,
			),
		).toThrow();

		const cfg = getServerConfig(
			{
				CINEMASEAT_DATABASE_PATH: ".data/custom.sqlite",
				CINEMASEAT_HOLD_TTL_SECONDS: "180",
				CINEMASEAT_DEFAULT_PAGE_SIZE: "10",
				CINEMASEAT_MAX_PAGE_SIZE: "20",
			},
			rootDir,
		);
		expect(cfg.holdTtlSeconds).toBe(180);
		expect(cfg.defaultPageSize).toBe(10);
		expect(cfg.maxPageSize).toBe(20);
		expect(cfg.holdModifyExtendsTtl).toBe(false);
		expect(cfg.currency).toBe("USD");
		expect(cfg.timeZone).toBe("America/Guayaquil");
	});

	it("TC-RES-005 (handler): GET /api/health responde 200 ok con BD accesible y 503 sin detalles internos si falla", async () => {
		const { GET } = await import("@/app/api/health/route");
		const tmpDir = mkdtempSync(join(tmpdir(), "cinemaseat-health-"));
		const prevPath = process.env.CINEMASEAT_DATABASE_PATH;

		try {
			process.env.CINEMASEAT_DATABASE_PATH = join(tmpDir, "health.sqlite");
			const okResponse = await GET();
			expect(okResponse.status).toBe(200);
			expect(okResponse.headers.get("cache-control")).toBe("no-store");
			expect(await okResponse.json()).toEqual({ status: "ok", database: "sqlite" });

			// Apuntar a un directorio existente fuerza fallo de apertura en SQLite sin exponer detalles.
			process.env.CINEMASEAT_DATABASE_PATH = tmpDir;
			const errResponse = await GET();
			expect(errResponse.status).toBe(503);
			expect(errResponse.headers.get("cache-control")).toBe("no-store");
			const bodyText = await errResponse.text();
			expect(JSON.parse(bodyText)).toEqual({ status: "error", database: "unavailable" });
			expect(bodyText).not.toMatch(/SQLITE_|stack|\/tmp|\/var/i);
		} finally {
			if (prevPath === undefined) {
				delete process.env.CINEMASEAT_DATABASE_PATH;
			} else {
				process.env.CINEMASEAT_DATABASE_PATH = prevPath;
			}
			rmSync(tmpDir, { recursive: true, force: true });
		}
	});
});

describe("Utilidades transversales TDD (reloj inyectable, errores seguros y logger JSON)", () => {
	it("el reloj manual avanza de forma determinista sin timers reales", () => {
		const clock = createManualClock(1_700_000_000_000);
		expect(clock.now()).toBe(1_700_000_000_000);
		clock.advanceBy(300_000);
		expect(clock.now()).toBe(1_700_000_300_000);
	});

	it("toSafeHttpError serializa DomainError y oculta detalles de errores inesperados", () => {
		const domain = new DomainError("SEAT_UNAVAILABLE", 409, "Asiento ocupado.", {
			conflictingSeats: ["F7"],
		});
		expect(toSafeHttpError(domain)).toEqual({
			status: 409,
			payload: {
				error: {
					code: "SEAT_UNAVAILABLE",
					message: "Asiento ocupado.",
					details: { conflictingSeats: ["F7"] },
				},
			},
		});

		const unexpected = toSafeHttpError(new Error("SQLITE_CANTOPEN: /secret/path/db.sqlite"));
		expect(unexpected.status).toBe(503);
		expect(JSON.stringify(unexpected.payload)).not.toContain("SQLITE_");
		expect(JSON.stringify(unexpected.payload)).not.toContain("/secret/path");
	});

	it("TC-NFR-017 base: logStructuredEvent emite JSON válido sin exponer el token crudo de sesión", () => {
		const lines: string[] = [];
		const rawSession = "secret-session-token-1234567890abcdef";
		logStructuredEvent(
			{
				event: "HOLD_CREATED",
				showtimeId: "sh-001",
				seatCodes: ["F7", "F8"],
				httpStatus: 201,
				sessionId: rawSession,
			},
			(line) => lines.push(line),
			1_700_000_000_000,
		);

		expect(lines).toHaveLength(1);
		const parsed = JSON.parse(lines[0] ?? "{}") as Record<string, unknown>;
		expect(parsed.timestamp).toBe("2023-11-14T22:13:20.000Z");
		expect(parsed.event).toBe("HOLD_CREATED");
		expect(parsed.sessionHash).toBe(hashSessionId(rawSession));
		expect(lines[0]).not.toContain(rawSession);
	});
});

function walkSourceFiles(dir: string): string[] {
	const results: string[] = [];
	if (!existsSync(dir)) return results;
	for (const entry of readdirSync(dir)) {
		const full = join(dir, entry);
		const st = statSync(full);
		if (st.isDirectory()) {
			results.push(...walkSourceFiles(full));
		} else if (/\.(ts|tsx)$/.test(entry)) {
			results.push(full);
		}
	}
	return results;
}

describe("Fronteras arquitectónicas FSD/DDD y alcance (RC-033, RES-007)", () => {
	it("TC-NFR-026: cero imports de src/db/* desde componentes cliente y cero imports cruzados entre features", () => {
		const srcDir = join(rootDir, "src");
		const files = walkSourceFiles(srcDir);
		const importRegex = /(?:from|import)\s+["']([^"']+)["']/g;
		const violations: string[] = [];

		for (const filePath of files) {
			const content = readFileSync(filePath, "utf8");
			const relPath = relative(rootDir, filePath).replaceAll("\\", "/");
			const isClientComponent = /^\s*["']use client["'];?/m.test(content);
			const featureMatch = /^src\/features\/([^/]+)\//.exec(relPath);
			const currentFeature = featureMatch?.[1];

			for (const match of content.matchAll(importRegex)) {
				const specifier = match[1] ?? "";
				if (isClientComponent && (specifier.startsWith("@/db/") || specifier.includes("/db/"))) {
					violations.push(`${relPath} (use client) importa persistencia: ${specifier}`);
				}

				if (currentFeature) {
					const crossFeature = /^@\/features\/([^/]+)/.exec(specifier);
					if (crossFeature?.[1] && crossFeature[1] !== currentFeature) {
						violations.push(
							`${relPath} (feature ${currentFeature}) importa directamente a feature ${crossFeature[1]}: ${specifier}`,
						);
					}
				}
			}
		}

		expect(violations).toEqual([]);
	});

	it("TC-RES-003 (rutas): no existen rutas administrativas (/admin) ni archivos .js/.jsx de negocio", () => {
		const appDir = join(rootDir, "src/app");
		expect(existsSync(join(appDir, "admin"))).toBe(false);

		const allSrc = readdirSync(join(rootDir, "src"), { recursive: true }) as string[];
		const jsFiles = allSrc.filter((f) => /\.(js|jsx)$/.test(f));
		expect(jsFiles).toEqual([]);
	});
});
