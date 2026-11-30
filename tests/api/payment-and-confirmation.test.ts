import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { GET as getBooking } from "@/app/api/bookings/[bookingId]/route";
import { POST as confirmHold } from "@/app/api/holds/[holdId]/confirm/route";
import { PATCH as selectPaymentMethod } from "@/app/api/holds/[holdId]/payment-method/route";
import { DELETE as deleteHold, GET as getHold } from "@/app/api/holds/[holdId]/route";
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
	const dir = mkdtempSync(join(tmpdir(), "cinemaseat-api-pay-"));
	tempDirs.push(dir);
	const dbPath = join(dir, "pay.sqlite");
	process.env.CINEMASEAT_DATABASE_PATH = dbPath;

	const db = openDatabase(getServerConfig({ CINEMASEAT_DATABASE_PATH: dbPath }));
	ensureDatabaseSchema(db);
	seedDatabase(db, { movieCount: 10 });
	db.close();
	return { dir, dbPath };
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

describe("Slice 4 — Contratos HTTP de pago simulado, confirmación e inmutabilidad (TC-BOOK-010..016, 022)", () => {
	it("TC-BOOK-010: rechaza campos no permitidos de precio (totalCents/unitPriceCents) enviados por el cliente", async () => {
		setupSeededDb();

		const res = await createHold(
			new Request("http://127.0.0.1:3000/api/holds", {
				method: "POST",
				headers: { "content-type": "application/json" },
				body: JSON.stringify({
					showtimeId: "sh-001",
					seatCodes: ["F7"],
					totalCents: 1,
					unitPriceCents: 0,
				}),
			}),
		);
		expect(res.status).toBe(400);
		expect(((await res.json()) as { error: { code: string } }).error.code).toBe(
			"INVALID_REQUEST_BODY",
		);
	});

	it("TC-BOOK-011..014 y TC-BOOK-022: valida modalidad, Idempotency-Key, compatibilidad y hold 404", async () => {
		setupSeededDb();

		const hold404 = await getHold(new Request("http://127.0.0.1:3000/api/holds/hold-404"), {
			params: Promise.resolve({ holdId: "hold-404" }),
		});
		expect(hold404.status).toBe(404);
		expect(((await hold404.json()) as { error: { code: string } }).error.code).toBe(
			"HOLD_NOT_FOUND",
		);

		const createdRes = await createHold(
			new Request("http://127.0.0.1:3000/api/holds", {
				method: "POST",
				headers: { "content-type": "application/json" },
				body: JSON.stringify({ showtimeId: "sh-001", seatCodes: ["F7"] }),
			}),
		);
		const cookie = extractCookiePair(createdRes.headers.get("set-cookie"));
		const { hold } = (await createdRes.json()) as { hold: { holdId: string } };

		// TC-BOOK-011: confirmar sin modalidad -> 400 PAYMENT_METHOD_REQUIRED
		const noMethodRes = await confirmHold(
			new Request(`http://127.0.0.1:3000/api/holds/${hold.holdId}/confirm`, {
				method: "POST",
				headers: {
					"content-type": "application/json",
					cookie,
					"idempotency-key": "k-1",
				},
				body: JSON.stringify({ simulatedOutcome: "APPROVE" }),
			}),
			{ params: Promise.resolve({ holdId: hold.holdId }) },
		);
		expect(noMethodRes.status).toBe(400);
		expect(((await noMethodRes.json()) as { error: { code: string } }).error.code).toBe(
			"PAYMENT_METHOD_REQUIRED",
		);

		// TC-BOOK-012: modalidad CRYPTO o vacía -> 400 INVALID_PAYMENT_METHOD
		for (const payload of [{ paymentMethod: "CRYPTO" }, {}]) {
			const badMethod = await selectPaymentMethod(
				new Request(`http://127.0.0.1:3000/api/holds/${hold.holdId}/payment-method`, {
					method: "PATCH",
					headers: { "content-type": "application/json", cookie },
					body: JSON.stringify(payload),
				}),
				{ params: Promise.resolve({ holdId: hold.holdId }) },
			);
			expect(badMethod.status).toBe(400);
			expect(((await badMethod.json()) as { error: { code: string } }).error.code).toBe(
				"INVALID_PAYMENT_METHOD",
			);
		}

		// Seleccionar EN_CAJA
		const setBoxOffice = await selectPaymentMethod(
			new Request(`http://127.0.0.1:3000/api/holds/${hold.holdId}/payment-method`, {
				method: "PATCH",
				headers: { "content-type": "application/json", cookie },
				body: JSON.stringify({ paymentMethod: "EN_CAJA" }),
			}),
			{ params: Promise.resolve({ holdId: hold.holdId }) },
		);
		expect(setBoxOffice.status).toBe(200);

		// TC-BOOK-013: confirmar sin Idempotency-Key -> 400 IDEMPOTENCY_KEY_REQUIRED
		const noKey = await confirmHold(
			new Request(`http://127.0.0.1:3000/api/holds/${hold.holdId}/confirm`, {
				method: "POST",
				headers: { "content-type": "application/json", cookie },
				body: JSON.stringify({ simulatedOutcome: "ISSUE_BOX_OFFICE" }),
			}),
			{ params: Promise.resolve({ holdId: hold.holdId }) },
		);
		expect(noKey.status).toBe(400);
		expect(((await noKey.json()) as { error: { code: string } }).error.code).toBe(
			"IDEMPOTENCY_KEY_REQUIRED",
		);

		// TC-BOOK-014: EN_CAJA con DECLINE -> 400 INVALID_PAYMENT_METHOD
		const mismatch = await confirmHold(
			new Request(`http://127.0.0.1:3000/api/holds/${hold.holdId}/confirm`, {
				method: "POST",
				headers: {
					"content-type": "application/json",
					cookie,
					"idempotency-key": "k-mismatch",
				},
				body: JSON.stringify({ simulatedOutcome: "DECLINE" }),
			}),
			{ params: Promise.resolve({ holdId: hold.holdId }) },
		);
		expect(mismatch.status).toBe(400);
		expect(((await mismatch.json()) as { error: { code: string } }).error.code).toBe(
			"INVALID_PAYMENT_METHOD",
		);
	});

	it("TC-BOOK-015: comprobante confirmado es inmutable, privado por sesión y 404 si no existe", async () => {
		setupSeededDb();

		const createdRes = await createHold(
			new Request("http://127.0.0.1:3000/api/holds", {
				method: "POST",
				headers: { "content-type": "application/json" },
				body: JSON.stringify({ showtimeId: "sh-001", seatCodes: ["F7"] }),
			}),
		);
		const cookieA = extractCookiePair(createdRes.headers.get("set-cookie"));
		const { hold } = (await createdRes.json()) as { hold: { holdId: string } };

		await selectPaymentMethod(
			new Request(`http://127.0.0.1:3000/api/holds/${hold.holdId}/payment-method`, {
				method: "PATCH",
				headers: { "content-type": "application/json", cookie: cookieA },
				body: JSON.stringify({ paymentMethod: "DIGITAL" }),
			}),
			{ params: Promise.resolve({ holdId: hold.holdId }) },
		);

		const confirmedRes = await confirmHold(
			new Request(`http://127.0.0.1:3000/api/holds/${hold.holdId}/confirm`, {
				method: "POST",
				headers: {
					"content-type": "application/json",
					cookie: cookieA,
					"idempotency-key": "k-confirm-ok",
				},
				body: JSON.stringify({ simulatedOutcome: "APPROVE" }),
			}),
			{ params: Promise.resolve({ holdId: hold.holdId }) },
		);
		expect(confirmedRes.status).toBe(200);
		const confirmedBody = (await confirmedRes.json()) as {
			booking: { bookingId: string; confirmationCode: string };
		};

		// 1) A consulta comprobante -> 200 inmutable
		const receiptRes = await getBooking(
			new Request(`http://127.0.0.1:3000/api/bookings/${confirmedBody.booking.bookingId}`, {
				headers: { cookie: cookieA },
			}),
			{ params: Promise.resolve({ bookingId: confirmedBody.booking.bookingId }) },
		);
		expect(receiptRes.status).toBe(200);
		expect(receiptRes.headers.get("cache-control")).toBe("no-store");
		expect(await receiptRes.json()).toEqual(confirmedBody);

		// 2) A intenta alterar reserva confirmada -> 409 BOOKING_ALREADY_CONFIRMED
		const putConfirmed = await updateHoldSeats(
			new Request(`http://127.0.0.1:3000/api/holds/${hold.holdId}/seats`, {
				method: "PUT",
				headers: { "content-type": "application/json", cookie: cookieA },
				body: JSON.stringify({ seatCodes: ["F8"] }),
			}),
			{ params: Promise.resolve({ holdId: hold.holdId }) },
		);
		expect(putConfirmed.status).toBe(409);
		expect(((await putConfirmed.json()) as { error: { code: string } }).error.code).toBe(
			"BOOKING_ALREADY_CONFIRMED",
		);

		const patchConfirmed = await selectPaymentMethod(
			new Request(`http://127.0.0.1:3000/api/holds/${hold.holdId}/payment-method`, {
				method: "PATCH",
				headers: { "content-type": "application/json", cookie: cookieA },
				body: JSON.stringify({ paymentMethod: "EN_CAJA" }),
			}),
			{ params: Promise.resolve({ holdId: hold.holdId }) },
		);
		expect(patchConfirmed.status).toBe(409);
		expect(((await patchConfirmed.json()) as { error: { code: string } }).error.code).toBe(
			"BOOKING_ALREADY_CONFIRMED",
		);

		const delConfirmed = await deleteHold(
			new Request(`http://127.0.0.1:3000/api/holds/${hold.holdId}`, {
				method: "DELETE",
				headers: { cookie: cookieA },
			}),
			{ params: Promise.resolve({ holdId: hold.holdId }) },
		);
		expect(delConfirmed.status).toBe(409);
		expect(((await delConfirmed.json()) as { error: { code: string } }).error.code).toBe(
			"BOOKING_ALREADY_CONFIRMED",
		);

		// 3) Sesión B consulta comprobante de A -> 403 HOLD_FORBIDDEN
		const forbiddenRes = await getBooking(
			new Request(`http://127.0.0.1:3000/api/bookings/${confirmedBody.booking.bookingId}`, {
				headers: { cookie: "cinemaseat_session=another_session_token_abcdefghijklmnopqrstuvwxyz" },
			}),
			{ params: Promise.resolve({ bookingId: confirmedBody.booking.bookingId }) },
		);
		expect(forbiddenRes.status).toBe(403);
		expect(((await forbiddenRes.json()) as { error: { code: string } }).error.code).toBe(
			"HOLD_FORBIDDEN",
		);

		// 4) Comprobante inexistente -> 404 BOOKING_NOT_FOUND
		const notFoundRes = await getBooking(
			new Request("http://127.0.0.1:3000/api/bookings/bk-404", {
				headers: { cookie: cookieA },
			}),
			{ params: Promise.resolve({ bookingId: "bk-404" }) },
		);
		expect(notFoundRes.status).toBe(404);
		expect(((await notFoundRes.json()) as { error: { code: string } }).error.code).toBe(
			"BOOKING_NOT_FOUND",
		);
	});

	it("TC-BOOK-016: BD inaccesible responde 503 DATABASE_UNAVAILABLE con no-store y sin trazas internas", async () => {
		const { dir } = setupSeededDb();
		// Apuntar la BD a un directorio provoca error de apertura en SQLite
		process.env.CINEMASEAT_DATABASE_PATH = dir;

		const res = await getMovies(new Request("http://127.0.0.1:3000/api/movies"));
		expect(res.status).toBe(503);
		expect(res.headers.get("cache-control")).toBe("no-store");
		const raw = await res.text();
		expect(JSON.parse(raw)).toMatchObject({
			error: { code: "DATABASE_UNAVAILABLE" },
		});
		expect(raw).not.toMatch(/SQLITE_|stack|\/tmp|\/var|\/Users/i);
	});
});
