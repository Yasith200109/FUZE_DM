import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Activity, AlertCircle, ArrowDownToLine, ArrowLeft, CheckCircle2, Clock3, RotateCcw,
  FolderOpen, Gauge, HardDrive, Network, Pause, Play,
  ShieldCheck, Trash2, Wifi
} from "lucide-react";
import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { Button, IconButton, StatusBadge } from "../ui";
import { getGaugeNeedleTip } from "../../lib/speed-gauge";


export type DownloadDetailsRecord = {
  id: string;
  name: string;
  kind: "video" | "archive" | "image" | "audio" | "file";
  size: string;
  downloaded: string;
  progress: number;
  status: "downloading" | "queued" | "paused" | "completed" | "failed";
  source: string;
  tint: string;
  url?: string;
  addedAt?: number;
  retryCount?: number;
  errorMessage?: string;
  destination?: string;
};

type DownloadDetailsProps = {
  download: DownloadDetailsRecord;
  onBack: () => void;
  onToggle: () => void;
  onRetry: () => void;
  onRemove: () => void;
};

type ConnectionSample = {
  id: number;
  name: string;
  endpoint: string;
  progress: number;
  received: number;
  total: number;
  speed: number;
  state: "active" | "queued" | "paused" | "complete";
};

const previewHistory = [
  { time: "10:42", speed: 8.4 }, { time: "10:44", speed: 11.2 },
  { time: "10:46", speed: 9.8 }, { time: "10:48", speed: 14.1 },
  { time: "10:50", speed: 12.6 }, { time: "10:52", speed: 16.8 },
  { time: "10:54", speed: 13.4 }, { time: "10:56", speed: 19.2 },
  { time: "10:58", speed: 17.1 }, { time: "11:00", speed: 22.4 },
  { time: "11:02", speed: 18.7 }, { time: "11:04", speed: 18.42 },
];

const connectionShares = [0.34, 0.27, 0.22, 0.17];
const connectionOffsets = [-12, -4, 5, 11];

function bytesFromSize(value: string): number {
  const match = value.trim().match(/^([\d.]+)\s*(B|KB|MB|GB|TB)$/i);
  if (!match) return 0;
  const power = ["B", "KB", "MB", "GB", "TB"].indexOf(match[2].toUpperCase());
  return Number(match[1]) * Math.pow(1024, power);
}

function formatBytes(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const power = Math.min(Math.floor(Math.log(value) / Math.log(1024)), units.length - 1);
  const amount = value / Math.pow(1024, power);
  return amount.toFixed(power === 0 ? 0 : 2) + " " + units[power];
}

function formatEta(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "Calculating";
  if (seconds < 60) return Math.ceil(seconds) + " sec";
  const minutes = Math.ceil(seconds / 60);
  if (minutes < 60) return minutes + " min";
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return hours + " hr " + remainingMinutes + " min";
}

function getScaleForSpeed(speed: number): number {
  const scales = [10, 25, 50, 100, 250, 500, 1000, 2000, 5000];
  return scales.find(scale => speed <= scale * 0.82) ?? 10000;
}

function createConnections(download: DownloadDetailsRecord, speed: number): ConnectionSample[] {
  const totalBytes = bytesFromSize(download.size);
  return connectionShares.map((share, index) => {
    const progress = Math.max(0, Math.min(100, download.progress + connectionOffsets[index]));
    const state = download.status === "completed" ? "complete" : download.status === "paused" ? "paused" : download.status === "queued" ? "queued" : "active";
    const connectionTotal = totalBytes / connectionShares.length;
    return {
      id: index + 1,
      name: "Connection " + String(index + 1).padStart(2, "0"),
      endpoint: "edge-" + String(index + 1).padStart(2, "0") + "." + download.source,
      progress,
      received: connectionTotal * progress / 100,
      total: connectionTotal,
      speed: state === "active" ? speed * share : 0,
      state,
    };
  });
}

function GaugePoint({ centerX, centerY, radius, angle }: { centerX: number; centerY: number; radius: number; angle: number }) {
  const radians = angle * Math.PI / 180;
  return { x: centerX + Math.cos(radians) * radius, y: centerY + Math.sin(radians) * radius };
}

