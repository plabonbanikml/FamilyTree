import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const envPath = process.argv[2] ? path.resolve(process.argv[2]) : path.join(root, ".env");
const examplePath = path.join(root, ".env.example");
const localDatabaseUrl = 'DATABASE_URL="mysql://root:@127.0.0.1:3306/familytree_dev"';

if (!fs.existsSync(envPath)) {
  if (!fs.existsSync(examplePath)) {
    console.error("[ERROR] .env.example is missing.");
    process.exit(1);
  }
  fs.copyFileSync(examplePath, envPath);
}

const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
let databaseUrlWritten = false;
const updatedLines = lines.flatMap((line) => {
  if (!/^\s*DATABASE_URL\s*=/.test(line)) return [line];
  if (databaseUrlWritten) return [];
  databaseUrlWritten = true;
  return [localDatabaseUrl];
});

if (!databaseUrlWritten) updatedLines.push(localDatabaseUrl);
fs.writeFileSync(envPath, updatedLines.join("\r\n"), "utf8");
console.log("[OK] DATABASE_URL points to the local XAMPP familytree_dev database.");
