export interface DbResult {
  rows: Record<string, unknown>[];
  rowsAffected: number;
}

export interface Statement {
  sql: string;
  args?: (string | number | null)[];
}

/** Minimal database surface shared by Turso (libSQL) in production and node:sqlite in tests. */
export interface Db {
  execute(sql: string, args?: Statement["args"]): Promise<DbResult>;
  /** Runs all statements atomically. */
  batch(statements: Statement[]): Promise<void>;
}
