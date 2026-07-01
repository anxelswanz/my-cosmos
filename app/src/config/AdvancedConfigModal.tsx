// Advanced configuration — a centered modal opened from the popup's gear button.
// Full agent config incl. the avatar picker (built-in gallery + upload; no emoji).
// api_key is written to the OS keychain, never into the JSON config.
import { useEffect, useRef, useState } from "react";
import { Avatar, GALLERY } from "../lib/Avatar";
import type { Agent, Backend, MemoryStrategy } from "../types";
import { BACKENDS, DEFAULT_MODELS, MEMORY_STRATEGIES, PROVIDERS, WIRED_BACKENDS, needsProvider } from "../types";

interface Props {
  agent: Agent;
  hasKey: boolean;
  onSave: (agent: Agent, apiKey: string | null) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

const FIELD =
  "w-full rounded-lg border border-cosmos-line bg-cosmos-bg px-3 py-2 text-sm text-cosmos-ink outline-none focus:border-cosmos-accent";
const LABEL = "mb-1 block text-xs font-semibold text-cosmos-muted";

export function AdvancedConfigModal({ agent, hasKey, onSave, onDelete, onClose }: Props) {
  const [draft, setDraft] = useState<Agent>(agent);
  const [apiKey, setApiKey] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDraft(agent);
    setApiKey("");
  }, [agent.id]);

  const set = <K extends keyof Agent>(key: K, value: Agent[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));

  function onUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => set("avatar", String(reader.result));
    reader.readAsDataURL(file);
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/30 p-4" onClick={onClose}>
      <div
        className="flex max-h-[85vh] w-[460px] flex-col overflow-hidden rounded-2xl bg-cosmos-panel shadow-popup"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-center justify-between border-b border-cosmos-line px-5 py-4">
          <div className="flex items-center gap-2">
            <Avatar avatar={draft.avatar} identity={draft.id} size={24} />
            <span className="text-sm font-semibold text-cosmos-ink">{draft.id}</span>
          </div>
          <button onClick={onClose} className="text-cosmos-muted hover:text-cosmos-ink" aria-label="关闭">
            ✕
          </button>
        </header>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {/* 头像画廊 + 上传 */}
          <div>
            <label className={LABEL}>头像</label>
            <div className="flex flex-wrap items-center gap-2">
              {GALLERY.map((icon, i) => {
                const id = `gallery:${i}`;
                const selected = draft.avatar === id;
                return (
                  <button
                    key={icon.id}
                    onClick={() => set("avatar", id)}
                    className={`overflow-hidden rounded-full border-2 transition ${
                      selected ? "border-cosmos-accent" : "border-transparent hover:border-cosmos-line"
                    }`}
                    title={icon.id}
                  >
                    <img src={icon.src} width={36} height={36} alt="" />
                  </button>
                );
              })}
              <button
                onClick={() => fileRef.current?.click()}
                className="grid h-9 w-9 place-items-center rounded-full border border-dashed border-cosmos-line text-cosmos-muted transition hover:text-cosmos-ink"
                title="上传自定义头像"
              >
                ＋
              </button>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onUpload} />
            </div>
          </div>

          <div>
            <label className={LABEL}>名称</label>
            <input className={FIELD} value={draft.name} onChange={(e) => set("name", e.target.value)} />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={LABEL}>Backend</label>
              <select
                className={FIELD}
                value={draft.backend}
                onChange={(e) => {
                  const backend = e.target.value as Backend;
                  set("backend", backend);
                  set("model", DEFAULT_MODELS[backend][0]);
                  if (needsProvider(backend)) set("provider", PROVIDERS[backend][0]);
                }}
              >
                {BACKENDS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                    {WIRED_BACKENDS.includes(b) ? "" : " (未接入)"}
                  </option>
                ))}
              </select>
            </div>
            {needsProvider(draft.backend) && (
              <div>
                <label className={LABEL}>Provider</label>
                <select
                  className={FIELD}
                  value={draft.provider}
                  onChange={(e) => set("provider", e.target.value)}
                >
                  {PROVIDERS[draft.backend].map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div>
            <label className={LABEL}>Model</label>
            <input className={FIELD} list="adv-models" value={draft.model} onChange={(e) => set("model", e.target.value)} />
            <datalist id="adv-models">
              {DEFAULT_MODELS[draft.backend].map((m) => (
                <option key={m} value={m} />
              ))}
            </datalist>
          </div>

          <div>
            <label className={LABEL}>
              API Key {hasKey && <span className="text-cosmos-run">· 已保存</span>}
            </label>
            <input
              className={FIELD}
              type="password"
              value={apiKey}
              placeholder={hasKey ? "•••••••• (留空则不修改)" : "存入系统钥匙串"}
              onChange={(e) => setApiKey(e.target.value)}
            />
          </div>

          <div>
            <label className={LABEL}>Personality / System Prompt</label>
            <textarea
              className={`${FIELD} h-24 resize-none`}
              value={draft.personality}
              onChange={(e) => set("personality", e.target.value)}
            />
          </div>

          <div>
            <label className={LABEL}>记忆策略</label>
            <select className={FIELD} value={draft.memory} onChange={(e) => set("memory", e.target.value as MemoryStrategy)}>
              {MEMORY_STRATEGIES.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
        </div>

        <footer className="flex gap-2 border-t border-cosmos-line px-5 py-4">
          <button
            onClick={() => {
              onSave(draft, apiKey.length > 0 ? apiKey : null);
              onClose();
            }}
            className="flex-1 rounded-lg bg-cosmos-accent py-2 text-sm font-semibold text-white transition hover:opacity-90"
          >
            保存
          </button>
          <button
            onClick={() => onDelete(draft.id)}
            className="rounded-lg border border-cosmos-line px-3 py-2 text-sm text-cosmos-error transition hover:bg-cosmos-error/5"
          >
            删除
          </button>
        </footer>
      </div>
    </div>
  );
}
