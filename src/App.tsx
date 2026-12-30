import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity, ArrowDownToLine, ArrowRight, ArrowUpRight, ArrowUpDown, Bell, CalendarClock,
  CheckCircle2, ChevronDown, ChevronRight, CircleHelp, CloudDownload,
  FileArchive, FileAudio, FileImage, FileVideo, FolderOpen, Gauge, Globe2,
  HardDrive, History as HistoryIcon, Layers3, LayoutDashboard, ListFilter, Magnet, Moon, MoreHorizontal,
  Pause, Play, Plus, Search, Settings, ShieldCheck, Sun, Wifi, X, Zap, Sparkles,
  Trash2, RotateCcw, type LucideIcon
} from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button, IconButton, SectionHeading, StatusBadge } from "./components/ui";
import { DownloadDetails } from "./components/downloads/DownloadDetails";
import { DownloadLibrary } from "./components/downloads/DownloadLibrary";
import { AddDownloadDialog } from "./components/downloads/AddDownloadDialog";
import { VideoGrabber } from "./components/video/VideoGrabber";
import { QueueManager, type QueueRecord } from "./components/queues/QueueManager";
import { Scheduler } from "./components/scheduler/Scheduler";
import { APP_DEFAULT_PREFERENCES, SettingsWorkspace, type AppPreferences } from "./components/settings/SettingsWorkspace";
import { TorrentManager } from "./components/torrents/TorrentManager";
import { HistoryWorkspace, type ActivityRecord, type RemovedHistoryDownload } from "./components/history/HistoryWorkspace";
import { BackupWorkspace, type BackupPayload } from "./components/backup/BackupWorkspace";
import { readPersisted, writePersisted } from "./lib/persistence";
import { createId } from "./lib/ids";
import { normalizeHttpUrl } from "./lib/urls";
import { getGaugeNeedleTip, getGaugeTickAngle, getScaleForSpeed } from "./lib/speed-gauge";
import { isNativeRuntime, toMegabytes, useNativeDownloads, type LiveTransfer, type NativeDownload } from "./lib/native-downloads";

type PageKey = "overview" | "downloads" | "library" | "details" | "video" | "queues" | "scheduler" | "torrents" | "completed" | "history" | "backup" | "settings";
type DownloadStatus = "downloading" | "queued" | "paused" | "completed" | "failed";
type DownloadFilter = "all" | DownloadStatus;
type DownloadSort = "recent" | "name" | "size" | "progress";
type FileKind = "video" | "archive" | "image" | "audio" | "file";
type DownloadItem = { id: string; name: string; kind: FileKind; size: string; downloaded: string; progress: number; status: DownloadStatus; source: string; tint: string; url?: string; addedAt?: number; retryCount?: number; errorMessage?: string; destination?: string; live?: LiveTransfer };
type NavLink = { key: PageKey; label: string; icon: LucideIcon; tag?: string; count?: string };

const seed: DownloadItem[] = [
  { id:"1", name:"The Grand Budapest Hotel (2014).mkv", kind:"video", size:"2.84 GB", downloaded:"1.92 GB", progress:68, status:"downloading", source:"cdn.media-source.net", tint:"violet" },
  { id:"2", name:"Design_System_Assets_v4.zip", kind:"archive", size:"846 MB", downloaded:"312 MB", progress:37, status:"downloading", source:"assets.figma.com", tint:"orange" },
  { id:"3", name:"Product_Launch_Final_4K.mp4", kind:"video", size:"1.26 GB", downloaded:"756 MB", progress:60, status:"paused", source:"drive.google.com", tint:"blue" },
  { id:"4", name:"Lightroom_Presets_Collection.rar", kind:"archive", size:"428 MB", downloaded:"428 MB", progress:100, status:"completed", source:"downloads.example.com", tint:"green" },
  { id:"5", name:"Font_Collection_2026.zip", kind:"archive", size:"184 MB", downloaded:"0 B", progress:0, status:"failed", source:"assets.example.net", tint:"orange", retryCount:1, errorMessage:"The connection was interrupted before the file could be completed." }
];
const chartData = [
  {time:"10:40",speed:15},{time:"10:42",speed:22},{time:"10:44",speed:19},{time:"10:46",speed:31},
  {time:"10:48",speed:26},{time:"10:50",speed:35},{time:"10:52",speed:29},{time:"10:54",speed:42},
  {time:"10:56",speed:37},{time:"10:58",speed:48},{time:"11:00",speed:43},{time:"11:02",speed:54}
];
const meta: Record<PageKey,{title:string;subtitle:string}> = {
  overview:{title:"Your downloads",subtitle:"Everything moving, in one place."},
  downloads:{title:"All downloads",subtitle:"Manage every file in your download library."},
  library:{title:"Download library",subtitle:"Search, filter and inspect your complete download collection."},
  details:{title:"Download details",subtitle:"Inspect transfer health, connections and progress."},
  video:{title:"Video grabber",subtitle:"Find and capture media from the web."},
  queues:{title:"Queues",subtitle:"Organize downloads into focused batches."},
  scheduler:{title:"Scheduler",subtitle:"Let FUZE work around your schedule."},
  torrents:{title:"Torrents",subtitle:"Manage peer-to-peer transfers in one workspace."},
  completed:{title:"Completed",subtitle:"Your finished downloads, ready when you are."},
  history:{title:"History & Library",subtitle:"Review activity and manage recently removed preview items."},
  backup:{title:"Backup & Restore",subtitle:"Export your FUZE workspace or restore a validated backup."},
  settings:{title:"Settings",subtitle:"Fine-tune the app, transfer defaults and desktop preferences."}
};
const groups:{title:string;items:NavLink[]}[] = [
  {title:"WORKSPACE",items:[
    {key:"overview",label:"Overview",icon:LayoutDashboard},
    {key:"downloads",label:"Downloads",icon:ArrowDownToLine},
    {key:"video",label:"Video grabber",icon:Magnet,tag:"NEW"}
  ]},
  {title:"ORGANIZE",items:[
    {key:"queues",label:"Queues",icon:Layers3},
    {key:"scheduler",label:"Scheduler",icon:CalendarClock},
    {key:"torrents",label:"Torrents",icon:Globe2},
    {key:"library",label:"Library",icon:FileArchive},
    {key:"completed",label:"Completed",icon:CheckCircle2},
    {key:"history",label:"History",icon:HistoryIcon},
    {key:"backup",label:"Backup & Restore",icon:HardDrive}
  ]}
];

