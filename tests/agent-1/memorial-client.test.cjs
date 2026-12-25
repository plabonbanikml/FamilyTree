const assert = require("node:assert/strict");
const test = require("node:test");

test("memorialRequest returns parsed successful API responses", async () => {
  const { memorialRequest } = await import(
    "../../src/features/memorial/client.js"
  );
  const originalFetch = global.fetch;
  let requestOptions;
  global.fetch = async (_path, options) => {
    requestOptions = options;
    return { ok: true, json: async () => ({ ok: true, memorialCreated: true }) };
  };

  try {
    const result = await memorialRequest("/api/memorial", {
      method: "PATCH",
      body: JSON.stringify({ publishMemorial: true }),
    });

    assert.deepEqual(result, { ok: true, memorialCreated: true });
    assert.equal(requestOptions.method, "PATCH");
    assert.equal(requestOptions.headers["Content-Type"], "application/json");
  } finally {
    global.fetch = originalFetch;
  }
});

test("memorialRequest rejects non-success API responses", async () => {
  const { memorialRequest } = await import(
    "../../src/features/memorial/client.js"
  );
  const originalFetch = global.fetch;
  global.fetch = async () => ({
    ok: false,
    json: async () => ({ error: "publishConsentRequired" }),
  });

  try {
    await assert.rejects(
      memorialRequest("/api/memorial/reports"),
      /publishConsentRequired/
    );
  } finally {
    global.fetch = originalFetch;
  }
});

test("memorialRequest rejects malformed JSON rather than inventing success", async () => {
  const { memorialRequest } = await import(
    "../../src/features/memorial/client.js"
  );
  const originalFetch = global.fetch;
  global.fetch = async () => ({
    ok: true,
    json: async () => {
      throw new SyntaxError("invalid JSON");
    },
  });

  try {
    await assert.rejects(memorialRequest("/api/memorial"), /serverError/);
  } finally {
    global.fetch = originalFetch;
  }
});

test("memorialRequest rejects a success response without an object payload", async () => {
  const { memorialRequest } = await import(
    "../../src/features/memorial/client.js"
  );
  const originalFetch = global.fetch;
  global.fetch = async () => ({
    ok: true,
    json: async () => null,
  });

  try {
    await assert.rejects(memorialRequest("/api/memorial"), /serverError/);
  } finally {
    global.fetch = originalFetch;
  }
});

test("memorialRequest propagates network failures", async () => {
  const { memorialRequest } = await import(
    "../../src/features/memorial/client.js"
  );
  const originalFetch = global.fetch;
  const networkError = new TypeError("network unavailable");
  global.fetch = async () => {
    throw networkError;
  };

  try {
    await assert.rejects(memorialRequest("/api/memorial"), (error) => {
      assert.equal(error, networkError);
      return true;
    });
  } finally {
    global.fetch = originalFetch;
  }
});
