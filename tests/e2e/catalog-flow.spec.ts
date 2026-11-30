import { expect, test } from "@playwright/test";

test.describe("Flujo E2E — Cartelera, filtros y funciones (TC-CAT-017..020, 024)", () => {
	test("TC-CAT-017: monta <= 12 tarjetas y al aplicar filtro IMAX reinicia a página 1", async ({
		page,
	}) => {
		await page.goto("/");
		const cards = page.getByTestId("movie-card");
		await expect(cards.first()).toBeVisible();
		const initialCount = await cards.count();
		expect(initialCount).toBeGreaterThan(0);
		expect(initialCount).toBeLessThanOrEqual(12);

		const nextBtn = page.getByRole("button", { name: /Siguiente/i });
		if (await nextBtn.isVisible()) {
			await nextBtn.click();
			await expect(page).toHaveURL(/page=2/);
		}

		await page.getByLabel("Formato").selectOption("IMAX");
		await expect(page).toHaveURL(/format=IMAX/);
		await expect(page).not.toHaveURL(/page=2/);
		await expect(cards.first()).toBeVisible();
	});

	test("TC-CAT-018: muestra estado vacío con botón Limpiar filtros y restaura cartelera", async ({
		page,
	}) => {
		await page.goto("/");
		await page.getByLabel("Buscar película").fill("titulo-inexistente-999");
		await page.getByRole("button", { name: /^Buscar$/i }).click();

		await expect(page.getByTestId("catalog-empty-state")).toBeVisible();
		await page.getByRole("button", { name: /Limpiar filtros/i }).click();

		await expect(page.getByTestId("movie-card").first()).toBeVisible();
	});

	test("TC-CAT-019: detalle de película muestra precios USD, bloquea función agotada y abre sala disponible", async ({
		page,
	}) => {
		await page.goto("/movies/mov-001");
		await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
		await expect(page.getByText(/\$\d+\.\d{2}/).first()).toBeVisible();

		// Función agotada permanece deshabilitada
		const soldOutCard = page.getByTestId("showtime-card-sh-soldout");
		await expect(soldOutCard).toBeVisible();
		await expect(soldOutCard.getByRole("button", { name: /Función agotada/i })).toBeDisabled();

		// Función disponible abre mapa de sala
		const openCard = page.getByTestId("showtime-card-sh-001");
		await openCard.getByRole("link", { name: /Elegir asientos/i }).click();
		await expect(page).toHaveURL(/\/showtimes\/sh-001/);
		await expect(page.getByTestId("seat-F7")).toBeVisible();
	});

	test("TC-CAT-020 y TC-CAT-024: recupera 404 con retorno a cartelera y renderiza marcador alternativo sin póster", async ({
		page,
	}) => {
		await page.goto("/movies/no-existe");
		await expect(page.getByTestId("error-recovery-alert")).toBeVisible();
		await expect(page.getByRole("link", { name: /Volver a la cartelera/i })).toHaveAttribute(
			"href",
			"/",
		);

		await page.goto("/showtimes/no-existe");
		await expect(page.getByTestId("error-recovery-alert")).toBeVisible();
		await expect(page.getByRole("link", { name: /Volver a la cartelera/i })).toHaveAttribute(
			"href",
			"/",
		);

		// mov-005 no tiene posterUrl -> debe renderizar marcador alternativo accesible con el título
		await page.goto("/movies/mov-005");
		await expect(page.getByRole("img", { name: /Sinfonía del Pacífico/i })).toBeVisible();
	});
});
