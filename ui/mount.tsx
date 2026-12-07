import { useApp } from "@modelcontextprotocol/ext-apps/react";
import { applyDocumentTheme, applyHostStyleVariables, type McpUiHostContext } from "@modelcontextprotocol/ext-apps";
import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { app as definition } from "@component/app";
import View from "@component/view";
import { toolName } from "../shared/app-definition.js";
import { createHostServices, getOpenAIHost, type HostEvent } from "./host-services.js";

const name = toolName(__COMPONENT_ID__, definition.name);
const title = definition.title ?? __COMPONENT_ID__;

function HostedView() {
  const [data, setData] = useState<Record<string, unknown>>();
  const [error, setError] = useState<string>();
  const [isRunning, setIsRunning] = useState(false);
  const running = useRef(false);
  const [hostContext, setHostContext] = useState<McpUiHostContext>();
  const [events, setEvents] = useState<HostEvent[]>([]);
  const eventId = useRef(0);
  const [widgetState, setWidgetState] = useState(getOpenAIHost()?.widgetState);

  function record(kind: string, detail: unknown) {
    const event = { id: ++eventId.current, at: new Date().toISOString(), kind, detail: JSON.stringify(detail)?.slice(0, 4000) ?? "" };
    setEvents((previous) => [...previous.slice(-29), event]);
  }

  function applyContext(context: McpUiHostContext) {
    setHostContext(context);
    if (context.theme) applyDocumentTheme(context.theme);
    if (context.styles?.variables) applyHostStyleVariables(context.styles.variables);
  }

  function showResult(result: { isError?: boolean; structuredContent?: unknown }) {
    const next = result.structuredContent;
    if (result.isError || !next || typeof next !== "object" || Array.isArray(next)) {
      setError("Could not load the component data.");
      return;
    }
    setData(next as Record<string, unknown>);
    setError(undefined);
  }

  const { app, isConnected, error: connectionError } = useApp({
    appInfo: { name: title, version: "0.1.0" },
    capabilities: { availableDisplayModes: definition.displayModes ?? ["inline"] },
    onAppCreated(createdApp) {
      createdApp.addEventListener("toolinput", (input) => { setIsRunning(true); record("toolinput", input); });
      createdApp.addEventListener("toolinputpartial", (input) => { setIsRunning(true); record("toolinputpartial", input); });
      createdApp.addEventListener("toolresult", (result) => { setIsRunning(false); showResult(result); record("toolresult", result); });
      createdApp.addEventListener("toolcancelled", (params) => {
        setIsRunning(false); setError(params.reason ?? "The tool call was cancelled."); record("toolcancelled", params);
      });
      createdApp.addEventListener("hostcontextchanged", (context) => {
        applyContext(createdApp.getHostContext() ?? context); record("hostcontextchanged", context);
      });
      createdApp.onerror = (error) => { setError(error.message); record("error", { message: error.message }); };
      createdApp.onteardown = async () => { record("teardown", {}); return {}; };
    },
  });

  useEffect(() => {
    if (app && isConnected) {
      applyContext(app.getHostContext() ?? {});
      record("connected", app.getHostCapabilities());
    }
  }, [app, isConnected]);

  useEffect(() => {
    const refresh = () => setWidgetState(getOpenAIHost()?.widgetState);
    window.addEventListener("openai:set_globals", refresh);
    return () => window.removeEventListener("openai:set_globals", refresh);
  }, []);

  const canCall = isConnected && Boolean(app?.getHostCapabilities()?.serverTools);

  async function call(input: Record<string, unknown> = {}) {
    if (!app || !canCall || running.current) return;

    running.current = true;
    setIsRunning(true);
    setError(undefined);
    try {
      const result = await app.callServerTool({ name, arguments: input });
      if (result.isError) throw new Error("The component tool returned an error.");
      showResult(result);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not call the component tool.");
      throw error;
    } finally {
      running.current = false;
      setIsRunning(false);
    }
  }

  const emit = app && isConnected
    ? (event: string, payload: Record<string, unknown>) => app.notification({
        method: `notifications/mcp-component-server/${event}`,
        params: { ...payload, appId: __COMPONENT_ID__ },
      })
    : undefined;

  const updateModelContext = app && isConnected && app.getHostCapabilities()?.updateModelContext?.text
    ? async (text: string) => {
        await app.updateModelContext({ content: [{ type: "text", text }] }, { timeout: 5000 });
      }
    : undefined;

  return (
    <View
      data={data}
      error={connectionError?.message ?? error}
      isPreview={false}
      isConnecting={!isConnected && !connectionError}
      isRunning={isRunning}
      call={canCall ? call : undefined}
      emit={emit}
      updateModelContext={updateModelContext}
      host={app && isConnected ? createHostServices(app, widgetState) : undefined}
      hostContext={hostContext}
      events={events}
    />
  );
}

document.title = title;
const root = document.getElementById("root");
if (!root) throw new Error("Missing app root element.");
createRoot(root).render(window.parent === window
  ? <View isPreview isConnecting={false} isRunning={false} />
  : <HostedView />);
