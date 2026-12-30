import { useMemo, useState, type FormEvent } from "react";
import { ArrowDownToLine, CheckCircle2, Clapperboard, FileAudio2, Film, Globe2, Info, Link2, Play, Sparkles, Video, XCircle } from "lucide-react";
import { Button } from "../ui";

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
  onQueue: (url: string, preset: VideoPreset) => void;
};

const presets: VideoPreset[] = [
  { id: "2160", label: "4K Ultra HD", detail: "2160p · 60 FPS", size: "≈ 4.2 GB", bitrate: "12–18 Mbps", codec: "H.265 / AAC", extension: "mp4", icon: "video" },
  { id: "1080", label: "Full HD", detail: "1080p · 30 FPS", size: "≈ 1.4 GB", bitrate: "4–6 Mbps", codec: "H.264 / AAC", extension: "mp4", icon: "video" },
  { id: "720", label: "HD", detail: "720p · 30 FPS", size: "≈ 720 MB", bitrate: "2–3 Mbps", codec: "H.264 / AAC", extension: "mp4", icon: "video" },
  { id: "audio", label: "Audio only", detail: "M4A · 256 kbps", size: "≈ 112 MB", bitrate: "256 kbps", codec: "AAC", extension: "m4a", icon: "audio" }
];

export function VideoGrabber({ onQueue }: VideoGrabberProps) {
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const [analyzed, setAnalyzed] = useState(false);
  const [selectedPreset, setSelectedPreset] = useState("1080");
  const [container, setContainer] = useState<"mp4" | "webm">("mp4");

  const parsedUrl = useMemo(() => {
    try {
      const parsed = new URL(url.trim());
      if ((parsed.protocol !== "http:" && parsed.protocol !== "https:") || !parsed.hostname || parsed.username || parsed.password) return null;
      return parsed;
    } catch {
      return null;
    }
  }, [url]);

  const analyze = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!parsedUrl) {
      setError("Enter a complete media page URL using http:// or https://.");
      setAnalyzed(false);
      return;
    }
    setError("");
    setAnalyzed(true);
  };

  const activePreset = presets.find(preset => preset.id === selectedPreset) ?? presets[1];
  const displayExtension = activePreset.icon === "audio" ? "m4a" : container;
  const queueSelected = () => onQueue(url.trim(), { ...activePreset, extension: displayExtension, codec: activePreset.icon === "audio" ? activePreset.codec : container === "webm" ? "VP9 / Opus" : activePreset.codec });

  return (
    <section className="video-grabber-workspace" aria-label="Video grabber">
      <div className="video-grabber-hero">
        <div className="video-grabber-copy">
          <span className="phase4-kicker"><Sparkles size={12} /> MEDIA EXTRACTION WORKSPACE</span>
          <h2>One link. Every format.</h2>
          <p>Prepare a video or audio download and choose the quality that fits your device and connection.</p>
        </div>
        <div className="video-grabber-art" aria-hidden="true">
          <span className="video-art-orbit orbit-a" />
          <span className="video-art-orbit orbit-b" />
          <span className="video-art-core"><Clapperboard size={31} /></span>
          <span className="video-art-spark spark-a"><Sparkles size={16} /></span>
          <span className="video-art-spark spark-b"><Play size={13} /></span>
        </div>
      </div>

      <div className="video-url-panel">
        <form className="video-url-form" onSubmit={analyze} noValidate>
          <label className="field-label" htmlFor="video-source-url">VIDEO OR MEDIA PAGE URL</label>
          <div className={"phase4-url-field video-url-input" + (error ? " has-error" : "")}>
            <Link2 size={18} aria-hidden="true" />
            <input id="video-source-url" value={url} onChange={event => { setUrl(event.target.value); setError(""); setAnalyzed(false); }} placeholder="Paste a video page URL here…" spellCheck={false} aria-invalid={Boolean(error)} aria-describedby={error ? "video-url-error" : "video-url-hint"} />
            <button type="button" className="video-clear-url" aria-label="Clear media URL" onClick={() => { setUrl(""); setError(""); setAnalyzed(false); }} disabled={!url}><XCircle size={16} /></button>
            <Button type="submit" variant="primary" leadingIcon={<Sparkles size={15} />}>Analyze URL</Button>
          </div>
          {error ? <p className="phase4-validation-error" id="video-url-error" role="alert">{error}</p> : <p className="phase4-input-hint" id="video-url-hint">Paste a public media page URL. URL format is checked locally in this preview.</p>}
        </form>
        {analyzed && parsedUrl && (
          <div className="video-source-confirmation">
            <span className="video-source-check"><CheckCircle2 size={16} /></span>
            <div><b>URL format accepted</b><span>{parsedUrl.hostname} · Ready for an extractor connection</span></div>
            <span className="phase4-preview-pill">LOCAL PREVIEW</span>
          </div>
        )}
      </div>

      {analyzed ? (
        <div className="video-results-layout">
          <div className="video-results-main">
            <div className="video-section-heading"><div><span className="phase4-kicker">QUALITY PRESETS</span><h3>Choose your output</h3><p>Illustrative profiles for a 10-minute source clip.</p></div><span className="phase4-preview-pill">SAMPLE DATA</span></div>
            <div className="video-quality-list" role="radiogroup" aria-label="Video quality">
              {presets.map(preset => {
                const active = preset.id === selectedPreset;
                const Icon = preset.icon === "audio" ? FileAudio2 : Video;
                return (
                  <button type="button" role="radio" aria-checked={active} key={preset.id} className={"video-quality-option" + (active ? " selected" : "")} onClick={() => setSelectedPreset(preset.id)}>
                    <span className="video-quality-icon"><Icon size={19} /></span>
                    <span className="video-quality-copy"><b>{preset.label}</b><small>{preset.detail}</small></span>
                    <span className="video-quality-meta"><b>{preset.size}</b><small>{preset.bitrate}</small></span>
                    <span className="video-radio-indicator"><i /></span>
                  </button>
                );
              })}
            </div>
            {activePreset.icon !== "audio" && (
              <div className="video-format-row">
                <span>Container format</span>
                <div className="video-format-switch" role="group" aria-label="Container format">
                  <button type="button" className={container === "mp4" ? "active" : ""} aria-pressed={container === "mp4"} onClick={() => setContainer("mp4")}>MP4</button>
                  <button type="button" className={container === "webm" ? "active" : ""} aria-pressed={container === "webm"} onClick={() => setContainer("webm")}>WebM</button>
                </div>
              </div>
            )}
          </div>

          <aside className="video-output-panel">
            <div className="video-output-art"><Film size={25} /><span>FUZE</span></div>
            <span className="phase4-kicker">OUTPUT SUMMARY</span>
            <h3>{activePreset.label}</h3>
            <p>{activePreset.detail}</p>
            <div className="video-output-stats">
              <div><span>Estimated size</span><b>{activePreset.size}</b></div>
              <div><span>Video / audio codec</span><b>{activePreset.icon === "audio" ? activePreset.codec : container === "webm" ? "VP9 / Opus" : activePreset.codec}</b></div>
              <div><span>Container</span><b>{displayExtension.toUpperCase()}</b></div>
            </div>
            <Button variant="primary" leadingIcon={<ArrowDownToLine size={16} />} onClick={queueSelected}>Queue preview</Button>
            <p className="video-output-note"><Info size={13} />Sample profile only. No media is extracted or downloaded until the engine is connected.</p>
          </aside>
        </div>
      ) : (
        <div className="video-preparation-grid">
          <div className="video-preparation-card"><span><Globe2 size={18} /></span><b>Paste a source link</b><p>Start with a media page URL. The extractor will verify supported sources when connected.</p></div>
          <div className="video-preparation-card"><span><Film size={18} /></span><b>Pick quality</b><p>Choose a resolution, audio-only output or container based on your needs.</p></div>
          <div className="video-preparation-card"><span><ArrowDownToLine size={18} /></span><b>Queue your media</b><p>Review the output summary before sending it to your download queue.</p></div>
        </div>
      )}

      <div className="video-engine-notice"><Info size={15} /><span><b>Engine connection pending.</b> This screen validates URL syntax and demonstrates the selection flow. It does not contact video platforms, inspect media streams or bypass platform restrictions.</span></div>
    </section>
  );
}
