import { useEffect, useMemo, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity, ArrowDownToLine, ArrowRight, ArrowUpRight, Bell, CalendarClock,
  Check, CheckCircle2, ChevronDown, ChevronRight, CircleHelp, CloudDownload,
  FileArchive, FileAudio, FileImage, FileVideo, FolderOpen, Gauge, Globe2,
  HardDrive, Layers3, LayoutDashboard, ListFilter, Magnet, Moon, MoreHorizontal,
  Pause, Play, Plus, Search, Settings, ShieldCheck, Sun, Wifi, X, Zap, Sparkles, type LucideIcon
} from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button, IconButton, SectionHeading, StatusBadge } from "./components/ui";

type PageKey = "overview" | "downloads" | "video" | "queues" | "scheduler" | "torrents" | "completed" | "settings";
type DownloadStatus = "downloading" | "paused" | "completed";
type FileKind = "video" | "archive" | "image" | "audio" | "file";
type DownloadItem = { id: string; name: string; kind: FileKind; size: string; downloaded: string; progress: number; status: DownloadStatus; source: string; tint: string };
type NavLink = { key: PageKey; label: string; icon: LucideIcon; tag?: string; count?: string };

const seed: DownloadItem[] = [
  { id:"1", name:"The Grand Budapest Hotel (2014).mkv", kind:"video", size:"2.84 GB", downloaded:"1.92 GB", progress:68, status:"downloading", source:"cdn.media-source.net", tint:"violet" },
  { id:"2", name:"Design_System_Assets_v4.zip", kind:"archive", size:"846 MB", downloaded:"312 MB", progress:37, status:"downloading", source:"assets.figma.com", tint:"orange" },
  { id:"3", name:"Product_Launch_Final_4K.mp4", kind:"video", size:"1.26 GB", downloaded:"756 MB", progress:60, status:"paused", source:"drive.google.com", tint:"blue" },
  { id:"4", name:"Lightroom_Presets_Collection.rar", kind:"archive", size:"428 MB", downloaded:"428 MB", progress:100, status:"completed", source:"downloads.example.com", tint:"green" }
];
const chartData = [
  {time:"10:40",speed:15},{time:"10:42",speed:22},{time:"10:44",speed:19},{time:"10:46",speed:31},
  {time:"10:48",speed:26},{time:"10:50",speed:35},{time:"10:52",speed:29},{time:"10:54",speed:42},
  {time:"10:56",speed:37},{time:"10:58",speed:48},{time:"11:00",speed:43},{time:"11:02",speed:54}
];
const meta: Record<PageKey,{title:string;subtitle:string}> = {
  overview:{title:"Your downloads",subtitle:"Everything moving, in one place."},
  downloads:{title:"All downloads",subtitle:"Manage every file in your download library."},
  video:{title:"Video grabber",subtitle:"Find and capture media from the web."},
  queues:{title:"Queues",subtitle:"Organize downloads into focused batches."},
  scheduler:{title:"Scheduler",subtitle:"Let FUZE work around your schedule."},
  torrents:{title:"Torrents",subtitle:"Manage peer-to-peer transfers in one workspace."},
  completed:{title:"Completed",subtitle:"Your finished downloads, ready when you are."},
  settings:{title:"Settings",subtitle:"Tune FUZE to work exactly how you like."}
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
    {key:"completed",label:"Completed",icon:CheckCircle2}
  ]}
];

function FileGlyph({kind,tint}:{kind:FileKind;tint:string}) {
  const props={size:19,strokeWidth:1.8};
  const glyph=kind==="video"?<FileVideo {...props}/>:kind==="archive"?<FileArchive {...props}/>:kind==="image"?<FileImage {...props}/>:kind==="audio"?<FileAudio {...props}/>:<FolderOpen {...props}/>;
  return <span className={"file-glyph "+tint}>{glyph}</span>;
}

