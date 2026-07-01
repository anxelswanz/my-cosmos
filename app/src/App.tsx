import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Background,
  BackgroundVariant,
  Controls,
  ReactFlow,
  ReactFlowProvider,
  useNodesState,
  useReactFlow,
  type Node,
} from "@xyflow/react";
import { AgentNode } from "./canvas/AgentNode";
import { AgentsList } from "./canvas/AgentsList";
import { CanvasProvider, IDLE_RUN } from "./canvas/CanvasContext";
import { AdvancedConfigModal } from "./config/AdvancedConfigModal";
import { OutputPanel } from "./output/OutputPanel";
import {
  deleteAgent,
  hasApiKey,
  listAgents,
  onAgentEvent,
  saveAgent,
  setApiKey,
  stopAgent,
  talkToAgent,
} from "./lib/api";
import { DEFAULT_MODELS, PROVIDERS, needsProvider, type Agent, type RunState } from "./types";

// Node objects carry only an id; everything dynamic comes from CanvasContext, so the
// nodes array changes only on add/delete/drag — never on run-status or selection.
function toNode(agent: Agent, selected = false): Node {
  return { id: agent.id, type: "agent", position: { x: agent.x, y: agent.y }, data: {}, selected };
}

function Canvas() {
  const nodeTypes = useMemo(() => ({ agent: AgentNode }), []);
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [runStates, setRunStates] = useState<Record<string, RunState>>({});
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [advancedId, setAdvancedId] = useState<string | null>(null);
  const [showOutput, setShowOutput] = useState(false);
  const [hasKey, setHasKey] = useState(false);
  const rf = useReactFlow();

  const agentsById = useMemo(() => new Map(agents.map((a) => [a.id, a])), [agents]);

  const onSendTask = useCallback((id: string, prompt: string) => {
    setRunStates((prev) => ({ ...prev, [id]: { status: "thinking", stream: "" } }));
    setSelectedId(id);
    setShowOutput(true);
    talkToAgent(id, prompt).catch((e) =>
      setRunStates((prev) => ({ ...prev, [id]: { status: "error", stream: `⚠ ${String(e)}` } })),
    );
  }, []);

  const onQuickChange = useCallback((id: string, patch: Partial<Agent>) => {
    setAgents((prev) => {
      const agent = prev.find((a) => a.id === id);
      if (!agent) return prev;
      const next = { ...agent, ...patch };
      saveAgent(next);
      return prev.map((a) => (a.id === id ? next : a));
    });
  }, []);

  const onOpenAdvanced = useCallback((id: string) => {
    setAdvancedId(id);
    hasApiKey(id).then(setHasKey);
  }, []);

  // Initial load + subscribe to the normalized event stream.
  useEffect(() => {
    listAgents().then((loaded) => {
      setAgents(loaded);
      setNodes(loaded.map((a) => toNode(a)));
    });
    const unlisten = onAgentEvent((ev) => {
      setRunStates((prev) => {
        const cur = prev[ev.agentId] ?? IDLE_RUN;
        const next: RunState = { ...cur };
        if (ev.kind === "status" && ev.status) next.status = ev.status;
        if (ev.kind === "token" && ev.text) next.stream = cur.stream + ev.text;
        if (ev.kind === "tool" && ev.text) next.stream = `${cur.stream}\n[tool ${ev.text}]\n`;
        if (ev.kind === "result") {
          if (ev.text) next.stream = cur.stream ? `${cur.stream}\n${ev.text}` : ev.text;
          if (ev.status) next.status = ev.status;
          if (ev.costUsd != null) next.costUsd = ev.costUsd;
        }
        if (ev.kind === "error") {
          next.status = "error";
          next.stream = `${cur.stream}\n⚠ ${ev.text ?? ""}\n`;
        }
        return { ...prev, [ev.agentId]: next };
      });
    });
    return () => {
      unlisten.then((f) => f());
    };
  }, [setNodes]);

  const persistPosition = useCallback((_: unknown, node: Node) => {
    setAgents((prev) => {
      const agent = prev.find((a) => a.id === node.id);
      if (!agent) return prev;
      const moved = { ...agent, x: node.position.x, y: node.position.y };
      saveAgent(moved);
      return prev.map((a) => (a.id === moved.id ? moved : a));
    });
  }, []);

  const locate = useCallback(
    (id: string) => {
      const node = rf.getNode(id);
      if (!node) return;
      const w = node.measured?.width ?? 64;
      const h = node.measured?.height ?? 64;
      rf.setCenter(node.position.x + w / 2, node.position.y + h / 2, { zoom: 1.2, duration: 500 });
      setSelectedId(id);
      setNodes((nds) => nds.map((n) => ({ ...n, selected: n.id === id })));
    },
    [rf, setNodes],
  );

  function addAgent() {
    const n = agents.length + 1;
    const name = `agent-${n}`;
    const backend = "astraea" as const;
    const agent: Agent = {
      id: `${name}@cosmos`,
      name,
      team: "cosmos",
      avatar: "",
      backend,
      provider: needsProvider(backend) ? PROVIDERS[backend][0] : "",
      model: DEFAULT_MODELS[backend][0],
      personality: "",
      memory: "session",
      x: 160 + (n % 4) * 200,
      y: 140 + Math.floor(n / 4) * 180,
    };
    saveAgent(agent).then(() => {
      setAgents((prev) => [...prev, agent]);
      setNodes((nds) => [...nds.map((x) => ({ ...x, selected: false })), toNode(agent, true)]);
      setSelectedId(agent.id);
    });
  }

  function onSaveAdvanced(draft: Agent, apiKey: string | null) {
    saveAgent(draft).then(() => {
      if (apiKey != null) setApiKey(draft.id, apiKey).then(() => setHasKey(apiKey.length > 0));
      setAgents((prev) => prev.map((a) => (a.id === draft.id ? draft : a)));
    });
  }

  function onDelete(id: string) {
    deleteAgent(id).then(() => {
      setAgents((prev) => prev.filter((a) => a.id !== id));
      setNodes((nds) => nds.filter((n) => n.id !== id));
      if (selectedId === id) setSelectedId(null);
      if (advancedId === id) setAdvancedId(null);
    });
  }

  function onStop() {
    if (!selectedId) return;
    const id = selectedId;
    stopAgent(id);
    setRunStates((prev) => ({ ...prev, [id]: { ...(prev[id] ?? IDLE_RUN), status: "idle" } }));
  }

  const advancedAgent = agents.find((a) => a.id === advancedId) ?? null;
  const outputAgent = agents.find((a) => a.id === selectedId) ?? null;
  const outputRun = (selectedId && runStates[selectedId]) || IDLE_RUN;

  return (
    <div className="flex h-screen flex-col bg-cosmos-bg text-cosmos-ink">
      <header className="flex items-center justify-between border-b border-cosmos-line bg-cosmos-panel px-6 py-3">
        <div className="flex items-baseline gap-2">
          <span className="text-base font-bold tracking-tight">MyCosmos</span>
          <span className="text-xs text-cosmos-muted">v0.1.0 · 画布</span>
        </div>
        <div className="flex items-center gap-2">
          <AgentsList agents={agents} onLocate={locate} />
          <button
            onClick={addAgent}
            className="rounded-lg bg-cosmos-ink px-3.5 py-1.5 text-sm font-semibold text-white transition hover:opacity-90"
          >
            + Agent
          </button>
        </div>
      </header>

      <div className="relative min-h-0 flex-1">
        {agents.length === 0 && (
          <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center">
            <p className="text-sm text-cosmos-muted">画布是空的 — 点右上角「+ Agent」放一个圆圈进来</p>
          </div>
        )}
        <CanvasProvider value={{ agentsById, runStates, onSendTask, onQuickChange, onOpenAdvanced }}>
          <ReactFlow
            nodes={nodes}
            onNodesChange={onNodesChange}
            onNodeDragStop={persistPosition}
            onNodeClick={(_, node) => setSelectedId(node.id)}
            onPaneClick={() => setSelectedId(null)}
            nodeTypes={nodeTypes}
            fitView
            proOptions={{ hideAttribution: true }}
          >
            <Background variant={BackgroundVariant.Dots} gap={28} size={1} color="#e0e0dd" />
            <Controls showInteractive={false} />
          </ReactFlow>
        </CanvasProvider>
      </div>

      {showOutput && outputAgent && (
        <OutputPanel agent={outputAgent} run={outputRun} onStop={onStop} onClose={() => setShowOutput(false)} />
      )}

      {advancedAgent && (
        <AdvancedConfigModal
          agent={advancedAgent}
          hasKey={hasKey}
          onSave={onSaveAdvanced}
          onDelete={onDelete}
          onClose={() => setAdvancedId(null)}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ReactFlowProvider>
      <Canvas />
    </ReactFlowProvider>
  );
}
