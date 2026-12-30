import { describe, expect, it } from "vitest";
import { readPersisted, STORAGE_SCHEMA_VERSION, writePersisted, type StorageLike } from "../src/lib/persistence";

class MemoryStorage implements StorageLike {
  private values = new Map<string, string>();
  getItem(key: string): string | null { return this.values.get(key) ?? null; }
  setItem(key: string, value: string): void { this.values.set(key, value); }
}

const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every(item => typeof item === "string");

describe("versioned local persistence", () => {
  it("writes a versioned envelope and reads the stored value", () => {
    const storage = new MemoryStorage();
    expect(writePersisted("downloads", ["a", "b"], storage)).toBe(true);
    const raw = storage.getItem("downloads");
    expect(raw).not.toBeNull();
    const envelope = JSON.parse(raw as string) as { schemaVersion: number; savedAt: string; data: string[] };
    expect(envelope.schemaVersion).toBe(STORAGE_SCHEMA_VERSION);
    expect(Number.isNaN(Date.parse(envelope.savedAt))).toBe(false);
    expect(envelope.data).toEqual(["a", "b"]);
    expect(readPersisted("downloads", [], isStringArray, storage)).toEqual(["a", "b"]);
  });

  it("continues to read legacy raw JSON values", () => {
    const storage = new MemoryStorage();
    storage.setItem("legacy", JSON.stringify(["old", "items"]));
    expect(readPersisted("legacy", [], isStringArray, storage)).toEqual(["old", "items"]);
  });

  it("uses the fallback for malformed JSON", () => {
    const storage = new MemoryStorage();
    storage.setItem("broken", "{not valid json");
    expect(readPersisted("broken", ["safe"], isStringArray, storage)).toEqual(["safe"]);
  });

  it("rejects unsupported envelope versions", () => {
    const storage = new MemoryStorage();
    storage.setItem("future", JSON.stringify({ schemaVersion: STORAGE_SCHEMA_VERSION + 1, data: ["new"] }));
    expect(readPersisted("future", ["fallback"], isStringArray, storage)).toEqual(["fallback"]);
  });

  it("rejects values that do not match the supplied validator", () => {
    const storage = new MemoryStorage();
    storage.setItem("wrong-shape", JSON.stringify({ schemaVersion: STORAGE_SCHEMA_VERSION, savedAt: new Date().toISOString(), data: { unexpected: true } }));
    expect(readPersisted("wrong-shape", ["fallback"], isStringArray, storage)).toEqual(["fallback"]);
  });

  it("returns false rather than throwing when storage writes fail", () => {
    const failingStorage: StorageLike = {
      getItem: () => null,
      setItem: () => { throw new Error("quota exceeded"); }
    };
    expect(writePersisted("full", ["payload"], failingStorage)).toBe(false);
    expect(readPersisted("unavailable", ["fallback"], isStringArray, undefined)).toEqual(["fallback"]);
  });
});