function SpeedGauge({speed=18.42}:{speed?:number}) {
  const angle=-130+Math.min(speed/60,1)*260;
  return <div className="gauge-wrap">
    <svg viewBox="0 0 230 150" className="gauge-svg" role="img" aria-label={speed.toFixed(2)+" megabytes per second"}>
      <defs><linearGradient id="gaugeGradient" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor="#7C3AED"/><stop offset="100%" stopColor="#22D3EE"/></linearGradient></defs>
      <path d="M27 126 A88 88 0 0 1 203 126" fill="none" stroke="var(--line-strong)" strokeWidth="12" strokeLinecap="round"/>
      <path d="M27 126 A88 88 0 0 1 203 126" fill="none" stroke="url(#gaugeGradient)" strokeWidth="12" strokeLinecap="round" pathLength="100" strokeDasharray={(Math.min(speed/60,1)*78)+" 100"}/>
      {[0,1,2,3,4,5,6].map(n=>{const a=(-130+n*43.33)*Math.PI/180;return <line key={n} x1={115+Math.cos(a)*70} y1={126+Math.sin(a)*70} x2={115+Math.cos(a)*79} y2={126+Math.sin(a)*79} stroke="var(--muted)" strokeWidth="2" strokeLinecap="round"/>;})}
      <g transform={"rotate("+angle+" 115 126)"}><path d="M115 126 L115 49" stroke="var(--text)" strokeWidth="3" strokeLinecap="round"/><circle cx="115" cy="126" r="7" fill="var(--text)"/><circle cx="115" cy="126" r="3" fill="#22D3EE"/></g>
      <text x="25" y="146" className="gauge-label">0</text><text x="194" y="146" className="gauge-label">60</text>
    </svg>
    <div className="gauge-reading"><strong>{speed.toFixed(2)}</strong><span>MB/s</span></div>
    <div className="gauge-caption"><i className="live-dot"/> LIVE TRANSFER SPEED</div>
  </div>;
}

