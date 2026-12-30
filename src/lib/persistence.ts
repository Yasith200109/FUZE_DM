export const STORAGE_SCHEMA_VERSION = 1;
export interface StorageLike { getItem(key: string): string | null; setItem(key: string, value: string): void; }
interface PersistedEnvelope<T> { schemaVersion: number; savedAt: string; data: T; }
function getBrowserStorage(): StorageLike | undefined {
  try { return typeof window === "undefined" ? undefined : window.localStorage; } catch { return undefined; }
}
function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}
/** Reads versioned envelopes and the legacy raw JSON written by earlier previews. */
export function readPersisted<T>(key: string, fallback: T, validate: (value: unknown) => value is T, storage: StorageLike | undefined = getBrowserStorage()): T {
  if (!storage) return fallback;
  try {
    const raw = storage.getItem(key);
    if (!raw) return fallback;
    const parsed: unknown = JSON.parse(raw);
    let candidate: unknown = parsed;
    if (isRecord(parsed) && Object.prototype.hasOwnProperty.call(parsed, "schemaVersion")) {
      if (parsed.schemaVersion !== STORAGE_SCHEMA_VERSION || !Object.prototype.hasOwnProperty.call(parsed, "data")) return fallback;
      candidate = parsed.data;
    }
    return validate(candidate) ? candidate : fallback;
  } catch { return fallback; }
}
/** Writes a versioned envelope. Returns false if storage is unavailable or full. */
export function writePersisted<T>(key: string, value: T, storage: StorageLike | undefined = getBrowserStorage()): boolean {
  if (!storage) return false;
  try {
    const envelope: PersistedEnvelope<T> = { schemaVersion: STORAGE_SCHEMA_VERSION, savedAt: new Date().toISOString(), data: value };
    storage.setItem(key, JSON.stringify(envelope));
    return true;
  } catch { return false; }
}
