import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const isWin = process.platform === "win32";
const npmCmd = isWin ? "npm.cmd" : "npm";
const npxCmd = isWin ? "npx.cmd" : "npx";

function runStep(label, cmd, args, opts = {}) {
  console.log(`\n==> ${label}`);
  const res = spawnSync(cmd, args, {
    cwd: ROOT,
    stdio: "inherit",
    shell: isWin,
    ...opts,
  });
  if (res.status !== 0) {
    throw new Error(`Step failed: ${label} (exit code ${res.status})`);
  }
}

function checkPort(host, port) {
  return new Promise((resolve) => {
    const socket = net.createConnection({ host, port });
    socket.setTimeout(1500);
    socket.on("connect", () => {
      socket.destroy();
      resolve(true);
    });
    socket.on("error", () => resolve(false));
    socket.on("timeout", () => {
      socket.destroy();
      resolve(false);
    });
  });
}

function loadEnvFile(filePath) {
  const env = {};
  if (!fs.existsSync(filePath)) return env;
  for (const rawLine of fs.readFileSync(filePath, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    env[key] = val;
  }
  return env;
}

function openBrowser(url) {
  if (isWin) {
    spawn("cmd", ["/c", "start", "", url], { detached: true, stdio: "ignore" }).unref();
  } else if (process.platform === "darwin") {
    spawn("open", [url], { detached: true, stdio: "ignore" }).unref();
  } else {
    spawn("xdg-open", [url], { detached: true, stdio: "ignore" }).unref();
  }
}

async function waitForHttp(url, timeoutMs = 45000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.status > 0) return true;
    } catch {}
    await new Promise((r) => setTimeout(r, 1000));
  }
  return false;
}

async function ensureMysqlRunning(host, port) {
  if (await checkPort(host, port)) {
    console.log(`[OK] MySQL / MariaDB is running on ${host}:${port}`);
    return;
  }
  const xamppMysqld = "C:\\xampp\\mysql\\bin\\mysqld.exe";
  if (isWin && fs.existsSync(xamppMysqld)) {
    console.log("MySQL is not running. Attempting to start XAMPP MySQL automatically...");
    spawn(xamppMysqld, ["--defaults-file=C:\\xampp\\mysql\\bin\\my.ini"], {
      detached: true,
      stdio: "ignore",
    }).unref();
    for (let i = 0; i < 12; i += 1) {
      await new Promise((r) => setTimeout(r, 1000));
      if (await checkPort(host, port)) {
        console.log(`[OK] XAMPP MySQL started on ${host}:${port}`);
        return;
      }
    }
  }
  console.error(`\n[ERROR] MySQL / MariaDB is NOT running on ${host}:${port}.`);
  console.error("Please open XAMPP Control Panel, click 'Start' next to MySQL, and run this script again.\n");
  process.exit(1);
}

async function ensureDatabasesExist(dbUrl) {
  const { default: mariadb } = await import("mariadb");
  const parsed = new URL(dbUrl);
  const dbName = parsed.pathname.replace(/^\//, "") || "familytree_dev";
  const conn = await mariadb.createConnection({
    host: parsed.hostname || "127.0.0.1",
    port: Number(parsed.port || 3306),
    user: decodeURIComponent(parsed.username || "root"),
    password: decodeURIComponent(parsed.password || ""),
  });
  try {
    await conn.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`);
    console.log(`[OK] Database '${dbName}' is ready.`);
  } finally {
    await conn.end();
  }
}

async function main() {
  console.log("==================================================");
  console.log("  FamilyTree — Automatic Setup & Dev Launcher");
  console.log("==================================================");

  // 1. Ensure .env exists
  const envPath = path.join(ROOT, ".env");
  const examplePath = path.join(ROOT, ".env.example");
  if (!fs.existsSync(envPath)) {
    if (!fs.existsSync(examplePath)) {
      throw new Error(".env.example not found in project root.");
    }
    fs.copyFileSync(examplePath, envPath);
    console.log("[OK] Created .env from .env.example (XAMPP default root@127.0.0.1:3306/familytree_dev)");
  } else {
    console.log("[OK] Existing .env file found.");
  }

  const env = loadEnvFile(envPath);
  const dbUrl = env.DATABASE_URL || "mysql://root:@127.0.0.1:3306/familytree_dev";
  const parsedDb = new URL(dbUrl);

  // 2. Install npm dependencies
  runStep("Installing npm packages (npm install)...", npmCmd, ["install"]);

  // 3. Check / start MySQL & create database
  await ensureMysqlRunning(parsedDb.hostname || "127.0.0.1", Number(parsedDb.port || 3306));
  await ensureDatabasesExist(dbUrl);

  // 4. Apply Prisma migrations & generate Prisma Client
  runStep("Applying MariaDB / MySQL migrations (prisma migrate deploy)...", npxCmd, ["prisma", "migrate", "deploy"]);
  runStep("Generating Prisma Client...", npxCmd, ["prisma", "generate"]);

  // 5. Launch Next.js dev server
  console.log("\n==> Starting FamilyTree dev server (npm run dev)...");
  const devProc = spawn(npmCmd, ["run", "dev"], {
    cwd: ROOT,
    stdio: "inherit",
    shell: isWin,
  });

  // 6. Wait for http://localhost:3000, seed real family if needed, and open browser
  const baseUrl = env.BETTER_AUTH_URL || "http://localhost:3000";
  const ready = await waitForHttp(`${baseUrl}/api/auth/get-session`, 45000);
  if (ready) {
    console.log("\n==> Seeding 4-generation Rahman-Hasan Family (idempotent)...");
    spawnSync(process.execPath, [path.join(ROOT, "scripts", "seed-real-family.mjs")], {
      cwd: ROOT,
      stdio: "inherit",
    });
    console.log("\n==================================================");
    console.log(`  READY! Opening ${baseUrl}/login in your browser`);
    console.log("  Demo Login:  plabon@familytree.local");
    console.log("  Password:    Family@2026");
    console.log("==================================================\n");
    openBrowser(`${baseUrl}/login`);
  }

  devProc.on("exit", (code) => process.exit(code ?? 0));
}

main().catch((err) => {
  console.error("\n[SETUP ERROR]", err.message || err);
  process.exit(1);
});
