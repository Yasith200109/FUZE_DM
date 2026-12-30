import {
  ENGINE_COMMANDS,
  ENGINE_EVENTS,
  NO_ENGINE_CAPABILITIES,
  type EngineAdapter,
  type EngineAdapter as EngineAdapterContract,
  type EngineEventListener,
  type EngineEventName,
  type EngineEventMap,
  type EngineStatus,
  type EngineTransport,
  type StartDownloadRequest,
  type StartDownloadResult,
  type Unlisten
} from "./contracts";

export class EngineUnavailableError extends Error {
  readonly code = "ENGINE_UNAVAILABLE";
  constructor(message = "The native FUZE engine is not connected in this preview build.") {
    super(message);
    this.name = "EngineUnavailableError";
  }
}

function unavailableStatus(mode: "preview" | "native"): EngineStatus {
  return {
    mode,
    state: "unavailable",
    checkedAt: new Date().toISOString(),
    capabilities: { ...NO_ENGINE_CAPABILITIES },
    message: mode === "preview"
      ? "Browser preview mode has no native download engine."
      : "The desktop shell is present, but the engine status command has not been confirmed."
  };
}

/**
 * Adapts the UI-facing contract to a transport. Passing null explicitly creates
 * a safe preview adapter; it never simulates successful transfers.
 */
export function createEngineAdapter(transport: EngineTransport | null): EngineAdapterContract {
  if (!transport) {
    const unavailable = () => Promise.reject(new EngineUnavailableError());
    return {
      mode: "preview",
      getStatus: async () => unavailableStatus("preview"),
      startDownload: () => unavailable(),
      pauseDownload: () => unavailable(),
      resumeDownload: () => unavailable(),
      cancelDownload: () => unavailable(),
      subscribe: async () => () => undefined
    };
  }

  return {
    mode: "native",
    getStatus: () => transport.invoke<EngineStatus>(ENGINE_COMMANDS.getStatus),
    startDownload: (request: StartDownloadRequest) =>
      transport.invoke<StartDownloadResult>(ENGINE_COMMANDS.startDownload, { request }),
    pauseDownload: (downloadId: string) =>
      transport.invoke<void>(ENGINE_COMMANDS.pauseDownload, { downloadId }),
    resumeDownload: (downloadId: string) =>
      transport.invoke<void>(ENGINE_COMMANDS.resumeDownload, { downloadId }),
    cancelDownload: (downloadId: string) =>
      transport.invoke<void>(ENGINE_COMMANDS.cancelDownload, { downloadId }),
    subscribe: async (listener: EngineEventListener): Promise<Unlisten> => {
      const unlisteners: Unlisten[] = [];
      try {
        for (const eventName of ENGINE_EVENTS) {
          const unlisten = await transport.listen<EngineEventMap[typeof eventName]>(
            eventName,
            payload => listener(eventName, payload as EngineEventMap[typeof eventName])
          );
          unlisteners.push(unlisten);
        }
      } catch (error) {
        unlisteners.forEach(unlisten => unlisten());
        throw error;
      }
      return () => unlisteners.splice(0).forEach(unlisten => unlisten());
    }
  };
}

export type { EngineAdapter };
