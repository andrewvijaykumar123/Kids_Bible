import { chromium } from "@playwright/test";
const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 1280, height: 700 }, colorScheme: "dark" }); const p = await c.newPage();
for (let i = 0; i < 12; i++) {
  await p.goto("https://kids-bible-eight.vercel.app/welcome", { waitUntil: "networkidle" });
  const r = await p.evaluate(() => ({ logo: document.querySelector(".brand-mark")?.getBoundingClientRect().width, bg: getComputedStyle(document.body).backgroundColor }));
  console.log(i, JSON.stringify(r));
  if (r.logo < 60 && r.bg === "rgb(247, 241, 229)") break;
  await new Promise((x) => setTimeout(x, 25000));
}
await b.close();
