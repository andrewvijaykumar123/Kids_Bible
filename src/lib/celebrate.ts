import { emitMascot } from "@/lib/mascot-bus";
import { feedback } from "@/lib/sfx";

const COLORS = ["#efbd62", "#e8866d", "#89a58d", "#8dbcc7", "#a99ac1", "#fff3c9"];

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  spin: number;
  color: string;
  kind: "paper" | "star" | "spark";
  life: number;
}

function starPath(ctx: CanvasRenderingContext2D, r: number): void {
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const radius = i % 2 ? r * 0.45 : r;
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
  }
  ctx.closePath();
}

function burst(parts: Particle[], x: number, y: number, count: number, kind: Particle["kind"], power: number): void {
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const speed = Math.random() * power;
    parts.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - (kind === "paper" ? power * 0.6 : 0),
      size: kind === "spark" ? 2 + Math.random() * 2 : 6 + Math.random() * 7,
      spin: Math.random() * Math.PI,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      kind,
      life: kind === "spark" ? 0.9 : 1.4,
    });
  }
}

/** Celebration with sound, haptics and the mascot; particle volume follows the motion tier. */
export function celebrate(): void {
  if (typeof document === "undefined") return;
  feedback("cheer");
  emitMascot("cheer");
  const root = document.documentElement.dataset;
  if (root.motion === "reduced" || root.motion === "off" || root.tier === "minimal") return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const full = root.tier === "full";
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:120";
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = w * ratio;
  canvas.height = h * ratio;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  document.body.append(canvas);
  ctx.scale(ratio, ratio);

  const parts: Particle[] = [];
  burst(parts, w / 2, h * 0.6, full ? 70 : 36, "paper", 12);
  burst(parts, w / 2, h * 0.55, full ? 14 : 6, "star", 9);
  const shots = full ? [260, 520, 780] : [];
  const timers = shots.map((delay, i) =>
    window.setTimeout(() => burst(parts, w * (0.25 + 0.25 * i), h * (0.25 + 0.08 * i), 40, "spark", 7), delay),
  );

  const start = performance.now();
  let last = start;
  const frame = (now: number) => {
    const dt = Math.min((now - last) / 16.7, 3);
    last = now;
    ctx.clearRect(0, 0, w, h);
    for (const p of parts) {
      p.vy += (p.kind === "spark" ? 0.12 : 0.35) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.spin += 0.2 * dt;
      p.life -= 0.0095 * dt;
      if (p.life <= 0) continue;
      ctx.save();
      ctx.globalAlpha = Math.min(1, p.life);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.spin);
      ctx.fillStyle = p.color;
      if (p.kind === "paper") ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      else if (p.kind === "star") {
        starPath(ctx, p.size);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    if (now - start < 2600 && parts.some((p) => p.life > 0)) requestAnimationFrame(frame);
    else {
      timers.forEach(clearTimeout);
      canvas.remove();
    }
  };
  requestAnimationFrame(frame);
}
