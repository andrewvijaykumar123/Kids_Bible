// Light read-only load test. Usage: node scripts/load-test.mjs [baseUrl] [requestsPerTarget] [concurrency]
// Only GET requests; never touches endpoints that send email.
const base = (process.argv[2] ?? "https://kids-bible-eight.vercel.app").replace(/\/+$/u, "");
const total = Number(process.argv[3] ?? 300);
const concurrency = Number(process.argv[4] ?? 10);
const targets = ["/", "/bible/web/genesis/1.json", "/privacy", "/api/health", "/api/v2/session"];

function percentile(sorted, p) {
  return sorted[Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length))];
}

let failed = false;
for (const path of targets) {
  const times = [];
  const statuses = new Map();
  let next = 0;
  const started = performance.now();

  async function worker() {
    while (next < total) {
      next += 1;
      const begin = performance.now();
      try {
        const response = await fetch(base + path, { signal: AbortSignal.timeout(20_000) });
        await response.arrayBuffer();
        statuses.set(response.status, (statuses.get(response.status) ?? 0) + 1);
      } catch {
        statuses.set("error", (statuses.get("error") ?? 0) + 1);
      }
      times.push(performance.now() - begin);
    }
  }

  await Promise.all(Array.from({ length: concurrency }, worker));
  const seconds = (performance.now() - started) / 1000;
  times.sort((a, b) => a - b);
  const ok = statuses.get(200) ?? 0;
  const rate = ok / total;
  if (rate < 0.99) failed = true;
  console.log(
    `${path.padEnd(28)} ok ${(rate * 100).toFixed(1)}%  p50 ${percentile(times, 50).toFixed(0)}ms  p95 ${percentile(times, 95).toFixed(0)}ms  ${(total / seconds).toFixed(0)} req/s  ${JSON.stringify(Object.fromEntries(statuses))}`,
  );
}
process.exit(failed ? 1 : 0);
