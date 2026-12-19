"use client";

import { Download, Share2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { SCRIPTURES, SCRIPTURE_TRANSLATION } from "@/content/scriptures";

const SIZE = { w: 1080, h: 1350 };

const LOOKS = [
  { id: "dawn", label: "Dawn", top: "#fbe3b0", bottom: "#f2a98e", ink: "#3a1f14", sun: "#fff4d6" },
  { id: "meadow", label: "Meadow", top: "#e3f0d8", bottom: "#8db79a", ink: "#14352a", sun: "#fffbe8" },
  { id: "sky", label: "Sky", top: "#d6ecf5", bottom: "#7fa9d6", ink: "#10304a", sun: "#ffffff" },
  { id: "night", label: "Night", top: "#1d2b52", bottom: "#0d1530", ink: "#fff6df", sun: "#f3c969" },
] as const;

type Look = (typeof LOOKS)[number];

function wrap(ctx: CanvasRenderingContext2D, text: string, width: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/u)) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > width && line) {
      lines.push(line);
      line = word;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

function draw(canvas: HTMLCanvasElement, text: string, reference: string, look: Look) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  canvas.width = SIZE.w;
  canvas.height = SIZE.h;
  const bg = ctx.createLinearGradient(0, 0, 0, SIZE.h);
  bg.addColorStop(0, look.top);
  bg.addColorStop(1, look.bottom);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, SIZE.w, SIZE.h);

  const glow = ctx.createRadialGradient(SIZE.w / 2, 250, 20, SIZE.w / 2, 250, 420);
  glow.addColorStop(0, look.sun);
  glow.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, SIZE.w, 700);

  ctx.fillStyle = look.sun;
  ctx.beginPath();
  ctx.arc(SIZE.w / 2, 250, 78, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = look.ink;
  ctx.textAlign = "center";
  let size = 68;
  let lines: string[] = [];
  do {
    ctx.font = `600 ${size}px Georgia, "Times New Roman", serif`;
    lines = wrap(ctx, `“${text}”`, SIZE.w - 200);
    size -= 4;
  } while (lines.length * (size + 22) > 640 && size > 32);
  const lineHeight = size + 22;
  const startY = 470 + (640 - lines.length * lineHeight) / 2;
  lines.forEach((line, index) => ctx.fillText(line, SIZE.w / 2, startY + index * lineHeight));

  ctx.font = `700 46px Georgia, serif`;
  ctx.fillText(reference, SIZE.w / 2, 1170);
  ctx.globalAlpha = 0.75;
  ctx.font = `600 28px "Segoe UI", Arial, sans-serif`;
  ctx.fillText(`${SCRIPTURE_TRANSLATION}  ·  Kids Bible`, SIZE.w / 2, 1240);
  ctx.globalAlpha = 1;
}

export function VerseCards({ initialId }: { initialId?: string }) {
  const first = SCRIPTURES.find((item) => item.id === initialId) ?? SCRIPTURES[0];
  const [id, setId] = useState(first.id);
  const [lookId, setLookId] = useState<Look["id"]>("dawn");
  const [canShare, setCanShare] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const verse = SCRIPTURES.find((item) => item.id === id) ?? first;
  const look = LOOKS.find((item) => item.id === lookId) ?? LOOKS[0];

  useEffect(() => {
    if (canvas.current) draw(canvas.current, verse.text, verse.reference, look);
  }, [verse, look]);

  useEffect(() => {
    const id = window.setTimeout(() => setCanShare(typeof navigator.share === "function"), 0);
    return () => window.clearTimeout(id);
  }, []);

  const toBlob = useCallback(
    () => new Promise<Blob | null>((resolve) => canvas.current?.toBlob(resolve, "image/png")),
    [],
  );

  const download = async () => {
    const blob = await toBlob();
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${verse.id}-verse-card.png`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  const share = async () => {
    const blob = await toBlob();
    if (!blob) return;
    const file = new File([blob], `${verse.id}.png`, { type: "image/png" });
    try {
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: verse.reference });
      else await navigator.share({ title: verse.reference, text: `“${verse.text}” ${verse.reference}` });
    } catch {
      /* the share sheet was dismissed */
    }
  };

  return (
    <div className="jy-page cards-page">
      <header className="jy-head">
        <span className="eyebrow">Verse cards</span>
        <h1>Make a verse card to share.</h1>
        <p>Pick a verse and a look, then save it or send it to someone who needs a kind word today.</p>
      </header>

      <div className="cards-layout">
        <canvas
          ref={canvas}
          className="cards-canvas"
          role="img"
          aria-label={`${verse.reference}: ${verse.text}`}
        />
        <div className="cards-controls">
          <label className="field-label" htmlFor="card-verse">Verse</label>
          <select id="card-verse" className="text-input" value={id} onChange={(event) => setId(event.target.value)}>
            {SCRIPTURES.map((item) => (
              <option key={item.id} value={item.id}>{item.reference}</option>
            ))}
          </select>
          <span className="field-label">Look</span>
          <div className="journal-kinds" role="group" aria-label="Card look">
            {LOOKS.map((item) => (
              <button key={item.id} type="button" className="chip" aria-pressed={lookId === item.id} onClick={() => setLookId(item.id)}>
                {item.label}
              </button>
            ))}
          </div>
          <div className="plan-actions">
            <button type="button" className="button button-primary" onClick={download}>
              <Download size={16} aria-hidden="true" /> Save picture
            </button>
            {canShare && (
              <button type="button" className="button button-soft" onClick={share}>
                <Share2 size={16} aria-hidden="true" /> Share
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
