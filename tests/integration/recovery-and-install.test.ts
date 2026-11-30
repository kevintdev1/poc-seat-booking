import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { openDatabase } from "@/db/sqlite";
import { getServerConfig } from "@/shared/config/env";

const rootDir = resolve(import.meta.dirname, "../..");
const tempDirs: string[] = [];

afterEach(() => {
	while (tempDirs.length > 0) {
		const dir = tempDirs.pop();
		if (dir) rmSync(dir, { recursive: true, force: true });
	}
});

describe("Seed CLI reproducible e integridad SQLite (TC-RES-004, RC-025)", () => {
	it("TC-RES-004: node scripts/seed.mjs siembra 10, 100, 500 y 1000 películas con integridad estructural y FK", () => {
		for (const volume of [10, 100, 500, 1000]) {
			const dir = mkdtempSync(join(tmpdir(), `cinemaseat-cli-${volume}-`));
			tempDirs.push(dir);
			const dbPath = join(dir, "seed.sqlite");

			execFileSync(process.execPath, [join(rootDir, "scripts/seed.mjs"), `--movies=${volume}`], {
				cwd: rootDir,
				env: { ...process.env, CINEMASEAT_DATABASE_PATH: dbPath },
				stdio: "pipe",
			});

			const db = openDatabase(getServerConfig({ CINEMASEAT_DATABASE_PATH: dbPath }));
			try {
				const count = db
					.prepare("SELECT COUNT(*) AS c FROM movies WHERE status = 'ACTIVA'")
					.get() as { c: number };
				expect(count.c).toBe(volume);

				const integrity = db.prepare("PRAGMA integrity_check;").get() as {
					integrity_check: string;
				};
				expect(integrity.integrity_check).toBe("ok");

				const fkErrors = db.prepare("PRAGMA foreign_key_check;").all();
				expect(fkErrors).toEqual([]);
			} finally {
				db.close();
			}
		}
	});
});
