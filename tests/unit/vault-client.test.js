import test from "node:test";
import assert from "node:assert/strict";
import { vaultRequest } from "../../src/features/death-vault/client.js";

test("vault transport never treats malformed or failed responses as success", async () => {
  const originalFetch = globalThis.fetch;
  try {
    globalThis.fetch = async () => new Response("not-json", { status: 200 });
    assert.deepEqual(await vaultRequest("/api/death-vault"), {
      ok: false, status: 200, code: "invalidResponse", data: null,
    });
    globalThis.fetch = async () => new Response(JSON.stringify({ error: "forbidden" }), {
      status: 403,
      headers: { "content-type": "application/json" },
    });
    assert.equal((await vaultRequest("/api/death-vault")).code, "forbidden");
  } finally {
    globalThis.fetch = originalFetch;
  }
});
