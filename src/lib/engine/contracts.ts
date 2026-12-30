export type EngineConnectionState = "starting" | "connected" | "unavailable" | "error";

export interface EngineCapabilities {
  httpDownloads: boolean;
  pauseResume: boolean;
  segmentedTransfers: boolean;
  bitTorrent: boolean;
  mediaExtraction: boolean;
  filesystem: boolean;
  clipboard: boolean;
  notifications: boolean;
  scheduler: boolean;
}

export interface EngineStatus {
  mode: "preview" | "native";
  state: EngineConnectionState;
  version?: string;
  checkedAt: string;
  capabilities: EngineCapabilities;
  message?: string;
}

export interface StartDownloadRequest {
  url: string;
  fileName?: string;
  destination?: string;
  queueId?: string;
  maxConnections?: number;
}

export interface StartDownloadResult {
  downloadId: string;
}

export interface EngineProgressEvent {
  downloadId: string;
  receivedBytes: number;
  totalBytes?: number;
  bytesPerSecond: number;
  percent?: number;
  etaSeconds?: number;
}

export interface EngineStateEvent {
  downloadId: string;
  state: "queued" | "downloading" | "paused" | "completed" | "failed" | "cancelled";
  message?: string;
}

export interface EngineErrorEvent {
  downloadId?: string;
  code: string;
  message: string;
  recoverable: boolean;
}

export interface EngineEventMap {
  "engine.event.progress": EngineProgressEvent;
  "engine.event.state": EngineStateEvent;
  "engine.event.error": EngineErrorEvent;
}

export type EngineEventName = keyof EngineEventMap;
export type EngineEventListener = <K extends EngineEventName>(name: K, payload: EngineEventMap[K]) => void;
export type Unlisten = () => void;

export interface EngineTransport {
  invoke<T>(command: string, args?: Record<string, unknown>): Promise<T>;
  listen<T>(event: string, handler: (payload: T) => void): Promise<Unlisten>;
}

export interface EngineAdapter {
  readonly mode: "preview" | "native";
  getStatus(): Promise<EngineStatus>;
  startDownload(request: StartDownloadRequest): Promise<StartDownloadResult>;
  pauseDownload(downloadId: string): Promise<void>;
  resumeDownload(downloadId: string): Promise<void>;
  cancelDownload(downloadId: string): Promise<void>;
  subscribe(listener: EngineEventListener): Promise<Unlisten>;
}

export const ENGINE_COMMANDS = {
  getStatus: "engine.get_status",
  startDownload: "download.start",
  pauseDownload: "download.pause",
  resumeDownload: "download.resume",
  cancelDownload: "download.cancel",
  addTorrent: "torrent.add",
  setTorrentFilePriority: "torrent.set_file_priority",
  inspectMedia: "media.inspect",
  prepareMedia: "media.prepare",
  requestPermission: "permission.request",
  getPermissionStatus: "permission.status"
} as const;

export const ENGINE_EVENTS: readonly EngineEventName[] = [
  "engine.event.progress",
  "engine.event.state",
  "engine.event.error"
];

export const NO_ENGINE_CAPABILITIES: EngineCapabilities = {
  httpDownloads: false,
  pauseResume: false,
  segmentedTransfers: false,
  bitTorrent: false,
  mediaExtraction: false,
  filesystem: false,
  clipboard: false,
  notifications: false,
  scheduler: false
};
