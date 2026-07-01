// Header control: an icon that opens a list of every agent. Clicking one centers
// the canvas on it (and selects it). Handy when the canvas is large / scrolled away.
import { useEffect, useRef, useState } from "react";
import { Avatar } from "../lib/Avatar";
import type { Agent } from "../types";

export function AgentsList({ agents, onLocate }: { agents: Agent[]; onLocate: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onDoc(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1.5 rounded-lg border border-cosmos-line px-3 py-1.5 text-sm text-cosmos-ink transition hover:bg-cosmos-bg"
        title="所有 Agent"
      >
        <span aria-hidden>☰</span>
        <span className="text-xs text-cosmos-muted">{agents.length}</span>
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-1.5 max-h-80 w-64 overflow-y-auto rounded-xl border border-cosmos-line bg-cosmos-panel py-1 shadow-popup">
          {agents.length === 0 ? (
            <p className="px-3 py-2 text-xs text-cosmos-muted">还没有 Agent</p>
          ) : (
            agents.map((a) => (
              <button
                key={a.id}
                onClick={() => {
                  onLocate(a.id);
                  setOpen(false);
                }}
                className="flex w-full items-center gap-2.5 px-3 py-2 text-left transition hover:bg-cosmos-bg"
              >
                <Avatar avatar={a.avatar} identity={a.id} size={24} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm text-cosmos-ink">{a.name}</span>
                  <span className="block truncate text-[10px] text-cosmos-muted">{a.backend}</span>
                </span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
