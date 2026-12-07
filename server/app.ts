import { createMcpExpressApp } from "@modelcontextprotocol/express";
import { NodeStreamableHTTPServerTransport } from "@modelcontextprotocol/node";
import { McpServer } from "@modelcontextprotocol/server";
import { loadApps, registerApps } from "./catalog.js";
import { registerReferenceResources } from "./reference-resources.js";

export async function createApp() {
  const host = process.env.HOST ?? (process.env.VERCEL ? "0.0.0.0" : "127.0.0.1");
  const corsOrigins = new Set(process.env.MCP_CORS_ORIGINS?.split(",").map((origin) => origin.trim()));
  const allowedHosts = [
    process.env.VERCEL_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
    process.env.VERCEL_BRANCH_URL,
    ...(process.env.MCP_ALLOWED_HOSTS?.split(",") ?? []),
  ].map((value) => value?.trim()).filter((value): value is string => Boolean(value));
  const allowedOrigins = [...corsOrigins].map((origin) => new URL(origin).hostname);
  const app = createMcpExpressApp({
    host,
    ...(allowedHosts.length && { allowedHosts }),
    ...(allowedOrigins.length && { allowedOrigins }),
  });
  app.get("/", (_request, response) => {
    response.json({ name: "mcp-component-server", status: "ok", mcpEndpoint: "/mcp" });
  });
  const components = await loadApps();

  app.all("/mcp", (request, response, next) => {
    response.vary("Origin");
    const origin = request.get("Origin");
    if (origin && corsOrigins.has(origin)) {
      response.set("Access-Control-Allow-Origin", origin);
      if (request.method === "OPTIONS") {
        response.set("Access-Control-Allow-Methods", "GET, POST, DELETE");
        response.set("Access-Control-Allow-Headers", "Accept, Authorization, Content-Type, Last-Event-ID, Mcp-Method, Mcp-Name, Mcp-Protocol-Version, Mcp-Session-Id");
        response.status(204).end();
        return;
      }
    }
    next();
  });

  app.all("/mcp", async (request, response) => {
    const server = new McpServer({ name: "mcp-component-server", version: "0.1.0" });
    registerApps(server, components);
    registerReferenceResources(server);

    const transport = new NodeStreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
      enableJsonResponse: true,
    });
    response.once("close", () => {
      void server.close().catch((error) => console.error("MCP close failed", error));
    });

    try {
      await server.connect(transport);
      await transport.handleRequest(request, response, request.body);
    } catch (error) {
      console.error("MCP request failed", error);
      if (!response.headersSent) {
        response.status(500).json({
          jsonrpc: "2.0",
          id: null,
          error: { code: -32603, message: "Internal server error" },
        });
      }
    }
  });

  return app;
}
