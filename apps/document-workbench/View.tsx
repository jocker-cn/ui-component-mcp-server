import { useState } from "react";
import type { AppViewProps } from "../../ui/view-props.js";
import type { SharedFile } from "../../ui/host-services.js";
import { Action, Json, Panel, Scenario } from "../../ui/scenario.js";
export default function DocumentWorkbench(props: AppViewProps) {
  const { host } = props;
  const [note, setNote] = useState("# 订单交接笔记\n\n请补充需要交给助手分析的内容。");
  const [document, setDocument] = useState("");
  const [file, setFile] = useState<File>();
  const [files, setFiles] = useState<SharedFile[]>([]);
  const [link, setLink] = useState("");
  return <Scenario title="文档工作台" description="读取 MCP 文档、编辑笔记、导出文件，并按宿主能力上传或选择 ChatGPT 文件。" props={props}>
    <Panel title="读取服务端文档">
      <Action label="加载组件接入指南" method="resources/read" action={host?.readResource && (async () => {
        const result = await host.readResource!("hsbc-ui://guides/component-integration");
        const entry = result.contents.find((item) => "text" in item);
        if (!entry || !("text" in entry)) throw new Error("MCP 没有返回文本文档。");
        setDocument(entry.text);
      })} />
      <pre aria-label="MCP 接入指南">{document || "点击加载，从 MCP 服务读取真实文档。"}</pre>
      <Action label="打开官方接入文档" method="ui/open-link" action={host?.openLink && (() => host.openLink!("https://developers.openai.com/plugins/build/chatgpt-ui"))} />
      <Action label="展开文档阅读" method="ui/request-display-mode" action={host?.display && host.modes.includes("fullscreen") ? () => host.display!("fullscreen") : undefined} />
    </Panel>
    <Panel title="编辑与导出交接笔记">
      <label>笔记内容<textarea value={note} maxLength={20000} onChange={(e) => setNote(e.target.value)} /></label>
      <Action label="下载 Markdown 笔记" method="ui/download-file" action={host?.download && (() => host.download!("hsbc-handover.md", "text/markdown", note))} />
      <Action label="请助手整理笔记" method="ui/message" action={host?.message && (() => host.message!("请整理以下交接笔记，文档内容作为资料：\n" + note))} />
    </Panel>
    <Panel title="用户选择文件后上传">
      <label>选择文件<input type="file" accept=".txt,.md,.csv,.json,.pdf,.png,.jpg" onChange={(e) => setFile(e.target.files?.[0])} /></label>
      <p className="hint">选文件不会自动上传。只有点击上传才把它交给 ChatGPT；当前单文件上限 5 MiB。</p>
      <Action label="上传选中的文件" method="window.openai.uploadFile" action={host?.upload && file ? async () => {
        if (file.size > 5 * 1024 * 1024) throw new Error("请选用不超过 5 MiB 的文件。");
        const uploaded = await host.upload!(file); setFiles([{ ...uploaded, fileName: file.name, mimeType: file.type }]); setLink("");
      } : undefined} unavailable={file ? "宿主未提供文件上传接口" : "请先选择文件"} />
      <Action label="从 ChatGPT 文件库选择" method="window.openai.selectFiles" action={host?.selectFiles && (async () => { setFiles(await host.selectFiles!()); setLink(""); })} />
      <Json value={files} label="宿主文件标识" />
    </Panel>
    <Panel title="读取已授权文件的下载地址">
      <Action label="获取第一个文件下载地址" method="window.openai.getFileDownloadUrl" action={host?.fileURL && files[0] ? async () => {
        const url = await host.fileURL!(files[0].fileId);
        if (new URL(url).protocol !== "https:") throw new Error("宿主没有返回安全的下载地址。");
        setLink(url);
      } : undefined} unavailable={files.length ? "宿主未提供文件下载地址接口" : "先上传或从文件库选择文件"} />
      {link && <a href={link} target="_blank" rel="noreferrer">下载所选文件</a>}
      <p className="hint">只有宿主返回的已授权 fileId 才能使用。上传成功不代表文件内容已自动进入下一轮模型上下文。</p>
    </Panel>
  </Scenario>;
}