const initialQueues: QueueRecord[] = [
  {id:"priority",name:"Priority Queue",maxConnections:8,enabled:true,tint:"violet",priority:"urgent",maxBandwidthMbps:0},
  {id:"standard",name:"Standard Queue",maxConnections:4,enabled:true,tint:"cyan",priority:"normal",maxBandwidthMbps:0},
  {id:"media",name:"Media Queue",maxConnections:2,enabled:false,tint:"blue",priority:"low",maxBandwidthMbps:12}
];
function isRecord(value: unknown): value is Record<string, unknown> { return !!value && typeof value === "object" && !Array.isArray(value); }
function isDownloadItem(value: unknown): value is DownloadItem {
  if (!isRecord(value)) return false;
  return typeof value.id === "string" && typeof value.name === "string" &&
    ["video","archive","image","audio","file"].includes(String(value.kind)) &&
    typeof value.size === "string" && typeof value.downloaded === "string" &&
    typeof value.progress === "number" && Number.isFinite(value.progress) && value.progress >= 0 && value.progress <= 100 &&
    ["downloading","queued","paused","completed","failed"].includes(String(value.status)) &&
    typeof value.source === "string" && typeof value.tint === "string" &&
    (value.url === undefined || typeof value.url === "string") &&
    (value.addedAt === undefined || typeof value.addedAt === "number") &&
    (value.retryCount === undefined || typeof value.retryCount === "number") &&
    (value.errorMessage === undefined || typeof value.errorMessage === "string") &&
    (value.destination === undefined || typeof value.destination === "string");
}
function isDownloadList(value: unknown): value is DownloadItem[] { return Array.isArray(value) && value.every(isDownloadItem); }
function isActivityList(value: unknown): value is ActivityRecord[] {
  return Array.isArray(value) && value.every(item => isRecord(item) &&
    typeof item.id === "string" && ["added","queued","paused","resumed","removed","restored"].includes(String(item.kind)) &&
    typeof item.title === "string" && typeof item.detail === "string" &&
    typeof item.timestamp === "number" && Number.isFinite(item.timestamp));
}
function isRemovedDownloadList(value: unknown): value is RemovedHistoryDownload[] {
  return Array.isArray(value) && value.every(item => {
    if (!isDownloadItem(item)) return false;
    const removedAt = (item as unknown as Record<string, unknown>).removedAt;
    return typeof removedAt === "number" && Number.isFinite(removedAt);
  });
}
function isQueueList(value: unknown): value is QueueRecord[] {
  return Array.isArray(value) && value.every(item => isRecord(item) &&
    typeof item.id === "string" && typeof item.name === "string" &&
    typeof item.maxConnections === "number" && Number.isInteger(item.maxConnections) && item.maxConnections >= 1 && item.maxConnections <= 64 &&
    typeof item.enabled === "boolean" && ["violet","cyan","blue","orange"].includes(String(item.tint)) &&
    (item.priority === undefined || ["urgent","high","normal","low"].includes(String(item.priority))) &&
    (item.maxBandwidthMbps === undefined || (typeof item.maxBandwidthMbps === "number" && Number.isFinite(item.maxBandwidthMbps) && item.maxBandwidthMbps >= 0)));
}
function isPartialPreferences(value: unknown): value is Partial<AppPreferences> {
  if (!isRecord(value)) return false;
  const defaults = APP_DEFAULT_PREFERENCES as unknown as Record<string, unknown>;
  return Object.entries(value).every(([key, entry]) => {
    if (!Object.prototype.hasOwnProperty.call(defaults, key)) return false;
    if (key === "theme") return entry === "dark" || entry === "light";
    if (key === "accent") return entry === "violet" || entry === "cyan" || entry === "blue";
    if (key === "updateChannel") return entry === "stable" || entry === "preview";
    const fallback = defaults[key];
    if (typeof fallback !== typeof entry) return false;
    return typeof entry !== "number" || (Number.isFinite(entry) && entry >= 0);
  });
}

function sizeInBytes(size: string): number {
  const match = size.trim().match(/^([\d.]+)\s*(B|KB|MB|GB|TB)$/i);
  if (!match) return -1;
  const value = Number(match[1]);
  const unit = match[2].toUpperCase();
  const power = ["B", "KB", "MB", "GB", "TB"].indexOf(unit);
  return Number.isFinite(value) && power >= 0 ? value * Math.pow(1024, power) : -1;
}


function uniqueDownloadName(value: string, existing: DownloadItem[]): string {
  const dot = value.lastIndexOf("."); const stem = dot > 0 ? value.slice(0, dot) : value; const extension = dot > 0 ? value.slice(dot) : "";
  const names = new Set(existing.map(item => item.name.toLocaleLowerCase())); let index = 2; let candidate = stem + " (" + index + ")" + extension;
  while (names.has(candidate.toLocaleLowerCase())) { index += 1; candidate = stem + " (" + index + ")" + extension; }
  return candidate;
}
function kindForFilename(filename: string): FileKind {
  return /\.(zip|rar|7z|tar|gz)$/i.test(filename) ? "archive" : /\.(m4a|mp3|wav|flac|aac|ogg)$/i.test(filename) ? "audio" : /\.(mp4|mkv|mov|webm|avi)$/i.test(filename) ? "video" : /\.(png|jpg|jpeg|webp|gif|svg)$/i.test(filename) ? "image" : "file";
}

