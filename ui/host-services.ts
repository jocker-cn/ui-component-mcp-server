import type { App } from "@modelcontextprotocol/ext-apps";

export interface HostEvent { id: number; at: string; kind: string; detail: string }
export type DisplayMode = "inline" | "fullscreen" | "pip";
export interface SharedFile { fileId: string; fileName?: string; mimeType?: string }
interface OpenAIHost {
  widgetState?: Record<string, unknown> | null;
  setWidgetState?(state: Record<string, unknown>): void;
  requestModal?(options: { template: string }): Promise<unknown>;
  requestClose?(): void | Promise<void>;
  uploadFile?(file: File): Promise<SharedFile>;
  selectFiles?(): Promise<SharedFile[]>;
  getFileDownloadUrl?(options: { fileId: string }): Promise<{ downloadUrl: string }>;
}
export function getOpenAIHost(): OpenAIHost | undefined {
  return (window as Window & { openai?: OpenAIHost }).openai;
}

export interface HostServices {
  capabilities: NonNullable<ReturnType<App["getHostCapabilities"]>>;
  widgetState?: Record<string, unknown> | null;
  updateContext?(snapshot: Record<string, unknown>, options?: { background?: boolean; title?: string }): Promise<void>;
  backgroundContext: boolean;
  message?(text: string, options?: { draft?: boolean; newThread?: boolean }): Promise<void>;
  extendedMessages: boolean;
  callTool?(name: string, input?: Record<string, unknown>): ReturnType<App["callServerTool"]>;
  readResource?(uri: string): ReturnType<App["readServerResource"]>;
  download?(filename: string, mimeType: string, text: string): Promise<void>;
  openLink?(url: string): Promise<void>;
  display?(mode: DisplayMode): Promise<void>;
  modes: DisplayMode[];
  resize?(height: number): Promise<void>;
  log?(text: string): Promise<void>;
  saveState?(state: Record<string, unknown>): Promise<void>;
  modal?(uri: string): Promise<unknown>;
  close?(): Promise<void>;
  upload?(file: File): Promise<SharedFile>;
  selectFiles?(): Promise<SharedFile[]>;
  fileURL?(fileId: string): Promise<string>;
  sample?(text: string): ReturnType<App["createSamplingMessage"]>;
}

function accepted(result: { isError?: boolean }) {
  if (result.isError) throw new Error("宿主拒绝或取消了这个请求。");
}

export function createHostServices(app: App, widgetState: OpenAIHost["widgetState"]): HostServices {
  const capabilities = app.getHostCapabilities() ?? {};
  const native = getOpenAIHost();
  const experimental = capabilities.experimental ?? {};
  const backgroundContext = Boolean(experimental["openai/modelContext"]);
  const extendedMessages = Boolean(experimental["openai/message"]);
  const modes = app.getHostContext()?.availableDisplayModes ?? [];
  const options = { timeout: 10_000 };
  return {
    capabilities, widgetState, backgroundContext, extendedMessages, modes,
    updateContext: capabilities.updateModelContext?.text ? async (snapshot, settings = {}) => {
      if (settings.background && !backgroundContext) throw new Error("宿主未声明后台上下文扩展。");
      await app.updateModelContext({
        content: [{
          type: "text", text: JSON.stringify(snapshot),
          ...(settings.background ? { annotations: { audience: ["assistant" as const] } } : {}),
          ...(backgroundContext && settings.title ? { _meta: { "openai/title": settings.title } } : {}),
        }],
      }, options);
    } : undefined,
    message: capabilities.message?.text ? async (text, settings = {}) => {
      if ((settings.draft || settings.newThread) && !extendedMessages) throw new Error("宿主未声明消息扩展。");
      accepted(await app.sendMessage({
        role: "user", content: [{ type: "text", text }],
        ...(extendedMessages ? { _meta: { "openai/message": {
          target: settings.newThread ? "new" : "active", send: !settings.draft,
        } } } : {}),
      }, options));
    } : undefined,
    callTool: capabilities.serverTools ? (name, input = {}) => app.callServerTool({ name, arguments: input }, options) : undefined,
    readResource: capabilities.serverResources ? (uri) => app.readServerResource({ uri }, options) : undefined,
    download: capabilities.downloadFile ? async (filename, mimeType, text) => {
      accepted(await app.downloadFile({ contents: [{ type: "resource", resource: {
        uri: `file:///${encodeURIComponent(filename)}`, mimeType, text,
      } }] }, options));
    } : undefined,
    openLink: capabilities.openLinks ? async (url) => { accepted(await app.openLink({ url }, options)); } : undefined,
    display: modes.length ? async (mode) => {
      if (!modes.includes(mode)) throw new Error("宿主未提供这种显示模式。");
      const result = await app.requestDisplayMode({ mode }, options);
      if (result.mode !== mode) throw new Error(`宿主选择了 ${result.mode}，未切换到 ${mode}。`);
    } : undefined,
    resize: async (height) => { await app.sendSizeChanged({ height }); },
    log: capabilities.logging ? (text) => app.sendLog({ level: "info", data: text, logger: "hsbc-ui" }) : undefined,
    saveState: native?.setWidgetState ? async (state) => { native.setWidgetState!(state); } : undefined,
    modal: native?.requestModal ? (uri) => native.requestModal!({ template: uri }) : undefined,
    close: native?.requestClose ? async () => { await native.requestClose!(); } : undefined,
    upload: native?.uploadFile ? (file) => native.uploadFile!(file) : undefined,
    selectFiles: native?.selectFiles ? () => native.selectFiles!() : undefined,
    fileURL: native?.getFileDownloadUrl ? async (fileId) => (await native.getFileDownloadUrl!({ fileId })).downloadUrl : undefined,
    sample: capabilities.sampling ? (text) => app.createSamplingMessage({
      messages: [{ role: "user", content: { type: "text", text } }], maxTokens: 200,
    }, options) : undefined,
  };
}
