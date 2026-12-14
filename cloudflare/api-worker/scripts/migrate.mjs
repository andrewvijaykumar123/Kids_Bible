// Applies migrations/*.sql in order. Usage: TURSO_DATABASE_URL=... TURSO_AUTH_TOKEN=... node scripts/migrate.mjs
import { createClient } from "@libsql/client";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const url = process.env.TURSO_DATABASE_URL;
if (!url) throw new Error("Set TURSO_DATABASE_URL (and TURSO_AUTH_TOKEN for remote databases).");

const client = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });
const directory = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "migrations");

await client.execute("CREATE TABLE IF NOT EXISTS _migrations_v2 (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL)");
const applied = new Set((await client.execute("SELECT name FROM _migrations_v2")).rows.map((row) => String(row[0])));

for (const file of (await readdir(directory)).filter((name) => name.endsWith(".sql")).sort()) {
  if (applied.has(file)) continue;
  await client.executeMultiple(await readFile(path.join(directory, file), "utf8"));
  await client.execute({ sql: "INSERT INTO _migrations_v2 (name, applied_at) VALUES (?, ?)", args: [file, new Date().toISOString()] });
  console.log(`applied ${file}`);
}
