import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import test from "node:test";

import { startNextServer } from "./helpers/next-server.mjs";

const root = new URL("../", import.meta.url);
const read = (path) => readFile(new URL(path, root), "utf8");

test("la UI y la configuración shadcn se concentran en app/ui", async () => {
  const primitives = [
    "alert", "badge", "button", "card", "dialog", "input", "label", "select",
    "separator", "skeleton", "toggle", "toggle-group",
  ];
  const files = [
    "src/app/ui/home.tsx", "src/app/ui/document.tsx", "src/app/ui/globals.css",
    "src/app/ui/lib/utils.ts", "src/app/ui/AGENTS.md",
    "src/app/ui/components/AGENTS.md", "src/app/api/AGENTS.md",
    ...primitives.map((name) => `src/app/ui/components/ui/${name}.tsx`),
  ];
  for (const path of files) {
    assert.equal((await stat(new URL(path, root))).isFile(), true, path);
  }
  const config = JSON.parse(await read("components.json"));
  assert.equal(config.tailwind.css, "src/app/ui/globals.css");
  assert.equal(config.aliases.components, "@/app/ui/components");
  assert.equal(config.aliases.ui, "@/app/ui/components/ui");
  assert.equal(config.aliases.utils, "@/app/ui/lib/utils");
  assert.equal(config.aliases.lib, "@/app/ui/lib");
});

test("el tema aplica la paleta CinemaSeat conservando la estructura shadcn", async () => {
  const css = await read("src/app/ui/globals.css");
  for (const dependency of ["tailwindcss", "tw-animate-css", "shadcn/tailwind.css"]) {
    assert.ok(css.includes(`@import "${dependency}";`), dependency);
  }
  assert.match(css, /@theme inline\s*\{/u);
  assert.match(css, /@custom-variant dark/u);
  const palette = {
    background: "#0F1115", foreground: "#F5F6FA", card: "#181B22",
    primary: "#FBB318", "primary-foreground": "#171300",
    "muted-foreground": "#ADB5C6", border: "#768196", ring: "#C4B5FD",
  };
  for (const selector of [":root", ".dark"]) {
    const block = css.match(new RegExp(`${selector.replace(".", "\\.")}\\s*\\{([^}]+)\\}`, "u"))?.[1] ?? "";
    for (const [name, value] of Object.entries(palette)) {
      assert.match(block, new RegExp(`--${name}:\\s*${value};`, "iu"), `${selector} ${name}`);
    }
  }
  assert.match(css, /--font-sans:\s*var\(--font-body\)/u);
  assert.match(css, /prefers-reduced-motion:\s*reduce/u);
  assert.match(css, /:focus-visible\s*\{[^}]*transition:\s*none;/u);
});

test("las guías UI, API y servidor incluyen las secciones operativas de Prowler", async () => {
  for (const scope of ["src/app/ui", "src/app/api", "src/server"]) {
    const guide = await read(`${scope}/AGENTS.md`);
    assert.match(guide, /> \*\*Referencia de skills\*\*/u, scope);
    const skills = guide.indexOf("## Auto-invoke Skills");
    const critical = guide.indexOf("## REGLAS CRÍTICAS");
    const commands = guide.indexOf("## COMANDOS");
    assert.ok(skills >= 0 && critical > skills && commands > critical, scope);
    assert.match(guide, /\| Acción \| Skill \|/u, scope);
    assert.match(guide, /## (?:VERIFICACIÓN|QA CHECKLIST)/u, scope);
  }
});

test("el inicio muestra CinemaSeat y navegación interna sin publicar una ruta /ui", async () => {
  const server = await startNextServer();
  try {
    const home = await fetch(server.url, { redirect: "manual" });
    assert.equal(home.status, 200);
    const html = await home.text();
    assert.match(html, /<title>CinemaSeat \| Inicio<\/title>/u);
    assert.match(html, /<html\b[^>]*lang="es"/u);
    assert.match(html, /<h1\b[^>]*>Tu lugar en el cine\.<\/h1>/u);
    assert.match(html, /<a\b[^>]*href="#proyecto"/u);
    assert.match(html, /<section\b[^>]*id="proyecto"/u);
    const internal = await fetch(`${server.url}/ui`, { redirect: "manual" });
    assert.equal(internal.status, 404);
  } finally {
    await server.stop();
  }
});
