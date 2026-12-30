/** Canonicalizes an HTTP(S) URL for storage and duplicate detection. */
export function normalizeHttpUrl(value: string): string {
  const input = value.trim();
  if (!input) throw new Error("Enter a URL.");
  const parsed = new URL(input);
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Only HTTP and HTTPS URLs are supported.");
  }
  if (parsed.username || parsed.password) {
    throw new Error("URLs containing embedded credentials are not supported.");
  }
  parsed.hash = "";
  if ((parsed.protocol === "https:" && parsed.port === "443") ||
      (parsed.protocol === "http:" && parsed.port === "80")) {
    parsed.port = "";
  }
  return parsed.href;
}
