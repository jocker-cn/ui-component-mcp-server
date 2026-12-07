import { useRef, useState, type ReactNode } from "react";
import type { AppViewProps } from "./view-props.js";
import "./scenario.css";
export function Scenario({ title, description, props, children }: {
  title: string; description: string; props: AppViewProps; children: ReactNode;
}) {
  return <main className="scenario">
    <header><p className="eyebrow">HSBC UI · 交互场景</p><h1>{title}</h1><p>{description}</p>
      <span className="connection">{props.isPreview ? "本地预览 · 协议操作需在宿主内使用"
        : props.isConnecting ? "正在连接宿主" : props.host ? "宿主已连接" : "宿主未连接"}</span>
    </header>
    {props.error && <p className="feedback error" role="alert">{props.error}</p>}
    <div className="scenario-grid">{children}</div>
  </main>;
}
export function Panel({ title, children }: { title: string; children: ReactNode }) {
  return <section className="panel"><h2>{title}</h2>{children}</section>;
}
export function Action({ label, method, action, unavailable = "当前宿主未提供此能力" }: {
  label: string; method: string; action?: () => Promise<unknown>; unavailable?: string;
}) {
  const lock = useRef(false);
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<{ error?: boolean; text: string }>();
  async function run() {
    if (!action || lock.current) return;
    lock.current = true; setBusy(true); setOutcome(undefined);
    try { await action(); setOutcome({ text: "请求已完成" }); }
    catch (error) { setOutcome({ error: true, text: error instanceof Error ? error.message : "请求失败，请重试。" }); }
    finally { lock.current = false; setBusy(false); }
  }
  return <div className="action">
    <button type="button" disabled={!action || busy} onClick={() => void run()}>{busy ? "处理中…" : label}</button>
    <code>{method}</code>
    {!action && <small>{unavailable}</small>}
    {outcome && <small role={outcome.error ? "alert" : "status"} className={outcome.error ? "error" : "success"}>{outcome.text}</small>}
  </div>;
}
export function Json({ value, label = "数据" }: { value: unknown; label?: string }) {
  return <pre aria-label={label}>{JSON.stringify(value ?? null, null, 2)}</pre>;
}
