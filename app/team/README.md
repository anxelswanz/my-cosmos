# Team MCP Server（v0.1.0 地基）

MyCosmos 托管的 **Team MCP server**：把「环境媒介式团队通信」（registry + 文件邮箱）暴露成 MCP 工具，任何 MCP-capable 的 agent（astraea / claude-code / codex）挂上它 + 注入身份就能组队通信，**零源码改动**。

## 组成

| 文件 | 职责 |
|------|------|
| `types.ts` | 数据模型：`Registry` / `Member` / `Message` / `StructuredMessage` |
| `store.ts` | 文件后端：`registry.json` + `inboxes/{name}.json`，`proper-lockfile` 保证多进程并发写不丢消息 |
| `mcp-server.ts` | `createTeamServer({store, session, agentName})` → 暴露 4 个工具 |
| `server.ts` | stdio 入口；身份走环境变量，一份二进制服务所有 agent |

## 工具

- `send_message(to, summary?, message)` — 发给队友名或 `*` 广播（贵，慎用）。纯文本必须带 5–10 词 `summary`；控制流（shutdown/plan）走结构化 `message` 对象，且不可广播。
- `receive_messages()` — 拉自己未读并标记已读。
- `list_peers()` — 团队名册（谁在、什么角色）。
- `get_registry()` — 完整拓扑 `registry.json`。

## 数据落点

```
$MYCOSMOS_TEAM_DIR (默认 ~/.my-cosmos)/teams/{session}/
├── registry.json
└── inboxes/{agentName}.json
```

## 注册到 astraea（每个 agent 一个进程，注入身份）

```bash
astraea mcp add --transport stdio \
  -e MYCOSMOS_TEAM_SESSION=create-auth \
  -e MYCOSMOS_AGENT_NAME=researcher \
  team "bun /абс/path/to/app/team/server.ts"
```

> `MYCOSMOS_TEAM_SESSION` + `MYCOSMOS_AGENT_NAME` 是身份，必填；缺则进程退出。
> `MYCOSMOS_TEAM_DIR` 可选，覆盖根目录。

## 测试

```bash
npm test          # = bun test team/
```

覆盖：registry 建读 / 同名去重、邮箱收发 / summary 校验 / 结构化不可广播 / 广播 / markRead / **并发不丢消息**、MCP 工具行为、**真实 stdio 跨进程收发**。

## 待办（后续设计敲定后接）

- MyCosmos 侧 spawn astraea peer 进程 + `astraea mcp add` 自动化 + 身份注入。
- MyCosmos fs-watch team 目录 → 渲染画布圆圈/DAG/光晕。
- 生命周期便捷工具（idle 自报、shutdown 握手）——目前用结构化 `send_message` 已可表达。
- DAG 数据结构与执行、决策机制 FA/CR 落地。