function formatSize(bytes: number): string {
  if (bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const power = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return (bytes / 1024 ** power).toFixed(power === 0 ? 0 : 2) + " " + units[power];
}

function fromEngine(record: NativeDownload): DownloadItem {
  let source = record.url;
  try { source = new URL(record.url).hostname; } catch { /* keep the raw URL */ }
  const total = record.totalBytes;
  return {
    id: record.id, name: record.fileName, kind: kindForFilename(record.fileName), tint: "violet", source, url: record.url,
    size: total === null ? "Unknown size" : formatSize(total),
    downloaded: formatSize(record.receivedBytes),
    progress: record.state === "completed" ? 100 : total ? Math.floor(record.receivedBytes / total * 100) : 0,
    status: record.state === "cancelled" ? "paused" : record.state,
    addedAt: record.addedAt, errorMessage: record.message ?? undefined,
    destination: record.destination + (record.destination.includes("\\") ? "\\" : "/") + record.fileName,
    live: record.live
  };
}

const modKey = /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl";

function FileGlyph({kind,tint}:{kind:FileKind;tint:string}) {
  const props={size:19,strokeWidth:1.8};
  const glyph=kind==="video"?<FileVideo {...props}/>:kind==="archive"?<FileArchive {...props}/>:kind==="image"?<FileImage {...props}/>:kind==="audio"?<FileAudio {...props}/>:<FolderOpen {...props}/>;
  return <span className={"file-glyph "+tint}>{glyph}</span>;
}

function SpeedGauge({speed,live}:{speed:number;live:boolean}) {
  const safeSpeed = Number.isFinite(speed) ? Math.max(0, speed) : 0;
  const [scale,setScale] = useState(()=>getScaleForSpeed(safeSpeed));
  // Hysteresis: rescale only when the needle nears the end or falls far back, so it does not flicker.
  useEffect(()=>{setScale(current=>safeSpeed>current*0.92||(safeSpeed<current*0.25&&current>10)?getScaleForSpeed(safeSpeed):current);},[safeSpeed]);
  const progress = Math.min(1, safeSpeed / scale);
  const needleTip = getGaugeNeedleTip(progress, 115, 126, 76);
  const needleHighlight = getGaugeNeedleTip(progress, 115, 126, 58);

  return <div className="gauge-wrap">
    <svg
      viewBox="0 0 230 154"
      className="gauge-svg"
      role="img"
      aria-label={`Transfer speed ${safeSpeed.toFixed(2)} megabytes per second, on a 0 to ${scale} megabytes per second scale.`}
    >
      <defs>
        <linearGradient id="gaugeGradient" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#7C3AED"/>
          <stop offset="100%" stopColor="#22D3EE"/>
        </linearGradient>
      </defs>
      <path d="M27 126 A88 88 0 0 1 203 126" fill="none" stroke="var(--line-strong)" strokeWidth="12" strokeLinecap="round"/>
      <path
        d="M27 126 A88 88 0 0 1 203 126"
        fill="none"
        stroke="url(#gaugeGradient)"
        strokeWidth="12"
        strokeLinecap="round"
        pathLength="100"
        strokeDasharray={`${progress * 100} 100`}
      />
      {Array.from({length:7},(_,index)=>{
        const radians = getGaugeTickAngle(index) * Math.PI / 180;
        const innerRadius = 70;
        const outerRadius = 79;
        return <line
          key={index}
          x1={115 + Math.cos(radians) * innerRadius}
          y1={126 + Math.sin(radians) * innerRadius}
          x2={115 + Math.cos(radians) * outerRadius}
          y2={126 + Math.sin(radians) * outerRadius}
          stroke="var(--muted)"
          strokeWidth="2"
          strokeLinecap="round"
        />;
      })}
      <line
        x1="115" y1="126" x2={needleTip.x} y2={needleTip.y}
        stroke="var(--text)" strokeWidth="4" strokeLinecap="round"
      />
      <line
        x1="115" y1="126" x2={needleHighlight.x} y2={needleHighlight.y}
        stroke="#22D3EE" strokeWidth="1.25" strokeLinecap="round"
      />
      <circle cx="115" cy="126" r="7" fill="var(--text)"/>
      <circle cx="115" cy="126" r="3" fill="#22D3EE"/>
      <text x="24" y="148" className="gauge-label">0</text>
      <text x="206" y="148" textAnchor="end" className="gauge-label">{scale}</text>
    </svg>
    <div className="gauge-reading"><strong>{safeSpeed.toFixed(2)}</strong><span>MB/s</span></div>
    <div className="gauge-caption"><i className="live-dot" aria-hidden="true"/> {live ? "LIVE SPEED" : "SPEED PREVIEW"}</div>
  </div>;
}

export default function App() {
  const [page,setPage]=useState<PageKey>("overview");
  const [previewDownloads,setDownloads]=useState<DownloadItem[]>(()=>readPersisted("fuze.downloads.v1",seed,isDownloadList));
  const [toast,setToast]=useState("");
  const native=useNativeDownloads(setToast);
  const downloads=useMemo(()=>isNativeRuntime?native.items.map(fromEngine):previewDownloads,[native.items,previewDownloads]);
  const [pendingRemoval,setPendingRemoval]=useState("");
  const [totalHistory,setTotalHistory]=useState<{time:string;speed:number}[]>([]);
  const totalSpeed=native.items.reduce((sum,item)=>sum+toMegabytes(item.bytesPerSecond),0);
  useEffect(()=>{if(isNativeRuntime)setTotalHistory(list=>[...list,{time:new Date().toLocaleTimeString([],{minute:"2-digit",second:"2-digit"}),speed:Math.round(totalSpeed*100)/100}].slice(-120));},[native.items]);
  const [activities,setActivities]=useState<ActivityRecord[]>(()=>readPersisted("fuze.activity.v1",[],isActivityList).slice(0,250));
  const [removedDownloads,setRemovedDownloads]=useState<RemovedHistoryDownload[]>(()=>readPersisted("fuze.removed-downloads.v1",[],isRemovedDownloadList).slice(0,100));
  const [selected,setSelected]=useState("1");
  const [detailsReturnPage,setDetailsReturnPage]=useState<"downloads"|"library"|"completed">("downloads");
  const [search,setSearch]=useState("");
  const [modal,setModal]=useState(false);
  const [preferences,setPreferences]=useState<AppPreferences>(()=>{
    const stored=readPersisted<Partial<AppPreferences>>("fuze.preferences.v1",{},isPartialPreferences);
    return {...APP_DEFAULT_PREFERENCES,...stored};
  });
  const theme=preferences.theme;
  const setTheme=(value:"dark"|"light")=>setPreferences(current=>({...current,theme:value}));
  const [expanded,setExpanded]=useState(false);
  const [statusFilter,setStatusFilter]=useState<DownloadFilter>("all");
  const [sortBy,setSortBy]=useState<DownloadSort>("recent");
  const [selectedIds,setSelectedIds]=useState<string[]>([]);
  const [queues,setQueues]=useState<QueueRecord[]>(()=>readPersisted("fuze.queues.v1",initialQueues,isQueueList));

  useEffect(()=>{ if(!isNativeRuntime) writePersisted("fuze.downloads.v1",previewDownloads); },[previewDownloads]);
  useEffect(()=>{ if(isNativeRuntime) void native.run("set_speed_limit",{bytesPerSecond:Math.round(preferences.downloadLimit*1024*1024)}); },[preferences.downloadLimit,native.run]);
  useEffect(()=>{ writePersisted("fuze.queues.v1",queues); },[queues]);
  useEffect(()=>{
    const root=document.documentElement;
    root.dataset.theme=preferences.theme;
    root.dataset.compact=preferences.compactMode?"true":"false";
    const palette={violet:{hex:"#7C3AED",rgb:"124,58,237"},cyan:{hex:"#0891B2",rgb:"8,145,178"},blue:{hex:"#2563EB",rgb:"37,99,235"}} as const;
    root.style.setProperty("--fuze-accent",palette[preferences.accent].hex);
    root.style.setProperty("--fuze-accent-rgb",palette[preferences.accent].rgb);
    writePersisted("fuze.preferences.v1",preferences);
  },[preferences]);
  useEffect(()=>{
    writePersisted("fuze.activity.v1",activities);
  },[activities]);
  useEffect(()=>{
    writePersisted("fuze.removed-downloads.v1",removedDownloads);
  },[removedDownloads]);
  useEffect(()=>{if(!toast)return;const timer=window.setTimeout(()=>setToast(""),2600);return()=>window.clearTimeout(timer);},[toast]);
  useEffect(()=>{const onKeyDown=(event:KeyboardEvent)=>{const mod=event.metaKey||event.ctrlKey;if(mod&&event.key.toLowerCase()==="n"){event.preventDefault();setModal(true);}if(mod&&event.key.toLowerCase()==="k"){event.preventDefault();document.querySelector<HTMLInputElement>(".search-box input")?.focus();}if(event.key==="Escape")setModal(false);};window.addEventListener("keydown",onKeyDown);return()=>window.removeEventListener("keydown",onKeyDown);},[]);

  const recordActivity=(kind:ActivityRecord["kind"],title:string,detail:string)=>{
    const event:ActivityRecord={id:createId("activity"),kind,title,detail,timestamp:Date.now()};
    setActivities(list=>[event,...list].slice(0,250));
  };
  const active=downloads.filter(d=>d.status==="downloading").length;
  const paused=downloads.filter(d=>d.status==="paused").length;
  const completed=downloads.filter(d=>d.status==="completed").length;
  const average=Math.round(downloads.reduce((sum,d)=>sum+d.progress,0)/Math.max(downloads.length,1));
  const filtered=useMemo(()=>{
    let items=downloads.filter(d=>d.name.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()));
    if(page==="completed") items=items.filter(d=>d.status==="completed");
    else if(page==="overview") items=items.filter(d=>d.status!=="completed");
    else if(statusFilter!=="all") items=items.filter(d=>d.status===statusFilter);
    if(sortBy==="name") items=[...items].sort((a,b)=>a.name.localeCompare(b.name));
    if(sortBy==="size") items=[...items].sort((a,b)=>sizeInBytes(b.size)-sizeInBytes(a.size));
    if(sortBy==="progress") items=[...items].sort((a,b)=>b.progress-a.progress);
    return items;
  },[downloads,search,statusFilter,sortBy,page]);
  const displayDownloads=page==="overview"?(expanded?filtered:filtered.slice(0,4)):filtered;
  const selectedVisibleCount=displayDownloads.filter(d=>selectedIds.includes(d.id)).length;
  const allVisibleSelected=displayDownloads.length>0&&selectedVisibleCount===displayDownloads.length;
  const pausableSelected=downloads.filter(d=>selectedIds.includes(d.id)&&d.status==="downloading").length;
  const resumableSelected=downloads.filter(d=>selectedIds.includes(d.id)&&(d.status==="paused"||d.status==="queued")).length;
  const toggleSelection=(id:string)=>{
    setSelectedIds(ids=>ids.includes(id)?ids.filter(value=>value!==id):[...ids,id]);
  };
  const toggleSelectVisible=()=>{
    const visibleIds=displayDownloads.map(d=>d.id);
    setSelectedIds(ids=>allVisibleSelected?ids.filter(id=>!visibleIds.includes(id)):[...new Set([...ids,...visibleIds])]);
  };
  const toggle=(id:string)=>{
    const target=downloads.find(d=>d.id===id);
    if(!target||(target.status!=="downloading"&&target.status!=="paused"&&target.status!=="queued")) return;
    if(isNativeRuntime){
      const pause=target.status!=="paused";
      void native.run(pause?"pause_download":"resume_download",{downloadId:id}).then(ok=>{if(ok)recordActivity(pause?"paused":"resumed",pause?"Download paused":"Download resumed",target.name);});
      return;
    }
    setDownloads(list=>list.map(d=>d.id===id?{...d,status:d.status==="downloading"?"paused":"downloading"}:d));
    recordActivity(target.status==="downloading"?"paused":"resumed",target.status==="downloading"?"Download paused":target.status==="queued"?"Queued preview started":"Download resumed",target.name);
    if(target.status==="queued") setStatusFilter("all");
    setSelectedIds(ids=>ids.filter(value=>value!==id));
    setToast(target.status==="downloading"?"Download paused":target.status==="queued"?"Queued preview started":"Download resumed");
  };
  const retryDownload=(id:string)=>{
    const target=downloads.find(item=>item.id===id);
    if(!target||target.status!=="failed")return;
    if(isNativeRuntime){void native.run("resume_download",{downloadId:id});return;}
    setDownloads(list=>list.map(item=>item.id===id?{...item,status:"downloading",errorMessage:undefined,retryCount:(item.retryCount??0)+1}:item));
    recordActivity("resumed","Download retry requested",target.name);
    setToast("Retry queued in preview · engine not connected");
  };
  const retrySelected=()=>{
    if(isNativeRuntime){downloads.filter(item=>selectedIds.includes(item.id)&&item.status==="failed").forEach(item=>retryDownload(item.id));setSelectedIds([]);return;}
    const targets=downloads.filter(item=>selectedIds.includes(item.id)&&item.status==="failed");
    targets.forEach(item=>recordActivity("resumed","Download retry requested",item.name));
    setDownloads(list=>list.map(item=>selectedIds.includes(item.id)&&item.status==="failed"?{...item,status:"downloading",errorMessage:undefined,retryCount:(item.retryCount??0)+1}:item));
    setSelectedIds([]);
    setToast(targets.length+" retries queued in preview · engine not connected");
  };
  const pauseSelected=()=>{
    if(isNativeRuntime){downloads.filter(d=>selectedIds.includes(d.id)&&d.status==="downloading").forEach(d=>toggle(d.id));setSelectedIds([]);return;}
    const targets=downloads.filter(d=>selectedIds.includes(d.id)&&d.status==="downloading");
    targets.forEach(d=>recordActivity("paused","Download paused",d.name));
    setDownloads(list=>list.map(d=>selectedIds.includes(d.id)&&d.status==="downloading"?{...d,status:"paused"}:d));
    setSelectedIds([]);
    setToast("Selected downloads paused");
  };
  const resumeSelected=()=>{
    if(isNativeRuntime){downloads.filter(d=>selectedIds.includes(d.id)&&d.status==="paused").forEach(d=>toggle(d.id));setSelectedIds([]);return;}
    const targets=downloads.filter(d=>selectedIds.includes(d.id)&&(d.status==="paused"||d.status==="queued"));
    targets.forEach(d=>recordActivity("resumed","Download started from queue",d.name));
    setDownloads(list=>list.map(d=>selectedIds.includes(d.id)&&(d.status==="paused"||d.status==="queued")?{...d,status:"downloading"}:d));
    if(targets.some(d=>d.status==="queued")) setStatusFilter("all");
    setSelectedIds([]);
    setToast("Selected preview downloads started");
  };
  const removeNative=(targets:DownloadItem[])=>{
    const key=targets.map(item=>item.id).join();
    if(preferences.confirmBeforeRemove&&targets.some(item=>item.status!=="completed")&&pendingRemoval!==key){setPendingRemoval(key);setToast("Click remove again to delete the unfinished data");return false;}
    setPendingRemoval("");
    targets.forEach(item=>void native.run("cancel_download",{downloadId:item.id}).then(ok=>{if(ok)recordActivity("removed","Removed from FUZE",item.name);}));
    setSelectedIds([]);
    return true;
  };
  const removeDownload=(id:string)=>{
    const target=downloads.find(d=>d.id===id);
    if(isNativeRuntime){if(target)removeNative([target]);return;}
    if(target){const removedAt=Date.now();setRemovedDownloads(list=>[{...target,removedAt},...list].slice(0,100));recordActivity("removed","Moved to recently removed",target.name);}
    setDownloads(list=>list.filter(d=>d.id!==id));
    setSelectedIds(ids=>ids.filter(value=>value!==id));
    setSelected(current=>current===id?"":current);
    setToast("Download removed from this list");
  };
  const removeSelected=()=>{
    const targets=downloads.filter(d=>selectedIds.includes(d.id));
    if(isNativeRuntime){removeNative(targets);return;}
    const count=targets.length;
    const removedAt=Date.now();
    setRemovedDownloads(list=>[...targets.map(item=>({...item,removedAt})),...list].slice(0,100));
    targets.forEach(item=>recordActivity("removed","Moved to recently removed",item.name));
    setDownloads(list=>list.filter(d=>!selectedIds.includes(d.id)));
    setSelectedIds([]);
    setSelected(current=>selectedIds.includes(current)?"":current);
    setToast(`${count} downloads removed from this list`);
  };

  const restoreDownload=(id:string)=>{
    const target=removedDownloads.find(item=>item.id===id);
    if(!target)return;
    setDownloads(list=>list.some(item=>item.id===target.id)?list:[target,...list]);
    setRemovedDownloads(list=>list.filter(item=>item.id!==id));
    recordActivity("restored","Download restored to library",target.name);
    setToast("Preview item restored to library");
  };
  const addDownloads=(items:{url:string;fileName:string}[],strategy:"skip"|"rename")=>{
    const working=[...downloads];const additions:DownloadItem[]=[];let skipped=0;let renamed=0;
    items.forEach((entry,index)=>{
      let parsed:URL;try{parsed=new URL(normalizeHttpUrl(entry.url));}catch{skipped+=1;return;}
      let filename=entry.fileName.trim()||"New download";const urlKey=normalizeHttpUrl(parsed.href);
      const urlDuplicate=working.some(item=>{if(item.url){try{return normalizeHttpUrl(item.url)===urlKey;}catch{return false;}}return item.source.toLocaleLowerCase()===parsed.hostname.toLocaleLowerCase()&&item.name.toLocaleLowerCase()===filename.toLocaleLowerCase();});
      const nameConflict=working.some(item=>item.name.toLocaleLowerCase()===filename.toLocaleLowerCase());
      if((urlDuplicate||nameConflict)&&strategy==="skip"){skipped+=1;return;}
      if(urlDuplicate||nameConflict){filename=uniqueDownloadName(filename,working);renamed+=1;}
      const item:DownloadItem={id:createId("download"),name:filename,kind:kindForFilename(filename),size:"Awaiting metadata",downloaded:"0 B",progress:0,status:"downloading",source:parsed.hostname,tint:"violet",url:urlKey,addedAt:Date.now(),retryCount:0};
      additions.push(item);working.unshift(item);
    });
    if(additions.length===0){setToast("No new items added · all links were skipped");return;}
    if(isNativeRuntime){
      const folder=/^([A-Za-z]:[\\/]|\/)/.test(preferences.defaultDownloadPath)?preferences.defaultDownloadPath:undefined;
      additions.forEach(item=>{
        let suggested="";
        try{suggested=decodeURIComponent(new URL(item.url!).pathname.split("/").filter(Boolean).pop()??"");}catch{/* engine derives the name */}
        const fileName=item.name===suggested||item.name.startsWith("download-from-")?undefined:item.name;
        void native.run("start_download",{request:{url:item.url,fileName,destination:folder,maxConnections:preferences.connectionsPerDownload}}).then(ok=>{if(ok)recordActivity("added","Download started",item.name);});
      });
      setSearch("");setSelectedIds([]);setStatusFilter("all");setSortBy("recent");setPage("downloads");setModal(false);
      return;
    }
    setDownloads(list=>[...additions,...list]);additions.forEach(item=>recordActivity("added","Download added to preview library",item.name));
    setSelected(additions[0].id);setSelectedIds([]);setStatusFilter("all");setSortBy("recent");setPage("downloads");setModal(false);
    setToast("Added "+additions.length+" download"+(additions.length===1?"":"s")+(skipped?" · skipped "+skipped:"")+(renamed?" · renamed "+renamed:"")+" · preview only, engine not connected");
  };

  const busy=totalHistory.filter(point=>point.speed>0);
  const peakTotal=busy.reduce((max,point)=>Math.max(max,point.speed),0);
  const averageTotal=busy.length?busy.reduce((sum,point)=>sum+point.speed,0)/busy.length:0;
  const current=meta[page];
  const selectedDownload=downloads.find(d=>d.id===selected)??null;
  return <div className="app-shell">
    <a className="skip-to-content" href="#main-content">Skip to main content</a>
    <aside className="sidebar" aria-label="FUZE workspace sidebar">
      <div className="brand-row"><img className="brand-logo" src={theme==="dark"?"/fuze-logo-light-text.svg":"/fuze-logo-dark-text.svg"} alt="FUZE"/></div>
      <button className="new-download-button" onClick={()=>setModal(true)}><Plus size={17} strokeWidth={2.5}/><span>New download</span><kbd>{modKey} N</kbd></button>
      <nav className="side-nav" aria-label="Primary navigation">{groups.map(group=><div className="nav-group" key={group.title}><div className="nav-group-label">{group.title}</div>{group.items.map(item=>{const Icon=item.icon;const isCurrent=page===item.key||(page==="details"&&item.key==="downloads");return <button key={item.key} type="button" aria-current={isCurrent?"page":undefined} className={"nav-item "+(isCurrent?"active":"")} onClick={()=>{setPage(item.key);setSelectedIds([]);setStatusFilter("all");}}><Icon size={17} strokeWidth={1.8}/><span>{item.label}</span>{item.key==="downloads"&&<small className="nav-count">{downloads.length}</small>}{item.tag&&<small className="nav-tag">{item.tag}</small>}</button>;})}</div>)}</nav>
      <div className="sidebar-spacer"/>
      {!isNativeRuntime&&<div className="sidebar-storage"><div className="storage-top"><span>Storage used</span><b>68%</b></div><div className="storage-track"><span/></div><div className="storage-bottom"><span>421 GB used</span><span>1 TB</span></div></div>}
      <button type="button" aria-current={page==="settings"?"page":undefined} className={"nav-item settings-link "+(page==="settings"?"active":"")} onClick={()=>setPage("settings")}><Settings size={17}/><span>Settings</span></button>
      <div className="profile-card"><div className="avatar">YD</div><div className="profile-copy"><b>Yasith D.</b><span>Personal workspace</span></div><span className="profile-more"><MoreHorizontal size={17}/></span></div>
    </aside>

    <main id="main-content" className="main-area" tabIndex={-1}>
      <header className="topbar">
        <div className="breadcrumb"><span>Workspace</span><ChevronRight size={14}/><b>{current.title}</b></div>
        <div className="topbar-actions">
          <label className="search-box"><Search size={16}/><input aria-label="Search downloads" value={search} onChange={e=>{setSearch(e.target.value);setSelectedIds([]);}} placeholder="Search downloads…"/><kbd>{modKey} K</kbd></label>
          <IconButton className="theme-button" title="Toggle theme" aria-label="Toggle theme" onClick={()=>setTheme(theme==="dark"?"light":"dark")}>{theme==="dark"?<Sun size={17}/>:<Moon size={17}/>}</IconButton>
          <IconButton className="notification-button" title="Notifications" aria-label="Notifications" onClick={()=>setToast("You're all caught up")}><Bell size={17}/><i/></IconButton>
          <button className="help-button" onClick={()=>setToast("Help center coming soon")}><CircleHelp size={16}/><span>Help</span></button>
        </div>
      </header>

      <div className="content-scroll" id="workspace-content" aria-label={current.title}>
        {page!=="details"&&<div className="page-heading"><div><div className="eyebrow"><i className="eyebrow-pulse"/> YOUR WORKSPACE</div><h1>{current.title}</h1><p>{current.subtitle}</p></div><div className="heading-actions">{page==="overview"&&<Button variant="secondary" leadingIcon={<ListFilter size={16}/>} trailingIcon={<ChevronDown size={14}/>} onClick={()=>setExpanded(v=>!v)}>{expanded?"Show fewer":"Show more"}</Button>}{(page==="overview"||page==="downloads"||page==="library"||page==="completed")&&<Button variant="primary" leadingIcon={<Plus size={17}/>} onClick={()=>setModal(true)}>Add download</Button>}</div></div>}

        {page==="details"?(selectedDownload?<DownloadDetails download={selectedDownload} onBack={()=>setPage(detailsReturnPage)} onToggle={()=>toggle(selectedDownload.id)} onRetry={()=>retryDownload(selectedDownload.id)} onRemove={()=>{if(isNativeRuntime){if(removeNative([selectedDownload]))setPage(detailsReturnPage);return;}removeDownload(selectedDownload.id);setPage(detailsReturnPage);}} onShowInFolder={isNativeRuntime?()=>void native.run("show_in_folder",{downloadId:selectedDownload.id}):undefined}/>:<div className="empty-state detail-missing-state"><b>Download not found</b><span>This item may have been removed from your library.</span><Button variant="secondary" size="sm" onClick={()=>setPage("downloads")}>Back to downloads</Button></div>):page==="library"||page==="completed"?<DownloadLibrary key={page} downloads={downloads} mode={page==="completed"?"completed":"all"} onOpen={id=>{setSelected(id);setDetailsReturnPage(page);setPage("details");}} onRemove={removeDownload} onAdd={()=>setModal(true)}/>:page==="settings"?<SettingsWorkspace preferences={preferences} onChange={changes=>setPreferences(current=>({...current,...changes}))} onReset={()=>{setPreferences({...APP_DEFAULT_PREFERENCES});setToast("Preferences restored to defaults");}} onToast={setToast}/>:page==="backup"?<BackupWorkspace preferences={preferences} downloads={downloads} activities={activities} removedDownloads={removedDownloads} queues={queues} onImport={(payload:BackupPayload)=>{setPreferences({...APP_DEFAULT_PREFERENCES,...payload.data.preferences} as AppPreferences);setDownloads(payload.data.downloads as DownloadItem[]);setActivities(payload.data.activities as ActivityRecord[]);setRemovedDownloads(payload.data.removedDownloads as RemovedHistoryDownload[]);setQueues(payload.data.queues as QueueRecord[]);setSelected("");setSelectedIds([]);setToast("Backup restored to this preview workspace");}} onToast={setToast}/>:page==="history"?<HistoryWorkspace downloads={downloads} removedDownloads={removedDownloads} events={activities} onRemove={removeDownload} onRestore={restoreDownload} onClearEvents={()=>{setActivities([]);setToast("Activity history cleared");}} onClearRemoved={()=>{setRemovedDownloads([]);setToast("Recently removed list cleared");}}/>:page==="overview"||page==="downloads"?<>
          <section className="metrics-grid" aria-label="Download library summary">
            <div className="metric-card"><div className="metric-top"><span>Active downloads</span><span className="metric-icon purple"><CloudDownload size={17}/></span></div><div className="metric-value">{String(active).padStart(2,"0")}<small> / {String(downloads.length).padStart(2,"0")}</small></div><div className="metric-foot"><b className="metric-positive">{active} running</b><span>Current library</span></div></div>
            <div className="metric-card"><div className="metric-top"><span>Paused</span><span className="metric-icon cyan"><Pause size={17}/></span></div><div className="metric-value">{String(paused).padStart(2,"0")}</div><div className="metric-foot"><span>Waiting to resume</span><span>Manual control</span></div></div>
            <div className="metric-card"><div className="metric-top"><span>Completed</span><span className="metric-icon blue"><CheckCircle2 size={17}/></span></div><div className="metric-value">{String(completed).padStart(2,"0")}</div><div className="metric-foot"><span>Finished items</span><span>In this library</span></div></div>
            <div className="metric-card"><div className="metric-top"><span>Average progress</span><span className="metric-icon green"><Gauge size={17}/></span></div><div className="metric-value">{average}<small>%</small></div><div className="metric-foot"><span>Across all downloads</span><span>{isNativeRuntime?"Your library":"Demo library"}</span></div></div>
          </section>
          <section className="dashboard-grid">
            <div className="panel downloads-panel">
              <div className="panel-heading"><div><div className="panel-title-row"><h2>{page==="overview"?"Active downloads":"Your download library"}</h2><span className="count-pill">{displayDownloads.length}</span></div><p>{page==="overview"?"A quick view of transfers in progress.":"Search, organize and manage your downloads."}</p></div>{page==="overview"&&<button className="text-button" onClick={()=>setPage("downloads")}>View all <ArrowUpRight size={14}/></button>}</div>
              {page==="downloads"&&<div className="downloads-toolbar">
                <div className="filter-tabs" role="group" aria-label="Filter downloads by status">
                  {([{value:"all",label:"All",count:downloads.length},{value:"downloading",label:"Active",count:active},{value:"queued",label:"Queued",count:downloads.filter(d=>d.status==="queued").length},{value:"paused",label:"Paused",count:paused},{value:"completed",label:"Completed",count:completed},{value:"failed",label:"Failed",count:downloads.filter(d=>d.status==="failed").length}] as const).map(tab=><button type="button" key={tab.value} className={"filter-tab "+(statusFilter===tab.value?"active":"")} aria-pressed={statusFilter===tab.value} onClick={()=>{setStatusFilter(tab.value);setSelectedIds([]);}}>{tab.label}<span>{tab.count}</span></button>)}
                </div>
                <label className="sort-control"><span>Sort by</span><span className="sort-select-wrap"><ArrowUpDown size={14}/><select aria-label="Sort downloads" value={sortBy} onChange={e=>{setSortBy(e.target.value as DownloadSort);setSelectedIds([]);}}><option value="recent">Recently added</option><option value="name">Name A–Z</option><option value="size">Largest first</option><option value="progress">Progress</option></select><ChevronDown size={13}/></span></label>
              </div>}
              {selectedIds.length>0&&<div className="bulk-toolbar" role="toolbar" aria-label="Bulk download actions">
                <span className="bulk-selection"><b>{selectedIds.length}</b> selected</span>
                <div className="bulk-actions">
                  {pausableSelected>0&&<Button variant="secondary" size="sm" leadingIcon={<Pause size={14}/>} onClick={pauseSelected}>Pause</Button>}
                  {resumableSelected>0&&<Button variant="secondary" size="sm" leadingIcon={<Play size={14}/>} onClick={resumeSelected}>Resume</Button>}{downloads.some(d=>selectedIds.includes(d.id)&&d.status==="failed")&&<Button variant="secondary" size="sm" leadingIcon={<RotateCcw size={14}/>} onClick={retrySelected}>Retry failed</Button>}
                  <Button variant="secondary" size="sm" leadingIcon={<Trash2 size={14}/>} onClick={removeSelected}>Remove</Button>
                  <button type="button" className="clear-selection" onClick={()=>setSelectedIds([])} aria-label="Clear selection"><X size={15}/></button>
                </div>
              </div>}
              <div className="download-table"><div className="table-head"><span className="table-select"><input type="checkbox" checked={allVisibleSelected} onChange={toggleSelectVisible} aria-label="Select all visible downloads" /></span><span>FILE NAME</span><span>PROGRESS</span><span>STATUS</span><span/></div>
                {displayDownloads.map(d=><motion.div layout key={d.id} className={"download-row "+(selected===d.id?"selected":"")} onClick={()=>{setSelected(d.id);setDetailsReturnPage("downloads");setPage("details");}}>
                  <div className="table-select" onClick={e=>e.stopPropagation()}><input type="checkbox" checked={selectedIds.includes(d.id)} onChange={()=>toggleSelection(d.id)} aria-label={"Select "+d.name}/></div>
                  <div className="file-cell"><FileGlyph kind={d.kind} tint={d.tint}/><div className="file-name-wrap"><button type="button" className="download-name-button" aria-label={"Open details for "+d.name} title={d.name} onClick={e=>{e.stopPropagation();setSelected(d.id);setDetailsReturnPage("downloads");setPage("details");}}>{d.name}</button><span>{d.size}<i/> {d.source}</span></div></div>
                  <div className="progress-cell"><div className="progress-meta"><b>{d.progress}%</b><span>{d.downloaded}</span></div><div className="progress-track"><span className={d.status==="completed"?"complete":""} style={{width:d.progress+"%"}}/></div></div>
                  <div className="status-cell"><StatusBadge status={d.status} /></div>
                  <div className="row-action" onClick={e=>e.stopPropagation()}><IconButton size="sm" title={d.status==="downloading"?"Pause":d.status==="paused"?"Resume":d.status==="queued"?"Start queued download":d.status==="failed"?"Retry":"Completed"} aria-label={d.status==="downloading"?"Pause download":d.status==="paused"?"Resume download":d.status==="queued"?"Start queued download":d.status==="failed"?"Retry download":"Download completed"} disabled={d.status==="completed"} onClick={()=>d.status==="failed"?retryDownload(d.id):toggle(d.id)}>{d.status==="downloading"?<Pause size={14}/>:d.status==="failed"?<RotateCcw size={14}/>:<Play size={14}/>}</IconButton><IconButton size="sm" title="Remove from list" aria-label={"Remove "+d.name} onClick={()=>removeDownload(d.id)}><Trash2 size={15}/></IconButton></div>
                </motion.div>)}
                {displayDownloads.length===0&&<div className="empty-state"><Search size={22}/><b>{search||statusFilter!=="all"?"No matching downloads":"Your download list is empty"}</b><span>{search||statusFilter!=="all"?"Try another search or reset the filters.":"Add a file URL to start building your library."}</span>{(search||statusFilter!=="all")&&<Button variant="secondary" size="sm" onClick={()=>{setSearch("");setStatusFilter("all");setSortBy("recent");setSelectedIds([]);}}>Clear filters</Button>}</div>}
              </div>
              <div className="panel-footer"><span><i className="live-dot"/>{isNativeRuntime?"LIVE · NATIVE ENGINE":"DEMO DATA · LOCAL PREVIEW"}</span><button onClick={()=>{setPage("downloads");setStatusFilter("all");}}>Open download manager <ArrowRight size={14}/></button></div>
            </div>
            <div className="panel speed-panel"><div className="panel-heading"><div><div className="panel-title-row"><h2>Transfer speed</h2><span className="live-badge">{isNativeRuntime?"LIVE":"PREVIEW"}</span></div><p>{isNativeRuntime?"Total of all active downloads":"Sample throughput for the UI preview"}</p></div><IconButton size="sm" aria-label="More transfer speed actions" onClick={()=>setToast("Speed chart refreshed")}><MoreHorizontal size={17}/></IconButton></div>
              <SpeedGauge speed={isNativeRuntime?totalSpeed:18.42} live={isNativeRuntime}/><div className="speed-stats"><div><span>Peak speed</span><b>{(isNativeRuntime?peakTotal:42.86).toFixed(2)} <small>MB/s</small></b></div><div><span>Average</span><b>{(isNativeRuntime?averageTotal:24.12).toFixed(2)} <small>MB/s</small></b></div></div>{!isNativeRuntime&&<div className="network-line"><span><Wifi size={14}/>Network stable</span><span>Latency <b>24 ms</b></span></div>}
            </div>
          </section>
          <section className="bottom-grid">
            <div className="panel chart-panel"><div className="panel-heading"><div><h2>Speed history</h2><p>{isNativeRuntime?"Measured while FUZE has been open":"Sample network throughput · last 30 minutes"}</p></div><span className="range-label">{isNativeRuntime?"LAST MINUTE":"LAST 30 MINUTES"}</span></div><div className="chart-legend"><span><i/>Download speed <b>{isNativeRuntime?totalSpeed.toFixed(2):"26.58"} MB/s</b></span><span>Peak <b>{isNativeRuntime?peakTotal.toFixed(2):"54.2"} MB/s</b></span></div><div className="speed-chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={isNativeRuntime?totalHistory:chartData} margin={{top:8,right:4,left:-22,bottom:0}}><defs><linearGradient id="speedFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#8B5CF6" stopOpacity={.28}/><stop offset="100%" stopColor="#8B5CF6" stopOpacity={.01}/></linearGradient></defs><CartesianGrid stroke="var(--grid)" vertical={false}/><XAxis dataKey="time" axisLine={false} tickLine={false} tick={{fill:"var(--muted)",fontSize:10}} interval={2} dy={9}/><YAxis axisLine={false} tickLine={false} tick={{fill:"var(--muted)",fontSize:10}}/><Tooltip contentStyle={{background:"var(--tooltip)",border:"1px solid var(--line)",borderRadius:10,color:"var(--text)",fontSize:12}} formatter={(value)=>[String(value)+" MB/s","Speed"]}/><Area type="monotone" dataKey="speed" stroke="#9B7BFF" strokeWidth={2.2} fill="url(#speedFill)" activeDot={{r:4,fill:"#22D3EE",stroke:"var(--panel)"}}/></AreaChart></ResponsiveContainer></div></div>
            <div className="panel activity-panel"><div className="panel-heading"><div><h2>Recent activity</h2><p>Latest events in your workspace</p></div><button className="text-button" onClick={()=>setPage("history")}>See all <ArrowUpRight size={14}/></button></div><div className="activity-list">{activities.slice(0,3).map(event=><div className="activity-item" key={event.id}><span className={"activity-icon "+(event.kind==="paused"?"blue":event.kind==="removed"?"violet":event.kind==="restored"||event.kind==="resumed"?"success":"success")}><Activity size={15}/></span><div><b>{event.title}</b><span>{event.detail} · {new Date(event.timestamp).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})}</span></div><i/></div>)}{activities.length===0&&<div className="activity-item"><span className="activity-icon violet"><Activity size={15}/></span><div><b>No activity yet</b><span>Actions in the preview workspace will appear here.</span></div></div>}</div></div>
          </section>
        </>:page==="video"?<VideoGrabber onQueue={(videoUrl,preset,requestedFileName)=>{
            let normalizedVideoUrl:string;
            if(isNativeRuntime){setToast("Video grabbing is not supported by the engine yet");return;}
            try { normalizedVideoUrl=normalizeHttpUrl(videoUrl); } catch { setToast("Only valid HTTP/HTTPS source URLs can be queued"); return; }
            const parsed=new URL(normalizedVideoUrl);
            const fileName=uniqueDownloadName(requestedFileName,downloads);
            const item:DownloadItem={id:createId("download"),name:fileName,kind:preset.extension==="m4a"?"audio":"video",size:preset.size.replace(/^≈\s*/,""),downloaded:"0 B",progress:0,status:"queued",source:parsed.hostname,tint:"violet",url:normalizedVideoUrl,addedAt:Date.now()};
            setDownloads(list=>[item,...list]);recordActivity("queued","Video preview added to download queue",fileName);setSelected(item.id);setSelectedIds([]);setStatusFilter("queued");setSortBy("recent");setPage("downloads");setToast("Added to download queue · preview only");
          }}/>:page==="queues"||page==="scheduler"||page==="torrents"?null:<section className="coming-workspace"><div className="coming-visual"><div className="coming-orbit orbit-one"/><div className="coming-orbit orbit-two"/><div className="coming-core"><img src="/fuze-icon.svg" alt=""/></div><Sparkles size={21} className="spark spark-one"/><Zap size={18} className="spark spark-two"/></div><span className="eyebrow"><i className="eyebrow-pulse"/> FUZE WORKSPACE</span><h2>{current.title}</h2><p>A dedicated workspace for managing peer-to-peer transfers.</p><button className="primary-button" onClick={()=>setModal(true)}><Plus size={16}/>Create new</button></section>}
        <div className="phase5-persistent-workspaces">
          <div className={page==="queues"?"phase5-workspace-visible":"phase5-workspace-hidden"}><QueueManager queues={queues} onChange={setQueues} downloads={downloads}/></div>
          <div className={page==="scheduler"?"phase5-workspace-visible":"phase5-workspace-hidden"}><Scheduler queues={queues.map(queue=>queue.name)}/></div>
          <div className={page==="torrents"?"phase6-workspace-visible":"phase6-workspace-hidden"}><TorrentManager onToast={setToast}/></div>
        </div>
        <footer className="app-footer"><span>FUZE <b>0.1.0</b><i/>Split. Fuse. Done.</span><span><i className="footer-status"/>{isNativeRuntime?"Native engine · queues, scheduler, torrents and video are previews":"Preview mode · Engine not connected"} <i/>Built for speed</span></footer>
      </div>
    </main>

    <AnimatePresence>{modal&&<AddDownloadDialog onClose={()=>setModal(false)} existingDownloads={downloads} onAddMany={addDownloads} native={isNativeRuntime}/>}</AnimatePresence>
    <AnimatePresence>{toast&&<motion.div className="toast" role="status" aria-live="polite" aria-atomic="true" initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} exit={{opacity:0,y:8}}><CheckCircle2 size={16}/>{toast}</motion.div>}</AnimatePresence>
  </div>;
}
