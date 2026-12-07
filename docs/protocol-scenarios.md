# HSBC UI 交互场景与协议覆盖

启动 MCP 服务，刷新工具列表并新开本地会话，选中 @HSBC UI 后测试。

| 场景 | 工具 | 触发问法 |
| --- | --- | --- |
| 上下文与提问工作台 | show_context_workbench | 打开上下文与提问工作台，让我体验后台同步和发送分析消息。 |
| 订单报价计算器 | show_quote_calculator | 打开订单报价计算器，数量 3、单价 19.99、折扣 10%。 |
| 文档工作台 | show_document_workbench | 打开文档工作台，我想读取接入指南并下载交接笔记。 |
| 宿主事件观察器 | show_host_inspector | 打开宿主事件观察器，查看工具事件、主题变化和协议能力。 |

报价是在真实 Node MCP 服务执行的金额计算，不是金融产品报价。上下文工作台使用标注的示例订单。现有四个组件继续保留。

## 协议与场景

| 接口或事件 | 场景 | 行为 |
| --- | --- | --- |
| ui/initialize / ui/notifications/initialized | 全部 | SDK 握手并按宿主能力启用按钮 |
| tool-input / tool-input-partial | 事件观察器 | 完整和流式部分参数，更新运行状态 |
| tool-result | 全部 | structuredContent 驱动页面 |
| tool-cancelled / app.onerror | 事件观察器 | 显示取消或通信异常 |
| host-context-changed | 全部 | 更新宿主主题、样式变量、显示模式、扩展上下文 |
| ui/resource-teardown | 全部 | 注册 SDK 清理回调 |
| ui/update-model-context | 上下文工作台 | 最新快照供下一轮使用，不触发回复 |
| annotations.audience: ["assistant"] | 上下文工作台 | OpenAI 后台上下文，隐藏附件 |
| openai/title | 上下文工作台 | 附件的简短标题 |
| hostContext["openai/modelContext"] | 上下文工作台 | 展示宿主回传的附加内容状态，不是聊天历史 |
| ui/message | 上下文、报价、文档 | 点击按钮后发送问题，开始模型回复 |
| openai/message: send:false | 上下文工作台 | 填入当前会话的可编辑草稿 |
| openai/message: target:new | 上下文工作台 | 打开新会话草稿，不自动发送 |
| tools/call | 报价 | 重算报价、查服务器时间、测试无效参数拒绝 |
| resources/read | 文档 | 从 hsbc-ui://guides/component-integration 读取真实 Markdown |
| ui/download-file | 文档 | 将交接笔记交给宿主下载 |
| ui/open-link | 文档 | 请求宿主打开官方接入文档 |
| ui/request-display-mode | 文档、事件观察器 | 展开详情时请求 fullscreen，检查宿主确认结果 |
| ui/notifications/size-changed | 事件观察器 | 展开说明后通知高度；SDK 也自动报告尺寸 |
| notifications/message | 事件观察器 | 发送诊断日志，不发送聊天消息 |
| sampling/createMessage | 事件观察器 | 宿主声明 sampling 时，生成一句交接提示供组件使用 |
| window.openai.setWidgetState / widgetState | 上下文工作台 | 保存与恢复 privateContent 里的选择和草稿 |
| window.openai.requestModal | 事件观察器 | 在宿主弹窗打开文档组件模板 |
| window.openai.requestClose | 事件观察器 | 请求关闭当前组件 |
| window.openai.uploadFile | 文档 | 用户选择并确认后上传，返回 fileId |
| window.openai.selectFiles | 文档 | 从宿主文件库选择已授权文件 |
| window.openai.getFileDownloadUrl | 文档 | 对宿主返回的 fileId 获取 HTTPS 下载地址 |
| openai/ui.entrypoints: thread | 事件观察器 | 声明对话侧面板入口，由宿主决定是否展示 |
| openai/ui.availableDisplayModes | 四个新组件 | 声明 inline / fullscreen |

能力不可用时禁用按钮；拒绝、取消和超时显示失败。后台上下文、草稿和新会话操作还要求对应 OpenAI 扩展。上传成功不代表文件内容已自动进入下一轮上下文。

尚未覆盖 OAuth、支付、全局侧栏、深链、文件扩展名入口、远程文件写入与订阅、原生表单 elicitation / MRTR、composer 搜索 mentions、WebMCP。这些需要单独的身份、资源或协议设计。本轮只声明 inline / fullscreen。

## 开发与验证

普通组件继续由 apps/<id>/app.ts 与 View.tsx 组成。props.host 提供按能力启用的方法；props.hostContext 是宿主环境，props.events 是当前实例最近 30 条事件。ui/host-services.ts 封装协议，ui/mount.tsx 处理生命周期。

app.ts 可选 handler(input) 在服务端生成 structuredContent，报价组件用它计算金额。此模块也会被前端导入，不能放密钥或 Node 专有库；调用公司服务的逻辑应放到 server/ 中。可选 displayModes 和 entrypoints 由通用注册代码转成元数据。

单独预览：npm run dev -- context-workbench（也可替换成其他组件 ID）。顶层预览不具备真实宿主，不模拟发送成功。

构建与运行：npm run build，npm test，npm start。

已验证 TypeScript、单文件 HTML 构建、真实 MCP 工具发现、报价计算、参数校验和文档读取。浏览器桥接验证覆盖上下文、草稿、文件接口适配、取消、拒绝和窄屏布局。

浏览器验证使用受控宿主：tools/call 与 resources/read 代理到真实 Node MCP；消息、文件库、弹窗和 sampling 用宿主测试替身检查协议形状。仍需在目标 ChatGPT / Codex 中验收原生扩展展示和下一轮模型收到的上下文。

## 官方参考

- https://developers.openai.com/plugins/build/chatgpt-ui
- https://developers.openai.com/plugins/reference
- https://github.com/openai/mcp-extensions/blob/main/docs/spec.md
- https://apps.extensions.modelcontextprotocol.io/api/classes/app.App.html
