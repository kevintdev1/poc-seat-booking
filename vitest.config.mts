import { resolve } from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
	resolve: {
		alias: {
			"@": resolve(import.meta.dirname, "src"),
			"server-only": resolve(import.meta.dirname, "node_modules/server-only/empty.js"),
		},
	},
	test: {
		environment: "node",
		include: ["tests/**/*.test.{ts,mts,mjs}"],
		exclude: ["tests/e2e/**", "node_modules/**", ".next/**"],
		testTimeout: 30000,
		hookTimeout: 30000,
	},
});
