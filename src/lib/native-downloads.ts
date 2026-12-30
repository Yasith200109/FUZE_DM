import { invoke } from "@tauri-apps/api/core";
import { useCallback, useEffect, useRef, useState } from "react";

export const isNativeRuntime = typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

/** Mirrors `Record` in src-tauri/engine/src/lib.rs. */
export interface EngineRecord {
  id: string;
  url: string;
  fileName: string;
  destination: string;
  totalBytes: number | null;
  receivedBytes: number;
  state: "queued" | "downloading" | "paused" | "completed" | "failed" | "cancelled";
  message: string | null;
  resumable: boolean;
  addedAt: number;
  bytesPerSecond: number;
  segments: { start: number; end: number; done: number }[];
}

export interface LiveTransfer {
  speed: number;
  peak: number;
  average: number;
  history: { time: string; speed: number }[];
  totalBytes: number;
  receivedBytes: number;
  resumable: boolean;
  segments: EngineRecord["segments"];
}

export type NativeDownload = EngineRecord & { live: LiveTransfer };

export const toMegabytes = (bytes: number) => bytes / (1024 * 1024);

type Stats = { peak: number; sum: number; count: number; history: LiveTransfer["history"] };

/** Polls the engine, which stays the single source of truth for native downloads. */
export function useNativeDownloads(onError: (message: string) => void) {
  const [items, setItems] = useState<NativeDownload[]>([]);
  const stats = useRef(new Map<string, Stats>());
  const report = useRef(onError);
  report.current = onError;

  const refresh = useCallback(async () => {
    const records = await invoke<EngineRecord[]>("list_downloads");
    setItems(records.map(record => {
      const entry = stats.current.get(record.id) ?? { peak: 0, sum: 0, count: 0, history: [] };
      const speed = toMegabytes(record.bytesPerSecond);
      if (record.state === "downloading") {
        entry.peak = Math.max(entry.peak, speed);
        entry.sum += speed;
        entry.count += 1;
        entry.history = [...entry.history, { time: new Date().toLocaleTimeString([], { minute: "2-digit", second: "2-digit" }), speed: Math.round(speed * 100) / 100 }].slice(-120);
      }
      stats.current.set(record.id, entry);
      return {
        ...record,
        live: {
          speed,
          peak: entry.peak,
          average: entry.count ? entry.sum / entry.count : 0,
          history: entry.history,
          totalBytes: record.totalBytes ?? 0,
          receivedBytes: record.receivedBytes,
          resumable: record.resumable,
          segments: record.segments
        }
      };
    }));
  }, []);

  useEffect(() => {
    if (!isNativeRuntime) return;
    let stopped = false;
    let timer = 0;
    const tick = async () => {
      try { await refresh(); } catch (error) { report.current(String(error)); }
      if (!stopped) timer = window.setTimeout(tick, 500);
    };
    void tick();
    return () => { stopped = true; window.clearTimeout(timer); };
  }, [refresh]);

  const run = useCallback(async (command: string, args: Record<string, unknown>) => {
    try {
      await invoke(command, args);
      await refresh();
      return true;
    } catch (error) {
      report.current(String(error));
      return false;
    }
  }, [refresh]);

  return { items, run };
}
