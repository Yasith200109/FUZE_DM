export interface BackupValidationPayload {
  app: "FUZE";
  schemaVersion: 1;
  createdAt: string;
  data: {
    preferences: Record<string, unknown>;
    downloads: unknown[];
    activities: unknown[];
    removedDownloads: unknown[];
    queues: unknown[];
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}
function isText(value: unknown, max = 512): value is string {
  return typeof value === "string" && value.length > 0 && value.length <= max;
}
function isDownload(value: unknown): boolean {
  if (!isRecord(value)) return false;
  return isText(value.id, 160) && isText(value.name) &&
    ["video", "archive", "image", "audio", "file"].includes(String(value.kind)) &&
    isText(value.size, 80) && isText(value.downloaded, 80) &&
    typeof value.progress === "number" && Number.isFinite(value.progress) && value.progress >= 0 && value.progress <= 100 &&
    ["downloading", "queued", "paused", "completed", "failed"].includes(String(value.status)) &&
    isText(value.source, 255) && isText(value.tint, 32) &&
    (value.url === undefined || (typeof value.url === "string" && value.url.length <= 4096 && isHttpUrl(value.url))) &&
    (value.retryCount === undefined || (typeof value.retryCount === "number" && Number.isInteger(value.retryCount) && value.retryCount >= 0)) &&
    (value.addedAt === undefined || (typeof value.addedAt === "number" && Number.isFinite(value.addedAt))) &&
    (value.destination === undefined || (typeof value.destination === "string" && value.destination.length <= 2048));
}
function isHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch { return false; }
}
function hasUniqueIds(items: unknown[]): boolean {
  const ids = items.map(item => isRecord(item) ? item.id : undefined);
  return ids.every(id => typeof id === "string") && new Set(ids).size === ids.length;
}
function isActivity(value: unknown): boolean {
  return isRecord(value) && isText(value.id, 160) &&
    ["added", "queued", "paused", "resumed", "removed", "restored"].includes(String(value.kind)) &&
    isText(value.title, 300) && typeof value.detail === "string" && value.detail.length <= 512 &&
    typeof value.timestamp === "number" && Number.isFinite(value.timestamp);
}
function isRemoved(value: unknown): boolean {
  return isDownload(value) && isRecord(value) &&
    typeof value.removedAt === "number" && Number.isFinite(value.removedAt);
}
function isQueue(value: unknown): boolean {
  return isRecord(value) && isText(value.id, 160) && isText(value.name, 80) &&
    typeof value.maxConnections === "number" && Number.isInteger(value.maxConnections) && value.maxConnections >= 1 && value.maxConnections <= 64 &&
    typeof value.enabled === "boolean" && ["violet", "cyan", "blue", "orange"].includes(String(value.tint)) &&
    (value.priority === undefined || ["urgent", "high", "normal", "low"].includes(String(value.priority))) &&
    (value.maxBandwidthMbps === undefined || (typeof value.maxBandwidthMbps === "number" && Number.isFinite(value.maxBandwidthMbps) && value.maxBandwidthMbps >= 0 && value.maxBandwidthMbps <= 10000));
}
function isPreferences(value: unknown): value is Record<string, unknown> {
  if (!isRecord(value) || Object.keys(value).length > 64) return false;
  return Object.entries(value).every(([key, item]) =>
    /^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(key) &&
    (typeof item === "string" || typeof item === "boolean" || (typeof item === "number" && Number.isFinite(item)))
  );
}

/** Strict schema and record validation before imported data can replace app state. */
export function validateBackup(value: unknown): value is BackupValidationPayload {
  if (!isRecord(value) || value.app !== "FUZE" || value.schemaVersion !== 1 ||
      typeof value.createdAt !== "string" || !Number.isFinite(Date.parse(value.createdAt)) ||
      !isRecord(value.data)) return false;
  const data = value.data;
  if (!isPreferences(data.preferences) ||
      !Array.isArray(data.downloads) || data.downloads.length > 5000 ||
      !Array.isArray(data.activities) || data.activities.length > 2500 ||
      !Array.isArray(data.removedDownloads) || data.removedDownloads.length > 1000 ||
      !Array.isArray(data.queues) || data.queues.length > 100) return false;
  return data.downloads.every(isDownload) && hasUniqueIds(data.downloads) &&
    data.activities.every(isActivity) && hasUniqueIds(data.activities) &&
    data.removedDownloads.every(isRemoved) && hasUniqueIds(data.removedDownloads) &&
    data.queues.every(isQueue) && hasUniqueIds(data.queues);
}
