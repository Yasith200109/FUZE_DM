import { describe, expect, it } from "vitest";
import { createId } from "../src/lib/ids";
import { normalizeHttpUrl } from "../src/lib/urls";

describe("ID generation", () => {
  it("preserves a safe prefix and returns unique IDs", () => {
    const first = createId("download");
    const second = createId("download");
    expect(first.startsWith("download-")).toBe(true);
    expect(second.startsWith("download-")).toBe(true);
    expect(first).not.toBe(second);
  });

  it("sanitizes invalid prefix characters", () => {
    expect(createId("queue / local").startsWith("queue---local-")).toBe(true);
  });
});

describe("HTTP URL normalization", () => {
  it("removes fragments and default ports", () => {
    expect(normalizeHttpUrl("https://example.com:443/file.zip#section")).toBe("https://example.com/file.zip");
    expect(normalizeHttpUrl("http://example.com:80/path?q=1#top")).toBe("http://example.com/path?q=1");
  });

  it("rejects non-HTTP protocols", () => {
    expect(() => normalizeHttpUrl("ftp://example.com/file.zip")).toThrow("Only HTTP and HTTPS");
    expect(() => normalizeHttpUrl("file:///etc/passwd")).toThrow("Only HTTP and HTTPS");
  });

  it("rejects embedded credentials", () => {
    expect(() => normalizeHttpUrl("https://user:pass@example.com/file.zip")).toThrow("embedded credentials");
  });

  it("rejects empty or malformed values", () => {
    expect(() => normalizeHttpUrl("")).toThrow("Enter a URL");
    expect(() => normalizeHttpUrl("not a url")).toThrow();
  });
});
