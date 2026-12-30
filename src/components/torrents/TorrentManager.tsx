import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  Activity, ArrowDownToLine, ArrowUpFromLine, CheckCircle2, CircleAlert,
  Clock3, FileArchive, Filter, Info, Magnet, Pause, Play, Plus,
  RefreshCw, Search, ShieldCheck, Trash2, UploadCloud, Users, X
} from "lucide-react";
import { Button, IconButton } from "../ui";
import "./torrent-f4.css";
import { createId } from "../../lib/ids";

export type TorrentStatus = "downloading" | "seeding" | "paused" | "completed" | "queued" | "error";
type TorrentFilter = "all" | "downloading" | "queued" | "seeding" | "paused" | "completed" | "error";
type TorrentCategory = "Linux" | "Open source" | "Media" | "Other";
type InspectorTab = "overview" | "files" | "peers" | "trackers";
type TorrentFilePriority = "high" | "normal" | "skip";
type TorrentFileRecord = { id: string; path: string; sizeBytes: number };
type TorrentSeedingPolicy = { enabled: boolean; ratioLimit: number; uploadLimitMbps: number };

const TORRENT_STORAGE_KEY = "fuze.torrents.preview.v2";
const TORRENT_SEEDING_POLICY_KEY = "fuze.torrent.seeding-policy.v1";
const DEFAULT_SEEDING_POLICY: TorrentSeedingPolicy = { enabled: true, ratioLimit: 2, uploadLimitMbps: 0 };

const sampleTorrentFiles: Record<string, TorrentFileRecord[]> = {
  "torrent-ubuntu": [
    { id: "ubuntu-iso", path: "ubuntu-24.04.2-desktop-amd64.iso", sizeBytes: 6250000000 },
    { id: "ubuntu-checksums", path: "SHA256SUMS", sizeBytes: 420 }
  ],
  "torrent-blender": [
    { id: "blender-readme", path: "Spring/README.md", sizeBytes: 18400 },
    { id: "blender-characters", path: "Spring/Assets/characters.blend", sizeBytes: 842000000 },
    { id: "blender-forest", path: "Spring/Assets/forest-scene.blend", sizeBytes: 1160000000 },
    { id: "blender-textures", path: "Spring/Textures/wood-materials-4k.zip", sizeBytes: 174000000 }
  ],
  "torrent-archive": [
    { id: "sfx-readme", path: "Sound Effects/README.txt", sizeBytes: 6200 },
    { id: "sfx-ambience", path: "Sound Effects/Ambience/forest-atmosphere.wav", sizeBytes: 184000000 },
    { id: "sfx-foley", path: "Sound Effects/Foley/footsteps-pack.zip", sizeBytes: 392000000 },
    { id: "sfx-impacts", path: "Sound Effects/Impacts/impact-collection.wav", sizeBytes: 271000000 }
  ],
  "torrent-docs": [
    { id: "data-readme", path: "Open Data/README.md", sizeBytes: 9800 },
    { id: "data-csv", path: "Open Data/sample-dataset.csv", sizeBytes: 482000000 },
    { id: "data-json", path: "Open Data/metadata.json", sizeBytes: 1680000 }
  ]
};

const samplePeerRows = [
  { id: "PEER-A12", client: "qBittorrent · sample", progress: 100, down: 0.84, up: 0.12, connection: "Encrypted" },
  { id: "PEER-B07", client: "Transmission · sample", progress: 78, down: 1.26, up: 0.08, connection: "Encrypted" },
  { id: "PEER-C31", client: "libtorrent · sample", progress: 46, down: 0.42, up: 0.03, connection: "Standard" },
  { id: "PEER-D04", client: "Deluge · sample", progress: 21, down: 0.18, up: 0.01, connection: "Standard" }
];

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return bytes + " B";
  const units = ["KB", "MB", "GB", "TB"];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return value.toFixed(value >= 100 ? 0 : 1) + " " + units[unit];
}

export type TorrentRecord = {
  id: string;
  name: string;
  infoHash: string;
  size: string;
  downloaded: string;
  uploaded: string;
  progress: number;
  status: TorrentStatus;
  downloadSpeed: number;
  uploadSpeed: number;
  seeds: number;
  peers: number;
  ratio: number;
  eta: string;
  availability: string;
  trackers: number;
  category: TorrentCategory;
  source: string;
  addedAt: string;
};

type TorrentManagerProps = {
  onToast: (message: string) => void;
};

type ParsedTorrentSource = {
  name: string;
  infoHash: string;
  source: string;
  trackers: number;
};

