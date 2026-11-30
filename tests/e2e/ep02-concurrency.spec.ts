import { expect, test } from "@playwright/test";

test.describe("Flujo E2E — Sala, Concurrencia EP-02, Deselección y Red (TC-SEAT-016..020, 023, 024)", () => {
	test("TC-SEAT-016, TC-SEAT-017 y TC-SEAT-023: selecciona, conserva tras recarga y libera al deseleccionar último asiento", async ({
		page,
	}) => {
		await page.goto("/showtimes/sh-001");
		await expect(page.getByText("PANTALLA")).toBeVisible();
		await expect(page.getByTestId("seat-A1")).toBeDisabled(); // OCUPADO en seed

		const seatD4 = page.getByTestId("seat-D4");
		await expect(seatD4).toBeEnabled();
		await seatD4.click();
		await expect(seatD4).toHaveAttribute("data-seat-state", "SELECCIONADO");
		await expect(page.getByTestId("hold-countdown")).toBeVisible();

		// Recargar conserva el hold activo
		await page.reload();
		await expect(page.getByTestId("seat-D4")).toHaveAttribute("data-seat-state", "SELECCIONADO");
		await expect(page.getByTestId("hold-countdown")).toBeVisible();

		// TC-SEAT-023: deseleccionar el último asiento cancela la retención y oculta temporizador
		await page.getByTestId("seat-D4").click();
		await expect(page.getByTestId("seat-D4")).toHaveAttribute("data-seat-state", "DISPONIBLE");
		await expect(page.getByTestId("hold-countdown")).toHaveCount(0);
	});

	test("TC-SEAT-018 y TC-SEAT-020 (EP-02): dos contextos independientes compiten sobre el mismo asiento con 0 dobles reservas", async ({
		browser,
	}) => {
		const contextA = await browser.newContext();
		const contextB = await browser.newContext();
		const pageA = await contextA.newPage();
		const pageB = await contextB.newPage();

		try {
			await Promise.all([pageA.goto("/showtimes/sh-001"), pageB.goto("/showtimes/sh-001")]);
			await expect(pageA.getByTestId("seat-E5")).toHaveAttribute("data-seat-state", "DISPONIBLE");
			await expect(pageB.getByTestId("seat-E5")).toHaveAttribute("data-seat-state", "DISPONIBLE");

			// A selecciona E5 y B intenta seleccionarlo antes de que termine el polling
			await pageA.getByTestId("seat-E5").click();
			await expect(pageA.getByTestId("seat-E5")).toHaveAttribute("data-seat-state", "SELECCIONADO");

			// Si B todavía lo ve habilitado, al intentar clicarlo recibe conflicto 409 y refresca <= 1s
			const seatE5B = pageB.getByTestId("seat-E5");
			if (await seatE5B.isEnabled()) {
				await seatE5B.click();
				await expect(pageB.getByTestId("error-recovery-alert")).toBeVisible({ timeout: 3000 });
			}
			await expect(seatE5B).toHaveAttribute("data-seat-state", "BLOQUEADO_TEMPORAL", {
				timeout: 6500,
			});
			await expect(seatE5B).toBeDisabled();

			// A cancela para dejar sala limpia
			await pageA.getByRole("button", { name: /Cancelar retención/i }).click();
			await expect(pageA.getByTestId("seat-E5")).toHaveAttribute("data-seat-state", "DISPONIBLE");
		} finally {
			await contextA.close();
			await contextB.close();
		}
	});

	test("TC-SEAT-024 (RC-028): interrupción temporal de red durante polling produce 0 pageerror y se recupera", async ({
		page,
	}) => {
		const pageErrors: Error[] = [];
		page.on("pageerror", (error) => pageErrors.push(error));

		await page.goto("/showtimes/sh-001");
		await expect(page.getByTestId("seat-F7")).toBeVisible();

		let abortedOnce = false;
		await page.route("**/api/showtimes/sh-001", async (route) => {
			if (!abortedOnce) {
				abortedOnce = true;
				await route.abort("failed");
				return;
			}
			await route.continue();
		});

		// Disparar foco para forzar ciclo de refresco que aborta una vez y luego se recupera
		await page.evaluate(() => window.dispatchEvent(new Event("focus")));
		await page.waitForTimeout(300);
		await page.evaluate(() => window.dispatchEvent(new Event("focus")));
		await expect(page.getByTestId("seat-F7")).toBeVisible();
		expect(pageErrors).toEqual([]);
	});
});
