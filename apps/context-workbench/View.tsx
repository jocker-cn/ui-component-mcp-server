import { useEffect, useState } from "react";
import type { AppViewProps } from "../../ui/view-props.js";
import { Action, Json, Panel, Scenario } from "../../ui/scenario.js";
const orders = [
  { id: "SO-3101", amount: 1200, status: "待处理" },
  { id: "SO-3102", amount: 3650, status: "处理中" },
  { id: "SO-3103", amount: 880, status: "已完成" },
];
export default function ContextWorkbench(props: AppViewProps<{ note?: string }>) {
  const { host } = props;
  const [ids, setIds] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [restored, setRestored] = useState(false);
  useEffect(() => {
    if (!restored && host) {
      const saved = host.widgetState?.privateContent;
      if (!saved && !props.data) return;
      if (saved && typeof saved === "object") {
        const state = saved as Record<string, unknown>;
        if (Array.isArray(state.ids)) setIds(state.ids.filter((id): id is string => typeof id === "string" && orders.some((o) => o.id === id)));
        if (typeof state.note === "string") setNote(state.note);
      } else if (props.data?.note) setNote(props.data.note);
      setRestored(true);
    }
  }, [host, restored, props.data?.note]);
  const snapshot = { appId: "context-workbench", sampleData: true, currency: "CNY", selectedOrders: orders.filter((o) => ids.includes(o.id)), note };
  const prompt = "请按以下选择和要求分析订单（这些是示例数据）：\n" + JSON.stringify(snapshot);
  return <Scenario title="上下文与提问工作台" description="对比下一轮上下文、后台上下文和直接发送消息。订单为示例数据；不会提交真实订单。" props={props}>
    <Panel title="选择订单与处理要求">
      <p className="hint">上下文更新覆盖当前组件上一次的快照；清空选择后需要再次同步。</p>
      {orders.map((o) => <label key={o.id}><input type="checkbox" checked={ids.includes(o.id)} onChange={(e) => setIds(e.target.checked ? [...ids, o.id] : ids.filter((id) => id !== o.id))} />{o.id} · ¥{o.amount} · {o.status}</label>)}
      <label>处理要求<textarea value={note} maxLength={2000} placeholder="例如：比较所选订单的金额与处理状态" onChange={(e) => setNote(e.target.value)} /></label>
      <button type="button" onClick={() => setIds([])}>清空选择</button>
      <Json value={snapshot} label="即将共享的数据" />
    </Panel>
    <Panel title="准备下一轮上下文">
      <Action label="附加所选订单" method="ui/update-model-context" action={host?.updateContext && (() => host.updateContext!(snapshot, { title: "已选 " + ids.length + " 条示例订单" }))} />
      <Action label="后台同步所选订单" method='annotations.audience=["assistant"]' action={host?.updateContext && host.backgroundContext ? () => host.updateContext!(snapshot, { background: true }) : undefined} />
      <p className="hint">同步后可直接问：「我选的订单总金额是多少？」同步本身不会触发模型回答。</p>
      <Action label="保存选择与草稿" method="window.openai.setWidgetState" action={host?.saveState && (() => host.saveState!({ privateContent: { ids, note } }))} />
      <p className="hint">保存仅用于当前组件实例恢复界面；不会保存到公司业务库，也不会自动分享给模型。</p>
    </Panel>
    <Panel title="发起分析或准备草稿">
      <Action label="发送并分析所选订单" method="ui/message" action={host?.message && (() => host.message!(prompt))} />
      <Action label="填入分析草稿" method="ui/message · send:false" action={host?.message && host.extendedMessages ? () => host.message!(prompt, { draft: true }) : undefined} />
      <Action label="在新对话准备分析" method="ui/message · target:new / send:false" action={host?.message && host.extendedMessages ? () => host.message!(prompt, { draft: true, newThread: true }) : undefined} />
      <p className="hint">第一项会发送消息并开始模型回复；另外两项保留为可编辑草稿。</p>
    </Panel>
    <Panel title="宿主中的附加内容">
      <Json value={props.hostContext?.["openai/modelContext"]} label="宿主回传的模型上下文" />
      <p className="hint">支持 OpenAI 扩展的宿主会在附件移除或变化时回传状态；这里不读取聊天历史。</p>
    </Panel>
  </Scenario>;
}