const seedTorrents: TorrentRecord[] = [
  {
    id: "torrent-ubuntu",
    name: "Ubuntu 24.04.2 LTS Desktop amd64",
    infoHash: "4f7c2d1a9e8b6c5d3f0a1b2c3d4e5f60718293a4",
    size: "5.82 GB",
    downloaded: "3.91 GB",
    uploaded: "1.24 GB",
    progress: 67,
    status: "downloading",
    downloadSpeed: 8.42,
    uploadSpeed: 1.16,
    seeds: 324,
    peers: 87,
    ratio: 0.32,
    eta: "4 min",
    availability: "2.84",
    trackers: 5,
    category: "Linux",
    source: "Magnet link",
    addedAt: "Today · 09:42"
  },
  {
    id: "torrent-blender",
    name: "Blender Open Movie Assets — Spring",
    infoHash: "a9d81c72e4b6f03a5d7c91e2f4a6b8c012345678",
    size: "2.16 GB",
    downloaded: "2.16 GB",
    uploaded: "4.88 GB",
    progress: 100,
    status: "seeding",
    downloadSpeed: 0,
    uploadSpeed: 3.28,
    seeds: 91,
    peers: 143,
    ratio: 2.26,
    eta: "Seeding",
    availability: "1.92",
    trackers: 4,
    category: "Open source",
    source: "Magnet link",
    addedAt: "Today · 08:16"
  },
  {
    id: "torrent-archive",
    name: "Creative Commons Sound Effects Pack",
    infoHash: "c1e5a9b3d7f20468123456789abcdef012345678",
    size: "846 MB",
    downloaded: "312 MB",
    uploaded: "86 MB",
    progress: 37,
    status: "paused",
    downloadSpeed: 0,
    uploadSpeed: 0,
    seeds: 46,
    peers: 21,
    ratio: 0.28,
    eta: "Paused",
    availability: "1.08",
    trackers: 3,
    category: "Media",
    source: "Torrent file",
    addedAt: "Yesterday · 21:08"
  },
  {
    id: "torrent-docs",
    name: "Open Data Sample Collection",
    infoHash: "e7a3c9d15b2f4068a1c3e5d7092b4f6a8c0e1d3f",
    size: "1.24 GB",
    downloaded: "1.24 GB",
    uploaded: "532 MB",
    progress: 100,
    status: "completed",
    downloadSpeed: 0,
    uploadSpeed: 0,
    seeds: 0,
    peers: 0,
    ratio: 0.42,
    eta: "Complete",
    availability: "—",
    trackers: 2,
    category: "Open source",
    source: "Magnet link",
    addedAt: "Yesterday · 14:32"
  }
];

const filters: { value: TorrentFilter; label: string }[] = [
  { value: "all", label: "All torrents" },
  { value: "downloading", label: "Downloading" },
  { value: "queued", label: "Queued" },
  { value: "seeding", label: "Seeding" },
  { value: "paused", label: "Paused" },
  { value: "completed", label: "Completed" },
  { value: "error", label: "Error" }
];

function parseTorrentSource(value: string): ParsedTorrentSource | string {
  const clean = value.trim();
  if (!clean) return "Paste a magnet URI or a direct .torrent URL.";

  if (clean.toLowerCase().startsWith("magnet:")) {
    const queryStart = clean.indexOf("?");
    if (queryStart < 0) return "This magnet link is missing its parameters.";
    const params = new URLSearchParams(clean.slice(queryStart + 1));
    const exactTopic = params.get("xt") ?? "";
    const match = exactTopic.match(/^urn:btih:([a-f0-9]{40}|[a-z2-7]{32})$/i);
    if (!match) return "The magnet link needs a valid BitTorrent info hash.";
    let name = params.get("dn") ?? "";
    try { name = decodeURIComponent(name.replace(/\+/g, " ")); } catch { /* Keep the decoded value supplied by URLSearchParams. */ }
    return {
      name: name.trim().slice(0, 140) || "Magnet download",
      infoHash: match[1].toUpperCase(),
      source: "Magnet link",
      trackers: params.getAll("tr").length
    };
  }

  try {
    const parsed = new URL(clean);
    if ((parsed.protocol !== "https:" && parsed.protocol !== "http:") || !parsed.hostname || parsed.username || parsed.password) {
      return "Use a public HTTP or HTTPS .torrent URL.";
    }
    if (!parsed.pathname.toLowerCase().endsWith(".torrent")) {
      return "The link must point directly to a .torrent file.";
    }
    const segment = parsed.pathname.split("/").filter(Boolean).pop() ?? "";
    let name = segment;
    try { name = decodeURIComponent(segment); } catch { /* Keep the original path segment. */ }
    return {
      name: name.replace(/\.torrent$/i, "").replace(/[\s_]+/g, " ").slice(0, 140) || "Torrent download",
      infoHash: "Pending metadata",
      source: parsed.hostname,
      trackers: 0
    };
  } catch {
    return "That source URL is not valid.";
  }
}

