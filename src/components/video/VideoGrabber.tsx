import { useMemo, useState, type FormEvent } from "react";
import {
  ArrowDownToLine, CheckCircle2, CircleAlert, Clapperboard, Clock3,
  FileAudio2, Film, Globe2, Info, Link2, Play, ShieldCheck,
  Sparkles, Video, XCircle
} from "lucide-react";
import { Button } from "../ui";
import "./video-f5.css";

export type VideoPreset = {
  id: string;
  label: string;
  detail: string;
  size: string;
  bitrate: string;
  codec: string;
  extension: "mp4" | "webm" | "m4a";
  icon: "video" | "audio";
};

type VideoGrabberProps = {
  onQueue: (url: string, preset: VideoPreset, fileName: string) => void;
};

const presets: VideoPreset[] = [
  { id: "2160", label: "4K Ultra HD", detail: "2160p · 60 FPS", size: "≈ 4.2 GB", bitrate: "12–18 Mbps", codec: "H.265 / AAC", extension: "mp4", icon: "video" },
  { id: "1080", label: "Full HD", detail: "1080p · 30 FPS", size: "≈ 1.4 GB", bitrate: "4–6 Mbps", codec: "H.264 / AAC", extension: "mp4", icon: "video" },
  { id: "720", label: "HD", detail: "720p · 30 FPS", size: "≈ 720 MB", bitrate: "2–3 Mbps", codec: "H.264 / AAC", extension: "mp4", icon: "video" },
  { id: "audio", label: "Audio only", detail: "M4A · 256 kbps", size: "≈ 112 MB", bitrate: "256 kbps", codec: "AAC", extension: "m4a", icon: "audio" }
];

function suggestFileName(hostname: string): string {
  return hostname
    .replace(/^www\./i, "")
    .replace(/\.[a-z]{2,}$/i, "")
    .replace(/[^a-z0-9]+/gi, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72) || "media-download";
}

function sanitizeFileName(value: string): string {
  return value
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "-")
    .replace(/[. ]+$/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 100);
}

function parseSize(value: string): number {
  const match = value.match(/[\d.]+\s*(B|KB|MB|GB|TB)/i);
  if (!match) return 0;
  const amount = Number(match[0].match(/[\d.]+/)?.[0] ?? 0);
  const unit = (match[1] ?? "B").toUpperCase();
  const power = ["B", "KB", "MB", "GB", "TB"].indexOf(unit);
  return amount * Math.pow(1024, Math.max(0, power));
}

function formatSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "Size unavailable";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const power = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, power);
  return "≈ " + value.toFixed(power === 0 ? 0 : value >= 10 ? 1 : 2) + " " + units[power];
}

