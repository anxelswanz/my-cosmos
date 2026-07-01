// The small popup that appears BESIDE a selected circle (rendered via NodeToolbar).
// Primary action = give the agent a task; plus quick config (backend / provider / model)
// and a gear that opens the full advanced-config modal. No bottom talk bar, no side panel.
import { useState } from "react";
import type { Agent, Backend, RunState } from "../types";
import { BACKENDS, DEFAULT_MODELS, PROVIDERS, WIRED_BACKENDS, needsProvider } from "../types";

interface Props {
  agent: Agent;
  run: RunState;
  onSendTask: (id: string, prompt: string) => void;
  onQuickChange: (id: string, patch: Partial<Agent>) => void;
  onOpenAdvanced: (id: string) => void;
}

const SELECT =
  "rounded-md border border-cosmos-line bg-cosmos-bg px-2 py-1 text-xs text-cosmos-ink outline-none focus:border-cosmos-accent";

export function AgentPopup({ agent, run, onSendTask, onQuickChange, onOpenAdvanced }: Props) {
  const [task, setTask] = useState("");
  const busy = run.status === "thinking" || run.status === "running";
  const wired = WIRED_BACKENDS.includes(agent.backend);

  function send() {
    const prompt = task.trim();
    if (!prompt || busy) return;
    onSendTask(agent.id, prompt);
    setTask("");
  }

  return (
    <div className="w-[320px] rounded-2xl border border-cosmos-line bg-cosmos-panel p-3 shadow-popup">
      {/* 快速配置 */}
      <div className="mb-2 flex flex-wrap items-center gap-1.5">
        <select
          className={SELECT}
          value={agent.backend}
          onChange={(e) => {
            const backend = e.target.value as Backend;
            const patch: Partial<Agent> = { backend, model: DEFAULT_MODELS[backend][0] };
            if (needsProvider(backend)) patch.provider = PROVIDERS[backend][0];
            onQuickChange(agent.id, patch);
          }}
          title="Agent 后端"
        >
          {BACKENDS.map((b) => (
            <option key={b} value={b}>
              {b}
              {WIRED_BACKENDS.includes(b) ? "" : " (未接入)"}
            </option>
          ))}
        </select>

        {needsProvider(agent.backend) && (
          <select
            className={SELECT}
            value={agent.provider}
            onChange={(e) => onQuickChange(agent.id, { provider: e.target.value })}
            title="Provider"
          >
            {PROVIDERS[agent.backend].map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        )}

        <input
          className={`${SELECT} min-w-0 flex-1`}
          value={agent.model}
          onChange={(e) => onQuickChange(agent.id, { model: e.target.value })}
          placeholder="model"
          title="模型版本"
        />

        <button
          onClick={() => onOpenAdvanced(agent.id)}
          className="rounded-md border border-cosmos-line px-2 py-1 text-xs text-cosmos-muted transition hover:text-cosmos-ink"
          title="高级配置"
          aria-label="高级配置"
        >
          ⚙
        </button>
      </div>

      {/* 任务输入（发消息 = 派任务） */}
      <div className="flex items-end gap-2">
        <textarea
          className="h-16 flex-1 resize-none rounded-xl border border-cosmos-line bg-cosmos-bg px-3 py-2 text-sm text-cosmos-ink outline-none focus:border-cosmos-accent"
          placeholder={`给 ${agent.name} 派个任务…`}
          value={task}
          onChange={(e) => setTask(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send();
            }
          }}
        />
        <button
          onClick={send}
          disabled={!task.trim() || busy}
          className="rounded-xl bg-cosmos-accent px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-40"
        >
          {busy ? "…" : "派活"}
        </button>
      </div>

      {!wired && (
        <p className="mt-2 text-[10px] leading-4 text-cosmos-wait">
          后端 “{agent.backend}” 在 v0.1.0 未接入，仅 astraea 可真正执行。
        </p>
      )}
    </div>
  );
}
