import { z } from "zod";
export const quoteInput = z.strictObject({
  quantity: z.number().int().min(1).max(10000).default(5).describe("数量，1 至 10000"),
  unitPrice: z.number().min(0).max(1000000).default(260).describe("单价，CNY"),
  discountPercent: z.number().min(0).max(100).default(10).describe("折扣百分比，0 至 100"),
});
export const app = {
  title: "订单报价计算器",
  description: "用户需要计算或交互调整数量、单价与折扣时打开。只做服务端金额计算，不提交订单、不提供市场报价。也可用于测试组件发起 tools/call 和参数校验。",
  inputSchema: quoteInput,
  displayModes: ["inline", "fullscreen"] as const,
  handler(input: Record<string, unknown>) {
    const args = quoteInput.parse(input);
    const subtotalCents = Math.round(args.unitPrice * 100) * args.quantity;
    const totalCents = Math.round(subtotalCents * (1 - args.discountPercent / 100));
    return { ...args, subtotal: subtotalCents / 100, total: totalCents / 100, currency: "CNY", calculatedAt: new Date().toISOString() };
  },
};
