import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import test from "node:test";

function lint(filename, input) {
  const result = spawnSync(process.execPath, [
    resolve("node_modules/eslint/bin/eslint.js"),
    "--stdin", "--stdin-filename", filename, "--format", "json",
  ], { input, encoding: "utf8", timeout: 20_000, windowsHide: true });
  assert.ifError(result.error);
  assert.equal(result.stderr, "");
  return { status: result.status, output: JSON.parse(result.stdout) };
}

test("lint omite solo perfiles generados del navegador de QA privada", () => {
  const profiles = [
    "odd/qa/fixture/profile/Default/Extensions/example.js",
    "odd/research/fixture/profile-official/Default/Extensions/example.js",
    "odd/research/fixture/profile-gallery/Default/Extensions/example.js",
  ];
  for (const filename of profiles) {
    const result = lint(filename, "console.log(;\n");
    assert.equal(result.status, 0, filename);
    assert.equal(result.output.length, 1);
    assert.equal(result.output[0].errorCount, 0);
    assert.match(result.output[0].messages[0].message, /ignored/u);
  }
});

test("lint mantiene las reglas de TypeScript en el código de la aplicación", () => {
  const result = lint("src/app/ui/lint-probe.tsx", "const value: any = 1;\n");
  assert.equal(result.status, 1);
  assert.ok(result.output[0].messages.some((message) => message.ruleId === "@typescript-eslint/no-explicit-any" && message.severity === 2));
});
