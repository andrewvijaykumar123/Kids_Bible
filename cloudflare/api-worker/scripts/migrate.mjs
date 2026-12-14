import { createClient } from "@libsql/client";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

const local = process.argv.includes("--local");
const url = local ? "file:./.turso-local.db" : process.env.TURSO_DATABASE_URL;
const authToken = local ? undefined : process.env.TURSO_AUTH_TOKEN;

if (!url) {
  console.error("Set TURSO_DATABASE_URL (and TURSO_AUTH_TOKEN for Turso Cloud).");
  process.exit(1);
}

const client = createClient({ url, authToken });
const migrationsDir = path.resolve(process.cwd(), "migrations");

await client.execute(`
  CREATE TABLE IF NOT EXISTS _migrations (
    name TEXT PRIMARY KEY,
    applied_at TEXT NOT NULL
  )
`);

const appliedRows = await client.execute("SELECT name FROM _migrations");
const applied = new Set(appliedRows.rows.map((row) => String(row.name)));
const files = (await readdir(migrationsDir))
  .filter((file) => file.endsWith(".sql"))
  .sort();

for (const file of files) {
  if (applied.has(file)) {
    console.log(`skip ${file}`);
    continue;
  }
  const sql = await readFile(path.join(migrationsDir, file), "utf8");
  const statements = sql
    .split(/;\s*(?:\r?\n|$)/u)
    .map((statement) => statement.trim())
    .filter((statement) => statement && !/^PRAGMA\b/iu.test(statement));
  if (statements.length > 0) {
    await client.batch(statements, "write");
  }
  await client.execute({
    sql: "INSERT INTO _migrations (name, applied_at) VALUES (?, ?)",
    args: [file, new Date().toISOString()],
  });
  console.log(`applied ${file}`);
}

console.log(`Database ready: ${local ? "local" : "remote"}`);
client.close();
