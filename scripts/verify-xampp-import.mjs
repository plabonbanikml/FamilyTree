import fs from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const [mysqlPath, databaseName] = process.argv.slice(2);

if (!mysqlPath || !databaseName) {
  console.error("Usage: node scripts/verify-xampp-import.mjs <mysql.exe> <database>");
  process.exit(2);
}

const schema = fs.readFileSync(path.join(root, "prisma", "schema.prisma"), "utf8");
const expectedModels = [...schema.matchAll(/^model\s+([A-Za-z][A-Za-z0-9_]*)\s*\{/gm)].map((match) => match[1]);
const expectedMigrations = fs.readdirSync(path.join(root, "prisma", "migrations"), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);

if (!expectedModels.length) {
  console.error("[ERROR] No Prisma models were found in prisma/schema.prisma.");
  process.exit(2);
}

const query = `SELECT table_name FROM information_schema.tables WHERE table_schema = '${databaseName}' AND table_type = 'BASE TABLE';`;
const result = spawnSync(mysqlPath, [
  "--host=127.0.0.1",
  "--port=3306",
  "--user=root",
  "--default-character-set=utf8mb4",
  "--batch",
  "--skip-column-names",
  `--execute=${query}`,
], { cwd: root, encoding: "utf8", windowsHide: true });

if (result.error || result.status !== 0) {
  console.error("[ERROR] Could not read table names from the imported database.");
  if (result.stderr) console.error(result.stderr.trim());
  process.exit(1);
}

const actualTables = new Set(result.stdout.split(/\r?\n/).map((table) => table.trim().toLowerCase()).filter(Boolean));
const missingModels = expectedModels.filter((model) => !actualTables.has(model.toLowerCase()));
const missingMigrationHistory = !actualTables.has("_prisma_migrations");

let migrationIssues = [];
if (!missingMigrationHistory) {
  const migrationResult = spawnSync(mysqlPath, [
    "--host=127.0.0.1",
    "--port=3306",
    "--user=root",
    "--default-character-set=utf8mb4",
    "--batch",
    "--skip-column-names",
    `--execute=SELECT migration_name, IF(finished_at IS NOT NULL AND rolled_back_at IS NULL, 'DONE', 'INCOMPLETE') FROM \`${databaseName}\`._prisma_migrations;`,
  ], { cwd: root, encoding: "utf8", windowsHide: true });

  if (migrationResult.error || migrationResult.status !== 0) {
    migrationIssues = ["Could not verify Prisma migration history"];
  } else {
    const applied = new Map(migrationResult.stdout.split(/\r?\n/).filter(Boolean).map((line) => {
      const [name, status] = line.split("\t");
      return [name, status];
    }));
    migrationIssues = expectedMigrations.filter((name) => applied.get(name) !== "DONE");
  }
}

if (missingModels.length || missingMigrationHistory || migrationIssues.length) {
  console.error("[ERROR] Import verification failed; the dump is missing required tables.");
  console.error(`Prisma model tables found: ${expectedModels.length - missingModels.length}/${expectedModels.length}`);
  if (missingModels.length) console.error(`Missing model tables: ${missingModels.join(", ")}`);
  if (missingMigrationHistory) console.error("Missing Prisma migration history table: _prisma_migrations");
  if (migrationIssues.length) console.error(`Missing or incomplete migrations: ${migrationIssues.join(", ")}`);
  console.error("Keep this database for review; do not rerun the import over it.");
  process.exit(1);
}

console.log(`[OK] Verified all ${expectedModels.length} Prisma model tables and all ${expectedMigrations.length} applied migrations.`);
