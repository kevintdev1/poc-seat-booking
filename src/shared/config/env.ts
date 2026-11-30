import { resolve, sep } from "node:path";
import { z } from "zod";

const booleanFromEnv = z
	.enum(["true", "false"])
	.default("false")
	.transform((value) => value === "true");

const serverConfigSchema = z
	.object({
		CINEMASEAT_DATABASE_PATH: z.string().trim().min(1).default(".data/cinemaseat.sqlite"),
		CINEMASEAT_HOLD_TTL_SECONDS: z.coerce.number().int().positive().default(300),
		CINEMASEAT_HOLD_MODIFY_EXTENDS_TTL: booleanFromEnv,
		CINEMASEAT_MAX_SEATS_PER_RESERVATION: z.coerce.number().int().min(1).max(50).default(8),
		CINEMASEAT_DEFAULT_PAGE_SIZE: z.coerce.number().int().min(1).max(100).default(12),
		CINEMASEAT_MAX_PAGE_SIZE: z.coerce.number().int().min(1).max(100).default(24),
		CINEMASEAT_AVAILABILITY_SYNC_INTERVAL_MS: z.coerce.number().int().min(500).default(5000),
		CINEMASEAT_SQLITE_BUSY_TIMEOUT_MS: z.coerce.number().int().min(100).default(5000),
		CINEMASEAT_CURRENCY: z.literal("USD").default("USD"),
		CINEMASEAT_TIMEZONE: z.string().trim().min(1).default("America/Guayaquil"),
		OMDB_API_KEY: z
			.string()
			.trim()
			.optional()
			.transform((value) => (value && value.length > 0 ? value : undefined)),
	})
	.refine((cfg) => cfg.CINEMASEAT_DEFAULT_PAGE_SIZE <= cfg.CINEMASEAT_MAX_PAGE_SIZE, {
		message: "CINEMASEAT_DEFAULT_PAGE_SIZE no puede superar CINEMASEAT_MAX_PAGE_SIZE.",
		path: ["CINEMASEAT_DEFAULT_PAGE_SIZE"],
	});

export interface ServerConfig {
	databasePath: string;
	holdTtlSeconds: number;
	holdModifyExtendsTtl: boolean;
	maxSeatsPerReservation: number;
	defaultPageSize: number;
	maxPageSize: number;
	availabilitySyncIntervalMs: number;
	sqliteBusyTimeoutMs: number;
	currency: "USD";
	timeZone: string;
	omdbApiKey?: string;
}

function assertOutsidePublicDir(resolvedPath: string, cwd: string): void {
	const publicDir = resolve(cwd, "public");
	if (resolvedPath === publicDir || resolvedPath.startsWith(`${publicDir}${sep}`)) {
		throw new Error("CINEMASEAT_DATABASE_PATH no puede residir dentro de public/.");
	}
}

export function getServerConfig(
	env: Record<string, string | undefined> = process.env,
	cwd: string = process.cwd(),
): ServerConfig {
	const parsed = serverConfigSchema.parse({
		CINEMASEAT_DATABASE_PATH: env.CINEMASEAT_DATABASE_PATH,
		CINEMASEAT_HOLD_TTL_SECONDS: env.CINEMASEAT_HOLD_TTL_SECONDS,
		CINEMASEAT_HOLD_MODIFY_EXTENDS_TTL: env.CINEMASEAT_HOLD_MODIFY_EXTENDS_TTL,
		CINEMASEAT_MAX_SEATS_PER_RESERVATION: env.CINEMASEAT_MAX_SEATS_PER_RESERVATION,
		CINEMASEAT_DEFAULT_PAGE_SIZE: env.CINEMASEAT_DEFAULT_PAGE_SIZE,
		CINEMASEAT_MAX_PAGE_SIZE: env.CINEMASEAT_MAX_PAGE_SIZE,
		CINEMASEAT_AVAILABILITY_SYNC_INTERVAL_MS: env.CINEMASEAT_AVAILABILITY_SYNC_INTERVAL_MS,
		CINEMASEAT_SQLITE_BUSY_TIMEOUT_MS: env.CINEMASEAT_SQLITE_BUSY_TIMEOUT_MS,
		CINEMASEAT_CURRENCY: env.CINEMASEAT_CURRENCY,
		CINEMASEAT_TIMEZONE: env.CINEMASEAT_TIMEZONE,
		OMDB_API_KEY: env.OMDB_API_KEY,
	});

	const isMemory = parsed.CINEMASEAT_DATABASE_PATH === ":memory:";
	const databasePath = isMemory
		? ":memory:"
		: resolve(/* turbopackIgnore: true */ cwd, parsed.CINEMASEAT_DATABASE_PATH);

	if (!isMemory) {
		assertOutsidePublicDir(databasePath, cwd);
	}

	return {
		databasePath,
		holdTtlSeconds: parsed.CINEMASEAT_HOLD_TTL_SECONDS,
		holdModifyExtendsTtl: parsed.CINEMASEAT_HOLD_MODIFY_EXTENDS_TTL,
		maxSeatsPerReservation: parsed.CINEMASEAT_MAX_SEATS_PER_RESERVATION,
		defaultPageSize: parsed.CINEMASEAT_DEFAULT_PAGE_SIZE,
		maxPageSize: parsed.CINEMASEAT_MAX_PAGE_SIZE,
		availabilitySyncIntervalMs: parsed.CINEMASEAT_AVAILABILITY_SYNC_INTERVAL_MS,
		sqliteBusyTimeoutMs: parsed.CINEMASEAT_SQLITE_BUSY_TIMEOUT_MS,
		currency: parsed.CINEMASEAT_CURRENCY,
		timeZone: parsed.CINEMASEAT_TIMEZONE,
		...(parsed.OMDB_API_KEY ? { omdbApiKey: parsed.OMDB_API_KEY } : {}),
	};
}
