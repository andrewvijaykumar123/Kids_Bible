import { createClient } from "@libsql/client/web";
import { handle, purgeExpired, type AppConfig } from "./app";
import type { Db } from "./db";

interface Env {
  TURSO_DATABASE_URL: string;
  TURSO_AUTH_TOKEN: string;
  AUTH_PEPPER: string;
  SYNC_KEY: string;
  APP_ORIGIN: string;
  FROM_EMAIL: string;
  ZEPTOMAIL_API_KEY?: string;
  ZEPTOMAIL_API_URL?: string;
  PROXY_KEY?: string;
}

function database(env: Env): Db {
  const client = createClient({ url: env.TURSO_DATABASE_URL, authToken: env.TURSO_AUTH_TOKEN });
  return {
    async execute(sql, args = []) {
      const result = await client.execute({ sql, args });
      return {
        rows: result.rows.map((row) => Object.fromEntries(result.columns.map((name, index) => [name, row[index]]))),
        rowsAffected: result.rowsAffected,
      };
    },
    async batch(statements) {
      await client.batch(
        statements.map((statement) => ({ sql: statement.sql, args: statement.args ?? [] })),
        "write",
      );
    },
  };
}

function config(env: Env): AppConfig {
  return {
    appOrigin: env.APP_ORIGIN.replace(/\/+$/u, ""),
    pepper: env.AUTH_PEPPER ?? "",
    syncKey: env.SYNC_KEY ?? "",
    secureCookie: env.APP_ORIGIN.startsWith("https://"),
    proxyKey: env.PROXY_KEY,
  };
}

function sender(env: Env): { address: string; name: string } {
  const match = env.FROM_EMAIL.match(/^(.*?)\s*<([^>]+)>$/u);
  return match ? { name: match[1].trim() || "Kids Bible", address: match[2].trim() } : { name: "Kids Bible", address: env.FROM_EMAIL };
}

async function sendEmail(env: Env, to: string, link: string): Promise<void> {
  if (!env.ZEPTOMAIL_API_KEY) throw new Error("Email is not configured.");
  const key = env.ZEPTOMAIL_API_KEY.trim();
  const response = await fetch(env.ZEPTOMAIL_API_URL || "https://api.zeptomail.in/v1.1/email", {
    method: "POST",
    headers: {
      Authorization: key.startsWith("Zoho-enczapikey") ? key : `Zoho-enczapikey ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: sender(env),
      to: [{ email_address: { address: to } }],
      subject: "Your Kids Bible grown-up sign-in link",
      textbody: `Open this link within 15 minutes to sign in as a grown-up:\n\n${link}\n\nIf you did not ask for this, you can ignore it.`,
    }),
  });
  if (!response.ok) throw new Error(`Email provider returned ${response.status}.`);
}

export default {
  fetch(request: Request, env: Env): Promise<Response> {
    return handle(request, {
      db: database(env),
      config: config(env),
      sendEmail: (to, link) => sendEmail(env, to, link),
    });
  },
  async scheduled(_event: ScheduledController, env: Env): Promise<void> {
    await purgeExpired(database(env));
  },
};
