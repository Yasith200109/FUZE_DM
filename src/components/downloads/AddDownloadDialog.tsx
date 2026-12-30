import { useMemo, useState, type FormEvent } from "react";
import { motion } from "framer-motion";
import { ArrowDownToLine, CheckCircle2, FileDown, Globe2, ShieldCheck, X } from "lucide-react";
import { Button, IconButton } from "../ui";

type AddDownloadDialogProps = {
  onClose: () => void;
  onAdd: (url: string, fileName: string) => void;
};

function safeFileName(value: string): string {
  return value
    .replace(/[\\/:*?"<>|\u0000-\u001F]/g, "-")
    .replace(/\s+/g, " ")
    .replace(/^\.+|\.+$/g, "")
    .trim()
    .slice(0, 180);
}

function getSuggestedName(value: string): string {
  try {
    const parsed = new URL(value);
    const lastSegment = parsed.pathname.split("/").filter(Boolean).pop();
    const decoded = lastSegment ? decodeURIComponent(lastSegment) : "";
    return safeFileName(decoded) || `download-from-${parsed.hostname}`;
  } catch {
    return "";
  }
}

export function AddDownloadDialog({ onClose, onAdd }: AddDownloadDialogProps) {
  const [url, setUrl] = useState("");
  const [fileName, setFileName] = useState("");
  const [nameEdited, setNameEdited] = useState(false);
  const [error, setError] = useState("");

  const parsedUrl = useMemo(() => {
    const value = url.trim();
    if (!value) return null;
    try {
      const parsed = new URL(value);
      if ((parsed.protocol !== "http:" && parsed.protocol !== "https:") || !parsed.hostname || parsed.username || parsed.password) return null;
      return parsed;
    } catch {
      return null;
    }
  }, [url]);

  const updateUrl = (value: string) => {
    setUrl(value);
    setError("");
    if (!nameEdited) setFileName(getSuggestedName(value));
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const clean = url.trim();
    if (!parsedUrl) {
      setError("Enter a complete http or https download URL.");
      return;
    }
    const cleanName = safeFileName(fileName);
    if (!cleanName) {
      setError("Add a valid file name before continuing.");
      return;
    }
    onAdd(clean, cleanName);
  };

  return (
    <motion.div className="modal-backdrop" role="presentation" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
      <motion.section className="add-modal phase4-add-modal" role="dialog" aria-modal="true" aria-labelledby="add-download-title" initial={{ opacity: 0, y: 18, scale: .97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12, scale: .98 }} transition={{ duration: .18 }}>
        <div className="modal-top">
          <div className="modal-icon"><FileDown size={20} /></div>
          <IconButton onClick={onClose} aria-label="Close add download dialog"><X size={18} /></IconButton>
        </div>
        <div className="modal-heading">
          <span className="phase4-kicker">DOWNLOAD SOURCE</span>
          <h2 id="add-download-title">Add a download</h2>
          <p>Paste a direct file link and review its details before adding it.</p>
        </div>
        <form onSubmit={submit} noValidate>
          <label className="field-label" htmlFor="download-url">DOWNLOAD URL</label>
          <div className={"phase4-url-field" + (error ? " has-error" : "")}>
            <Globe2 size={17} aria-hidden="true" />
            <input id="download-url" autoFocus value={url} onChange={event => updateUrl(event.target.value)} placeholder="https://example.com/your-file.zip" spellCheck={false} aria-invalid={Boolean(error)} aria-describedby={error ? "download-url-error" : "download-url-hint"} />
            <span className="phase4-url-protocol">HTTP / HTTPS</span>
          </div>
          <div className="phase4-field-row">
            <label className="field-label" htmlFor="download-filename">FILE NAME</label>
            <input id="download-filename" className="phase4-filename-input" value={fileName} onChange={event => { setFileName(event.target.value); setNameEdited(true); setError(""); }} placeholder="Your file name" maxLength={180} />
          </div>
          {parsedUrl ? (
            <div className="phase4-source-preview" id="download-url-hint">
              <span className="phase4-preview-icon"><CheckCircle2 size={15} /></span>
              <span><b>{parsedUrl.hostname}</b><small>URL format looks valid · source details are not fetched in preview mode</small></span>
            </div>
          ) : (
            <p className="phase4-input-hint" id="download-url-hint">Use a direct file URL beginning with http:// or https://.</p>
          )}
          {error && <p className="phase4-validation-error" id="download-url-error" role="alert">{error}</p>}
          <div className="modal-hint"><ShieldCheck size={14} />Preview mode · This adds a local list item only. The download engine is not connected.</div>
          <div className="modal-actions">
            <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
            <Button type="submit" variant="primary" leadingIcon={<ArrowDownToLine size={16} />}>Add to list</Button>
          </div>
        </form>
      </motion.section>
    </motion.div>
  );
}
