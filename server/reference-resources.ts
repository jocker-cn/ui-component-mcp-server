import type { McpServer } from "@modelcontextprotocol/server";
export function registerReferenceResources(server: McpServer) {
  const uri = "hsbc-ui://guides/component-integration";
  server.registerResource("component-integration-guide", uri, {
    title: "HSBC UI 组件接入指南", mimeType: "text/markdown",
  }, async () => ({
    contents: [{ uri, mimeType: "text/markdown", text: [
      "# HSBC UI 组件接入指南", "",
      "1. 每个组件放在 apps/<id>/，用 View.tsx 开发 React 页面，在 app.ts 中写工具描述和 Zod 参数。",
      "2. ui/mount.tsx 完成 MCP Apps 初始化、接收工具输入/结果与宿主环境。",
      "3. props.host 提供按能力启用的上下文、消息、MCP 调用、文件和展示方法。",
      "4. updateContext 供模型下一轮参考；message 主动发起问题；saveState 只恢复组件状态。",
      "5. 用户点击才发送或上传。宿主不支持的方法显示不可用，不在前端伪造成功。",
      "6. npm run build 输出每个组件的单文件 HTML；npm start 启动 /mcp。", "",
      "这是一份真实的 MCP 文本资源，不包含公司业务数据。",
    ].join("\n") }],
  }));
}
