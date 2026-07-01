// Team MCP server: exposes the file-backed team store as MCP tools so ANY
// MCP-capable agent (astraea, claude-code, codex) can join a team and communicate
// with zero source changes. Hosted by MyCosmos; identity is injected per agent.

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { TeamStore } from "./store.ts";

export interface TeamServerIdentity {
  store: TeamStore;
  session: string;
  agentName: string;
}

const structuredMessage = z.discriminatedUnion("type", [
  z.object({ type: z.literal("shutdown_request"), requestId: z.string(), reason: z.string().optional() }),
  z.object({ type: z.literal("shutdown_response"), requestId: z.string(), approve: z.boolean(), reason: z.string().optional() }),
  z.object({ type: z.literal("plan_approval_response"), requestId: z.string(), approve: z.boolean(), feedback: z.string().optional() }),
]);

function ok(data: unknown) {
  return { content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }] };
}

function fail(message: string) {
  return { content: [{ type: "text" as const, text: message }], isError: true };
}

export function createTeamServer({ store, session, agentName }: TeamServerIdentity): McpServer {
  const server = new McpServer({ name: "mycosmos-team", version: "0.1.0" });

  server.registerTool(
    "send_message",
    {
      title: "Send a message to a teammate",
      description:
        'Send to a teammate name, or "*" to broadcast (expensive — use sparingly). ' +
        "Plain-text messages MUST include a 5-10 word `summary`. " +
        "Control-flow (shutdown/plan) travels as a structured `message` object and cannot be broadcast.",
      inputSchema: {
        to: z.string(),
        summary: z.string().optional(),
        message: z.union([z.string(), structuredMessage]),
      },
    },
    async ({ to, summary, message }) => {
      try {
        await store.sendMessage(session, { from: agentName, to, summary, body: message });
        return ok({ delivered: true });
      } catch (e) {
        return fail(e instanceof Error ? e.message : String(e));
      }
    },
  );

  server.registerTool(
    "receive_messages",
    {
      title: "Read your unread messages",
      description: "Return your unread inbox messages and mark them read.",
      inputSchema: {},
    },
    async () => {
      const inbox = await store.readInbox(session, agentName);
      const unread = inbox.filter((m) => !m.read);
      if (unread.length > 0) {
        await store.markRead(session, agentName, unread.map((m) => m.id));
      }
      return ok(unread);
    },
  );

  server.registerTool(
    "list_peers",
    {
      title: "List teammates",
      description: "List the team roster (name, role, active status). Discover who to message.",
      inputSchema: {},
    },
    async () => {
      const registry = await store.readRegistry(session);
      return ok(
        registry.members.map((m) => ({
          name: m.name,
          agentId: m.agentId,
          agentType: m.agentType,
          isActive: m.isActive,
        })),
      );
    },
  );

  server.registerTool(
    "get_registry",
    {
      title: "Read the full team registry",
      description: "Read the complete team topology (registry.json): leader + all members.",
      inputSchema: {},
    },
    async () => ok(await store.readRegistry(session)),
  );

  return server;
}
