interface FeatureMetric {
  requests: number;
  reserved: number;
  actual: number;
  cached: number;
}

interface QuotaState {
  day: string;
  used: number;
  clients: Record<string, number>;
  features: Record<string, FeatureMetric>;
  denials: Record<string, number>;
  failures: Record<string, number>;
}

interface QuotaEnv {
  AI_DAILY_NEURON_BUDGET?: string;
  AI_BUDGET_STOP_PERCENT?: string;
  AI_PER_CLIENT_DAILY?: string;
}

function metricFor(state: QuotaState, feature: string): FeatureMetric {
  const key = /^(passage_help|word_help|story_help|companion_followup)$/u.test(feature)
    ? feature
    : "unknown";
  const existing = state.features[key];
  if (existing) return existing;
  const created = { requests: 0, reserved: 0, actual: 0, cached: 0 };
  state.features[key] = created;
  return created;
}

function json(value: unknown, status = 200): Response {
  return new Response(JSON.stringify(value), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

/** The part of DurableObjectState used here, so the counter can be tested without Cloudflare. */
interface QuotaStore {
  storage: {
    get<T>(key: string): Promise<T | undefined>;
    put(key: string, value: unknown): Promise<void>;
  };
}

export class QuotaDO {
  private readonly state: QuotaStore;
  private readonly env: QuotaEnv;

  constructor(state: QuotaStore, env: QuotaEnv) {
    this.state = state;
    this.env = env;
  }

  private async read(): Promise<QuotaState> {
    const stored = await this.state.storage.get<QuotaState>("quota");
    if (!stored || stored.day !== today()) {
      // Fresh objects each time: a shared one would carry counts over into the next day.
      return { day: today(), used: 0, clients: {}, features: {}, denials: {}, failures: {} };
    }
    return {
      ...stored,
      features: stored.features ?? {},
      denials: stored.denials ?? {},
      failures: stored.failures ?? {},
    };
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
        features: quota.features,
        denials: quota.denials,
        failures: quota.failures,
      });
    }
    if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);

    const body = (await request.json().catch(() => null)) as
      | {
          clientKey?: string;
          estimatedNeurons?: number;
          actualNeurons?: number;
          estimated?: number;
          feature?: string;
          cached?: boolean;
          failure?: string;
        }
      | null;
    if (!body) return json({ error: "Invalid body" }, 400);

    const quota = await this.read();
    const feature = typeof body.feature === "string" ? body.feature : "unknown";
    const featureMetric = metricFor(quota, feature);
    const dailyBudget = Math.max(1000, Number(this.env.AI_DAILY_NEURON_BUDGET) || 10000);
    const stopPercent = Math.min(95, Math.max(50, Number(this.env.AI_BUDGET_STOP_PERCENT) || 85));
    const perClient = Math.max(1, Number(this.env.AI_PER_CLIENT_DAILY) || 12);
    const ceiling = Math.floor((dailyBudget * stopPercent) / 100);

    if (url.pathname === "/metric") {
      if (body.cached === true) featureMetric.cached += 1;
      await this.state.storage.put("quota", quota);
      return json({ recorded: true });
    }

    if (url.pathname === "/reserve") {
      const clientKey = typeof body.clientKey === "string" ? body.clientKey.slice(0, 64) : "unknown";
      const estimated = Math.min(
        500,
        Math.max(1, Number(body.estimatedNeurons) || body.estimated || 1),
      );
      const clientUsed = quota.clients[clientKey] ?? 0;

      if (quota.used + estimated > ceiling) {
        quota.denials["daily-budget"] = (quota.denials["daily-budget"] ?? 0) + 1;
        await this.state.storage.put("quota", quota);
        return json({ allowed: false, reason: "daily-budget", used: quota.used, ceiling });
      }
      if (clientUsed >= perClient) {
        quota.denials["client-limit"] = (quota.denials["client-limit"] ?? 0) + 1;
        await this.state.storage.put("quota", quota);
        return json({ allowed: false, reason: "client-limit", used: quota.used, ceiling });
      }

      quota.used += estimated;
      quota.clients[clientKey] = clientUsed + 1;
      featureMetric.requests += 1;
      featureMetric.reserved += estimated;
      await this.state.storage.put("quota", quota);
      return json({
        allowed: true,
        used: quota.used,
        ceiling,
        remaining: Math.max(0, ceiling - quota.used),
      });
    }

    if (url.pathname === "/failure") {
      const reason =
        typeof body.failure === "string" &&
        /^(safety|quota|unavailable|invalid-output|guard)$/u.test(body.failure)
          ? body.failure
          : "unknown";
      quota.failures[reason] = (quota.failures[reason] ?? 0) + 1;
      await this.state.storage.put("quota", quota);
      return json({ recorded: true });
    }

    if (url.pathname === "/record") {
      const actual = Math.min(500, Math.max(0, Number(body.actualNeurons) || 0));
      const estimated = Math.min(500, Math.max(0, Number(body.estimatedNeurons) || 0));
      quota.used = Math.max(0, quota.used + actual - estimated);
      featureMetric.actual += actual;
      await this.state.storage.put("quota", quota);
      return json({ used: quota.used, ceiling });
    }

    return json({ error: "Not found" }, 404);
  }
}
