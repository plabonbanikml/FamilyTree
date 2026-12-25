const test = require("node:test");
const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const { join } = require("node:path");

test("auth integration verification refuses the application database", () => {
  const databaseUrl = "mysql://tester:example@127.0.0.1:3306/familytree_app";
  const result = spawnSync(process.execPath, [join(__dirname, "../../scripts/verify-auth-flow.cjs")], {
    env: {
      ...process.env,
      DATABASE_URL: databaseUrl,
      AUTH_VERIFY_DATABASE_URL: databaseUrl,
      AUTH_VERIFY_BASE_URL: "",
    },
    encoding: "utf8",
  });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /auth verification database must differ from DATABASE_URL/);
});
