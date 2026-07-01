// Thin wrappers around the Rust backend (Tauri commands + event bus).
import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import type { Agent, AgentEvent } from "../types";

export async function listAgents(): Promise<Agent[]> {
  return invoke<Agent[]>("list_agents");
}

export async function saveAgent(agent: Agent): Promise<void> {
  await invoke("save_agent", { agent });
}

export async function deleteAgent(id: string): Promise<void> {
  await invoke("delete_agent", { id });
}

// api_key lives in the OS keychain, never in the JSON config (Doc 02 security).
export async function setApiKey(id: string, key: string): Promise<void> {
  await invoke("set_api_key", { id, key });
}

export async function hasApiKey(id: string): Promise<boolean> {
  return invoke<boolean>("has_api_key", { id });
}

// Talk to an agent: spawn its backend with the prompt (S5/S6).
export async function talkToAgent(id: string, prompt: string): Promise<void> {
  await invoke("talk_to_agent", { id, prompt });
}

export async function stopAgent(id: string): Promise<void> {
  await invoke("stop_agent", { id });
}

// Subscribe to the normalized event stream from all adapters (S7).
export async function onAgentEvent(
  handler: (event: AgentEvent) => void,
): Promise<UnlistenFn> {
  return listen<AgentEvent>("agent://event", (e) => handler(e.payload));
}
