function safeFilename(value: string): string {
  const cleaned = value
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, "-")
    .replace(/\s+/g, " ")
    .replace(/[. ]+$/g, "")
    .trim();
  return cleaned || "fuze-export.json";
}

/** Starts a browser download and revokes its object URL after the click settles. */
export function downloadBlob(filename: string, blob: Blob): boolean {
  let objectUrl: string | undefined;
  let anchor: HTMLAnchorElement | undefined;
  try {
    if (typeof document === "undefined" || typeof URL === "undefined" || typeof URL.createObjectURL !== "function") {
      return false;
    }
    objectUrl = URL.createObjectURL(blob);
    anchor = document.createElement("a");
    anchor.href = objectUrl;
    anchor.download = safeFilename(filename);
    anchor.style.display = "none";
    document.body.appendChild(anchor);
    anchor.click();
    return true;
  } catch {
    return false;
  } finally {
    anchor?.remove();
    if (objectUrl) {
      window.setTimeout(() => URL.revokeObjectURL(objectUrl as string), 1000);
    }
  }
}

export function downloadJsonFile(filename: string, value: unknown): boolean {
  try {
    const blob = new Blob([JSON.stringify(value, null, 2)], { type: "application/json" });
    return downloadBlob(filename, blob);
  } catch {
    return false;
  }
}
