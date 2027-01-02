const fs = require("node:fs");
const path = require("node:path");
const mariadb = require("mariadb");
require("dotenv/config");

function getDatabaseConfig() {
  const rawUrl = process.env.DATABASE_URL;
  if (!rawUrl) throw new Error("DATABASE_URL missing in .env");

  const url = new URL(rawUrl);
  const database = decodeURIComponent(url.pathname.replace(/^\/+/, ""));
  if (!database) throw new Error("Database name missing in DATABASE_URL");
  if (database !== "familytree_dev") {
    throw new Error("The bundled SQL dump can only be imported into familytree_dev");
  }

  const options = {
    host: url.hostname,
    port: Number(url.port || 3306),
    user: decodeURIComponent(url.username || "root"),
    connectTimeout: 5000,
  };
  if (url.password) options.password = decodeURIComponent(url.password);

  return { database, options };
}

async function prepareDatabase() {
  const { database, options } = getDatabaseConfig();
  const dumpPath = path.join(process.cwd(), "familytree_dev.sql");
  let connection;
  let createdDatabase = false;

  try {
    connection = await mariadb.createConnection(options);
    const existing = await connection.query(
      "SELECT SCHEMA_NAME FROM information_schema.SCHEMATA WHERE SCHEMA_NAME = ?",
      [database]
    );
    if (existing.length) {
      console.log(`[OK] Database ${database} already exists. Keeping it unchanged.`);
      return;
    }

    if (!fs.existsSync(dumpPath)) {
      console.log(
        "[OK] No saved SQL dump found; a fresh database will be created and migrated."
      );
      return;
    }

    const dump = fs.readFileSync(dumpPath, "utf8");
    if (
      !/-- Database:\s*`familytree_dev`/i.test(dump) ||
      !/CREATE TABLE\s+`_prisma_migrations`/i.test(dump)
    ) {
      throw new Error("familytree_dev.sql does not look like a FamilyTree database dump");
    }

    const quotedDatabase = `\`${database.replace(/`/g, "``")}\``;
    await connection.query(
      `CREATE DATABASE ${quotedDatabase} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
    createdDatabase = true;
    await connection.end();
    connection = await mariadb.createConnection({
      ...options,
      database,
      multipleStatements: true,
    });
    await connection.query(dump);
    console.log(`[OK] Imported ${path.basename(dumpPath)} into ${database}.`);
  } catch (error) {
    if (connection) await connection.end().catch(() => {});
    connection = null;

    if (createdDatabase) {
      let cleanup;
      try {
        cleanup = await mariadb.createConnection(options);
        const quotedDatabase = `\`${database.replace(/`/g, "``")}\``;
        await cleanup.query(`DROP DATABASE IF EXISTS ${quotedDatabase}`);
      } catch (cleanupError) {
        throw new Error(
          `Database import failed (${error.message}); cleanup also failed (${cleanupError.message})`
        );
      } finally {
        if (cleanup) await cleanup.end().catch(() => {});
      }
    }

    throw error;
  } finally {
    if (connection) await connection.end().catch(() => {});
  }
}

prepareDatabase().catch((error) => {
  console.error(`[ERROR] Database preparation failed: ${error.message}`);
  process.exitCode = 1;
});
