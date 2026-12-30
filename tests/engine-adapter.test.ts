import { describe, expect, it, vi } from "vitest";
import { createEngineAdapter, EngineUnavailableError } from "../src/lib/engine/adapter";
import { ENGINE_COMMANDS, type EngineTransport } from "../src/lib/engine/contracts";

describe("engine adapter contract", () => {
  it("reports preview mode as unavailable and never simulates a start", async () => {
    const adapter = createEngineAdapter(null);
    const status = await adapter.getStatus();
    expect(adapter.mode).toBe("preview");
    expect(status.state).toBe("unavailable");
    expect(status.capabilities.httpDownloads).toBe(false);
    await expect(adapter.startDownload({ url: "https://example.com/file.zip" })).rejects.toBeInstanceOf(EngineUnavailableError);
  });

  it("routes commands through the injected native transport", async () => {
    const invoke = vi.fn(async <T>(_command: string, _args?: Record<string, unknown>) => ({ downloadId: "native-1" } as T));
    const listen = vi.fn(async (_event: string, _handler: (payload: unknown) => void) => () => undefined);
    const transport: EngineTransport = { invoke, listen };
    const adapter = createEngineAdapter(transport);
    const result = await adapter.startDownload({ url: "https://example.com/file.zip", queueId: "standard" });
    expect(adapter.mode).toBe("native");
    expect(result.downloadId).toBe("native-1");
    expect(invoke).toHaveBeenCalledWith(ENGINE_COMMANDS.startDownload, {
      request: { url: "https://example.com/file.zip", queueId: "standard" }
    });
  });

  it("subscribes to each typed engine event and releases all listeners", async () => {
    const unlisten = vi.fn();
    const registered: string[] = [];
    const transport: EngineTransport = {
      invoke: async <T>() => undefined as T,
      listen: async (event, _handler) => { registered.push(event); return unlisten; }
    };
    const adapter = createEngineAdapter(transport);
    const dispose = await adapter.subscribe(() => undefined);
    expect(registered).toEqual(["engine.event.progress", "engine.event.state", "engine.event.error"]);
    dispose();
    expect(unlisten).toHaveBeenCalledTimes(3);
  });
});
