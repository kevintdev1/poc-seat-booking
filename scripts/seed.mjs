import { existsSync } from "node:fs";
import { registerHooks } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");

registerHooks({
	resolve(specifier, context, nextResolve) {
		if (specifier.startsWith("@/")) {
			const base = resolve(rootDir, "src", specifier.slice(2));
			for (const candidate of [`${base}.ts`, `${base}.tsx`, resolve(base, "index.ts")]) {
				if (existsSync(candidate)) {
					return { url: pathToFileURL(candidate).href, shortCircuit: true };
				}
			}
		}
		if ((specifier.startsWith("./") || specifier.startsWith("../")) && context.parentURL) {
			const parentDir = dirname(fileURLToPath(context.parentURL));
			const base = resolve(parentDir, specifier);
			for (const candidate of [`${base}.ts`, `${base}.tsx`, resolve(base, "index.ts")]) {
				if (existsSync(candidate)) {
					return { url: pathToFileURL(candidate).href, shortCircuit: true };
				}
			}
		}
		return nextResolve(specifier, context);
	},
});

await import("./seed.ts");
