import { useMemo, useState, type FormEvent } from "react";
import { motion } from "framer-motion";
import { AlertCircle, ArrowDownToLine, CheckCircle2, FileDown, Files, Globe2, ShieldCheck, X } from "lucide-react";
import { Button, IconButton } from "../ui";
import "./add-download-dialog.css";

export interface ExistingDownloadRef { id: string; name: string; source: string; url?: string; }
export interface PendingDownload { url: string; fileName: string; }
export type ConflictStrategy = "skip" | "rename";
type CandidateState = "ready" | "duplicate" | "conflict" | "invalid";
type Candidate = PendingDownload & { id: string; state: CandidateState; message: string };
type AddDownloadDialogProps = {
  onClose: () => void;
  existingDownloads: ExistingDownloadRef[];
  onAddMany: (items: PendingDownload[], strategy: ConflictStrategy) => void;
  native?: boolean;
};

function safeFileName(value: string): string {
  return value.replace(/[\\/:*?"<>|\u0000-\u001F]/g, "-").replace(/\s+/g, " ").replace(/^\.+|\.+$/g, "").trim().slice(0, 180);
}
function getSuggestedName(value: string): string {
  try {
    const parsed = new URL(value);
    const lastSegment = parsed.pathname.split("/").filter(Boolean).pop();
    let decoded = "";
    try { decoded = lastSegment ? decodeURIComponent(lastSegment) : ""; } catch { decoded = lastSegment ?? ""; }
    return safeFileName(decoded) || "download-from-" + parsed.hostname;
  } catch { return ""; }
}
function normalizeUrl(value: string): string {
  const parsed = new URL(value);
  parsed.hash = "";
  if ((parsed.protocol === "https:" && parsed.port === "443") || (parsed.protocol === "http:" && parsed.port === "80")) parsed.port = "";
  return parsed.href;
}
function parseUrl(value: string): URL | null {
  try {
    const parsed = new URL(value.trim());
    if ((parsed.protocol !== "http:" && parsed.protocol !== "https:") || !parsed.hostname || parsed.username || parsed.password) return null;
    return parsed;
  } catch { return null; }
}

export function AddDownloadDialog({ onClose, existingDownloads, onAddMany, native }: AddDownloadDialogProps) {
  const [mode, setMode] = useState<"single" | "batch">("single");
  const [url, setUrl] = useState("");
  const [batchText, setBatchText] = useState("");
  const [fileName, setFileName] = useState("");
  const [nameEdited, setNameEdited] = useState(false);
  const [strategy, setStrategy] = useState<ConflictStrategy>("skip");
  const [error, setError] = useState("");

  const rawEntries = useMemo(() => mode === "single"
    ? (url.trim() ? [url.trim()] : [])
    : batchText.split(/\r?\n/).map(line => line.trim()).filter(Boolean), [mode, url, batchText]);

  const candidates = useMemo<Candidate[]>(() => {
    const seenUrls = new Set<string>();
    const seenNames = new Set<string>();
    return rawEntries.map((raw, index) => {
      const parsed = parseUrl(raw);
      if (!parsed) return { id: String(index), url: raw, fileName: "", state: "invalid", message: "Enter a valid HTTP or HTTPS URL." };
      const cleanUrl = normalizeUrl(parsed.href);
      const suggested = mode === "single" ? safeFileName(fileName) || getSuggestedName(raw) : getSuggestedName(raw);
      if (!suggested) return { id: String(index), url: cleanUrl, fileName: "", state: "invalid", message: "A safe file name could not be generated." };
      const urlDuplicate = seenUrls.has(cleanUrl) || existingDownloads.some(item =>
        item.url ? (() => { try { return normalizeUrl(item.url) === cleanUrl; } catch { return false; } })()
          : item.source.toLocaleLowerCase() === parsed.hostname.toLocaleLowerCase() && item.name.toLocaleLowerCase() === suggested.toLocaleLowerCase()
      );
      const nameConflict = seenNames.has(suggested.toLocaleLowerCase()) || existingDownloads.some(item => item.name.toLocaleLowerCase() === suggested.toLocaleLowerCase());
      seenUrls.add(cleanUrl);
      seenNames.add(suggested.toLocaleLowerCase());
      if (urlDuplicate) return { id: String(index), url: cleanUrl, fileName: suggested, state: "duplicate", message: "This URL is already in your download list or batch." };
      if (nameConflict) return { id: String(index), url: cleanUrl, fileName: suggested, state: "conflict", message: "A file with this name already exists in the preview list." };
      return { id: String(index), url: cleanUrl, fileName: suggested, state: "ready", message: "Ready to add." };
    });
  }, [rawEntries, existingDownloads, mode, fileName]);

  const validCount = candidates.filter(item => item.state !== "invalid").length;
  const duplicateCount = candidates.filter(item => item.state === "duplicate").length;
  const conflictCount = candidates.filter(item => item.state === "conflict").length;
  const readyCount = candidates.filter(item => item.state === "ready").length;
  const blockedCount = duplicateCount + conflictCount;
  const addCount = strategy === "skip" ? readyCount : validCount;

  const updateUrl = (value: string) => { setUrl(value); if (!nameEdited) setFileName(getSuggestedName(value)); setError(""); };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (candidates.length === 0) { setError(mode === "single" ? "Enter a download URL to continue." : "Paste one or more URLs, one per line."); return; }
    if (candidates.some(item => item.state === "invalid")) { setError("Fix or remove the invalid URL entries before adding this batch."); return; }
    if (addCount === 0) { setError("Every valid URL conflicts with an existing entry. Choose Keep both to add renamed copies."); return; }
    onAddMany(candidates.map(({ url: itemUrl, fileName: itemName }) => ({ url: itemUrl, fileName: itemName })), strategy);
  };

  return (
    <motion.div className="modal-backdrop" role="presentation" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
      <motion.section className="add-modal phase4-add-modal f2-add-modal" role="dialog" aria-modal="true" aria-labelledby="add-download-title" initial={{ opacity: 0, y: 18, scale: .97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12, scale: .98 }} transition={{ duration: .18 }}>
        <div className="modal-top"><div className="modal-icon"><FileDown size={20} /></div><IconButton onClick={onClose} aria-label="Close add download dialog"><X size={18} /></IconButton></div>
        <div className="modal-heading"><span className="phase4-kicker">DOWNLOAD SOURCE</span><h2 id="add-download-title">Add downloads</h2><p>Prepare one link or a complete batch before adding it to your workspace.</p></div>
        <div className="f2-mode-tabs" role="tablist" aria-label="Download input mode">
          <button type="button" role="tab" aria-selected={mode === "single"} className={mode === "single" ? "active" : ""} onClick={() => { setMode("single"); setError(""); }}><Globe2 size={14}/>Single URL</button>
          <button type="button" role="tab" aria-selected={mode === "batch"} className={mode === "batch" ? "active" : ""} onClick={() => { setMode("batch"); setError(""); }}><Files size={14}/>Batch URLs</button>
        </div>
        <form onSubmit={submit} noValidate>
          {mode === "single" ? <>
            <label className="field-label" htmlFor="download-url">DOWNLOAD URL</label>
            <div className={"phase4-url-field" + (error ? " has-error" : "")}><Globe2 size={17} aria-hidden="true"/><input id="download-url" autoFocus value={url} onChange={event => updateUrl(event.target.value)} placeholder="https://example.com/your-file.zip" spellCheck={false} aria-invalid={Boolean(error)} aria-describedby={error ? "download-url-error" : "download-url-hint"}/><span className="phase4-url-protocol">HTTP / HTTPS</span></div>
            <div className="phase4-field-row"><label className="field-label" htmlFor="download-filename">FILE NAME</label><input id="download-filename" className="phase4-filename-input" value={fileName} onChange={event => { setFileName(event.target.value); setNameEdited(true); setError(""); }} placeholder="Your file name" maxLength={180}/></div>
            {parseUrl(url) ? <div className="phase4-source-preview" id="download-url-hint"><span className="phase4-preview-icon"><CheckCircle2 size={15}/></span><span><b>{parseUrl(url)?.hostname}</b><small>URL syntax validated locally · no remote request is made</small></span></div> : <p className="phase4-input-hint" id="download-url-hint">Use a direct file URL beginning with http:// or https://.</p>}
          </> : <>
            <label className="field-label" htmlFor="download-batch-urls">DOWNLOAD URLS <span className="f2-label-hint">ONE URL PER LINE</span></label>
            <textarea id="download-batch-urls" className="f2-batch-input" value={batchText} onChange={event => { setBatchText(event.target.value); setError(""); }} placeholder={"https://example.com/video.mp4\nhttps://cdn.example.com/archive.zip\nhttps://files.example.com/photo.png"} rows={6} spellCheck={false}/>
            <p className="f2-inline-hint">Blank lines are ignored. Filenames are suggested from each URL and sanitized for the local preview.</p>
            <div className="f2-batch-counts"><span><b>{candidates.length}</b> links found</span><span><b>{readyCount}</b> ready</span><span><b>{blockedCount}</b> conflicts</span><span><b>{candidates.filter(item => item.state === "invalid").length}</b> invalid</span></div>
            {candidates.length > 0 && <div className="f2-batch-preview" aria-label="Batch URL review">
              {candidates.slice(0, 8).map(item => <div className="f2-batch-row" key={item.id}><span className={"f2-candidate-dot " + item.state}/><div><b title={item.fileName || item.url}>{item.fileName || item.url}</b><small>{item.message}</small></div><span className={"f2-candidate-state " + item.state}>{item.state === "ready" ? "Ready" : item.state === "duplicate" ? "Duplicate" : item.state === "conflict" ? "Name conflict" : "Invalid"}</span></div>)}
              {candidates.length > 8 && <div className="f2-more-rows">+ {candidates.length - 8} more links in this batch</div>}
            </div>}
          </>}
          {candidates.length > 0 && blockedCount > 0 && <div className="f2-conflict-box">
            <div className="f2-conflict-heading"><AlertCircle size={15}/><b>How should FUZE handle conflicts?</b></div>
            <div className="f2-strategy-options">
              <button type="button" className={strategy === "skip" ? "active" : ""} aria-pressed={strategy === "skip"} onClick={() => setStrategy("skip")}><span className="f2-radio-dot"/><span><b>Skip conflicts</b><small>Keep the existing entry and add only new files.</small></span></button>
              <button type="button" className={strategy === "rename" ? "active" : ""} aria-pressed={strategy === "rename"} onClick={() => setStrategy("rename")}><span className="f2-radio-dot"/><span><b>Keep both</b><small>Automatically rename the new file, for example “file (2).zip”.</small></span></button>
            </div>
          </div>}
          {candidates.length > 0 && mode === "single" && candidates[0].state !== "ready" && <div className={"f2-single-state " + candidates[0].state}><AlertCircle size={14}/><span>{candidates[0].message}</span></div>}
          {error && <p className="phase4-validation-error" id="download-url-error" role="alert">{error}</p>}
          <div className="modal-hint"><ShieldCheck size={14}/>{native ? "Downloads start as soon as you add them." : "Preview mode · Items are added to the local workspace only. No transfer is started."}</div>
          <div className="modal-actions"><Button type="button" variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" variant="primary" leadingIcon={mode === "batch" ? <Files size={16}/> : <ArrowDownToLine size={16}/>} disabled={candidates.length > 0 && (candidates.some(item => item.state === "invalid") || addCount === 0)}>{mode === "batch" ? "Add " + addCount + " downloads" : "Add download"}</Button></div>
        </form>
      </motion.section>
    </motion.div>
  );
}