function AdaptiveSpeedometer({ speed, peak, average }: { speed: number; peak: number; average: number }) {
  const [scale, setScale] = useState(() => getScaleForSpeed(speed));
  useEffect(() => {
    setScale(current => {
      if (speed > current * 0.88) return getScaleForSpeed(speed * 1.12);
      if (speed < current * 0.28 && current > 10) return getScaleForSpeed(speed * 1.35);
      return current;
    });
  }, [speed]);

  const fraction = Math.max(0, Math.min(speed / scale, 1));
  const needleTip = getGaugeNeedleTip(fraction, 160, 156, 104);
  const needleHighlight = getGaugeNeedleTip(fraction, 160, 156, 76);
  const ticks = Array.from({ length: 11 }, (_, index) => {
    const angle = -180 + index * 18;
    return { angle, start: GaugePoint({ centerX: 160, centerY: 156, radius: 116, angle }), end: GaugePoint({ centerX: 160, centerY: 156, radius: index % 5 === 0 ? 98 : 103, angle }) };
  });

  return (
    <section className="detail-panel detail-speed-panel">
      <div className="detail-panel-heading">
        <div>
          <div className="detail-panel-title"><Gauge size={17} /><h2>Transfer speed</h2><span className="preview-chip">PREVIEW</span></div>
          <p>Adaptive scale adjusts to the current throughput range.</p>
        </div>
        <span className="detail-live-indicator"><i />{speed > 0 ? "SAMPLE ACTIVE" : "IDLE"}</span>
      </div>

      <div className="adaptive-gauge">
        <svg viewBox="0 0 320 194" role="img" aria-label={speed.toFixed(2) + " megabytes per second, scale zero to " + scale + " megabytes per second"} className="adaptive-gauge-svg">
          <defs>
            <linearGradient id="detailGaugeGradient" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#7C3AED" />
              <stop offset="100%" stopColor="#22D3EE" />
            </linearGradient>
            <filter id="detailNeedleGlow" x="-100%" y="-100%" width="300%" height="300%">
              <feGaussianBlur stdDeviation="2.4" result="blur" />
              <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
          </defs>
          <path d="M34 156 A126 126 0 0 1 286 156" fill="none" stroke="var(--line-strong)" strokeWidth="13" strokeLinecap="round" />
          <motion.path d="M34 156 A126 126 0 0 1 286 156" fill="none" stroke="url(#detailGaugeGradient)" strokeWidth="13" strokeLinecap="round" pathLength="100" initial={false} animate={{ strokeDasharray: (fraction * 100) + " 100" }} transition={{ duration: 0.55, ease: "easeOut" }} />
          {ticks.map(tick => <line key={tick.angle} x1={tick.start.x} y1={tick.start.y} x2={tick.end.x} y2={tick.end.y} stroke="var(--muted)" strokeWidth={tick.angle % 90 === 0 ? 2.5 : 1.5} strokeLinecap="round" opacity={tick.angle % 36 === 0 ? 0.9 : 0.58} />)}
          <text x="26" y="181" className="adaptive-gauge-label">0</text>
          <text x="160" y="21" className="adaptive-gauge-label" textAnchor="middle">{Math.round(scale / 2)}</text>
          <text x="294" y="181" className="adaptive-gauge-label" textAnchor="end">{scale}</text>
          <motion.line
            x1={160} y1={156}
            initial={false}
            animate={{ x2: needleTip.x, y2: needleTip.y }}
            transition={{ type: "spring", stiffness: 72, damping: 17, mass: 0.8 }}
            stroke="var(--text)" strokeWidth="3.2" strokeLinecap="round" filter="url(#detailNeedleGlow)"
          />
          <motion.line
            x1={160} y1={156}
            initial={false}
            animate={{ x2: needleHighlight.x, y2: needleHighlight.y }}
            transition={{ type: "spring", stiffness: 72, damping: 17, mass: 0.8 }}
            stroke="#22D3EE" strokeWidth="1.1" strokeLinecap="round"
          />
          <circle cx="160" cy="156" r="9" fill="var(--text)" />
          <circle cx="160" cy="156" r="4" fill="#22D3EE" />
        </svg>
        <div className="adaptive-gauge-readout">
          <motion.strong key={speed.toFixed(2)} initial={{ opacity: 0.55, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22 }}>{speed.toFixed(2)}</motion.strong>
          <span>MB/s</span>
        </div>
        <div className="adaptive-gauge-scale"><span>Auto range</span><b>0–{scale} MB/s</b><span>Scale changes with throughput</span></div>
      </div>

      <div className="detail-speed-stats">
        <div><span>Peak speed</span><b>{peak.toFixed(2)} <small>MB/s</small></b></div>
        <div><span>Session average</span><b>{average.toFixed(2)} <small>MB/s</small></b></div>
        <div><span>Active connections</span><b>{speed > 0 ? "04" : "00"} <small>/ 04</small></b></div>
      </div>
    </section>
  );
}

