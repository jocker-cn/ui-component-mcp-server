import { useState } from "react";
import type { AppViewProps } from "../../ui/view-props.js";
import { Action, Json, Panel, Scenario } from "../../ui/scenario.js";
export default function HostInspector(props: AppViewProps) {
  const { host, hostContext } = props;
  const [expanded, setExpanded] = useState(false);
  const [sample, setSample] = useState<unknown>();
  return <Scenario title="宿主事件观察器" description="观察当前组件收到的真实生命周期事件；切换宿主主题或展示模式后，查看下方变化。" props={props}>
    <Panel title="宿主能力与环境">
      <span className="pill">主题：{hostContext?.theme ?? "未提供"}</span>
      <span className="pill">模式：{hostContext?.displayMode ?? "未提供"}</span>
      <Json value={host?.capabilities} label="宿主能力" />
      <Json value={hostContext} label="宿主环境" />
    </Panel>
    <Panel title="展示与导航">
      <Action label="展开事件详情" method="ui/request-display-mode" action={host?.display && host.modes.includes("fullscreen") ? async () => { await host.display!("fullscreen"); setExpanded(true); } : undefined} />
      <Action label="收起事件详情" method="ui/request-display-mode" action={host?.display && host.modes.includes("inline") ? async () => { await host.display!("inline"); setExpanded(false); } : undefined} />
      <Action label="在宿主弹窗查看文档" method="window.openai.requestModal" action={host?.modal && (() => host.modal!("ui://document-workbench/index.html"))} />
      <Action label="关闭当前组件" method="window.openai.requestClose" action={host?.close && (() => host.close!())} />
    </Panel>
    <Panel title="日志与尺寸通知">
      <Action label="记录一次诊断日志" method="notifications/message" action={host?.log && (() => host.log!("HSBC UI: user requested a diagnostic log."))} />
      <Action label={expanded ? "折叠说明并报告高度" : "展开说明并报告高度"} method="ui/notifications/size-changed" action={host?.resize && (async () => {
        setExpanded(!expanded);
        await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
        await host.resize!(document.documentElement.scrollHeight);
      })} />
      {expanded && <p>宿主收到高度通知后决定 iframe 的布局。SDK 也会自动报告尺寸。切换模式以宿主确认的结果为准，不能强行修改外层聊天页面。</p>}
      <p className="hint">取消事件需在实际工具执行期间由宿主取消；这里不会伪造 toolcancelled 通知。</p>
    </Panel>
    <Panel title="当前实例最近 30 条事件">
      <ol className="event-list">{[...(props.events ?? [])].reverse().map((event) =>
        <li key={event.id}><strong>{event.kind}</strong> <time>{event.at.slice(11, 23)}</time><pre>{event.detail}</pre></li>)}</ol>
      {!props.events?.length && <p className="hint">等待宿主连接与工具通知。</p>}
    </Panel>
    <Panel title="宿主提供的模型采样">
      <p className="hint">让宿主代为执行一次短生成；只有宿主声明 sampling 能力时启用。结果供组件使用，不代表发送了一条聊天消息。</p>
      <Action label="生成一句订单交接提示" method="sampling/createMessage" action={host?.sample && (async () => {
        setSample(await host.sample!("请用一句中文说明订单交接时应核对订单号、金额和处理状态。"));
      })} />
      <Json value={sample} label="模型采样结果" />
    </Panel>
  </Scenario>;
}
