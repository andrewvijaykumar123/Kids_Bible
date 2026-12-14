"use client";

import { useRef, useState } from "react";

/** Drag along the screen edge to fly through chapters; release to open one. */
export function ChapterScrubber({
  numbers,
  current,
  label,
  onSelect,
}: {
  numbers: readonly number[];
  current: number;
  label: string;
  onSelect: (chapter: number) => void;
}) {
  const track = useRef<HTMLDivElement>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  if (numbers.length < 2) return null;

  const currentIndex = Math.max(numbers.indexOf(current), 0);
  const shown = dragIndex ?? currentIndex;
  const indexAt = (clientY: number) => {
    const box = track.current?.getBoundingClientRect();
    if (!box) return currentIndex;
    const ratio = Math.min(Math.max((clientY - box.top) / box.height, 0), 1);
    return Math.round(ratio * (numbers.length - 1));
  };
  const top = `${(shown / (numbers.length - 1)) * 100}%`;

  return (
    <div
      ref={track}
      className="scrubber"
      role="slider"
      tabIndex={0}
      aria-label={`${label} chapter`}
      aria-orientation="vertical"
      aria-valuemin={numbers[0]}
      aria-valuemax={numbers[numbers.length - 1]}
      aria-valuenow={current}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        setDragIndex(indexAt(event.clientY));
      }}
      onPointerMove={(event) => {
        if (dragIndex !== null) setDragIndex(indexAt(event.clientY));
      }}
      onPointerUp={() => {
        if (dragIndex !== null) onSelect(numbers[dragIndex]);
        setDragIndex(null);
      }}
      onPointerCancel={() => setDragIndex(null)}
      onKeyDown={(event) => {
        const step = event.key === "ArrowUp" ? -1 : event.key === "ArrowDown" ? 1 : 0;
        if (!step) return;
        event.preventDefault();
        const next = numbers[currentIndex + step];
        if (next) onSelect(next);
      }}
    >
      <span className="scrubber-thumb" style={{ top }} />
      {dragIndex !== null && (
        <span className="scrubber-bubble" style={{ top }}>
          {label} {numbers[dragIndex]}
        </span>
      )}
    </div>
  );
}
