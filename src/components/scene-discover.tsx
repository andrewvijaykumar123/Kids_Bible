"use client";

import { Search } from "lucide-react";
import { useState } from "react";
import type { SceneSpec } from "@/components/scene/spec";
import { PROP_FACTS } from "@/content/prop-facts";
import { emitMascot } from "@/lib/mascot-bus";
import { cn } from "@/lib/utils";

/** Tap an object from the picture to find out how it connects to the Bible. */
export function SceneDiscover({ spec, onPick }: { spec: SceneSpec; onPick: (prop: number | undefined) => void }) {
  const props = [...new Set(spec.props)].slice(0, 6);
  const [open, setOpen] = useState<string | null>(null);
  if (props.length === 0) return null;
  const shown = open ? PROP_FACTS[open as keyof typeof PROP_FACTS] : null;

  return (
    <section className="discover" aria-label="Discover things in the picture">
      <p className="discover-title"><Search size={15} aria-hidden="true" /> Look closer</p>
      <ul className="discover-chips">
        {props.map((id) => (
          <li key={id}>
            <button
              type="button"
              className={cn("discover-chip", open === id && "is-active")}
              aria-pressed={open === id}
              onClick={() => {
                setOpen(open === id ? null : id);
                onPick(open === id ? undefined : spec.props.indexOf(id));
                emitMascot("point");
              }}
            >
              {PROP_FACTS[id].label}
            </button>
          </li>
        ))}
      </ul>
      <div className="discover-fact" aria-live="polite">
        {shown && (
          <p>
            {shown.fact} <small>{shown.reference}</small>
          </p>
        )}
      </div>
    </section>
  );
}
