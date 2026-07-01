import { afterEach, beforeEach, expect, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { TeamStore } from "./store.ts";
import { createTeamServer } from "./mcp-server.ts";

let root: string;
let store: TeamStore;

beforeEach(async () => {
  root = mkdtempSync(join(tmpdir(), "mycosmos-mcp-"));
  store = new TeamStore(root);
  await store.createTeam("s", { description: "d" });
  await store.addMember("s", { agentId: "lead@s", name: "lead", agentType: "leader", prompt: "p" });
  await store.addMember("s", { agentId: "a@s", name: "a", agentType: "worker", prompt: "p" });
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

/** Connect an MCP client to a Team server bound to one agent identity. */
async function connect(agentName: string): Promise<Client> {
  const server = createTeamServer({ store, session: "s", agentName });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await server.connect(serverTransport);
  const client = new Client({ name: "test", version: "1" });
  await client.connect(clientTransport);
  return client;
}

function textOf(res: { content: Array<{ type: string; text?: string }> }): string {
  const first = res.content[0];
  if (first?.type !== "text" || first.text == null) throw new Error("expected text content");
  return first.text;
}

test("send_message from one agent lands in another's inbox via receive_messages", async () => {
  const lead = await connect("lead");
  await lead.callTool({ name: "send_message", arguments: { to: "a", summary: "查文档", message: "去查登录鉴权文档" } });

  const a = await connect("a");
  const res = (await a.callTool({ name: "receive_messages", arguments: {} })) as {
    content: Array<{ type: string; text?: string }>;
  };
  const messages = JSON.parse(textOf(res));
  expect(messages).toHaveLength(1);
  expect(messages[0].from).toBe("lead");
  expect(messages[0].body).toBe("去查登录鉴权文档");
});

test("receive_messages only returns unread — second call is empty", async () => {
  const lead = await connect("lead");
  await lead.callTool({ name: "send_message", arguments: { to: "a", summary: "s", message: "hi" } });

  const a = await connect("a");
  await a.callTool({ name: "receive_messages", arguments: {} });
  const second = (await a.callTool({ name: "receive_messages", arguments: {} })) as {
    content: Array<{ type: string; text?: string }>;
  };
  expect(JSON.parse(textOf(second))).toHaveLength(0);
});

test("list_peers returns the team roster", async () => {
  const lead = await connect("lead");
  const res = (await lead.callTool({ name: "list_peers", arguments: {} })) as {
    content: Array<{ type: string; text?: string }>;
  };
  const peers = JSON.parse(textOf(res));
  expect(peers.map((p: { name: string }) => p.name).sort()).toEqual(["a", "lead"]);
});

test("send_message rejects plain text without a summary", async () => {
  const lead = await connect("lead");
  const res = (await lead.callTool({ name: "send_message", arguments: { to: "a", message: "no summary" } })) as {
    isError?: boolean;
    content: Array<{ type: string; text?: string }>;
  };
  expect(res.isError).toBe(true);
  expect(textOf(res)).toMatch(/summary/);
});
