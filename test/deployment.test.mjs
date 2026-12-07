import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { request } from "node:http";
import { test } from "node:test";

function http(url, options = {}) {
  return new Promise((resolve, reject) => {
    const req = request(url, options, (res) => {
      let body = "";
      res.setEncoding("utf8");
      res.on("data", (chunk) => { body += chunk; });
      res.on("end", () => resolve({ status: res.statusCode, headers: res.headers, body }));
      res.on("error", reject);
    });
    req.on("error", reject);
    req.end(options.body);
  });
}

test("Vercel entry exports an app with valid host protection and packaged resources", { timeout: 15_000 }, async (t) => {
  const script = `
    import app from "./index.mjs";
    const server = app.listen(0, "127.0.0.1", () => console.log(server.address().port));
  `;
  const server = spawn(process.execPath, ["--input-type=module", "-e", script], {
    env: {
      ...process.env,
      HOST: "0.0.0.0",
      VERCEL: "1",
      VERCEL_URL: "hsbc-ui-test.vercel.app",
      VERCEL_PROJECT_PRODUCTION_URL: "hsbc-ui.vercel.app",
      MCP_CORS_ORIGINS: "https://chatgpt.com",
    },
    stdio: ["ignore", "pipe", "inherit"],
  });
  t.after(() => server.kill());
  const port = await Promise.race([
    once(server.stdout, "data").then(([output]) => Number(output.toString().trim())),
    once(server, "exit").then(([code]) => { throw new Error(`Entry exited: ${code}`); }),
  ]);
  const endpoint = `http://127.0.0.1:${port}`;
  const headers = { Host: "hsbc-ui.vercel.app" };
  const health = await http(endpoint, { headers });
  const healthBody = JSON.parse(health.body);
  assert.equal(health.status, 200, JSON.stringify(healthBody));
  assert.equal(healthBody.mcpEndpoint, "/mcp");
  assert.equal((await http(endpoint, { headers: { Host: "unknown.example" } })).status, 403);
  const preflight = await http(`${endpoint}/mcp`, {
    method: "OPTIONS",
    headers: { ...headers, Origin: "https://chatgpt.com" },
  });
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers["access-control-allow-origin"], "https://chatgpt.com");
  const denied = await http(`${endpoint}/mcp`, {
    method: "OPTIONS",
    headers: { ...headers, Origin: "https://untrusted.example" },
  });
  assert.equal(denied.status, 403);

  async function rpc(method, params = {}) {
    const response = await http(`${endpoint}/mcp`, {
      method: "POST",
      headers: {
        ...headers,
        Accept: "application/json, text/event-stream",
        "Content-Type": "application/json",
        "Mcp-Protocol-Version": "2025-11-25",
      },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    });
    assert.equal(response.status, 200, response.body.slice(0, 500));
    const message = JSON.parse(response.body);
    assert.equal(message.error, undefined);
    return message.result;
  }
  const { tools } = await rpc("tools/list");
  const picker = tools.find(({ name }) => name === "show_record_picker");
  assert.equal(picker._meta.ui.resourceUri, "ui://record-picker/index.html");
  const result = await rpc("tools/call", { name: picker.name, arguments: {} });
  assert.ok(!result.isError);
  const { contents: [view] } = await rpc("resources/read", { uri: picker._meta.ui.resourceUri });
  assert.equal(view.mimeType, "text/html;profile=mcp-app");
  assert.match(view.text, /<html/);
});
