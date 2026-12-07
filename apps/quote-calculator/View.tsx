import { useState } from "react";
import type { AppViewProps } from "../../ui/view-props.js";
import { Action, Json, Panel, Scenario } from "../../ui/scenario.js";
type Quote = { quantity?: number; unitPrice?: number; discountPercent?: number; total?: number; calculatedAt?: string };
export default function QuoteCalculator(props: AppViewProps<Quote>) {
  const [draft, setDraft] = useState<Quote>();
  const [time, setTime] = useState<unknown>();
  const input = draft ?? { quantity: props.data?.quantity ?? 5, unitPrice: props.data?.unitPrice ?? 260, discountPercent: props.data?.discountPercent ?? 10 };
  const [checking, setChecking] = useState<unknown>();
  const valid = Number.isInteger(input.quantity) && input.quantity! >= 1 && input.quantity! <= 10000
    && Number.isFinite(input.unitPrice) && input.unitPrice! >= 0 && input.unitPrice! <= 1000000
    && Number.isFinite(input.discountPercent) && input.discountPercent! >= 0 && input.discountPercent! <= 100;
  return <Scenario title="订单报价计算器" description="金额由真实 Node MCP 工具计算，调整后点重新计算。此组件只计算金额。" props={props}>
    <Panel title="报价参数">
      {([["quantity", "数量", 1, 10000, 1], ["unitPrice", "单价（元）", 0, 1000000, .01], ["discountPercent", "折扣（%）", 0, 100, .1]] as const).map(([key,label,min,max,step]) =>
        <label key={key}>{label}<input type="number" min={min} max={max} step={step} value={input[key] ?? ""} onChange={(e) => setDraft({ ...input, [key]: e.target.value === "" ? undefined : Number(e.target.value) })} /></label>)}
      <Action label="重新计算报价" method="tools/call · show_quote_calculator" action={props.call && valid ? () => props.call!({ ...input }) : undefined} unavailable={valid ? "宿主尚未连接或不支持工具调用" : "请填写范围内的有效参数"} />
      <p role="status">{props.isRunning ? "MCP 工具正在执行…" : "等待调整或查看结果"}</p>
    </Panel>
    <Panel title="服务端结果">
      <p className="metric">{props.data?.total === undefined ? "待计算" : "¥" + props.data.total.toFixed(2)}</p>
      <Json value={props.data} label="报价工具返回值" />
      <Action label="让助手解释这份报价" method="ui/message" action={props.host?.message && props.data?.total !== undefined ? () => props.host!.message!("请解释以下服务端计算的报价，不要提交订单：" + JSON.stringify(props.data)) : undefined} />
    </Panel>
    <Panel title="调用另一个工具">
      <Action label="查询服务器时间" method="tools/call · get_server_time" action={props.host?.callTool && (async () => {
        const result = await props.host!.callTool!("get_server_time"); if (result.isError) throw new Error("服务器时间查询失败。"); setTime(result.structuredContent);
      })} />
      <Json value={time} label="服务器时间" />
    </Panel>
    <Panel title="检查服务端参数校验">
      <p className="hint">发送数量 -1，验证服务端拒绝无效输入。不会执行写入。</p>
      <Action label="验证无效数量被拒绝" method="tools/call · validation error" action={props.host?.callTool && (async () => {
        let result;
        try { result = await props.host!.callTool!("show_quote_calculator", { quantity: -1, unitPrice: 260, discountPercent: 10 }); }
        catch (error) {
          setChecking({ rejected: true, message: error instanceof Error ? error.message : String(error) }); return;
        }
        if (!result.isError) throw new Error("服务端意外接受了无效数量。");
        setChecking(result);
      })} />
      <Json value={checking} label="校验返回值" />
    </Panel>
  </Scenario>;
}
