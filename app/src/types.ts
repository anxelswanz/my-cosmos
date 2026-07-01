// Core data model for v0.1.0 (M1). Mirrors Doc 05 — the M1 subset:
// an agent is a config + a spawnable backend. Teams/workflows/evolution come later.

export type Backend = "claude-code" | "codex" | "astraea" | "raw-api";

export type MemoryStrategy = "none" | "session" | "vector" | "notes";

export interface Agent {
  id: string; // name@team (deterministic identity, P9)
  name: string;
  team: string;
  avatar: string; // "gallery:<n>" | "data:..." (upload) | "" (hash fallback). No emoji.
  backend: Backend;
  provider: string; // model provider — only meaningful for open-source backends
  model: string;
  personality: string;
  memory: MemoryStrategy;
  x: number;
  y: number;
}

// Live run status painted on the canvas (status glow). Not persisted.
export type RunStatus = "idle" | "thinking" | "running" | "waiting" | "error";

export interface RunState {
  status: RunStatus;
  stream: string; // accumulated streamed text from the backend
  costUsd?: number;
}

// Normalized event emitted by the Rust adapter (S5) over the Tauri event bus.
export interface AgentEvent {
  agentId: string;
  kind: "status" | "token" | "tool" | "result" | "error";
  status?: RunStatus;
  text?: string;
  costUsd?: number;
}

// v0.1.0 只真接 astraea；其余后端选择器预留，选中提示未接入。
export const BACKENDS: Backend[] = ["astraea", "claude-code", "codex", "raw-api"];

export const WIRED_BACKENDS: Backend[] = ["astraea"];

// claude-code 用自家凭证，不选 provider；开源/多 provider 后端才需要。
export function needsProvider(backend: Backend): boolean {
  return backend !== "claude-code" && backend !== "codex";
}

// 各后端可选的 model provider（仅 needsProvider 的后端用到）。
export const PROVIDERS: Record<Backend, string[]> = {
  astraea: ["anthropic", "deepseek", "openai", "kimi", "ollama"],
  "raw-api": ["anthropic", "openai", "deepseek"],
  "claude-code": [],
  codex: [],
};

export const MEMORY_STRATEGIES: MemoryStrategy[] = ["none", "session", "vector", "notes"];

// Sensible default model per backend (just hints for the popup dropdown).
export const DEFAULT_MODELS: Record<Backend, string[]> = {
  "claude-code": ["claude-opus-4-8", "claude-sonnet-4-6", "claude-haiku-4-5"],
  codex: ["gpt-5-codex", "o4-mini"],
  astraea: ["deepseek-v4-pro", "deepseek-v4-flash"],
  "raw-api": ["claude-opus-4-8", "gpt-5-codex", "deepseek-v4-pro"],
};
