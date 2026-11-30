import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { GET as getHealth } from "@/app/api/health/route";
import { POST as confirmHold } from "@/app/api/holds/[holdId]/confirm/route";
import { PATCH as selectPaymentMethod } from "@/app/api/holds/[holdId]/payment-method/route";
import { DELETE as deleteHold } from "@/app/api/holds/[holdId]/route";
import { PUT as updateHoldSeats } from "@/app/api/holds/[holdId]/seats/route";
import { POST as createHold } from "@/app/api/holds/route";
import { GET as getMovies } from "@/app/api/movies/route";
import { ensureDatabaseSchema } from "@/db/schema";
import { seedDatabase } from "@/db/seed";
import { openDatabase } from "@/db/sqlite";
import { getServerConfig } from "@/shared/config/env";

const tempDirs: string[] = [];
const prevDbPath = process.env.CINEMASEAT_DATABASE_PATH;

function setupSeededDb() {
	const dir = mkdtempSync(join(tmpdir(), "cinemaseat-sec-"));
	tempDirs.push(dir);
	const dbPath = join(dir, "sec.sqlite");
	process.env.CINEMASEAT_DATABASE_PATH = dbPath;

	const db = openDatabase(getServerConfig({ CINEMASEAT_DATABASE_PATH: dbPath }));
	ensureDatabaseSchema(db);
	seedDatabase(db, { movieCount: 10 });
	db.close();
	return dbPath;
}

afterEach(() => {
	if (prevDbPath === undefined) {
		delete process.env.CINEMASEAT_DATABASE_PATH;
	} else {
		process.env.CINEMASEAT_DATABASE_PATH = prevDbPath;
	}
	while (tempDirs.length > 0) {
		const dir = tempDirs.pop();
		if (dir) rmSync(dir, { recursive: true, force: true });
	}
});

describe("Slice 4 — Endurecimiento HTTP, CSRF/Origin y Saneamiento (TC-NFR-015, 025)", () => {
	it("TC-NFR-025: todas las respuestas incluyen cabeceras de seguridad y rechazan Origin ajeno con 403", async () => {
		setupSeededDb();

		const health = await getHealth();
		expect(health.headers.get("x-content-type-options")).toBe("nosniff");
		expect(health.headers.get("x-frame-options")).toBe("DENY");
		expect(health.headers.get("referrer-policy")).toBe("strict-origin-when-cross-origin");

		const movies = await getMovies(new Request("http://127.0.0.1:3000/api/movies"));
		expect(movies.headers.get("x-content-type-options")).toBe("nosniff");
		expect(movies.headers.get("x-frame-options")).toBe("DENY");
		expect(movies.headers.get("referrer-policy")).toBe("strict-origin-when-cross-origin");

		const evilHeaders = {
			host: "127.0.0.1:3000",
			origin: "https://evil.example",
			"content-type": "application/json",
		};

		const mutableChecks = [
			await createHold(
				new Request("http://127.0.0.1:3000/api/holds", {
					method: "POST",
					headers: evilHeaders,
					body: JSON.stringify({ showtimeId: "sh-001", seatCodes: ["F7"] }),
				}),
			),
			await updateHoldSeats(
				new Request("http://127.0.0.1:3000/api/holds/hold-1/seats", {
					method: "PUT",
					headers: evilHeaders,
					body: JSON.stringify({ seatCodes: ["F7"] }),
				}),
				{ params: Promise.resolve({ holdId: "hold-1" }) },
			),
			await selectPaymentMethod(
				new Request("http://127.0.0.1:3000/api/holds/hold-1/payment-method", {
					method: "PATCH",
					headers: evilHeaders,
					body: JSON.stringify({ paymentMethod: "DIGITAL" }),
				}),
				{ params: Promise.resolve({ holdId: "hold-1" }) },
			),
			await confirmHold(
				new Request("http://127.0.0.1:3000/api/holds/hold-1/confirm", {
					method: "POST",
					headers: { ...evilHeaders, "idempotency-key": "k-evil" },
					body: JSON.stringify({ simulatedOutcome: "APPROVE" }),
				}),
				{ params: Promise.resolve({ holdId: "hold-1" }) },
			),
			await deleteHold(
				new Request("http://127.0.0.1:3000/api/holds/hold-1", {
					method: "DELETE",
					headers: evilHeaders,
				}),
				{ params: Promise.resolve({ holdId: "hold-1" }) },
			),
		];

		for (const res of mutableChecks) {
			expect(res.status).toBe(403);
			expect(res.headers.get("cache-control")).toBe("no-store");
			const json = (await res.json()) as { error: { code: string } };
			expect(json.error.code).toBe("CROSS_ORIGIN_FORBIDDEN");
		}
	});

	it("TC-NFR-015: JSON malformado y tipos manipulados responden 400 sin fugas internas", async () => {
		setupSeededDb();

		const malformed = await createHold(
			new Request("http://127.0.0.1:3000/api/holds", {
				method: "POST",
				headers: { "content-type": "application/json" },
				body: "{not-valid-json",
			}),
		);
		expect(malformed.status).toBe(400);
		const text = await malformed.text();
		expect(JSON.parse(text)).toMatchObject({ error: { code: "INVALID_REQUEST_BODY" } });
		expect(text).not.toMatch(/SyntaxError|at |\/Users/i);
	});
});
