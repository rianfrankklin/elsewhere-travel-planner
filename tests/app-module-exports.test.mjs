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
