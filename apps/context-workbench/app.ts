import { z } from "zod";
export const app = {
  title: "上下文与提问工作台",
  description: "用户想体验或测试可见附件、后台上下文、发送消息、填写草稿、新建对话或组件状态保存时打开。工作台提供明确标注的示例订单；所有共享、发送和保存都由用户点击触发。",
  inputSchema: z.strictObject({ note: z.string().max(2000).optional().describe("预填给助手的订单处理要求") }),
  displayModes: ["inline", "fullscreen"] as const,
};
