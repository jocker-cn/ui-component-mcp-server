export const app = {
  title: "宿主事件观察器",
  description: "用户想查看 MCP Apps 连接能力、工具输入与结果、取消事件、宿主主题和显示模式变化，或测试日志、调整高度、弹窗时打开。只观察当前组件实例，不读取聊天历史。",
  displayModes: ["inline", "fullscreen"] as const,
  entrypoints: ["thread"] as const,
};
