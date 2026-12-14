import {
  createClient,
  type Client,
  type InStatement,
  type InValue,
} from "@libsql/client";

/**
 * Small D1-shaped adapter over libSQL/Turso.
 *
 * The quiz service already uses prepared statements and atomic batches. Keeping
 * that shape lets the Turso migration happen without weakening transaction
 * behaviour or rewriting every query.
 */
export interface SqlStatement {
  bind(...values: unknown[]): SqlStatement;
  first<T = Record<string, unknown>>(column?: string): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  run(): Promise<unknown>;
}

export interface SqlDatabase {
  prepare(sql: string): SqlStatement;
  batch(statements: SqlStatement[]): Promise<unknown>;
}

class TursoStatement implements SqlStatement {
  private readonly client: Client;
  private readonly sql: string;
  private readonly args: InValue[];

  constructor(client: Client, sql: string, args: InValue[] = []) {
    this.client = client;
    this.sql = sql;
    this.args = args;
  }

  bind(...values: unknown[]): TursoStatement {
    return new TursoStatement(this.client, this.sql, values as InValue[]);
  }

  async first<T = Record<string, unknown>>(column?: string): Promise<T | null> {
    const result = await this.client.execute({ sql: this.sql, args: this.args });
    const row = result.rows[0];
    if (!row) return null;
    return (column ? row[column] : row) as T;
  }

  async all<T = Record<string, unknown>>(): Promise<{ results: T[] }> {
    const result = await this.client.execute({ sql: this.sql, args: this.args });
    return { results: result.rows as T[] };
  }

  async run(): Promise<unknown> {
    const result = await this.client.execute({ sql: this.sql, args: this.args });
    return { success: true, changes: result.rowsAffected };
  }

  toStatement(): InStatement {
    return { sql: this.sql, args: this.args };
  }
}

export class TursoDatabase implements SqlDatabase {
  private readonly client: Client;

  constructor(url: string, authToken?: string) {
    this.client = createClient({ url, authToken });
  }

  prepare(sql: string): SqlStatement {
    return new TursoStatement(this.client, sql);
  }

  async batch(statements: SqlStatement[]): Promise<unknown> {
    const prepared = statements.map((statement) => {
      if (statement instanceof TursoStatement) return statement.toStatement();
      throw new Error("Turso batches require TursoStatement instances.");
    });
    return this.client.batch(prepared, "write");
  }

  close(): void {
    this.client.close();
  }
}

export function createDatabase(env: {
  DB?: unknown;
  TURSO_DATABASE_URL?: string;
  TURSO_AUTH_TOKEN?: string;
}): SqlDatabase {
  const url = env.TURSO_DATABASE_URL?.trim();
  const token = env.TURSO_AUTH_TOKEN?.trim() || undefined;
  if (url) {
    if (url.startsWith("libsql://") && !token) {
      throw new Error("TURSO_AUTH_TOKEN is required for Turso Cloud.");
    }
    return new TursoDatabase(url, token);
  }
  if (env.DB) return env.DB as SqlDatabase;
  throw new Error("No quiz database is configured.");
}
