import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

test("English and Bengali auth catalogs retain verification keys", () => {
  const en = JSON.parse(fs.readFileSync("messages/en.json", "utf8"));
  const bn = JSON.parse(fs.readFileSync("messages/bn.json", "utf8"));
  for (const messages of [en, bn]) {
    assert.equal(typeof messages.Auth.verify.title, "string");
    assert.equal(typeof messages.Auth.verify.codeLabel, "string");
  }
});

test("Landing verification expects the implemented 15-node illustration", () => {
  const script = fs.readFileSync("scripts/verify-landing.cjs", "utf8");
  assert.match(script, /count\(\), 15\)/);
});

test("Design-system route is restricted outside development", () => {
  const source = fs.readFileSync(
    "src/app/[locale]/design-system/page.js",
    "utf8"
  );
  assert.match(source, /NODE_ENV !== "development"/);
  assert.match(source, /notFound\(\)/);
});
