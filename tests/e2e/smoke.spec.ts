import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("Smoke E2E (RES-009, RC-010, RC-012, RC-013)", () => {
	test("GET /api/health responde 200 ok sobre servidor HTTP real sin caché y con cabeceras de seguridad", async ({
		request,
	}) => {
		const response = await request.get("/api/health");
		expect(response.status()).toBe(200);
		expect(response.headers()["cache-control"]).toBe("no-store");
		expect(response.headers()["x-content-type-options"]).toBe("nosniff");
		expect(response.headers()["x-frame-options"]).toBe("DENY");
		expect(await response.json()).toEqual({ status: "ok", database: "sqlite" });
	});

	test("la cartelera carga sin errores, cumple WCAG 2.1 AA y no tiene desbordamiento horizontal", async ({
		page,
	}) => {
		const pageErrors: Error[] = [];
		page.on("pageerror", (error) => pageErrors.push(error));

		await page.setViewportSize({ width: 1280, height: 800 });
		await page.goto("/");
		await expect(page.getByRole("heading", { name: /Cartelera en salas/i })).toBeVisible();

		const accessibilityScan = await new AxeBuilder({ page })
			.withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
			.analyze();
		const blockingViolations = accessibilityScan.violations.filter(
			(v) => v.impact === "critical" || v.impact === "serious",
		);
		expect(blockingViolations).toEqual([]);

		for (const viewport of [
			{ width: 360, height: 800 },
			{ width: 390, height: 844 },
			{ width: 768, height: 1024 },
			{ width: 1280, height: 800 },
			{ width: 1440, height: 900 },
		]) {
			await page.setViewportSize(viewport);
			const hasHorizontalOverflow = await page.evaluate(
				() => document.documentElement.scrollWidth > window.innerWidth,
			);
			expect(hasHorizontalOverflow, `Overflow en ${viewport.width}x${viewport.height}`).toBe(false);
		}

		expect(pageErrors).toEqual([]);
	});
});
