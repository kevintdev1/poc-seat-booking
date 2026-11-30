import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("Accesibilidad WCAG 2.1 AA, Responsive y Área Táctil (TC-NFR-010, 012, 023)", () => {
	test("TC-NFR-010, 012 y 023: las 5 vistas cumplen WCAG 2.1 AA, 0px overflow y targets >= 24x24px en 360x800", async ({
		page,
	}) => {
		const pageErrors: Error[] = [];
		page.on("pageerror", (error) => pageErrors.push(error));

		const auditCurrentPage = async (label: string) => {
			const scan = await new AxeBuilder({ page })
				.withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
				.analyze();
			const serious = scan.violations.filter(
				(v) => v.impact === "critical" || v.impact === "serious",
			);
			expect(serious, `Violaciones WCAG en ${label}`).toEqual([]);

			for (const viewport of [
				{ width: 360, height: 800 },
				{ width: 768, height: 1024 },
				{ width: 1280, height: 800 },
			]) {
				await page.setViewportSize(viewport);
				const overflow = await page.evaluate(
					() => document.documentElement.scrollWidth > window.innerWidth,
				);
				expect(
					overflow,
					`Overflow horizontal en ${label} @ ${viewport.width}x${viewport.height}`,
				).toBe(false);
			}
		};

		// 1. Cartelera
		await page.goto("/");
		await auditCurrentPage("/");

		// 2. Detalle película
		await page.goto("/movies/mov-001");
		await auditCurrentPage("/movies/mov-001");

		// 3. Sala + verificar tamaño táctil >= 24x24px en móvil 360x800 (RC-029)
		await page.goto("/showtimes/sh-001");
		await expect(page.getByTestId("seat-H1")).toBeVisible();
		await auditCurrentPage("/showtimes/sh-001");

		await page.setViewportSize({ width: 360, height: 800 });
		const seatBox = await page.getByTestId("seat-H1").boundingBox();
		expect(seatBox).not.toBeNull();
		expect(seatBox?.width ?? 0).toBeGreaterThanOrEqual(24);
		expect(seatBox?.height ?? 0).toBeGreaterThanOrEqual(24);

		// 4. Checkout
		await page.setViewportSize({ width: 1280, height: 800 });
		await page.getByTestId("seat-H1").click();
		await expect(page.getByTestId("seat-H1")).toHaveAttribute("data-seat-state", "SELECCIONADO");
		await page.getByRole("link", { name: /Continuar al resumen y pago/i }).click();
		await expect(page).toHaveURL(/\/checkout\/hold-/);
		await auditCurrentPage("/checkout/[holdId]");

		// 5. Comprobante
		await page.setViewportSize({ width: 1280, height: 800 });
		await page.getByLabel(/Pago digital simulado/i).check();
		await page.getByTestId("confirm-purchase-btn").click();
		await expect(page).toHaveURL(/\/bookings\/hold-/);
		await expect(page.getByTestId("confirmation-code")).toBeVisible();
		await auditCurrentPage("/bookings/[bookingId]");

		expect(pageErrors).toEqual([]);
	});
});
