# HSBC UI

0.2.0 新增上下文与提问工作台、订单报价计算器、文档工作台、宿主事件观察器。完整协议覆盖、触发问法和验证范围见仓库 docs/protocol-scenarios.md。新增工具后请重启 MCP，刷新宿主工具列表并新开会话。

这是用于本机 Codex 的插件包。它连接现有的 MCP Component Server，服务端和 React 组件照常在本仓库开发。

## 本地安装

1. 在仓库根目录运行 `npm run build` 与 `npm start`（首次使用先运行 `npm ci`），保持服务在 `http://127.0.0.1:3001/mcp` 上运行。
2. 在 Codex 中打开此仓库。从插件目录的「HSBC Plugin」来源安装「HSBC UI」。如果目录里没有这个来源，在本仓库的 Git Bash 里先运行 `codex plugin marketplace add .`，再运行 `codex plugin add mcp-component-workspace@hsbc-plugin`。
3. 新开本地 Codex 会话，试一句「用示例数据打开订单选择器，让我勾选订单」，确认工具与数据返回。在支持模型上下文同步的宿主里，勾选后点「同步到对话」，再问「我刚选了哪些订单？总金额是多少？」。取消选择后也可以同步空列表。

插件不会替你启动 Node 服务。修改插件文件后，更新本地插件安装，再开一个新会话。当前地址仅供本机使用；给云端 ChatGPT 连接时，配置可访问的 HTTPS 地址或工作区支持的 Secure MCP Tunnel。

## 分发给其他人

本地安装包把 `.agents/plugins/marketplace.json` 和 `plugins/mcp-component-workspace/` 放在同一个根目录，保留隐藏文件。收件人解压后，在根目录运行：

```sh
codex plugin marketplace add .
codex plugin add mcp-component-workspace@hsbc-plugin
```

安装包只包含插件配置和品牌资源，MCP 服务是单独运行的。保留 `127.0.0.1:3001` 时，每位同事都要在自己的电脑启动服务；如果团队共用服务，请在打包前把 `plugins/mcp-component-workspace/.mcp.json` 改成大家能访问的地址。

团队可以用私有仓库分发同样的目录，或请工作区管理员按权限发布。公开目录需要单独提交插件 ZIP；普通远程 MCP 的审核需要稳定的公网 HTTPS 地址、通过验证的发布者和审核材料。已配置的本机地址只用于开发。

## 可以改什么

| 想改的内容 | 位置 |
| --- | --- |
| 技术 ID、版本、包描述 | `.codex-plugin/plugin.json` 根字段；ID 用于安装引用。如果改 ID，同步修改目录名和仓库的 marketplace 条目 |
| 显示名称、短描述、长描述、开发者、分类、能力标签 | `.codex-plugin/plugin.json` 的 `interface` |
| 目录 Logo、输入框小图标以及可选的深色变体 | `interface.logo`、`composerIcon`、`logoDark`、`composerIconDark`；目前共用用户提供的 HSBC Logo |
| 浅色和深色品牌色 | `interface.brandColor`、`brandColorDark` |
| 最多三条示例提问 | `interface.defaultPrompt` |
| 官网、支持、隐私政策和服务条款 | `interface.websiteURL`、`supportURL`、`privacyPolicyURL`、`termsOfServiceURL`；本地不需要 |
| MCP 地址、连接和认证 | `.mcp.json`；不要把密钥写进插件包 |
| 模型的工作流程或首次使用引导 | 可选的 `skills/<name>/SKILL.md`、`extensions.com.openai.onboardingSkill`；目前用现有工具描述引导调用 |
| 工具参数、业务规则、组件样式和交互 | 仓库 `apps/<id>/app.ts` 和 `View.tsx`，仍由 MCP 服务维护 |
