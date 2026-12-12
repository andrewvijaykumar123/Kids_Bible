interface QuotaState {
  day: string;
  used: number;
  clients: Record<string, number>;
}

interface QuotaEnv {
  AI_DAILY_NEURON_BUDGET?: string;
  AI_BUDGET_STOP_PERCENT?: string;
  AI_PER_CLIENT_DAILY?: string;
}

const DEFAULT_STATE: QuotaState = { day: "", used: 0, clients: {} };

function json(value: unknown, status = 200): Response {
  return new Response(JSON.stringify(value), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

export class QuotaDO {
  private readonly state: DurableObjectState;
  private readonly env: QuotaEnv;

  constructor(state: DurableObjectState, env: QuotaEnv) {
    this.state = state;
    this.env = env;
  }

  private async read(): Promise<QuotaState> {
    const stored = await this.state.storage.get<QuotaState>("quota");
    if (!stored || stored.day !== today()) return { ...DEFAULT_STATE, day: today() };
    return stored;
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/usage" && request.method === "GET") {
      const quota = await this.read();
      const dailyBudget = Math.max(1000, Number(this.env.AI_DAILY_NEURON_BUDGET) || 10000);
      const stopPercent = Math.min(95, Math.max(50, Number(this.env.AI_BUDGET_STOP_PERCENT) || 85));
      const perClient = Math.max(1, Number(this.env.AI_PER_CLIENT_DAILY) || 12);
      const ceiling = Math.floor((dailyBudget * stopPercent) / 100);
      return json({
        day: quota.day,
        used: quota.used,
        ceiling,
        percentUsed: Number(((quota.used / ceiling) * 100).toFixed(1)),
        activeClients: Object.keys(quota.clients).length,
        perClientLimit: perClient,
      });
    }
    if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);

    const body = (await request.json().catch(() => null)) as
      | { clientKey?: string; estimatedNeurons?: number; actualNeurons?: number; estimated?: number }
      | null;
    if (!body) return json({ error: "Invalid body" }, 400);

    const quota = await this.read();
    const dailyBudget = Math.max(1000, Number(this.env.AI_DAILY_NEURON_BUDGET) || 10000);
    const stopPercent = Math.min(95, Math.max(50, Number(this.env.AI_BUDGET_STOP_PERCENT) || 85));
    const perClient = Math.max(1, Number(this.env.AI_PER_CLIENT_DAILY) || 12);
    const ceiling = Math.floor((dailyBudget * stopPercent) / 100);

    if (url.pathname === "/reserve") {
      const clientKey = typeof body.clientKey === "string" ? body.clientKey.slice(0, 64) : "unknown";
      const estimated = Math.min(
        500,
        Math.max(1, Number(body.estimatedNeurons) || body.estimated || 1),
      );
      const clientUsed = quota.clients[clientKey] ?? 0;

      if (quota.used + estimated > ceiling) {
        return json({ allowed: false, reason: "daily-budget", used: quota.used, ceiling });
      }
      if (clientUsed >= perClient) {
        return json({ allowed: false, reason: "client-limit", used: quota.used, ceiling });
      }

      quota.used += estimated;
      quota.clients[clientKey] = clientUsed + 1;
      await this.state.storage.put("quota", quota);
      return json({
        allowed: true,
        used: quota.used,
        ceiling,
        remaining: Math.max(0, ceiling - quota.used),
      });
    }

    if (url.pathname === "/record") {
      const actual = Math.min(500, Math.max(0, Number(body.actualNeurons) || 0));
      const estimated = Math.min(500, Math.max(0, Number(body.estimatedNeurons) || 0));
      quota.used = Math.max(0, quota.used + actual - estimated);
      await this.state.storage.put("quota", quota);
      return json({ used: quota.used, ceiling });
    }

    return json({ error: "Not found" }, 404);
  }
}
