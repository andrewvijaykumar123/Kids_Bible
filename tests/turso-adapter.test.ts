import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { TursoDatabase } from "../cloudflare/api-worker/src/db";

const temporaryDirectories: string[] = [];
const openDatabases: TursoDatabase[] = [];

afterEach(async () => {
  for (const db of openDatabases.splice(0)) db.close();
  await Promise.all(
    temporaryDirectories.splice(0).map((directory) =>
      rm(directory, { recursive: true, force: true }).catch(() => {
        // Windows may briefly retain a native SQLite handle after close.
      }),
    ),
  );
});

async function database(): Promise<TursoDatabase> {
  const directory = await mkdtemp(path.join(tmpdir(), "kids-bible-turso-"));
  temporaryDirectories.push(directory);
  const file = path.join(directory, "quiz.db").replace(/\\/gu, "/");
  const db = new TursoDatabase(`file:${file}`);
  openDatabases.push(db);
  return db;
}

describe("Turso database adapter", () => {
  it("supports the D1-shaped prepare, bind, first, all and run contract", async () => {
    const db = await database();
    await db.prepare("CREATE TABLE notes (id INTEGER PRIMARY KEY, body TEXT UNIQUE)").run();
    await db.prepare("INSERT INTO notes (body) VALUES (?1)").bind("first").run();
    await db.prepare("INSERT INTO notes (body) VALUES (?1)").bind("second").run();

    const first = await db.prepare("SELECT body FROM notes WHERE id = ?1").bind(1).first<{
      body: string;
    }>();
    const all = await db.prepare("SELECT body FROM notes ORDER BY id").all<{ body: string }>();
    expect(first?.body).toBe("first");
    expect(all.results.map((row) => row.body)).toEqual(["first", "second"]);
  });

  it("keeps batches atomic", async () => {
    const db = await database();
    await db.prepare("CREATE TABLE notes (id INTEGER PRIMARY KEY, body TEXT UNIQUE)").run();
    await db.prepare("INSERT INTO notes (body) VALUES ('existing')").run();

    await expect(
      db.batch([
        db.prepare("INSERT INTO notes (body) VALUES ('new')"),
        db.prepare("INSERT INTO notes (body) VALUES ('existing')"),
      ]),
    ).rejects.toThrow();

    const count = await db
      .prepare("SELECT COUNT(*) AS count FROM notes")
      .first<{ count: number }>();
    expect(Number(count?.count)).toBe(1);
  });
});
