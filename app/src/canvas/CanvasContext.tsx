// Canvas context: feeds live run state + config + callbacks to nodes WITHOUT
// rebuilding the ReactFlow `nodes` array. Rebuilding nodes on every token/selection
// change replaces node identities mid-interaction and sticks the node to the cursor.
// The nodes array now changes only structurally (add / delete / drag).
import { createContext, useContext } from "react";
import type { Agent, RunState } from "../types";

export interface CanvasCtx {
  agentsById: Map<string, Agent>;
  runStates: Record<string, RunState>;
  onSendTask: (id: string, prompt: string) => void;
  onQuickChange: (id: string, patch: Partial<Agent>) => void;
  onOpenAdvanced: (id: string) => void;
}

const Ctx = createContext<CanvasCtx | null>(null);

export const CanvasProvider = Ctx.Provider;

export function useCanvas(): CanvasCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useCanvas must be used within CanvasProvider");
  return ctx;
}

export const IDLE_RUN: RunState = { status: "idle", stream: "" };
