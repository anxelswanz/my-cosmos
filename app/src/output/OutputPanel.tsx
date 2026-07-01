// Independent output panel (redesign spec): the agent's streaming output / result
// lives here, NOT inline in the popup. Docked at the bottom of the canvas.
import { Avatar } from "../lib/Avatar";
import type { Agent, RunState, RunStatus } from "../types";

const STATUS_LABEL: Record<RunStatus, string> = {
  idle: "空闲",
  thinking: "思考中",
  running: "执行中",
  waiting: "等待确认",
  error: "出错",
};

interface Props {
  agent: Agent;
  run: RunState;
  onStop: () => void;
  onClose: () => void;
}

export function OutputPanel({ agent, run, onStop, onClose }: Props) {
  const busy = run.status === "thinking" || run.status === "running";

  return (
    <div className="flex h-56 flex-col border-t border-cosmos-line bg-cosmos-panel">
      <header className="flex items-center justify-between border-b border-cosmos-line px-4 py-2">
        <div className="flex items-center gap-2">
          <Avatar avatar={agent.avatar} identity={agent.id} size={20} />
          <span className="text-sm font-semibold text-cosmos-ink">{agent.name}</span>
          <span className="text-[10px] text-cosmos-muted">{STATUS_LABEL[run.status]}</span>
          {run.costUsd != null && (
            <span className="text-[10px] text-cosmos-muted">· ${run.costUsd.toFixed(4)}</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {busy && (
            <button
              onClick={onStop}
              className="rounded-md border border-cosmos-line px-2 py-1 text-xs font-semibold text-cosmos-error transition hover:bg-cosmos-error/5"
            >
              停止
            </button>
          )}
          <button onClick={onClose} className="text-cosmos-muted hover:text-cosmos-ink" aria-label="关闭输出面板">
            ✕
          </button>
        </div>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
        {run.stream ? (
          <pre className="whitespace-pre-wrap break-words text-xs leading-5 text-cosmos-ink">{run.stream}</pre>
        ) : (
          <p className="text-xs text-cosmos-muted">
            {busy ? "等待输出…" : "还没有输出 —— 在圆圈旁的气泡里给它派个任务。"}
          </p>
        )}
      </div>
    </div>
  );
}
