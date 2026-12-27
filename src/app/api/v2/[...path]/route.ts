import { NextResponse, type NextRequest } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const ALLOWED_METHODS = new Set(["GET", "POST", "PUT", "DELETE"]);
const SAFE_PATH = /^[a-z0-9/-]{1,64}$/u;

// Forwards same-site /api/v2/* calls to the API worker, adding the visitor IP the worker rate-limits on.
async function forward(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const base = process.env.API_WORKER_URL?.replace(/\/+$/u, "");
  const proxyKey = process.env.API_PROXY_KEY;
  if (!base || !proxyKey || !ALLOWED_METHODS.has(request.method)) {
    return NextResponse.json({ error: "Grownup accounts are not available yet." }, { status: 503 });
  }

  const { path } = await context.params;
  const target = path.join("/");
  if (!SAFE_PATH.test(target)) return NextResponse.json({ error: "Not found." }, { status: 404 });

  const headers = new Headers({
    "x-kb-proxy-key": proxyKey,
    "x-kb-client-ip": request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown",
  });
  for (const name of ["content-type", "cookie", "origin"]) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }

  try {
    const upstream = await fetch(`${base}/v2/${target}`, {
      method: request.method,
      headers,
      body: request.method === "GET" ? undefined : await request.text(),
      signal: AbortSignal.timeout(15000),
      redirect: "manual",
    });
    const response = new NextResponse(await upstream.text(), {
      status: upstream.status,
      headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "private, no-store" },
    });
    const retryAfter = upstream.headers.get("retry-after");
    if (retryAfter) response.headers.set("retry-after", retryAfter);
    for (const cookie of upstream.headers.getSetCookie()) response.headers.append("set-cookie", cookie);
    return response;
  } catch {
    return NextResponse.json({ error: "Grownup accounts are unavailable right now." }, { status: 502 });
  }
}

export { forward as GET, forward as POST, forward as PUT, forward as DELETE };