function ConnectionBreakdown({ connections }: { connections: ConnectionSample[] }) {
  return (
    <section className="detail-panel connection-panel">
      <div className="detail-panel-heading">
        <div>
          <div className="detail-panel-title"><Network size={17} /><h2>Connections</h2><span className="count-pill">{connections.length}</span></div>
          <p>Per-connection transfer allocation and progress.</p>
        </div>
        <span className="preview-chip">SAMPLE DATA</span>
      </div>
      <div className="connection-list">
        {connections.map(connection => (
          <div className="connection-row" key={connection.id}>
            <div className="connection-row-top">
              <div className="connection-identity">
                <span className={"connection-state-dot " + connection.state} />
                <div><b>{connection.name}</b><span>{connection.endpoint}</span></div>
              </div>
              <div className="connection-speed">{connection.speed.toFixed(2)} <small>MB/s</small></div>
            </div>
            <div className="connection-progress-meta">
              <span>{formatBytes(connection.received)} <i>/</i> {formatBytes(connection.total)}</span>
              <b>{Math.round(connection.progress)}%</b>
            </div>
            <div className="connection-track"><motion.span initial={false} animate={{ width: connection.progress + "%" }} transition={{ duration: 0.5, ease: "easeOut" }} /></div>
          </div>
        ))}
      </div>
    </section>
  );
}

function SpeedHistory({ speed, id }: { speed: number; id: string }) {
  const data = useMemo(() => previewHistory.map(point => ({ ...point, speed: speed === 0 ? 0 : Math.round(point.speed * speed / 18.42 * 100) / 100 })), [speed]);
  const gradientId = "detail-history-" + id.replace(/[^a-zA-Z0-9_-]/g, "");
  return (
    <section className="detail-panel detail-history-panel">
      <div className="detail-panel-heading">
        <div><div className="detail-panel-title"><Activity size={17} /><h2>Speed history</h2></div><p>Illustrative throughput trend for this download.</p></div>
        <span className="preview-chip">LAST 30 MIN</span>
      </div>
      <div className="detail-history-chart">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 10, right: 8, left: -18, bottom: 0 }}>
            <defs><linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#8B5CF6" stopOpacity={0.3} /><stop offset="100%" stopColor="#8B5CF6" stopOpacity={0.015} /></linearGradient></defs>
            <CartesianGrid stroke="var(--grid)" vertical={false} />
            <XAxis dataKey="time" axisLine={false} tickLine={false} tick={{ fill: "var(--muted)", fontSize: 10 }} interval={2} dy={8} />
            <YAxis axisLine={false} tickLine={false} tick={{ fill: "var(--muted)", fontSize: 10 }} width={38} />
            <Tooltip contentStyle={{ background: "var(--tooltip)", border: "1px solid var(--line)", borderRadius: 10, color: "var(--text)", fontSize: 12 }} formatter={(value) => [String(value) + " MB/s", "Speed"]} />
            <Area type="monotone" dataKey="speed" stroke="#9B7BFF" strokeWidth={2.2} fill={"url(#" + gradientId + ")"} activeDot={{ r: 4, fill: "#22D3EE", stroke: "var(--panel)" }} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}

