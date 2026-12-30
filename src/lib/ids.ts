let fallbackSequence = 0;

/** Produces collision-resistant IDs without requiring a backend or random number polyfill. */
export function createId(prefix: string): string {
  const safePrefix = prefix.trim().replace(/[^a-zA-Z0-9_-]/g, "-") || "item";
  try {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return safePrefix + "-" + crypto.randomUUID();
    }
  } catch {
    // Fall through for restricted webviews.
  }
  fallbackSequence = (fallbackSequence + 1) % Number.MAX_SAFE_INTEGER;
  return safePrefix + "-" + Date.now().toString(36) + "-" + fallbackSequence.toString(36);
}
