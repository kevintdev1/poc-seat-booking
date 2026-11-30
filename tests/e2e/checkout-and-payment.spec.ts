import { expect, test } from "@playwright/test";

test.describe("Flujo E2E — Checkout, Pago Simulado, Doble Clic y Red (TC-BOOK-017..020, 023, 024)", () => {
	test("TC-BOOK-017, TC-BOOK-019 y TC-BOOK-020: modificar asientos, rechazo DECLINE recuperable y confirmación DIGITAL APPROVE persistente", async ({
		page,
	}) => {
		await page.goto("/showtimes/sh-001");
		await page.getByTestId("seat-F7").click();
		await expect(page.getByTestId("seat-F7")).toHaveAttribute("data-seat-state", "SELECCIONADO");

		await page.getByRole("link", { name: /Continuar al resumen y pago/i }).click();
		await expect(page).toHaveURL(/\/checkout\/hold-/);
		const checkoutUrl = page.url();

		// Elegir DIGITAL y verificar que no hay inputs de tarjeta real (RF-023)
		await page.getByLabel(/Pago digital simulado/i).check();
		await expect(page.locator('input[autocomplete*="cc-"]')).toHaveCount(0);

		// TC-BOOK-020: volver a sala, añadir F8 y regresar conservando holdId y DIGITAL
		await page
			.getByRole("link", { name: /Modificar asientos/i })
			.first()
			.click();
		await expect(page).toHaveURL(/\/showtimes\/sh-001/);
		await page.getByTestId("seat-F8").click();
		await expect(page.getByTestId("seat-F8")).toHaveAttribute("data-seat-state", "SELECCIONADO");
		await page.getByRole("link", { name: /Continuar al resumen y pago/i }).click();
		await expect(page).toHaveURL(checkoutUrl);
		await expect(page.getByLabel(/Pago digital simulado/i)).toBeChecked();

		// TC-BOOK-019: simular DECLINE -> alerta con Reintentar pago y Cambiar modalidad sin perder asientos
		await page.getByLabel(/Escenario de simulación digital/i).selectOption("DECLINE");
		await page.getByTestId("confirm-purchase-btn").click();
		await expect(page.getByTestId("error-recovery-alert")).toBeVisible();
		await expect(page.getByRole("button", { name: /Reintentar pago/i })).toBeVisible();
		await expect(page.getByRole("button", { name: /Cambiar modalidad/i })).toBeVisible();

		// Reintentar con APPROVE -> comprobante confirmado persistente tras reload
		await page.getByLabel(/Escenario de simulación digital/i).selectOption("APPROVE");
		await page.getByTestId("confirm-purchase-btn").click();
		await expect(page).toHaveURL(/\/bookings\/hold-/);

		const codeText = await page.getByTestId("confirmation-code").textContent();
		expect(codeText?.trim()).toMatch(/^CS-[A-Z2-9]{8}$/);
		await expect(page.getByTestId("confirmed-at-utc")).toBeVisible();
		await expect(page.getByTestId("receipt-total")).toContainText(/\$\d+\.\d{2}/);

		// Recargar mantiene el mismo comprobante inmutable (RF-040)
		await page.reload();
		await expect(page.getByTestId("confirmation-code")).toHaveText(codeText?.trim() ?? "");
	});

	test("TC-BOOK-018: confirmación EN_CAJA emite comprobante CONFIRMADA_EN_CAJA y ocupa el asiento para otra sesión", async ({
		browser,
	}) => {
		const ctxA = await browser.newContext();
		const ctxB = await browser.newContext();
		const pageA = await ctxA.newPage();
		const pageB = await ctxB.newPage();

		try {
			await pageA.goto("/showtimes/sh-001");
			await pageA.getByTestId("seat-G5").click();
			await expect(pageA.getByTestId("seat-G5")).toHaveAttribute("data-seat-state", "SELECCIONADO");
			await pageA.getByRole("link", { name: /Continuar al resumen y pago/i }).click();

			await pageA.getByLabel(/Pago en caja/i).check();
			await pageA.getByTestId("confirm-purchase-btn").click();
			await expect(pageA).toHaveURL(/\/bookings\/hold-/);
			await expect(pageA.getByText("CONFIRMADA_EN_CAJA")).toBeVisible();

			await pageB.goto("/showtimes/sh-001");
			await expect(pageB.getByTestId("seat-G5")).toHaveAttribute("data-seat-state", "OCUPADO");
			await expect(pageB.getByTestId("seat-G5")).toBeDisabled();
		} finally {
			await ctxA.close();
			await ctxB.close();
		}
	});

	test("TC-BOOK-024 (RF-059): fallo de red al confirmar permite reintento con la misma Idempotency-Key", async ({
		page,
	}) => {
		await page.goto("/showtimes/sh-001");
		await page.getByTestId("seat-G6").click();
		await expect(page.getByTestId("seat-G6")).toHaveAttribute("data-seat-state", "SELECCIONADO");
		await page.getByRole("link", { name: /Continuar al resumen y pago/i }).click();

		await page.getByLabel(/Pago digital simulado/i).check();

		const capturedKeys: string[] = [];
		let failedOnce = false;
		await page.route("**/api/holds/*/confirm", async (route) => {
			const key = route.request().headers()["idempotency-key"] ?? "";
			capturedKeys.push(key);
			if (!failedOnce) {
				failedOnce = true;
				await route.abort("failed");
				return;
			}
			await route.continue();
		});

		await page.getByTestId("confirm-purchase-btn").click();
		await expect(page.getByTestId("error-recovery-alert")).toBeVisible();
		await page.getByRole("button", { name: /^Reintentar$/i }).click();
		await expect(page).toHaveURL(/\/bookings\/hold-/);

		expect(capturedKeys).toHaveLength(2);
		expect(capturedKeys[0]).toBeTruthy();
		expect(capturedKeys[0]).toBe(capturedKeys[1]);
	});
});
