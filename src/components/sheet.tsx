"use client";

import { X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";

/** Modal panel built on <dialog>, so focus trapping and Escape come from the browser. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog ref={ref} className="sheet" aria-label={title} data-focus-scope onClose={onClose}>
      <header>
        <h2>{title}</h2>
        <button type="button" className="round-button" aria-label="Close" onClick={onClose}><X /></button>
      </header>
      <div className="sheet-body">{children}</div>
    </dialog>
  );
}
