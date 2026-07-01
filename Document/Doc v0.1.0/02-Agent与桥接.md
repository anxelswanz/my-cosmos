# 02 · Agent 与桥接

> 回答三件事:画布上一个圆圈到底是什么?怎么配置它?异构后端怎么统一接进来(bridge)?

---

## Agent = 一个圆圈

画布上每个 agent 只显示一个**圆圈头像**。它是一个配置 + 一个可被拉起的后端 + 一份私有记忆。

```
        ╭───────╮
        │  🜂   │   ← avatar(圆圈头像)
        ╰───────╯
         researcher        ← name(确定性身份 researcher@cosmos)
```

点击圆圈 → 旁边弹出**配置 popup**(小弹窗),字段如下:

| 字段 | 说明 |
|------|------|
| `backend` | 连接哪种 agent:`claude-code` / `codex` / `astraea` / `raw-api` |
| `model` | 用什么模型(随 backend 给候选) |
| `api_key` | 凭证(本地加密存储,不出机器) |
| `avatar` | 头像(emoji / 上传图 / 生成) |
| `name` | 显示名 → 生成 `name@team` 身份 |
| `personality` | 人格 / system prompt(可手写,也可被演化引擎改写) |
| `memory.strategy` | 记忆策略(见下)|
| `tools` / `permissions` | 可用工具与权限范围(默认遵守 8–12 上限,P6) |

---

## 记忆模式:每个 agent 一个私有库 + 可选策略

每个 agent 拥有**独立私有记忆库**,默认对其他 agent 不可见(P2 隔离)。库的"记忆策略"可逐 agent 配置:

| 策略 | 行为 | 适合 |
|------|------|------|
| `none` | 无记忆,每次从零 | 一次性工具型 agent |
| `session` | 短期会话记忆,任务内有效 | 多数执行型队友 |
| `vector` | 长期向量记忆,跨任务语义检索 | 研究/知识型 agent |
| `notes` | 结构化笔记(可读 markdown 条目) | 需要可审计长期经验的角色 |

> 另有一层 **team 共享记忆**(组队配方、协作复盘),由演化引擎写入,见 [03 章](./03-编排与演化.md)。私有库与共享库分离——个体隔离、团队可复用。

存储布局:`~/.my-cosmos/memory/{agentId}/`(私有) 与 `~/.my-cosmos/teams/{team}/memory/`(共享)。

---

## 桥接:统一 Adapter + ACP

异构后端各有不同 CLI/协议。MyCosmos 用一层 **bridge** 把它们归一到 **ACP(Agent Client Protocol)**——编排层只跟 ACP 对话,加新 agent 只需写一个 adapter(思路参考 hermes 的 acp_adapter / registry)。

```
              编排层 ──ACP──► Bridge ──► ┌─ claude-code adapter ─► claude (CLI 子进程)
                                         ├─ codex adapter ───────► codex (CLI 子进程)
                                         ├─ astraea bridge ──────► astraea (本地 Bun 进程)
                                         └─ raw-api adapter ─────► 直连模型 API
```

**Adapter 的统一接口(归一化语义):**

| ACP 概念 | adapter 要做的事 |
|----------|-----------------|
| `spawn(config)` | 按 backend 拉起进程/会话,注入身份(`--agent-id name@team`)与 personality |
| `send(message)` | 把 ACP 消息翻成该后端的 stdin/请求格式 |
| `events()` | 把后端的 stdout/事件流翻成归一化事件(token、工具调用、状态、产物) |
| `interrupt()` / `shutdown()` | 统一的打断与关停 |
| `snapshot()` / `resume()` | 记忆快照与恢复(借 Claude Code `agentMemorySnapshot` 思路) |

> **Astraea bridge 要不要专门搭?** 要,但它只是众多 adapter 之一。Astraea 是你自己的本地 Bun agent(多 provider、sub-agents),给它写一个 adapter 把其 TUI/IPC 接口翻成 ACP 即可,与 claude-code/codex 平级接入。

---

## 身份与生命周期

- **身份**:`agentName@teamName` 确定性 ID(P9)。同名同队 = 同一身份,跨进程可寻址、与历史对齐。
- **生命周期**:`spawn → active ⇄ idle → snapshot → shutdown`。空闲队友落盘快照、可被新消息自动 resume(不从零重启)。
- **进程监督**:Runtime 层(Rust)负责崩溃重启、超时、成本上限——对应 OpenHive 的容错/可观测精神。

---

## 安全与凭证

- `api_key` 本地加密(OS keychain / Tauri secure store),**不出机器**。
- 权限规则带 `addedBy/addedAt` 审计(P8)。
- 跨机 / 接入不可信对端 → HITL 确认(P7)。
