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

function needsNpmInstall() {
  const nodeModules = path.join(ROOT, "node_modules");
  const nextBin = path.join(nodeModules, ".bin", isWin ? "next.cmd" : "next");
  const prismaClient = path.join(nodeModules, "@prisma", "client");
  const mariadbPkg = path.join(nodeModules, "mariadb");
  if (!fs.existsSync(nodeModules) || !fs.existsSync(nextBin) || !fs.existsSync(prismaClient) || !fs.existsSync(mariadbPkg)) {
    return true;
  }
  try {
    const pkgTime = fs.statSync(path.join(ROOT, "package.json")).mtimeMs;
    const lockMarker = path.join(nodeModules, ".package-lock.json");
    if (fs.existsSync(lockMarker) && pkgTime > fs.statSync(lockMarker).mtimeMs) {
      return true;
    }
  } catch {}
  return false;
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

async function ensureXamppAndMysql(host, port) {
  if (await checkPort(host, port)) {
    console.log(`[OK] MySQL / MariaDB is already running on ${host}:${port}`);
    return;
  }

  if (isWin) {
    const xamppRoots = ["C:\\xampp", "D:\\xampp", "E:\\xampp"];
    const xamppDir = xamppRoots.find((dir) => fs.existsSync(dir));

    if (xamppDir) {
      const xamppControl = path.join(xamppDir, "xampp-control.exe");
      const mysqldExe = path.join(xamppDir, "mysql", "bin", "mysqld.exe");
      const myIni = path.join(xamppDir, "mysql", "bin", "my.ini");

      if (fs.existsSync(xamppControl)) {
        console.log(`==> Opening XAMPP Control Panel (${xamppControl})...`);
        spawn(xamppControl, [], { detached: true, stdio: "ignore" }).unref();
      }

      if (fs.existsSync(mysqldExe)) {
        console.log(`==> Starting XAMPP MySQL automatically (${mysqldExe})...`);
        const args = fs.existsSync(myIni) ? [`--defaults-file=${myIni}`] : [];
        spawn(mysqldExe, args, { detached: true, stdio: "ignore" }).unref();
      }

      for (let i = 0; i < 15; i += 1) {
        await new Promise((r) => setTimeout(r, 1000));
        if (await checkPort(host, port)) {
          console.log(`[OK] XAMPP MySQL is now running on ${host}:${port}`);
          return;
        }
      }
    }
  }

  console.log(`\n[WAIT] Waiting for MySQL on ${host}:${port}...`);
  console.log("If XAMPP Control Panel opened, please click 'Start' next to MySQL.");
  for (let i = 0; i < 45; i += 1) {
    await new Promise((r) => setTimeout(r, 1000));
    if (await checkPort(host, port)) {
      console.log(`[OK] MySQL connected on ${host}:${port}`);
      return;
    }
  }

  throw new Error(`MySQL / MariaDB did not start on ${host}:${port}. Please start MySQL in XAMPP and try again.`);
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
  console.log("  FamilyTree — 1-Click Setup & Auto Launcher");
  console.log("==================================================");

  // 1. Check .env
  const envPath = path.join(ROOT, ".env");
  const examplePath = path.join(ROOT, ".env.example");
  if (!fs.existsSync(envPath)) {
    if (!fs.existsSync(examplePath)) throw new Error(".env.example not found in project root.");
    fs.copyFileSync(examplePath, envPath);
    console.log("[OK] Created .env from .env.example (XAMPP default root@127.0.0.1:3306/familytree_dev)");
  } else {
    console.log("[OK] .env already exists.");
  }

  const env = loadEnvFile(envPath);
  const dbUrl = env.DATABASE_URL || "mysql://root:@127.0.0.1:3306/familytree_dev";
  const parsedDb = new URL(dbUrl);

  // 2. Smart dependency check: install ONLY if missing or outdated
  if (needsNpmInstall()) {
    runStep("Dependencies missing or updated — running npm install...", npmCmd, ["install"]);
  } else {
    console.log("[OK] Dependencies already installed — skipping npm install.");
  }

  // 3. Auto-open XAMPP & start MySQL, then ensure database exists
  await ensureXamppAndMysql(parsedDb.hostname || "127.0.0.1", Number(parsedDb.port || 3306));
  await ensureDatabasesExist(dbUrl);

  // 4. Sync Prisma schema migrations & generate client
  runStep("Applying MariaDB / MySQL migrations (prisma migrate deploy)...", npxCmd, ["prisma", "migrate", "deploy"]);
  runStep("Generating Prisma Client...", npxCmd, ["prisma", "generate"]);

  // 5. Start Next.js dev server (or reuse if already running on port 3000)
  const baseUrl = env.BETTER_AUTH_URL || "http://localhost:3000";
  const basePort = Number(new URL(baseUrl).port || 3000);
  let devProc = null;

  if (await checkPort("127.0.0.1", basePort)) {
    console.log(`\n[OK] FamilyTree dev server is already running on ${baseUrl}`);
  } else {
    console.log("\n==> Starting FamilyTree dev server (npm run dev)...");
    devProc = spawn(npmCmd, ["run", "dev"], {
      cwd: ROOT,
      stdio: "inherit",
      shell: isWin,
    });
  }

  // 6. Wait for server, seed family data (idempotent), and open browser
  const ready = await waitForHttp(`${baseUrl}/api/auth/get-session`, 45000);
  if (ready) {
    console.log("\n==> Ensuring Rahman-Hasan & Chowdhury Families are seeded...");
    spawnSync(process.execPath, [path.join(ROOT, "scripts", "seed-real-family.mjs")], {
      cwd: ROOT,
      stdio: "inherit",
    });
    spawnSync(process.execPath, [path.join(ROOT, "scripts", "seed-chowdhury-family.mjs")], {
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

  if (devProc) {
    devProc.on("exit", (code) => process.exit(code ?? 0));
  }
}

main().catch((err) => {
  console.error("\n[SETUP ERROR]", err.message || err);
  process.exit(1);
});
