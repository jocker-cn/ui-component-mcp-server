# Vercel 部署

本项目继续使用 Node.js、Express 和 Vite。Vercel 使用根目录的 `index.mjs` 导出 Express app，本地 `npm start` 使用 `server/main.ts` 监听端口，两者共用 `server/app.ts`。

## 部署

在本项目目录执行：

```sh
npm ci
npm run build
npm test
npx vercel login
npx vercel deploy --prod
```

选择自己的 Vercel 账号或团队，新项目可以命名为 `hsbc-ui-mcp`。`vercel.json` 指定 Express 框架、构建命令和函数资源；组件仍然在构建时自动发现并生成单文件 HTML。

`.vercelignore` 排除本地缓存、插件打包文件和编辑器配置。构建生成的组件配置、共享模块、服务代码和 HTML 会通过 `includeFiles` 加入函数，不把组件 HTML 暴露为独立静态页面。

## 环境变量

| 变量 | 用途 |
| --- | --- |
| `MCP_ALLOWED_HOSTS` | 额外允许的访问域名，逗号分隔，不含协议和路径；绑定自定义域名时配置 |
| `MCP_CORS_ORIGINS` | 需要浏览器跨域直连时允许的完整 Origin，逗号分隔，例如 `https://chatgpt.com` |
| `VERCEL_URL` / `VERCEL_PROJECT_PRODUCTION_URL` / `VERCEL_BRANCH_URL` | Vercel 自动提供的域名，自动加入允许列表 |

服务端 MCP 客户端一般不需要 CORS。设置 `MCP_CORS_ORIGINS` 时也会启用对应的 Origin 校验。本地仍默认启用 SDK 的 localhost 访问保护。

## 验证

打开部署域名的根路径，应返回 `status: ok` 和 `/mcp`。真正的 MCP 地址是 `https://<部署域名>/mcp`；它是协议接口，浏览器普通 GET 不能代替 MCP 握手。

验证线上工具调用、参数校验和八个 HTML 资源：

```sh
MCP_TEST_URL=https://<部署域名>/mcp node --test test/clock.test.mjs
```

此测试需要先完成本地构建，用来核对线上资源与当前构建是否一致。

## ChatGPT

在 ChatGPT 添加自定义 MCP 连接时使用完整 HTTPS `/mcp` 地址。当前服务没有接入业务账户认证，测试使用现有示例组件。插件说明包 `hsbc-ui-guide` 只负责产品介绍，部署服务不会自动改变它的连接。

工具发现、MCP 资源读取和 ChatGPT 中实际渲染是不同检查；只有在 ChatGPT 内打开组件后，才能确认宿主交互正常。
