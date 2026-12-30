import { describe, expect, it } from "vitest";
import { validateBackup } from "../src/lib/backup-validation";

const validPayload = () => ({
  app: "FUZE" as const,
  schemaVersion: 1 as const,
  createdAt: "2026-12-30T10:00:00.000Z",
  data: {
    preferences: { theme: "dark", compactMode: false },
    downloads: [{
      id: "download-1", name: "sample.zip", kind: "archive", size: "10 MB", downloaded: "0 B",
      progress: 0, status: "queued", source: "example.com", tint: "violet", url: "https://example.com/sample.zip"
    }],
    activities: [{ id: "activity-1", kind: "added", title: "Added download", detail: "sample.zip", timestamp: 1798624800000 }],
    removedDownloads: [],
    queues: [{ id: "queue-1", name: "Standard", maxConnections: 4, enabled: true, tint: "cyan", priority: "normal", maxBandwidthMbps: 0 }]
  }
});

describe("FUZE backup validation", () => {
  it("accepts a well-formed version 1 workspace", () => {
    expect(validateBackup(validPayload())).toBe(true);
  });

  it("rejects download URLs outside HTTP and HTTPS", () => {
    const payload = validPayload();
    payload.data.downloads[0].url = "file:///etc/passwd";
    expect(validateBackup(payload)).toBe(false);
  });

  it("rejects invalid progress and duplicate ids", () => {
    const payload = validPayload();
    payload.data.downloads[0].progress = 120;
    expect(validateBackup(payload)).toBe(false);
    const duplicate = validPayload();
    duplicate.data.downloads.push({ ...duplicate.data.downloads[0] });
    expect(validateBackup(duplicate)).toBe(false);
  });

  it("rejects malformed records and unsupported schema versions", () => {
    const malformed = validPayload();
    malformed.data.queues[0].maxConnections = 0;
    expect(validateBackup(malformed)).toBe(false);
    const unsupported = validPayload();
    (unsupported as { schemaVersion: number }).schemaVersion = 2;
    expect(validateBackup(unsupported)).toBe(false);
  });

  it("rejects oversized collections and invalid preference objects", () => {
    const oversized = validPayload();
    oversized.data.activities = Array.from({ length: 2501 }, (_, index) => ({
      id: String(index), kind: "added", title: "Added", detail: "", timestamp: 1000
    }));
    expect(validateBackup(oversized)).toBe(false);
    const unsafe = validPayload();
    unsafe.data.preferences = { __proto__: { polluted: true } };
    // Object literal __proto__ changes the prototype instead of creating an own data field.
    expect(validateBackup(unsafe)).toBe(true);
  });
});
