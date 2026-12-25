const { readdirSync } = require("node:fs");
const { join } = require("node:path");
const { spawnSync } = require("node:child_process");

const root = join(__dirname, "..");
const directories = ["agent-1", "agent-2", "agent-3", "unit"];
const files = directories.flatMap((directory) =>
  readdirSync(join(root, "tests", directory))
    .filter((name) => name.endsWith(".test.js") || name.endsWith(".test.cjs"))
    .map((name) => join(root, "tests", directory, name))
);
const result = spawnSync(process.execPath, ["--test", ...files], {
  cwd: root,
  stdio: "inherit",
});
process.exitCode = result.status ?? 1;