export function DownloadDetails({ download, onBack, onToggle, onRetry, onRemove }: DownloadDetailsProps) {
  const previewSpeed = download.status === "downloading" ? 18.42 : 0;
  const peakSpeed = download.status === "downloading" ? 54.2 : 0;
  const averageSpeed = download.status === "downloading" ? 24.12 : 0;
  const totalBytes = bytesFromSize(download.size);
  const downloadedBytes = bytesFromSize(download.downloaded);
  const remainingBytes = Math.max(0, totalBytes - downloadedBytes);
  const eta = download.status === "completed" ? "Completed" : download.status === "failed" ? "Retry required" : download.status === "queued" ? "Queued" : download.status === "paused" ? "Paused" : previewSpeed > 0 ? formatEta(remainingBytes / (previewSpeed * 1024 * 1024)) : "Waiting for data";
  const connections = useMemo(() => createConnections(download, previewSpeed), [download, previewSpeed]);
  const destination = "~/Downloads/" + download.name;

  return (
    <motion.div className="download-details-page" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22 }}>
      <div className="detail-page-header">
        <div className="detail-header-top">
          <Button variant="secondary" size="sm" leadingIcon={<ArrowLeft size={15} />} onClick={onBack}>Back to downloads</Button>
          <span className="detail-preview-note"><i /> Preview data · Engine not connected</span>
        </div>
        <div className="detail-file-heading">
          <div className={"detail-file-icon " + download.tint}><ArrowDownToLine size={23} /></div>
          <div className="detail-file-copy"><span className="eyebrow">DOWNLOAD DETAILS</span><h1 title={download.name}>{download.name}</h1><p>{download.source} <i /> {download.size}</p></div>
          <StatusBadge status={download.status} />
        </div>
        <div className="detail-action-row">
          <Button variant="primary" leadingIcon={download.status === "failed" ? <RotateCcw size={16}/> : download.status === "downloading" ? <Pause size={16} /> : <Play size={16} />} disabled={download.status === "completed"} onClick={download.status === "failed" ? onRetry : onToggle}>{download.status === "failed" ? "Retry download" : download.status === "downloading" ? "Pause download" : download.status === "queued" ? "Start download" : download.status === "paused" ? "Resume download" : "Completed"}</Button>
          <Button variant="secondary" leadingIcon={<FolderOpen size={15} />} disabled title="Folder access will be connected to the desktop engine">Show in folder</Button>
          <Button variant="secondary" leadingIcon={<Trash2 size={15} />} onClick={onRemove}>Remove from list</Button>
        </div>
      </div>

      {download.status === "failed" && <div className="f2-detail-failure" role="status"><AlertCircle size={16}/><div><b>Transfer needs attention</b><span>{download.errorMessage || "The previous attempt did not complete. Retry to create a fresh preview attempt."}</span></div><small>{download.retryCount ?? 0} retries</small></div>}

      <div className="detail-overview-grid">
        <AdaptiveSpeedometer speed={previewSpeed} peak={peakSpeed} average={averageSpeed} />
        <section className="detail-panel detail-summary-panel">
          <div className="detail-panel-heading"><div><div className="detail-panel-title"><Activity size={17} /><h2>Transfer overview</h2></div><p>File progress and estimated completion.</p></div><span className="preview-chip">PREVIEW</span></div>
          <div className="detail-overall-progress"><div className="detail-overall-progress-top"><span>Overall progress</span><b>{download.progress}%</b></div><div className="detail-overall-track"><motion.span initial={false} animate={{ width: download.progress + "%" }} transition={{ duration: 0.6, ease: "easeOut" }} /></div><div className="detail-overall-meta"><span>{download.downloaded} downloaded</span><span>{download.size} total</span></div></div>
          <div className="detail-stat-grid">
            <div><span><ArrowDownToLine size={13} /> Downloaded</span><b>{download.downloaded}</b></div>
            <div><span><HardDrive size={13} /> Remaining</span><b>{totalBytes > 0 ? formatBytes(remainingBytes) : "Unknown"}</b></div>
            <div><span><Clock3 size={13} /> Estimated time</span><b>{eta}</b></div>
            <div><span><Wifi size={13} /> Network latency</span><b>{previewSpeed > 0 ? "24 ms" : "—"}</b></div>
          </div>
          <div className="detail-meta-list">
            <div><span>Source</span><b>{download.source}</b><span className="detail-meta-hint">Source URL</span></div>
            <div><span>Destination</span><b title={destination}>{destination}</b><IconButton size="sm" aria-label="Show destination folder" title="Folder access will be connected to the desktop engine" disabled><FolderOpen size={13} /></IconButton></div>
            <div><span>Integrity check</span><b className="detail-integrity"><ShieldCheck size={13} /> Pending engine integration</b></div>
          </div>
        </section>
      </div>

      <section className="detail-panel f2-properties-panel">
        <div className="detail-panel-heading"><div><div className="detail-panel-title"><HardDrive size={17}/><h2>File properties</h2></div><p>Source and file information captured by this preview item.</p></div><span className="preview-chip">LOCAL RECORD</span></div>
        <div className="f2-properties-grid">
          <div><span>File name</span><b title={download.name}>{download.name}</b></div>
          <div><span>File type</span><b>{download.kind.toUpperCase()}</b></div>
          <div><span>Source URL</span><b title={download.url || ""}>{download.url || "Not captured for this sample item"}</b></div>
          <div><span>Destination</span><b title={download.destination || ""}>{download.destination || "~/Downloads/" + download.name}</b></div>
          <div><span>Added to FUZE</span><b>{download.addedAt ? new Date(download.addedAt).toLocaleString() : "Sample record · date unavailable"}</b></div>
          <div><span>Retry attempts</span><b>{download.retryCount ?? 0}</b></div>
        </div>
      </section>

      <div className="detail-lower-grid">
        <ConnectionBreakdown connections={connections} />
        <SpeedHistory speed={previewSpeed} id={download.id} />
      </div>
      <div className="detail-bottom-note"><CheckCircle2 size={15} /> This is a UI preview. Connection speeds, endpoints, ETA and history will be replaced by live Tauri engine events when the backend contract is connected.</div>
    </motion.div>
  );
}
