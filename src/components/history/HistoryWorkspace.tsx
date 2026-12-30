import { useMemo, useState } from "react";
import {
  Activity, ArchiveRestore, ArrowDownToLine, Clock3, File,
  FileArchive, FileAudio, FileImage, FileVideo, History, RotateCcw, Search,
  ShieldCheck, Trash2, X, Zap
} from "lucide-react";
import "./history.css";

export type HistoryDownloadStatus = "downloading" | "queued" | "paused" | "completed" | "failed";
export type HistoryFileKind = "video" | "archive" | "image" | "audio" | "file";
export type ActivityKind = "added" | "queued" | "paused" | "resumed" | "removed" | "restored";

export interface HistoryDownload {
  id: string;
  name: string;
  kind: HistoryFileKind;
  size: string;
  downloaded: string;
  progress: number;
  status: HistoryDownloadStatus;
  source: string;
  tint: string;
}

export interface RemovedHistoryDownload extends HistoryDownload {
  removedAt: number;
}

export interface ActivityRecord {
  id: string;
  kind: ActivityKind;
  title: string;
  detail: string;
  timestamp: number;
}

interface HistoryWorkspaceProps {
  downloads: HistoryDownload[];
  removedDownloads: RemovedHistoryDownload[];
  events: ActivityRecord[];
  onRemove: (id: string) => void;
  onRestore: (id: string) => void;
  onClearEvents: () => void;
  onClearRemoved: () => void;
}

type HistoryTab = "library" | "activity" | "removed";
type LibraryFilter = "all" | HistoryDownloadStatus;
type PeriodFilter = "all" | "24h" | "7d" | "30d";
type EventFilter = "all" | ActivityKind;

