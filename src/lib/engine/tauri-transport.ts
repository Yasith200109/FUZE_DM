import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import type { EngineTransport } from "./contracts";
import { createEngineAdapter } from "./adapter";

/** Creates the low-level Tauri v2 transport. Command names must match the Rust side. */
export function createTauriTransport(): EngineTransport {
  return {
    invoke: <T>(command: string, args?: Record<string, unknown>) => invoke<T>(command, args),
    listen: async <T>(event: string, handler: (payload: T) => void) =>
      listen<T>(event, message => handler(message.payload))
  };
}

/** Selects native transport only inside a Tauri runtime; browsers stay preview-only. */
export function createRuntimeEngineAdapter() {
  const isTauriRuntime = typeof window !== "undefined" &&
    "__TAURI_INTERNALS__" in window;
  return createEngineAdapter(isTauriRuntime ? createTauriTransport() : null);
}
