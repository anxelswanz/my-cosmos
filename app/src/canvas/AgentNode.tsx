// An agent on the canvas is a single circle (avatar + name) with a status glow.
// When selected, a small popup (NodeToolbar) appears beside it — that's where you
// give it a task and do quick config. No emoji: the avatar is an image.
//
// Everything dynamic (agent config, run state, callbacks) comes from CanvasContext,
// so live updates never rebuild the ReactFlow nodes array (which would break dragging).
import { Handle, NodeToolbar, Position, type NodeProps } from "@xyflow/react";
import { Avatar } from "../lib/Avatar";
import { AgentPopup } from "./AgentPopup";
import { IDLE_RUN, useCanvas } from "./CanvasContext";
import type { RunStatus } from "../types";

const STATUS_COLOR: Record<RunStatus, string> = {
  idle: "#c7c7cc",
  thinking: "#5b54e6",
  running: "#1bbf83",
  waiting: "#f0a020",
  error: "#e5484d",
};

const STATUS_LABEL: Record<RunStatus, string> = {
  idle: "",
  thinking: "思考中",
  running: "执行中",
  waiting: "等待确认",
  error: "出错",
};

export function AgentNode({ id, selected }: NodeProps) {
  const { agentsById, runStates, onSendTask, onQuickChange, onOpenAdvanced } = useCanvas();
  const agent = agentsById.get(id);
  if (!agent) return null;

  const run = runStates[id] ?? IDLE_RUN;
  const status = run.status;
  const color = STATUS_COLOR[status];
  const active = status !== "idle";

  return (
    <div className="flex select-none flex-col items-center gap-1.5">
      <NodeToolbar isVisible={selected} position={Position.Right} offset={16}>
        <AgentPopup
          agent={agent}
          run={run}
          onSendTask={onSendTask}
          onQuickChange={onQuickChange}
          onOpenAdvanced={onOpenAdvanced}
        />
      </NodeToolbar>

      <div
        className={`grid h-16 w-16 place-items-center rounded-full bg-cosmos-panel shadow-panel transition ${
          active ? "cosmos-glow" : ""
        }`}
        style={{
          border: `2px solid ${selected ? "#5b54e6" : "#e4e4e2"}`,
          ["--glow" as string]: `${color}66`,
        }}
      >
        <Avatar avatar={agent.avatar} identity={agent.id} size={56} />
      </div>
      <div className="flex flex-col items-center leading-tight">
        <span className="text-sm font-semibold text-cosmos-ink">{agent.name}</span>
        <span className="text-[10px] text-cosmos-muted">
          {active ? STATUS_LABEL[status] : agent.backend}
        </span>
      </div>
      <Handle type="target" position={Position.Top} />
      <Handle type="source" position={Position.Bottom} />
    </div>
  );
}
