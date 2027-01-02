import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("every named app import is exported by its module", async () => {
  const appUrl = new URL("../app.js", import.meta.url);
  const source = await readFile(appUrl, "utf8");
  const imports = [...source.matchAll(/import\s*\{([\s\S]*?)\}\s*from\s*[\"']([^\"']+)[\"'];/g)];

  assert.ok(imports.length > 0, "app.js should contain named module imports");

  for (const [, namedImports, specifier] of imports) {
    const namespace = await import(new URL(specifier, appUrl));
    const names = namedImports.split(",").map((name) => name.trim().split(/\s+as\s+/)[0]).filter(Boolean);
    for (const name of names) {
      assert.ok(Object.hasOwn(namespace, name), `${specifier} must export ${name}`);
    }
  }
});

test("delegated view clicks only match navigation controls and destination cards open", async () => {
  const source = await readFile(new URL("../app.js", import.meta.url), "utf8");

  assert.ok(source.includes('event.target.closest("button[data-view], a[data-view-link]")'));
  assert.ok(source.includes('<article class="destination-card" data-destination="${escapeHTML(place.id)}">'));
  assert.ok(source.includes('<article class="featured-card" data-destination="${escapeHTML(place.id)}">'));
});