export function VideoGrabber({ onQueue }: VideoGrabberProps) {
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const [analyzed, setAnalyzed] = useState(false);
  const [selectedPreset, setSelectedPreset] = useState("1080");
  const [container, setContainer] = useState<"mp4" | "webm">("mp4");
  const [durationMinutes, setDurationMinutes] = useState(10);
  const [outputName, setOutputName] = useState("media-download");

  const parsedUrl = useMemo(() => {
    try {
      const parsed = new URL(url.trim());
      if ((parsed.protocol !== "http:" && parsed.protocol !== "https:") || !parsed.hostname || parsed.username || parsed.password) return null;
      return parsed;
    } catch {
      return null;
    }
  }, [url]);

  const activePreset = presets.find(preset => preset.id === selectedPreset) ?? presets[1];
  const displayExtension = activePreset.icon === "audio" ? "m4a" : container;
  const estimatedSize = formatSize(parseSize(activePreset.size) * durationMinutes / 10);
  const safeOutputName = sanitizeFileName(outputName) || "media-download";
  const completeFileName = safeOutputName + "." + displayExtension;
  const selectedCodec = activePreset.icon === "audio"
    ? activePreset.codec
    : container === "webm" ? "VP9 / Opus" : activePreset.codec;

  const analyze = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!parsedUrl) {
      setError("Enter a complete public media page URL using http:// or https://.");
      setAnalyzed(false);
      return;
    }
    setError("");
    setOutputName(suggestFileName(parsedUrl.hostname));
    setAnalyzed(true);
  };

  const queueSelected = () => {
    if (!parsedUrl || !analyzed || !sanitizeFileName(outputName)) return;
    onQueue(
      url.trim(),
      { ...activePreset, size: estimatedSize, extension: displayExtension, codec: selectedCodec },
      completeFileName
    );
  };

  return (
    <section className="video-grabber-workspace video-f5-workspace" aria-label="Video grabber">
      <div className="video-grabber-hero video-f5-hero">
        <div className="video-grabber-copy">
          <span className="phase4-kicker"><Sparkles size={12} /> MEDIA EXTRACTION WORKSPACE</span>
          <h2>One link. Every format.</h2>
          <p>Validate a source, compare output profiles and prepare a file for your FUZE download queue.</p>
          <div className="video-f5-hero-meta">
            <span><ShieldCheck size={13} /> Local URL validation</span>
            <span><span className="video-f5-engine-dot" /> Extractor not connected</span>
          </div>
        </div>
        <div className="video-grabber-art" aria-hidden="true">
          <span className="video-art-orbit orbit-a" />
          <span className="video-art-orbit orbit-b" />
          <span className="video-art-core"><Clapperboard size={31} /></span>
          <span className="video-art-spark spark-a"><Sparkles size={16} /></span>
          <span className="video-art-spark spark-b"><Play size={13} /></span>
        </div>
      </div>

      <div className="video-url-panel video-f5-url-panel">
        <form className="video-url-form" onSubmit={analyze} noValidate>
          <div className="video-f5-form-heading">
            <div><span className="phase4-kicker">01 · SOURCE</span><h3>Paste a media link</h3></div>
            <span className="video-f5-local-badge">PREVIEW MODE</span>
          </div>
          <label className="field-label" htmlFor="video-source-url">VIDEO OR MEDIA PAGE URL</label>
          <div className={"phase4-url-field video-url-input" + (error ? " has-error" : "")}>
            <Link2 size={18} aria-hidden="true" />
            <input
              id="video-source-url"
              value={url}
              onChange={event => { setUrl(event.target.value); setError(""); setAnalyzed(false); }}
              placeholder="https://example.com/watch/…"
              spellCheck={false}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? "video-url-error" : "video-url-hint"}
            />
            <button type="button" className="video-clear-url" aria-label="Clear media URL" onClick={() => { setUrl(""); setError(""); setAnalyzed(false); }} disabled={!url}>
              <XCircle size={16} />
            </button>
            <Button type="submit" variant="primary" leadingIcon={<Sparkles size={15} />}>Validate link</Button>
          </div>
          {error
            ? <p className="phase4-validation-error" id="video-url-error" role="alert"><CircleAlert size={13} />{error}</p>
            : <p className="phase4-input-hint" id="video-url-hint">Only the URL structure is checked here. No request is sent to the source website.</p>}
        </form>

        {analyzed && parsedUrl && (
          <div className="video-f5-source-card">
            <div className="video-source-check"><CheckCircle2 size={16} /></div>
            <div className="video-f5-source-main">
              <b>{parsedUrl.hostname}</b>
              <span>{parsedUrl.pathname || "/"} · {parsedUrl.protocol.replace(":", "").toUpperCase()}</span>
              <small>URL format accepted · source metadata has not been retrieved</small>
            </div>
            <div className="video-f5-source-status">
              <span className="video-f5-status-accepted">Link valid</span>
              <span className="video-f5-status-pending">Metadata pending</span>
            </div>
            <button
              type="button"
              className="video-f5-edit-source"
              onClick={() => { setAnalyzed(false); setError(""); }}
            >Edit link</button>
          </div>
        )}
      </div>

      {analyzed && parsedUrl ? (
        <div className="video-results-layout video-f5-results">
          <div className="video-results-main">
            <div className="video-section-heading">
              <div><span className="phase4-kicker">02 · OUTPUT PROFILE</span><h3>Choose your quality</h3><p>Illustrative format profiles. Actual availability depends on extractor metadata.</p></div>
              <span className="phase4-preview-pill">SAMPLE PROFILES</span>
            </div>

            <div className="video-quality-list" role="radiogroup" aria-label="Output quality">
              {presets.map(preset => {
                const active = preset.id === selectedPreset;
                const Icon = preset.icon === "audio" ? FileAudio2 : Video;
                const size = formatSize(parseSize(preset.size) * durationMinutes / 10);
                return (
                  <button
                    type="button"
                    role="radio"
                    aria-checked={active}
                    key={preset.id}
                    className={"video-quality-option video-f5-quality-option" + (active ? " selected" : "")}
                    onClick={() => setSelectedPreset(preset.id)}
                  >
                    <span className="video-quality-icon"><Icon size={19} /></span>
                    <span className="video-quality-copy"><b>{preset.label}</b><small>{preset.detail}</small></span>
                    <span className="video-quality-meta"><b>{size}</b><small>{preset.bitrate} · {preset.extension.toUpperCase()}</small></span>
                    <span className="video-radio-indicator"><i /></span>
                  </button>
                );
              })}
            </div>

            <div className="video-f5-duration-panel">
              <div className="video-f5-duration-heading">
                <div><Clock3 size={15} /><b>Source duration</b></div>
                <strong>{durationMinutes} min</strong>
              </div>
              <input
                type="range"
                min="1"
                max="180"
                step="1"
                value={durationMinutes}
                onChange={event => setDurationMinutes(Number(event.target.value))}
                aria-label="Illustrative source duration in minutes"
              />
              <div className="video-f5-range-labels"><span>1 minute</span><span>3 hours</span></div>
              <p>Size estimates scale the sample 10-minute profiles. They are not measurements from the supplied URL.</p>
            </div>

            {activePreset.icon !== "audio" && (
              <div className="video-format-row video-f5-format-row">
                <div><b>Container format</b><small>Choose the output wrapper</small></div>
                <div className="video-format-switch" role="group" aria-label="Container format">
                  <button type="button" className={container === "mp4" ? "active" : ""} aria-pressed={container === "mp4"} onClick={() => setContainer("mp4")}>MP4</button>
                  <button type="button" className={container === "webm" ? "active" : ""} aria-pressed={container === "webm"} onClick={() => setContainer("webm")}>WebM</button>
                </div>
              </div>
            )}
          </div>

          <aside className="video-output-panel video-f5-output-panel">
            <div className="video-output-art"><Film size={25} /><span>FUZE</span></div>
            <span className="phase4-kicker">03 · QUEUE SUMMARY</span>
            <h3>{activePreset.label}</h3>
            <p>{activePreset.detail} · {durationMinutes} minute source</p>

            <label className="video-f5-filename-label" htmlFor="video-output-filename">OUTPUT FILE NAME</label>
            <div className="video-f5-filename-field">
              <input
                id="video-output-filename"
                value={outputName}
                onChange={event => setOutputName(event.target.value)}
                maxLength={120}
                aria-describedby="video-filename-extension"
              />
              <span id="video-filename-extension">.{displayExtension}</span>
            </div>
            {!sanitizeFileName(outputName) && <small className="video-f5-filename-error">Enter a valid file name.</small>}

            <div className="video-output-stats">
              <div><span>Estimated size</span><b>{estimatedSize}</b></div>
              <div><span>Codec profile</span><b>{selectedCodec}</b></div>
              <div><span>Container</span><b>{displayExtension.toUpperCase()}</b></div>
              <div><span>File name</span><b title={completeFileName}>{completeFileName}</b></div>
            </div>
            <Button
              variant="primary"
              leadingIcon={<ArrowDownToLine size={16} />}
              onClick={queueSelected}
              disabled={!sanitizeFileName(outputName)}
            >Add to download queue</Button>
            <p className="video-output-note"><Info size={13} />This creates a Queued preview item. The actual media file is not extracted or downloaded.</p>
          </aside>
        </div>
      ) : (
        <div className="video-f5-idle">
          <div className="video-preparation-grid">
            <div className="video-preparation-card"><span><Globe2 size={18} /></span><b>Validate the source</b><p>Check the URL format locally before moving to output setup.</p></div>
            <div className="video-preparation-card"><span><Film size={18} /></span><b>Compare output profiles</b><p>Review sample resolution, codec, container and size estimates.</p></div>
            <div className="video-preparation-card"><span><ArrowDownToLine size={18} /></span><b>Queue a prepared file</b><p>Set a file name and hand the preview item to your FUZE download list.</p></div>
          </div>
          <div className="video-f5-workflow">
            <div className="video-f5-workflow-step active"><i>01</i><span><b>Source</b><small>URL validation</small></span></div>
            <span className="video-f5-workflow-line" />
            <div className="video-f5-workflow-step"><i>02</i><span><b>Format</b><small>Profile selection</small></span></div>
            <span className="video-f5-workflow-line" />
            <div className="video-f5-workflow-step"><i>03</i><span><b>Queue</b><small>Download library</small></span></div>
          </div>
        </div>
      )}

      <div className="video-engine-notice video-f5-engine-notice">
        <Info size={15} />
        <span><b>Media extractor not connected.</b> FUZE does not contact media platforms, retrieve titles/thumbnails, inspect stream manifests, confirm codec availability, extract audio/video or bypass platform restrictions. Those capabilities require a permitted source adapter and native media-processing integration.</span>
      </div>
    </section>
  );
}
