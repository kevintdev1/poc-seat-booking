import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { fetchOmdbMovieByImdbId, redactApiKey, sanitizeOmdbPosterUrl } from "@/db/omdb-client";

const rootDir = resolve(import.meta.dirname, "../..");

function collectTrackedCodeFiles(dir: string): string[] {
	const results: string[] = [];
	if (!existsSync(dir)) return results;
	for (const entry of readdirSync(dir)) {
		const full = join(dir, entry);
		const st = statSync(full);
		if (st.isDirectory()) {
			results.push(...collectTrackedCodeFiles(full));
		} else if (/\.(ts|tsx|mjs|json)$/.test(entry)) {
			results.push(full);
		}
	}
	return results;
}

describe("Seguridad OMDb — Protección de secretos, HTTPS y saneamiento", () => {
	it("nunca expone claves OMDb ni variables NEXT_PUBLIC_OMDB en código fuente o .env.example", () => {
		const files = [
			...collectTrackedCodeFiles(join(rootDir, "src")),
			...collectTrackedCodeFiles(join(rootDir, "scripts")),
			join(rootDir, ".env.example"),
			join(rootDir, "next.config.ts"),
		];

		for (const filePath of files) {
			const content = readFileSync(filePath, "utf8");
			const rel = relative(rootDir, filePath);
			expect(content, `No debe existir NEXT_PUBLIC_OMDB en ${rel}`).not.toMatch(
				/NEXT_PUBLIC_OMDB/i,
			);
			expect(content, `No debe existir clave OMDb hardcodeada en ${rel}`).not.toMatch(
				/OMDB_API_KEY\s*=\s*[a-zA-Z0-9]{6,}/,
			);
			expect(content, `No debe existir apikey literal en URL en ${rel}`).not.toMatch(
				/omdbapi\.com\/[^\s"']*apikey=[a-zA-Z0-9]{6,}/i,
			);
		}

		const gitignore = readFileSync(join(rootDir, ".gitignore"), "utf8");
		expect(gitignore).toContain(".env.local");
	});

	it("usa exclusivamente HTTPS y redacta cualquier filtración del apiKey en errores", async () => {
		const fakeSecret = "super_secret_test_key_999";
		let capturedUrl = "";

		const failingFetch: typeof fetch = async (input) => {
			capturedUrl = String(input);
			throw new Error(`connect ETIMEDOUT ${capturedUrl}`);
		};

		await expect(
			fetchOmdbMovieByImdbId({
				apiKey: fakeSecret,
				imdbId: "tt3896198",
				fetchImpl: failingFetch,
			}),
		).rejects.toThrow(/\[REDACTED\]/);

		expect(capturedUrl.startsWith("https://www.omdbapi.com/")).toBe(true);

		try {
			await fetchOmdbMovieByImdbId({
				apiKey: fakeSecret,
				imdbId: "tt3896198",
				fetchImpl: failingFetch,
			});
		} catch (error) {
			const message = error instanceof Error ? error.message : String(error);
			expect(message).not.toContain(fakeSecret);
			expect(message).toContain("[REDACTED]");
		}

		expect(
			redactApiKey(`https://www.omdbapi.com/?i=tt3896198&apikey=${fakeSecret}`, fakeSecret),
		).not.toContain(fakeSecret);
	});

	it("valida respuestas OMDb con Zod y acepta únicamente pósteres HTTPS de hosts permitidos", async () => {
		expect(sanitizeOmdbPosterUrl("N/A")).toBeNull();
		expect(sanitizeOmdbPosterUrl("http://m.media-amazon.com/images/M/poster.jpg")).toBeNull();
		expect(sanitizeOmdbPosterUrl("javascript:alert(1)")).toBeNull();
		expect(sanitizeOmdbPosterUrl("https://evil.example/poster.jpg")).toBeNull();
		expect(sanitizeOmdbPosterUrl("https://m.media-amazon.com/images/M/poster.jpg")).toBe(
			"https://m.media-amazon.com/images/M/poster.jpg",
		);

		const okFetch: typeof fetch = async () =>
			new Response(
				JSON.stringify({
					Response: "True",
					Title: "Guardians of the Galaxy Vol. 2",
					Plot: "The Guardians struggle to keep together as a team.",
					Genre: "Action, Adventure, Comedy",
					Runtime: "136 min",
					Rated: "PG-13",
					Poster: "https://m.media-amazon.com/images/M/test.jpg",
				}),
				{ status: 200, headers: { "content-type": "application/json" } },
			);

		const movie = await fetchOmdbMovieByImdbId({
			apiKey: "test-key",
			imdbId: "tt3896198",
			fetchImpl: okFetch,
		});

		expect(movie).toEqual({
			title: "Guardians of the Galaxy Vol. 2",
			synopsis: "The Guardians struggle to keep together as a team.",
			genres: ["Action", "Adventure", "Comedy"],
			durationMinutes: 136,
			rating: "PG-13",
			formats: ["IMAX", "3D", "2D"],
			posterUrl: "https://m.media-amazon.com/images/M/test.jpg",
		});
	});
});
