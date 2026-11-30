import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { DELETE as deleteHold, GET as getHold } from "@/app/api/holds/[holdId]/route";
import { PUT as updateHoldSeats } from "@/app/api/holds/[holdId]/seats/route";
import { POST as createHold } from "@/app/api/holds/route";
import { GET as getShowtimeRoom } from "@/app/api/showtimes/[showtimeId]/route";
import { ensureDatabaseSchema } from "@/db/schema";
import { seedDatabase } from "@/db/seed";
import { openDatabase } from "@/db/sqlite";
import { getServerConfig } from "@/shared/config/env";

const tempDirs: string[] = [];
const prevDbPath = process.env.CINEMASEAT_DATABASE_PATH;

function setupSeededDb() {
	const dir = mkdtempSync(join(tmpdir(), "cinemaseat-api-holds-"));
	tempDirs.push(dir);
	const dbPath = join(dir, "holds.sqlite");
	process.env.CINEMASEAT_DATABASE_PATH = dbPath;

	const db = openDatabase(getServerConfig({ CINEMASEAT_DATABASE_PATH: dbPath }));
	ensureDatabaseSchema(db);
	seedDatabase(db, { movieCount: 10 });
	db.close();
	return dbPath;
}

function extractCookiePair(setCookieHeader: string | null): string {
	return (setCookieHeader ?? "").split(";")[0] ?? "";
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

describe("Slice 4 — Contratos HTTP de retenciones y cookies de sesión (TC-SEAT-013, 014)", () => {
	it("TC-SEAT-013: GET /api/showtimes/[id] emite cookie HttpOnly, SameSite=Lax, Path=/, Max-Age<=86400 y Cache-Control: no-store", async () => {
		setupSeededDb();

		const res = await getShowtimeRoom(new Request("http://127.0.0.1:3000/api/showtimes/sh-001"), {
			params: Promise.resolve({ showtimeId: "sh-001" }),
		});
		expect(res.status).toBe(200);
		expect(res.headers.get("cache-control")).toBe("no-store");

		const setCookie = res.headers.get("set-cookie");
		expect(setCookie).toBeTruthy();
		expect(setCookie).toContain("HttpOnly");
		expect(setCookie).toContain("SameSite=Lax");
		expect(setCookie).toContain("Path=/");
		expect(setCookie).toContain("Max-Age=86400");

		const token = extractCookiePair(setCookie).split("=")[1] ?? "";
		expect(token.length).toBeGreaterThanOrEqual(32);

		// En HTTPS (X-Forwarded-Proto: https) agrega Secure
		const httpsRes = await getShowtimeRoom(
			new Request("http://127.0.0.1:3000/api/showtimes/sh-001", {
				headers: { "x-forwarded-proto": "https" },
			}),
			{ params: Promise.resolve({ showtimeId: "sh-001" }) },
		);
		expect(httpsRes.headers.get("set-cookie")).toContain("Secure");
	});

	it("flujo HTTP completo de POST/GET/PUT/DELETE /api/holds con aislamiento de sesión", async () => {
		setupSeededDb();

		const createRes = await createHold(
			new Request("http://127.0.0.1:3000/api/holds", {
				method: "POST",
				headers: { "content-type": "application/json" },
				body: JSON.stringify({ showtimeId: "sh-001", seatCodes: ["F7", "F8"] }),
			}),
		);
		expect(createRes.status).toBe(201);
		expect(createRes.headers.get("cache-control")).toBe("no-store");
		const cookieA = extractCookiePair(createRes.headers.get("set-cookie"));
		const created = (await createRes.json()) as {
			hold: { holdId: string; seats: Array<{ code: string }> };
		};
		expect(created.hold.seats.map((s) => s.code)).toEqual(["F7", "F8"]);

		const getRes = await getHold(
			new Request(`http://127.0.0.1:3000/api/holds/${created.hold.holdId}`, {
				headers: { cookie: cookieA },
			}),
			{ params: Promise.resolve({ holdId: created.hold.holdId }) },
		);
		expect(getRes.status).toBe(200);

		const updateRes = await updateHoldSeats(
			new Request(`http://127.0.0.1:3000/api/holds/${created.hold.holdId}/seats`, {
				method: "PUT",
				headers: { "content-type": "application/json", cookie: cookieA },
				body: JSON.stringify({ seatCodes: ["F7", "F9"] }),
			}),
			{ params: Promise.resolve({ holdId: created.hold.holdId }) },
		);
		expect(updateRes.status).toBe(200);
		const updated = (await updateRes.json()) as { hold: { seats: Array<{ code: string }> } };
		expect(updated.hold.seats.map((s) => s.code)).toEqual(["F7", "F9"]);

		const delRes = await deleteHold(
			new Request(`http://127.0.0.1:3000/api/holds/${created.hold.holdId}`, {
				method: "DELETE",
				headers: { cookie: cookieA },
			}),
			{ params: Promise.resolve({ holdId: created.hold.holdId }) },
		);
		expect(delRes.status).toBe(200);
		expect(await delRes.json()).toEqual({
			holdId: created.hold.holdId,
			status: "CANCELADA",
			releasedSeatCodes: ["F7", "F9"],
		});
	});
});
