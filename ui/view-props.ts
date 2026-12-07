import type { HostServices, HostEvent } from "./host-services.js";
import type { McpUiHostContext } from "@modelcontextprotocol/ext-apps";

export interface AppViewProps<Data = Record<string, unknown>> {
  data?: Data;
  error?: string;
  isPreview: boolean;
  isConnecting: boolean;
  isRunning: boolean;
  call?(input?: Record<string, unknown>): Promise<void>;
  updateModelContext?(text: string): Promise<void>;
  emit?(event: string, payload: Record<string, unknown>): Promise<void>;
  host?: HostServices;
  hostContext?: McpUiHostContext;
  events?: HostEvent[];
}