export default function App() {
  const [page,setPage]=useState<PageKey>("overview");
  const [downloads,setDownloads]=useState(seed);
  const [selected,setSelected]=useState("1");
  const [search,setSearch]=useState("");
  const [modal,setModal]=useState(false);
  const [url,setUrl]=useState("");
  const [theme,setTheme]=useState<"dark"|"light">("dark");
  const [toast,setToast]=useState("");
  const [expanded,setExpanded]=useState(false);

  useEffect(()=>{document.documentElement.dataset.theme=theme;},[theme]);
  useEffect(()=>{if(!toast)return;const timer=window.setTimeout(()=>setToast(""),2600);return()=>window.clearTimeout(timer);},[toast]);
  useEffect(()=>{const onKeyDown=(event:KeyboardEvent)=>{const mod=event.metaKey||event.ctrlKey;if(mod&&event.key.toLowerCase()==="n"){event.preventDefault();setModal(true);}if(mod&&event.key.toLowerCase()==="k"){event.preventDefault();document.querySelector<HTMLInputElement>(".search-box input")?.focus();}if(event.key==="Escape")setModal(false);};window.addEventListener("keydown",onKeyDown);return()=>window.removeEventListener("keydown",onKeyDown);},[]);

  const active=downloads.filter(d=>d.status==="downloading").length;
  const average=Math.round(downloads.reduce((sum,d)=>sum+d.progress,0)/Math.max(downloads.length,1));
  const filtered=useMemo(()=>downloads.filter(d=>d.name.toLowerCase().includes(search.toLowerCase())),[downloads,search]);
  const toggle=(id:string)=>{setDownloads(list=>list.map(d=>d.id===id?{...d,status:d.status==="downloading"?"paused":"downloading"}:d));setToast("Download status updated");};

  const addDownload=(e:FormEvent<HTMLFormElement>)=>{
    e.preventDefault();
    const clean=url.trim();
    if(!/^https?:\/\//i.test(clean)){setToast("Enter a valid http or https URL");return;}
    let parsed:URL;
    try{parsed=new URL(clean);}catch{setToast("That URL does not look valid");return;}
    const filename=decodeURIComponent(parsed.pathname.split("/").pop()||"New download");
    const kind:FileKind=/\.(zip|rar|7z|tar)$/i.test(filename)?"archive":/\.(mp4|mkv|mov|webm)$/i.test(filename)?"video":"file";
    const item:DownloadItem={id:String(Date.now()),name:filename,kind,size:"Detecting…",downloaded:"0 MB",progress:0,status:"downloading",source:parsed.hostname,tint:"violet"};
    setDownloads(list=>[item,...list]);setSelected(item.id);setPage("downloads");setModal(false);setUrl("");setToast("Added to your download list");
  };

  const current=meta[page];
  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand-row"><img className="brand-logo" src={theme==="dark"?"/fuze-logo-light-text.svg":"/fuze-logo-dark-text.svg"} alt="FUZE"/></div>
      <button className="new-download-button" onClick={()=>setModal(true)}><Plus size={17} strokeWidth={2.5}/><span>New download</span><kbd>⌘ N</kbd></button>
      <nav className="side-nav">{groups.map(group=><div className="nav-group" key={group.title}><div className="nav-group-label">{group.title}</div>{group.items.map(item=>{const Icon=item.icon;return <button key={item.key} className={"nav-item "+(page===item.key?"active":"")} onClick={()=>setPage(item.key)}><Icon size={17} strokeWidth={1.8}/><span>{item.label}</span>{item.key==="downloads"&&<small className="nav-count">{downloads.length}</small>}{item.tag&&<small className="nav-tag">{item.tag}</small>}</button>;})}</div>)}</nav>
      <div className="sidebar-spacer"/>
      <div className="sidebar-storage"><div className="storage-top"><span>Storage used</span><b>68%</b></div><div className="storage-track"><span/></div><div className="storage-bottom"><span>421 GB used</span><span>1 TB</span></div></div>
      <button className={"nav-item settings-link "+(page==="settings"?"active":"")} onClick={()=>setPage("settings")}><Settings size={17}/><span>Settings</span></button>
      <div className="profile-card"><div className="avatar">YD</div><div className="profile-copy"><b>Yasith D.</b><span>Personal workspace</span></div><span className="profile-more"><MoreHorizontal size={17}/></span></div>
    </aside>

    <main className="main-area">
      <header className="topbar">
        <div className="breadcrumb"><span>Workspace</span><ChevronRight size={14}/><b>{current.title}</b></div>
        <div className="topbar-actions">
          <label className="search-box"><Search size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search downloads…"/><kbd>⌘ K</kbd></label>
          <IconButton className="theme-button" title="Toggle theme" aria-label="Toggle theme" onClick={()=>setTheme(theme==="dark"?"light":"dark")}>{theme==="dark"?<Sun size={17}/>:<Moon size={17}/>}</IconButton>
          <IconButton className="notification-button" title="Notifications" aria-label="Notifications" onClick={()=>setToast("You're all caught up")}><Bell size={17}/><i/></IconButton>
          <button className="help-button" onClick={()=>setToast("Help center coming soon")}><CircleHelp size={16}/><span>Help</span></button>
        </div>
      </header>

      <div className="content-scroll">
        <div className="page-heading"><div><div className="eyebrow"><i className="eyebrow-pulse"/> YOUR WORKSPACE</div><h1>{current.title}</h1><p>{current.subtitle}</p></div><div className="heading-actions"><Button variant="secondary" leadingIcon={<ListFilter size={16}/>} trailingIcon={<ChevronDown size={14}/>} onClick={()=>setExpanded(v=>!v)}>{expanded?"Show fewer":"Show more"}</Button><Button variant="primary" leadingIcon={<Plus size={17}/>} onClick={()=>setModal(true)}>Add download</Button></div></div>

        {page==="settings"?<section className="settings-panel">
          <SectionHeading className="section-heading" title="Appearance" description="Make FUZE feel right at home." />
          <div className="settings-row"><div className="setting-icon"><Sun size={18}/></div><div className="setting-copy"><b>Color theme</b><span>Choose how FUZE looks on this device.</span></div><div className="theme-select"><button className={theme==="dark"?"selected":""} onClick={()=>setTheme("dark")}><Moon size={15}/>Dark</button><button className={theme==="light"?"selected":""} onClick={()=>setTheme("light")}><Sun size={15}/>Light</button></div></div>
          <div className="settings-row"><div className="setting-icon cyan"><Zap size={18}/></div><div className="setting-copy"><b>Smart acceleration</b><span>Automatically optimize connections for each server.</span></div><span className="settings-status"><i className="live-dot"/>Enabled</span></div>
          <div className="settings-row"><div className="setting-icon purple"><ShieldCheck size={18}/></div><div className="setting-copy"><b>Security scanning</b><span>Scan completed files before opening.</span></div><span className="settings-status">Enabled</span></div>
          <div className="settings-row"><div className="setting-icon orange"><HardDrive size={18}/></div><div className="setting-copy"><b>Default download location</b><span>~/Downloads</span></div><Button variant="secondary" size="sm" onClick={()=>setToast("Folder picker will be connected to Tauri")}>Change folder</Button></div>
        </section>:page==="overview"||page==="downloads"||page==="completed"?<>
          <section className="metrics-grid">
            <div className="metric-card"><div className="metric-top"><span>Active downloads</span><span className="metric-icon purple"><CloudDownload size={17}/></span></div><div className="metric-value">{String(active).padStart(2,"0")}<small> / {String(downloads.length).padStart(2,"0")}</small></div><div className="metric-foot"><b className="metric-positive">↗ {active} running now</b><span>Across all sources</span></div></div>
            <div className="metric-card"><div className="metric-top"><span>Current speed</span><span className="metric-icon cyan"><Activity size={17}/></span></div><div className="metric-value">26.58<small> MB/s</small></div><div className="metric-foot"><b className="metric-positive">↗ 12.4%</b><span>vs. last session</span></div></div>
            <div className="metric-card"><div className="metric-top"><span>Downloaded today</span><span className="metric-icon blue"><ArrowDownToLine size={17}/></span></div><div className="metric-value">8.42<small> GB</small></div><div className="metric-foot"><span>Across {downloads.length} files</span><span>Resets at midnight</span></div></div>
            <div className="metric-card"><div className="metric-top"><span>Average efficiency</span><span className="metric-icon green"><Gauge size={17}/></span></div><div className="metric-value">{average}<small>%</small></div><div className="metric-foot"><b className="metric-positive"><Check size={13}/> Optimized</b><span>Smart acceleration</span></div></div>
          </section>
          <section className="dashboard-grid">
            <div className="panel downloads-panel">
              <div className="panel-heading"><div><div className="panel-title-row"><h2>{page==="completed"?"Finished downloads":"Active downloads"}</h2><span className="count-pill">{filtered.length}</span></div><p>Live progress from your current transfers</p></div><button className="text-button" onClick={()=>setPage("downloads")}>View all <ArrowUpRight size={14}/></button></div>
              <div className="download-table"><div className="table-head"><span>FILE NAME</span><span>PROGRESS</span><span>STATUS</span><span/></div>
                {filtered.filter(d=>page!=="completed"||d.status==="completed").slice(0,expanded?10:4).map(d=><motion.div layout key={d.id} className={"download-row "+(selected===d.id?"selected":"")} onClick={()=>setSelected(d.id)}>
                  <div className="file-cell"><FileGlyph kind={d.kind} tint={d.tint}/><div className="file-name-wrap"><b title={d.name}>{d.name}</b><span>{d.size}<i/> {d.source}</span></div></div>
                  <div className="progress-cell"><div className="progress-meta"><b>{d.progress}%</b><span>{d.downloaded}</span></div><div className="progress-track"><span className={d.status==="completed"?"complete":""} style={{width:d.progress+"%"}}/></div></div>
                  <div className="status-cell"><StatusBadge status={d.status} /></div>
                  <div className="row-action" onClick={e=>e.stopPropagation()}><IconButton size="sm" title={d.status==="downloading"?"Pause":"Resume"} aria-label={d.status==="downloading"?"Pause download":"Resume download"} onClick={()=>toggle(d.id)}>{d.status==="downloading"?<Pause size={14}/>:<Play size={14}/>}</IconButton><IconButton size="sm" title="More actions" aria-label="More download actions" onClick={()=>setToast("More download actions coming soon")}><MoreHorizontal size={16}/></IconButton></div>
                </motion.div>)}
                {filtered.length===0&&<div className="empty-state"><Search size={22}/><b>No matching downloads</b><span>Try another file name or clear your search.</span></div>}
              </div>
              <div className="panel-footer"><span><i className="live-dot"/>UPDATING IN REAL TIME</span><button onClick={()=>setPage("downloads")}>Open download manager <ArrowRight size={14}/></button></div>
            </div>
            <div className="panel speed-panel"><div className="panel-heading"><div><div className="panel-title-row"><h2>Transfer speed</h2><span className="live-badge">LIVE</span></div><p>Your network, at a glance</p></div><IconButton size="sm" aria-label="More transfer speed actions" onClick={()=>setToast("Speed chart refreshed")}><MoreHorizontal size={17}/></IconButton></div>
              <SpeedGauge/><div className="speed-stats"><div><span>Peak speed</span><b>42.86 <small>MB/s</small></b></div><div><span>Average</span><b>24.12 <small>MB/s</small></b></div></div><div className="network-line"><span><Wifi size={14}/>Network stable</span><span>Latency <b>24 ms</b></span></div>
            </div>
          </section>
          <section className="bottom-grid">
            <div className="panel chart-panel"><div className="panel-heading"><div><h2>Speed history</h2><p>Network throughput over the last 30 minutes</p></div><span className="range-label">LAST 30 MINUTES</span></div><div className="chart-legend"><span><i/>Download speed <b>26.58 MB/s</b></span><span>Peak <b>54.2 MB/s</b></span></div><div className="speed-chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData} margin={{top:8,right:4,left:-22,bottom:0}}><defs><linearGradient id="speedFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#8B5CF6" stopOpacity={.28}/><stop offset="100%" stopColor="#8B5CF6" stopOpacity={.01}/></linearGradient></defs><CartesianGrid stroke="var(--grid)" vertical={false}/><XAxis dataKey="time" axisLine={false} tickLine={false} tick={{fill:"var(--muted)",fontSize:10}} interval={2} dy={9}/><YAxis axisLine={false} tickLine={false} tick={{fill:"var(--muted)",fontSize:10}}/><Tooltip contentStyle={{background:"var(--tooltip)",border:"1px solid var(--line)",borderRadius:10,color:"var(--text)",fontSize:12}} formatter={(value)=>[String(value)+" MB/s","Speed"]}/><Area type="monotone" dataKey="speed" stroke="#9B7BFF" strokeWidth={2.2} fill="url(#speedFill)" activeDot={{r:4,fill:"#22D3EE",stroke:"var(--panel)"}}/></AreaChart></ResponsiveContainer></div></div>
            <div className="panel activity-panel"><div className="panel-heading"><div><h2>Recent activity</h2><p>Latest events in your workspace</p></div><button className="text-button" onClick={()=>setToast("Activity history is up to date")}>See all <ArrowUpRight size={14}/></button></div><div className="activity-list"><div className="activity-item"><span className="activity-icon success"><CheckCircle2 size={15}/></span><div><b>Download completed</b><span>Lightroom Presets Collection · 2 min ago</span></div><i/></div><div className="activity-item"><span className="activity-icon violet"><Zap size={15}/></span><div><b>Acceleration optimized</b><span>New connection route selected · 8 min ago</span></div><i/></div><div className="activity-item"><span className="activity-icon blue"><Pause size={15}/></span><div><b>Download paused</b><span>Product Launch Final · 14 min ago</span></div><i/></div></div></div>
          </section>
        </>:<section className="coming-workspace"><div className="coming-visual"><div className="coming-orbit orbit-one"/><div className="coming-orbit orbit-two"/><div className="coming-core"><img src="/fuze-icon.svg" alt=""/></div><Sparkles size={21} className="spark spark-one"/><Zap size={18} className="spark spark-two"/></div><span className="eyebrow"><i className="eyebrow-pulse"/> FUZE WORKSPACE</span><h2>{current.title}</h2><p>{page==="video"?"Paste a media page URL to discover available formats and quality options.":page==="queues"?"Build smart download groups and control how transfers run together.":page==="scheduler"?"Set download windows, bandwidth rules and automatic actions.":"A dedicated workspace for managing peer-to-peer transfers."}</p><button className="primary-button" onClick={()=>page==="video"?setToast("Paste a supported video page URL to begin"):setModal(true)}>{page==="video"?<Magnet size={16}/>:<Plus size={16}/>}{page==="video"?"Add media URL":"Create new"}</button></section>}
        <footer className="app-footer"><span>FUZE <b>0.1.0</b><i/>Split. Fuse. Done.</span><span><i className="footer-status"/>All systems operational <i/>Built for speed</span></footer>
      </div>
    </main>

    <AnimatePresence>{modal&&<motion.div className="modal-backdrop" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} onMouseDown={e=>{if(e.target===e.currentTarget)setModal(false);}}>
      <motion.div className="add-modal" initial={{opacity:0,y:18,scale:.97}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:12,scale:.98}} transition={{duration:.18}}>
        <div className="modal-top"><div className="modal-icon"><ArrowDownToLine size={20}/></div><IconButton onClick={()=>setModal(false)} aria-label="Close"><X size={18}/></IconButton></div>
        <div className="modal-heading"><h2>Add a download</h2><p>Drop a link. FUZE handles the rest.</p></div>
        <form onSubmit={addDownload}><label className="field-label" htmlFor="download-url">DOWNLOAD URL</label><div className="url-field"><Globe2 size={17}/><input id="download-url" autoFocus value={url} onChange={e=>setUrl(e.target.value)} placeholder="https://example.com/your-file.zip"/><button type="button" title="Paste from clipboard" onClick={()=>setToast("Clipboard access will be connected in Tauri")}><FolderOpen size={16}/></button></div><div className="modal-hint"><ShieldCheck size={14}/>Links are checked before the download starts.</div><div className="modal-actions"><Button type="button" variant="secondary" onClick={()=>setModal(false)}>Cancel</Button><Button type="submit" variant="primary" leadingIcon={<ArrowDownToLine size={16}/>}>Start download</Button></div></form>
      </motion.div>
    </motion.div>}</AnimatePresence>
    <AnimatePresence>{toast&&<motion.div className="toast" initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} exit={{opacity:0,y:8}}><CheckCircle2 size={16}/>{toast}</motion.div>}</AnimatePresence>
  </div>;
}