function relativeTime(timestamp: number): string {
  const seconds = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (seconds < 60) return "Just now";
  if (seconds < 3600) return Math.floor(seconds / 60) + " min ago";
  if (seconds < 86400) return Math.floor(seconds / 3600) + " hr ago";
  if (seconds < 604800) return Math.floor(seconds / 86400) + " days ago";
  return new Date(timestamp).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

function FileTypeIcon({ kind }: { kind: HistoryFileKind }) {
  const props = { size: 18, strokeWidth: 1.8 };
  if (kind === "video") return <FileVideo {...props}/>;
  if (kind === "archive") return <FileArchive {...props}/>;
  if (kind === "image") return <FileImage {...props}/>;
  if (kind === "audio") return <FileAudio {...props}/>;
  return <File {...props}/>;
}

function EventIcon({ kind }: { kind: ActivityKind }) {
  if (kind === "added") return <ArrowDownToLine size={16}/>;
  if (kind === "queued") return <Zap size={16}/>;
  if (kind === "paused") return <Clock3 size={16}/>;
  if (kind === "resumed") return <RotateCcw size={16}/>;
  if (kind === "removed") return <Trash2 size={16}/>;
  return <ArchiveRestore size={16}/>;
}

export function HistoryWorkspace({
  downloads,
  removedDownloads,
  events,
  onRemove,
  onRestore,
  onClearEvents,
  onClearRemoved
}: HistoryWorkspaceProps) {
  const [tab, setTab] = useState<HistoryTab>("library");
  const [query, setQuery] = useState("");
  const [libraryFilter, setLibraryFilter] = useState<LibraryFilter>("all");
  const [eventFilter, setEventFilter] = useState<EventFilter>("all");
  const [period, setPeriod] = useState<PeriodFilter>("all");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [confirmClearEvents, setConfirmClearEvents] = useState(false);
  const [confirmClearRemoved, setConfirmClearRemoved] = useState(false);

  const visibleDownloads = useMemo(() => {
    const search = query.trim().toLocaleLowerCase();
    return downloads.filter(item => {
      const matchesSearch = !search || (item.name + " " + item.source).toLocaleLowerCase().includes(search);
      return matchesSearch && (libraryFilter === "all" || item.status === libraryFilter);
    }).sort((a, b) => a.name.localeCompare(b.name));
  }, [downloads, query, libraryFilter]);

  const visibleRemoved = useMemo(() => {
    const search = query.trim().toLocaleLowerCase();
    return removedDownloads.filter(item => !search || (item.name + " " + item.source).toLocaleLowerCase().includes(search))
      .sort((a, b) => b.removedAt - a.removedAt);
  }, [removedDownloads, query]);

  const visibleEvents = useMemo(() => {
    const search = query.trim().toLocaleLowerCase();
    const now = Date.now();
    const periodMs: Record<PeriodFilter, number> = {
      all: Number.POSITIVE_INFINITY,
      "24h": 24 * 60 * 60 * 1000,
      "7d": 7 * 24 * 60 * 60 * 1000,
      "30d": 30 * 24 * 60 * 60 * 1000
    };
    return events.filter(event => {
      const matchesSearch = !search || (event.title + " " + event.detail).toLocaleLowerCase().includes(search);
      const matchesType = eventFilter === "all" || event.kind === eventFilter;
      const matchesPeriod = now - event.timestamp <= periodMs[period];
      return matchesSearch && matchesType && matchesPeriod;
    }).sort((a, b) => b.timestamp - a.timestamp);
  }, [events, query, eventFilter, period]);

  const activeCount = downloads.filter(item => item.status === "downloading").length;
  const queuedCount = downloads.filter(item => item.status === "queued").length;
  const pausedCount = downloads.filter(item => item.status === "paused").length;
  const completedCount = downloads.filter(item => item.status === "completed").length;
  const selectedVisible = visibleDownloads.filter(item => selectedIds.includes(item.id));
  const allSelected = visibleDownloads.length > 0 && selectedVisible.length === visibleDownloads.length;

  const toggleSelected = (id: string) => {
    setSelectedIds(current => current.includes(id) ? current.filter(value => value !== id) : [...current, id]);
  };
  const toggleAll = () => {
    const visibleIds = visibleDownloads.map(item => item.id);
    setSelectedIds(current => allSelected ? current.filter(id => !visibleIds.includes(id)) : [...new Set([...current, ...visibleIds])]);
  };
  const removeSelected = () => {
    selectedVisible.forEach(item => onRemove(item.id));
    setSelectedIds([]);
  };

  return <section className="history-workspace">
    <div className="history-hero">
      <div className="history-hero-copy">
        <span className="history-kicker"><History size={13}/> YOUR FILE JOURNEY</span>
        <h2>History &amp; Library</h2>
        <p>Keep track of workspace activity, manage your download list and restore recently removed items.</p>
        <div className="history-hero-meta"><span><ShieldCheck size={13}/> Local preview data</span><i/><span>{downloads.length} library items</span></div>
      </div>
      <div className="history-hero-art" aria-hidden="true"><div className="history-orbit orbit-a"/><div className="history-orbit orbit-b"/><div className="history-hero-core"><History size={29}/></div><i/><b/></div>
    </div>

    <div className="history-stats">
      <div className="history-stat"><span>Library items</span><strong>{downloads.length.toString().padStart(2, "0")}</strong><small>Current workspace list</small></div>
      <div className="history-stat"><span>Active + queued</span><strong>{(activeCount + queuedCount).toString().padStart(2, "0")}</strong><small>Preview entries not yet completed</small></div>
      <div className="history-stat"><span>Paused</span><strong>{pausedCount.toString().padStart(2, "0")}</strong><small>Waiting in the list</small></div>
      <div className="history-stat"><span>Recently removed</span><strong>{removedDownloads.length.toString().padStart(2, "0")}</strong><small>Restorable list entries</small></div>
    </div>

    <div className="history-panel">
      <div className="history-panel-top">
        <div className="history-tabs" role="tablist" aria-label="History workspace sections">
          <button type="button" role="tab" aria-selected={tab === "library"} className={tab === "library" ? "active" : ""} onClick={() => { setTab("library"); setSelectedIds([]); }}><File size={15}/>Library<span>{downloads.length}</span></button>
          <button type="button" role="tab" aria-selected={tab === "activity"} className={tab === "activity" ? "active" : ""} onClick={() => setTab("activity")}><Activity size={15}/>Activity<span>{events.length}</span></button>
          <button type="button" role="tab" aria-selected={tab === "removed"} className={tab === "removed" ? "active" : ""} onClick={() => setTab("removed")}><ArchiveRestore size={15}/>Recently removed<span>{removedDownloads.length}</span></button>
        </div>
        <label className="history-search"><Search size={15}/><input value={query} onChange={event => setQuery(event.target.value)} placeholder={tab === "activity" ? "Search activity…" : "Search files…"}/>{query && <button type="button" aria-label="Clear search" onClick={() => setQuery("")}><X size={13}/></button>}</label>
      </div>

      {tab === "library" && <>
        <div className="history-toolbar">
          <div className="history-filter-tabs" role="group" aria-label="Filter library by status">
            {([
              { value: "all", label: "All", count: downloads.length },
              { value: "downloading", label: "Active", count: activeCount },
              { value: "queued", label: "Queued", count: queuedCount },
              { value: "paused", label: "Paused", count: pausedCount },
              { value: "completed", label: "Completed", count: completedCount },
              { value: "failed", label: "Failed", count: downloads.filter(item => item.status === "failed").length }
            ] as const).map(filter => <button type="button" key={filter.value} className={libraryFilter === filter.value ? "active" : ""} onClick={() => { setLibraryFilter(filter.value); setSelectedIds([]); }}>{filter.label}<span>{filter.count}</span></button>)}
          </div>
          {selectedVisible.length > 0 && <div className="history-bulk-actions"><b>{selectedVisible.length} selected</b><button type="button" onClick={removeSelected}><Trash2 size={13}/>Move to removed</button><button type="button" className="history-icon-button" aria-label="Clear selection" onClick={() => setSelectedIds([])}><X size={14}/></button></div>}
        </div>
        <div className="history-list-heading"><label><input type="checkbox" checked={allSelected} onChange={toggleAll} aria-label="Select all visible library items"/>FILE</label><span>PROGRESS</span><span>STATUS</span><span>ACTIONS</span></div>
        <div className="history-file-list">
          {visibleDownloads.map(item => <div className="history-file-row" key={item.id}>
            <div className="history-file-main">
              <input type="checkbox" checked={selectedIds.includes(item.id)} onChange={() => toggleSelected(item.id)} aria-label={"Select " + item.name}/>
              <span className={"history-file-icon " + item.tint}><FileTypeIcon kind={item.kind}/></span>
              <span className="history-file-copy"><strong title={item.name}>{item.name}</strong><small>{item.size} <i/> {item.source}</small></span>
            </div>
            <div className="history-progress"><span><b>{item.progress}%</b><small>{item.downloaded}</small></span><i><b className={item.status === "completed" ? "complete" : ""} style={{ width: item.progress + "%" }}/></i></div>
            <span className={"history-status " + item.status}>{item.status}</span>
            <button type="button" className="history-icon-button danger" aria-label={"Move " + item.name + " to recently removed"} title="Move to recently removed" onClick={() => onRemove(item.id)}><Trash2 size={15}/></button>
          </div>)}
          {visibleDownloads.length === 0 && <div className="history-empty"><File size={24}/><strong>{query || libraryFilter !== "all" ? "No matching files" : "Your library is empty"}</strong><span>{query || libraryFilter !== "all" ? "Try a different search or status filter." : "New download preview entries will appear here."}</span></div>}
        </div>
        <div className="history-panel-foot"><span><i/> LOCAL LIBRARY PREVIEW · FILES ARE NOT DELETED</span><small>Moving an item only changes this app's preview list.</small></div>
      </>}

      {tab === "activity" && <>
        <div className="history-toolbar activity-toolbar">
          <div className="history-filter-tabs" role="group" aria-label="Filter activity by type">
            {([
              { value: "all", label: "All events" },
              { value: "added", label: "Added" },
              { value: "queued", label: "Queued" },
              { value: "paused", label: "Paused" },
              { value: "resumed", label: "Resumed" },
              { value: "removed", label: "Removed" },
              { value: "restored", label: "Restored" }
            ] as const).map(filter => <button type="button" key={filter.value} className={eventFilter === filter.value ? "active" : ""} onClick={() => setEventFilter(filter.value)}>{filter.label}</button>)}
          </div>
          <label className="history-period"><Clock3 size={13}/><select value={period} onChange={event => setPeriod(event.target.value as PeriodFilter)} aria-label="Filter activity date range"><option value="all">All time</option><option value="24h">Last 24 hours</option><option value="7d">Last 7 days</option><option value="30d">Last 30 days</option></select></label>
        </div>
        <div className="history-event-list">
          {visibleEvents.map(event => <div className="history-event-row" key={event.id}>
            <span className={"history-event-icon " + event.kind}><EventIcon kind={event.kind}/></span>
            <span className="history-event-copy"><strong>{event.title}</strong><small>{event.detail}</small></span>
            <time dateTime={new Date(event.timestamp).toISOString()} title={new Date(event.timestamp).toLocaleString()}>{relativeTime(event.timestamp)}</time>
          </div>)}
          {visibleEvents.length === 0 && <div className="history-empty"><Activity size={24}/><strong>{query || eventFilter !== "all" || period !== "all" ? "No matching activity" : "No activity yet"}</strong><span>Actions you take in this preview workspace will appear here.</span></div>}
        </div>
        <div className="history-panel-foot"><span><i/> LOCAL PREVIEW LOG · LATEST 250 EVENTS</span><button type="button" className="history-text-button" onClick={() => setConfirmClearEvents(true)} disabled={events.length === 0}>Clear activity history</button></div>
        {confirmClearEvents && <div className="history-confirm-row"><span>Clear all saved preview activity events?</span><button type="button" onClick={() => { onClearEvents(); setConfirmClearEvents(false); }}>Clear history</button><button type="button" className="cancel" onClick={() => setConfirmClearEvents(false)}>Cancel</button></div>}
      </>}

      {tab === "removed" && <>
        <div className="history-removed-intro"><span>Recently removed items stay here until you clear this preview list.</span><button type="button" className="history-text-button" onClick={() => setConfirmClearRemoved(true)} disabled={removedDownloads.length === 0}>Clear list</button></div>
        <div className="history-removed-list">
          {visibleRemoved.map(item => <div className="history-removed-row" key={item.id}>
            <span className={"history-file-icon " + item.tint}><FileTypeIcon kind={item.kind}/></span>
            <span className="history-file-copy"><strong title={item.name}>{item.name}</strong><small>{item.size} <i/> Removed {relativeTime(item.removedAt)}</small></span>
            <button type="button" className="history-restore-button" onClick={() => onRestore(item.id)}><RotateCcw size={14}/>Restore</button>
          </div>)}
          {visibleRemoved.length === 0 && <div className="history-empty"><ArchiveRestore size={24}/><strong>{query ? "No matching removed items" : "Nothing removed recently"}</strong><span>Items moved out of your library can be restored here.</span></div>}
        </div>
        <div className="history-panel-foot"><span><i/> RESTORE RETURNS ITEMS TO THE LOCAL PREVIEW LIBRARY</span><small>No files are moved on disk.</small></div>
        {confirmClearRemoved && <div className="history-confirm-row"><span>Clear the recently removed preview list?</span><button type="button" onClick={() => { onClearRemoved(); setConfirmClearRemoved(false); }}>Clear list</button><button type="button" className="cancel" onClick={() => setConfirmClearRemoved(false)}>Cancel</button></div>}
      </>}
    </div>
  </section>;
}