function formatSpeed(value: number): string {
  return value >= 1024 ? (value / 1024).toFixed(2) + " GB/s" : value.toFixed(2) + " MB/s";
}

function StatusPill({ status }: { status: TorrentStatus }) {
  const labels: Record<TorrentStatus, string> = {
    downloading: "Downloading",
    seeding: "Seeding",
    paused: "Paused",
    completed: "Completed",
    queued: "Queued",
    error: "Error"
  };
  return <span className={"torrent-status-pill " + status}><i />{labels[status]}</span>;
}

export function TorrentManager({ onToast }: TorrentManagerProps) {
  const [torrents, setTorrents] = useState<TorrentRecord[]>(() => {
    try {
      const saved = typeof window !== "undefined" ? window.localStorage.getItem(TORRENT_STORAGE_KEY) : null;
      const parsed: unknown = saved ? JSON.parse(saved) : null;
      if (Array.isArray(parsed)) return parsed as TorrentRecord[];
    } catch { /* Fall back to the sample library when stored preview data is unavailable. */ }
    return seedTorrents;
  });
  const [seedingPolicies, setSeedingPolicies] = useState<Record<string, TorrentSeedingPolicy>>(() => {
    try {
      const saved = typeof window !== "undefined" ? window.localStorage.getItem(TORRENT_SEEDING_POLICY_KEY) : null;
      const parsed: unknown = saved ? JSON.parse(saved) : null;
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) return parsed as Record<string, TorrentSeedingPolicy>;
    } catch { /* Use the default preview seeding policy. */ }
    return {};
  });
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>("overview");
  const [filePriorities, setFilePriorities] = useState<Record<string, TorrentFilePriority>>({});
  const [filter, setFilter] = useState<TorrentFilter>("all");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<"recent" | "name" | "size" | "ratio">("recent");
  const [selectedId, setSelectedId] = useState("torrent-ubuntu");
  const [showAdd, setShowAdd] = useState(false);
  const [sourceInput, setSourceInput] = useState("");
  const [sourceError, setSourceError] = useState("");
  const [category, setCategory] = useState<TorrentCategory>("Other");

  const selectedTorrent = torrents.find(torrent => torrent.id === selectedId) ?? null;
  const counts = {
    all: torrents.length,
    downloading: torrents.filter(torrent => torrent.status === "downloading").length,
    queued: torrents.filter(torrent => torrent.status === "queued").length,
    seeding: torrents.filter(torrent => torrent.status === "seeding").length,
    paused: torrents.filter(torrent => torrent.status === "paused").length,
    completed: torrents.filter(torrent => torrent.status === "completed").length,
    error: torrents.filter(torrent => torrent.status === "error").length
  };
  const activeDown = torrents.reduce((total, torrent) => total + torrent.downloadSpeed, 0);
  const activeUp = torrents.reduce((total, torrent) => total + torrent.uploadSpeed, 0);

  const visibleTorrents = useMemo(() => {
    let items = torrents.filter(torrent => {
      const query = search.trim().toLocaleLowerCase();
      return !query || [torrent.name, torrent.infoHash, torrent.category].some(value => value.toLocaleLowerCase().includes(query));
    });
    if (filter !== "all") items = items.filter(torrent => torrent.status === filter);
    if (sort === "name") items = [...items].sort((a, b) => a.name.localeCompare(b.name));
    if (sort === "size") items = [...items].sort((a, b) => {
      const value = (input: string) => {
        const match = input.match(/^([\d.]+)\s*(B|KB|MB|GB|TB)$/i);
        return match ? Number(match[1]) * Math.pow(1024, ["B", "KB", "MB", "GB", "TB"].indexOf(match[2].toUpperCase())) : -1;
      };
      return value(b.size) - value(a.size);
    });
    if (sort === "ratio") items = [...items].sort((a, b) => b.ratio - a.ratio);
    return items;
  }, [torrents, search, filter, sort]);

  const selectedFiles = selectedTorrent ? sampleTorrentFiles[selectedTorrent.id] ?? [] : [];
  const selectedFileTotalBytes = selectedFiles.reduce((total, file) => total + file.sizeBytes, 0);
  const selectedFileBytes = selectedFiles.reduce((total, file) => total + (filePriorities[file.id] === "skip" ? 0 : file.sizeBytes), 0);
  const selectedFileCount = selectedFiles.filter(file => filePriorities[file.id] !== "skip").length;
  const selectedPolicy = selectedTorrent
    ? { ...DEFAULT_SEEDING_POLICY, ...(seedingPolicies[selectedTorrent.id] ?? {}) }
    : DEFAULT_SEEDING_POLICY;
  const selectedTrackers = selectedTorrent ? Array.from({ length: selectedTorrent.trackers }, (_, index) => index + 1) : [];
  const selectedPeers = selectedTorrent && selectedTorrent.peers > 0 ? samplePeerRows.slice(0, Math.min(4, selectedTorrent.peers)) : [];

  useEffect(() => {
    try { window.localStorage.setItem(TORRENT_STORAGE_KEY, JSON.stringify(torrents)); }
    catch { /* Storage can be unavailable or full; keep the current in-memory preview usable. */ }
  }, [torrents]);

  useEffect(() => {
    try { window.localStorage.setItem(TORRENT_SEEDING_POLICY_KEY, JSON.stringify(seedingPolicies)); }
    catch { /* Seeding preferences remain available for this session. */ }
  }, [seedingPolicies]);

  const updateSelectedPolicy = (patch: Partial<TorrentSeedingPolicy>) => {
    if (!selectedTorrent) return;
    setSeedingPolicies(current => ({
      ...current,
      [selectedTorrent.id]: { ...DEFAULT_SEEDING_POLICY, ...(current[selectedTorrent.id] ?? {}), ...patch }
    }));
  };

  const toggleTorrent = (id: string) => {
    const torrent = torrents.find(item => item.id === id);
    if (!torrent || torrent.status === "completed" || torrent.status === "error") return;
    const next: TorrentStatus = torrent.status === "paused"
      ? (torrent.progress >= 100 ? "seeding" : "downloading")
      : "paused";
    setTorrents(current => current.map(item => item.id === id ? { ...item, status: next, downloadSpeed: next === "paused" ? 0 : 1.2, uploadSpeed: next === "paused" ? 0 : item.uploadSpeed } : item));
    onToast(next === "paused" ? "Torrent paused in preview" : "Torrent resumed in preview");
  };

  const removeTorrent = (id: string) => {
    setTorrents(current => current.filter(item => item.id !== id));
    setSelectedId(current => current === id ? "" : current);
    onToast("Torrent removed from preview list");
  };

  const verifyTorrent = (torrent: TorrentRecord) => {
    onToast("Preview check complete · no pieces or files were read");
    setTorrents(current => current.map(item => item.id === torrent.id ? { ...item } : item));
  };

  const addTorrent = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsed = parseTorrentSource(sourceInput);
    if (typeof parsed === "string") {
      setSourceError(parsed);
      return;
    }
    const record: TorrentRecord = {
      id: createId("torrent"),
      name: parsed.name,
      infoHash: parsed.infoHash,
      size: "Metadata pending",
      downloaded: "0 B",
      uploaded: "0 B",
      progress: 0,
      status: "queued",
      downloadSpeed: 0,
      uploadSpeed: 0,
      seeds: 0,
      peers: 0,
      ratio: 0,
      eta: "Waiting for engine",
      availability: "—",
      trackers: parsed.trackers,
      category,
      source: parsed.source,
      addedAt: "Just now"
    };
    setTorrents(current => [record, ...current]);
    setSelectedId(record.id);
    setFilter("all");
    setSearch("");
    setSort("recent");
    setShowAdd(false);
    setSourceInput("");
    setSourceError("");
    onToast("Torrent added to local preview library");
  };

  const clearCompleted = () => {
    const finished = torrents.filter(torrent => torrent.status === "completed").length;
    if (!finished) {
      onToast("No completed torrents to clear");
      return;
    }
    setTorrents(current => current.filter(torrent => torrent.status !== "completed"));
    setSelectedId(current => torrents.some(torrent => torrent.id === current && torrent.status === "completed") ? "" : current);
    onToast(finished + " completed torrents removed from preview");
  };

  return (
    <section className="torrent-workspace" aria-label="Torrent manager">
      <div className="torrent-hero">
        <div className="torrent-hero-copy">
          <span className="phase6-kicker"><Magnet size={13} /> PEER-TO-PEER TRANSFERS</span>
          <h2>Your swarm, at a glance.</h2>
          <p>Organize torrent jobs, inspect peer availability and keep an eye on transfer health.</p>
          <div className="torrent-hero-actions">
            <Button variant="primary" leadingIcon={<Plus size={16} />} onClick={() => { setShowAdd(true); setSourceError(""); }}>Add torrent</Button>
            <Button variant="secondary" leadingIcon={<RefreshCw size={15} />} onClick={() => onToast("Preview stats refreshed · no tracker requests sent")}>Refresh preview</Button>
          </div>
        </div>
        <div className="torrent-hero-art" aria-hidden="true">
          <div className="torrent-orbit orbit-one" /><div className="torrent-orbit orbit-two" />
          <div className="torrent-orbit-node node-one" /><div className="torrent-orbit-node node-two" /><div className="torrent-orbit-node node-three" />
          <div className="torrent-hero-core"><Activity size={28} /></div>
        </div>
      </div>

      <div className="torrent-metrics">
        <article className="torrent-metric-card"><span><ArrowDownToLine size={15} /> Download speed</span><b>{formatSpeed(activeDown)}</b><small>Sample swarm throughput</small></article>
        <article className="torrent-metric-card"><span><ArrowUpFromLine size={15} /> Upload speed</span><b>{formatSpeed(activeUp)}</b><small>Sample outgoing traffic</small></article>
        <article className="torrent-metric-card"><span><Users size={15} /> Connected peers</span><b>{torrents.reduce((total, torrent) => total + torrent.peers, 0).toLocaleString()}</b><small>Preview peer count</small></article>
        <article className="torrent-metric-card"><span><FileArchive size={15} /> Torrent jobs</span><b>{torrents.length.toString().padStart(2, "0")}</b><small>{counts.seeding} seeding · {counts.paused} paused</small></article>
      </div>

      <div className="torrent-library-panel">
        <div className="torrent-library-heading">
          <div><span className="phase6-kicker">TRANSFER LIBRARY</span><h3>Your torrents</h3><p>Search, filter and manage peer-to-peer jobs.</p></div>
          <div className="torrent-library-actions">
            <Button size="sm" variant="secondary" leadingIcon={<Trash2 size={14} />} onClick={clearCompleted}>Clear completed</Button>
            <Button size="sm" variant="primary" leadingIcon={<Plus size={14} />} onClick={() => { setShowAdd(true); setSourceError(""); }}>Add torrent</Button>
          </div>
        </div>

        <div className="torrent-toolbar">
          <div className="torrent-filter-tabs" role="group" aria-label="Filter torrents">
            {filters.map(item => <button type="button" key={item.value} className={filter === item.value ? "active" : ""} aria-pressed={filter === item.value} onClick={() => setFilter(item.value)}>{item.label}<span>{counts[item.value]}</span></button>)}
          </div>
          <div className="torrent-search-sort">
            <label className="torrent-search-box"><Search size={14} /><input aria-label="Search torrents" value={search} onChange={event => setSearch(event.target.value)} placeholder="Search torrents…" /><IconButton size="sm" aria-label="Clear search" disabled={!search} onClick={() => setSearch("")}><X size={13} /></IconButton></label>
            <label className="torrent-sort-control"><Filter size={13} /><select aria-label="Sort torrents" value={sort} onChange={event => setSort(event.target.value as typeof sort)}><option value="recent">Recently added</option><option value="name">Name A–Z</option><option value="size">Largest first</option><option value="ratio">Best ratio</option></select></label>
          </div>
        </div>

        <div className="torrent-table">
          <div className="torrent-table-head"><span>TORRENT NAME</span><span>PROGRESS</span><span>DOWN / UP</span><span>PEERS</span><span>STATUS</span><span /></div>
          {visibleTorrents.map(torrent => (
            <article key={torrent.id} className={"torrent-row " + (selectedId === torrent.id ? "selected" : "")} onClick={() => setSelectedId(torrent.id)}>
              <div className="torrent-name-cell">
                <span className={"torrent-file-icon " + (torrent.status === "seeding" ? "seeding" : "")}><Magnet size={17} /></span>
                <span className="torrent-name-copy"><b title={torrent.name}>{torrent.name}</b><small>{torrent.size} <i /> {torrent.category} <i /> {torrent.trackers} trackers</small></span>
              </div>
              <div className="torrent-progress-cell"><div className="torrent-progress-meta"><b>{torrent.progress}%</b><span>{torrent.downloaded}</span></div><div className="torrent-progress-track"><span className={torrent.status === "seeding" || torrent.status === "completed" ? "complete" : ""} style={{ width: torrent.progress + "%" }} /></div></div>
              <div className="torrent-speed-cell"><b><ArrowDownToLine size={12} />{formatSpeed(torrent.downloadSpeed)}</b><small><ArrowUpFromLine size={12} />{formatSpeed(torrent.uploadSpeed)}</small></div>
              <div className="torrent-peer-cell"><b>{torrent.seeds.toLocaleString()} <small>S</small></b><span>{torrent.peers.toLocaleString()} <small>P</small></span></div>
              <div><StatusPill status={torrent.status} /></div>
              <div className="torrent-row-actions" onClick={event => event.stopPropagation()}>
                {torrent.status === "paused" ? <IconButton size="sm" aria-label={"Resume " + torrent.name} title="Resume preview" onClick={() => toggleTorrent(torrent.id)}><Play size={14} /></IconButton> : <IconButton size="sm" aria-label={"Pause " + torrent.name} title="Pause preview" disabled={torrent.status === "completed" || torrent.status === "error"} onClick={() => toggleTorrent(torrent.id)}><Pause size={14} /></IconButton>}
                <IconButton size="sm" aria-label={"Remove " + torrent.name} title="Remove from list" onClick={() => removeTorrent(torrent.id)}><Trash2 size={14} /></IconButton>
              </div>
            </article>
          ))}
          {visibleTorrents.length === 0 && <div className="torrent-empty"><Magnet size={24} /><b>No torrents found</b><span>{search ? "Try another search term or clear the filters." : "Add a magnet link or a direct .torrent URL to begin."}</span><Button size="sm" variant="secondary" onClick={() => { setFilter("all"); setSearch(""); }}>Reset filters</Button></div>}
        </div>
        <div className="torrent-library-footer"><span><i /> SAMPLE SWARM DATA · PREVIEW MODE</span><span>{visibleTorrents.length} of {torrents.length} torrents</span></div>
      </div>

      {selectedTorrent && (
        <aside className="torrent-inspector torrent-f4-inspector">
          <div className="torrent-inspector-heading">
            <div>
              <span className="phase6-kicker">TORRENT INSPECTOR · PREVIEW</span>
              <h3>{selectedTorrent.name}</h3>
            </div>
            <IconButton size="sm" aria-label="Close torrent inspector" onClick={() => setSelectedId("")}><X size={15} /></IconButton>
          </div>

          <div className="torrent-f4-tabs" role="tablist" aria-label="Torrent details">
            {([
              { id: "overview", label: "Overview" },
              { id: "files", label: "Files" },
              { id: "peers", label: "Peers" },
              { id: "trackers", label: "Trackers" }
            ] as { id: InspectorTab; label: string }[]).map(tab => (
              <button
                type="button"
                role="tab"
                key={tab.id}
                aria-selected={inspectorTab === tab.id}
                className={inspectorTab === tab.id ? "active" : ""}
                onClick={() => setInspectorTab(tab.id)}
              >
                {tab.label}
                {tab.id === "files" && <span>{selectedFiles.length || "—"}</span>}
                {tab.id === "peers" && <span>{selectedTorrent.peers}</span>}
                {tab.id === "trackers" && <span>{selectedTorrent.trackers}</span>}
              </button>
            ))}
          </div>

          {inspectorTab === "overview" && (
            <div className="torrent-f4-tab-panel" role="tabpanel">
              <div className="torrent-inspector-grid">
                <div><span>Info hash</span><b className="torrent-f4-hash">{selectedTorrent.infoHash}</b></div>
                <div><span>Availability</span><b>{selectedTorrent.availability}</b></div>
                <div><span>Seeds / Peers</span><b>{selectedTorrent.seeds} / {selectedTorrent.peers}</b></div>
                <div><span>Share ratio</span><b>{selectedTorrent.ratio.toFixed(2)}</b></div>
                <div><span>Uploaded</span><b>{selectedTorrent.uploaded}</b></div>
                <div><span>Added</span><b>{selectedTorrent.addedAt}</b></div>
              </div>

              <section className="torrent-f4-policy">
                <div className="torrent-f4-section-heading">
                  <div><b>Seeding policy</b><span>Local preview preferences for this torrent</span></div>
                  <label className="torrent-f4-toggle">
                    <input
                      type="checkbox"
                      checked={selectedPolicy.enabled}
                      onChange={event => updateSelectedPolicy({ enabled: event.target.checked })}
                    />
                    <span>{selectedPolicy.enabled ? "Enabled" : "Paused"}</span>
                  </label>
                </div>
                <div className="torrent-f4-policy-fields">
                  <label>
                    <span>Target ratio</span>
                    <div className="torrent-f4-number-wrap">
                      <input
                        type="number"
                        min="0"
                        max="20"
                        step="0.1"
                        value={selectedPolicy.ratioLimit}
                        onChange={event => updateSelectedPolicy({ ratioLimit: Math.min(20, Math.max(0, Number(event.target.value) || 0)) })}
                      />
                      <small>×</small>
                    </div>
                  </label>
                  <label>
                    <span>Upload cap</span>
                    <div className="torrent-f4-number-wrap">
                      <input
                        type="number"
                        min="0"
                        max="100000"
                        step="0.5"
                        value={selectedPolicy.uploadLimitMbps}
                        onChange={event => updateSelectedPolicy({ uploadLimitMbps: Math.min(100000, Math.max(0, Number(event.target.value) || 0)) })}
                      />
                      <small>MB/s</small>
                    </div>
                  </label>
                </div>
                <p>0 MB/s means unlimited. These limits are saved in this browser only; they do not control network traffic yet.</p>
              </section>

              <div className="torrent-inspector-bottom">
                <span><ShieldCheck size={14} /> {selectedTorrent.trackers} tracker entries · not contacted</span>
                <div>
                  <Button size="sm" variant="secondary" leadingIcon={<RefreshCw size={13} />} onClick={() => verifyTorrent(selectedTorrent)}>Recheck preview</Button>
                </div>
              </div>
            </div>
          )}

          {inspectorTab === "files" && (
            <div className="torrent-f4-tab-panel" role="tabpanel">
              {selectedFiles.length > 0 ? (
                <>
                  <div className="torrent-f4-file-summary">
                    <div><b>{selectedFileCount} of {selectedFiles.length}</b><span>files selected</span></div>
                    <div><b>{formatFileSize(selectedFileBytes)}</b><span>selected size · {formatFileSize(selectedFileTotalBytes)} total</span></div>
                  </div>
                  <div className="torrent-f4-file-actions">
                    <button type="button" onClick={() => setFilePriorities(current => ({ ...current, ...Object.fromEntries(selectedFiles.map(file => [file.id, "normal" as TorrentFilePriority])) }))}>Select all</button>
                    <button type="button" onClick={() => setFilePriorities(current => ({ ...current, ...Object.fromEntries(selectedFiles.map(file => [file.id, "skip" as TorrentFilePriority])) }))}>Select none</button>
                  </div>
                  <div className="torrent-f4-file-list">
                    {selectedFiles.map(file => {
                      const priority = filePriorities[file.id] ?? "normal";
                      const parts = file.path.split("/");
                      const fileName = parts.pop() ?? file.path;
                      const folder = parts.join("/");
                      return (
                        <div className={"torrent-f4-file-row " + (priority === "skip" ? "is-skipped" : "")} key={file.id}>
                          <label className="torrent-f4-file-check">
                            <input
                              type="checkbox"
                              checked={priority !== "skip"}
                              onChange={event => setFilePriorities(current => ({ ...current, [file.id]: event.target.checked ? "normal" : "skip" }))}
                              aria-label={"Include " + file.path}
                            />
                            <span className="torrent-f4-file-glyph"><FileArchive size={16} /></span>
                            <span className="torrent-f4-file-name"><b>{fileName}</b><small>{folder || "Root"}</small></span>
                          </label>
                          <span className="torrent-f4-file-size">{formatFileSize(file.sizeBytes)}</span>
                          <select
                            aria-label={"Priority for " + file.path}
                            value={priority}
                            onChange={event => setFilePriorities(current => ({ ...current, [file.id]: event.target.value as TorrentFilePriority }))}
                          >
                            <option value="high">High</option>
                            <option value="normal">Normal</option>
                            <option value="skip">Skip</option>
                          </select>
                        </div>
                      );
                    })}
                  </div>
                  <div className="torrent-f4-preview-note"><Info size={13} />Sample file manifest only. Selecting files and priorities updates this preview; no torrent metadata or files have been fetched.</div>
                </>
              ) : (
                <div className="torrent-f4-empty">
                  <FileArchive size={22} />
                  <b>File list not available yet</b>
                  <span>The torrent metadata has not been retrieved. A native engine must resolve metadata before selective file choices can be shown.</span>
                </div>
              )}
            </div>
          )}

          {inspectorTab === "peers" && (
            <div className="torrent-f4-tab-panel" role="tabpanel">
              {selectedPeers.length > 0 ? (
                <>
                  <div className="torrent-f4-list-heading"><b>Peer snapshot</b><span>Representative sample · {selectedTorrent.peers.toLocaleString()} preview peers</span></div>
                  <div className="torrent-f4-peer-list">
                    <div className="torrent-f4-peer-head"><span>PEER / CLIENT</span><span>PROGRESS</span><span>DOWN / UP</span><span>LINK</span></div>
                    {selectedPeers.map(peer => (
                      <div className="torrent-f4-peer-row" key={peer.id}>
                        <div><b>{peer.id}</b><small>{peer.client}</small></div>
                        <span>{peer.progress}%</span>
                        <span><b>{formatSpeed(peer.down)}</b><small>{formatSpeed(peer.up)} up</small></span>
                        <span className="torrent-f4-peer-link">{peer.connection}</span>
                      </div>
                    ))}
                  </div>
                  <div className="torrent-f4-preview-note"><Info size={13} />Peer IDs, clients and rates are illustrative UI fixtures, not connected users or live network telemetry.</div>
                </>
              ) : (
                <div className="torrent-f4-empty">
                  <Users size={22} />
                  <b>No peer snapshot available</b>
                  <span>Peer information appears after a real engine connects to the swarm. This preview record has no sample peer rows.</span>
                </div>
              )}
            </div>
          )}

          {inspectorTab === "trackers" && (
            <div className="torrent-f4-tab-panel" role="tabpanel">
              <div className="torrent-f4-list-heading"><b>Announce entries</b><span>{selectedTrackers.length} parsed entries · no requests sent</span></div>
              {selectedTrackers.length > 0 ? (
                <div className="torrent-f4-tracker-list">
                  {selectedTrackers.map(index => (
                    <div className="torrent-f4-tracker-row" key={index}>
                      <span className="torrent-f4-tracker-icon"><Activity size={15} /></span>
                      <span><b>Tracker entry {String(index).padStart(2, "0")}</b><small>Announce URL not retained in preview</small></span>
                      <em>Not contacted</em>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="torrent-f4-empty">
                  <Activity size={22} />
                  <b>No tracker entries available</b>
                  <span>This preview record contains no parsed announce entries. Tracker discovery and scrape requests are not connected.</span>
                </div>
              )}
              <div className="torrent-f4-preview-note"><Info size={13} />Tracker status, seed counts and announce events will be supplied by the native BitTorrent engine.</div>
            </div>
          )}
        </aside>
      )}

      {showAdd && (
        <div className="torrent-modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setShowAdd(false); }}>
          <section className="torrent-add-modal" role="dialog" aria-modal="true" aria-labelledby="torrent-add-title">
            <div className="torrent-add-modal-top"><span className="torrent-add-modal-icon"><Magnet size={19} /></span><IconButton aria-label="Close add torrent dialog" onClick={() => setShowAdd(false)}><X size={17} /></IconButton></div>
            <span className="phase6-kicker">NEW PEER-TO-PEER JOB</span>
            <h3 id="torrent-add-title">Add a torrent</h3>
            <p>Paste a magnet URI or a direct .torrent link to add it to the local preview library.</p>
            <form onSubmit={addTorrent}>
              <label htmlFor="torrent-source-input">MAGNET URI / TORRENT URL</label>
              <textarea id="torrent-source-input" rows={4} value={sourceInput} onChange={event => { setSourceInput(event.target.value); setSourceError(""); }} placeholder="magnet:?xt=urn:btih:…&dn=Example+file" autoFocus spellCheck={false} aria-invalid={Boolean(sourceError)} />
              <div className="torrent-category-select"><label htmlFor="torrent-category">CATEGORY</label><select id="torrent-category" value={category} onChange={event => setCategory(event.target.value as TorrentCategory)}><option>Other</option><option>Linux</option><option>Open source</option><option>Media</option></select></div>
              {sourceError && <p className="torrent-validation-error" role="alert"><CircleAlert size={13} />{sourceError}</p>}
              <div className="torrent-modal-note"><ShieldCheck size={14} />URL syntax is checked locally. Tracker discovery and metadata retrieval are not connected.</div>
              <div className="torrent-modal-actions"><Button type="button" variant="secondary" onClick={() => setShowAdd(false)}>Cancel</Button><Button type="submit" variant="primary" leadingIcon={<Plus size={15} />}>Add to library</Button></div>
            </form>
          </section>
        </div>
      )}
      <div className="torrent-bottom-notice"><Info size={14} /><span><b>Torrent engine not connected.</b> Speeds, peer counts, availability and ratios are sample values. No trackers are contacted, no pieces are transferred, and no torrent payload is downloaded.</span></div>
    </section>
  );
}
