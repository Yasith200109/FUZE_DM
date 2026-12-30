import { useMemo, useState } from "react";
import { ArrowDownToLine, ArrowUpDown, CheckCircle2, File, FileArchive, FileAudio, FileImage, FileVideo, Search, SlidersHorizontal, Trash2 } from "lucide-react";
import { StatusBadge } from "../ui";
import "./download-library.css";

export type LibraryStatus = "downloading" | "queued" | "paused" | "completed" | "failed";
export type LibraryKind = "video" | "archive" | "image" | "audio" | "file";
export interface LibraryDownload {
  id: string;
  name: string;
  kind: LibraryKind;
  size: string;
  downloaded: string;
  progress: number;
  status: LibraryStatus;
  source: string;
  tint: string;
}
interface DownloadLibraryProps {
  downloads: LibraryDownload[];
  mode: "all" | "completed";
  onOpen: (id: string) => void;
  onRemove: (id: string) => void;
  onAdd: () => void;
}
type Filter = "all" | LibraryStatus;
type Sort = "recent" | "name" | "progress";
function IconForFile({kind}:{kind:LibraryKind}) {
  const props={size:19,strokeWidth:1.8};
  if(kind==="video") return <FileVideo {...props}/>;
  if(kind==="archive") return <FileArchive {...props}/>;
  if(kind==="audio") return <FileAudio {...props}/>;
  if(kind==="image") return <FileImage {...props}/>;
  return <File {...props}/>;
}
export function DownloadLibrary({downloads,mode,onOpen,onRemove,onAdd}:DownloadLibraryProps) {
  const [query,setQuery]=useState("");
  const [filter,setFilter]=useState<Filter>(mode==="completed"?"completed":"all");
  const [sort,setSort]=useState<Sort>("recent");
  const counts={all:downloads.length,downloading:downloads.filter(item=>item.status==="downloading").length,queued:downloads.filter(item=>item.status==="queued").length,paused:downloads.filter(item=>item.status==="paused").length,completed:downloads.filter(item=>item.status==="completed").length,failed:downloads.filter(item=>item.status==="failed").length};
  const visible=useMemo(()=>{
    let items=downloads.filter(item=>(mode!=="completed"||item.status==="completed")&&(filter==="all"||item.status===filter)&&(!query.trim()||(item.name+" "+item.source).toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())));
    if(sort==="name") items=[...items].sort((a,b)=>a.name.localeCompare(b.name));
    if(sort==="progress") items=[...items].sort((a,b)=>b.progress-a.progress);
    return items;
  },[downloads,mode,filter,query,sort]);
  const totalCompleted=counts.completed;
  return <section className="download-library">
    <div className="library-summary">
      <div className="library-summary-copy">
        <span className="library-eyebrow"><i/> {mode==="completed"?"FINISHED TRANSFERS":"YOUR DOWNLOAD COLLECTION"}</span>
        <h2>{mode==="completed"?"Ready when you are.":"Every file, organized."}</h2>
        <p>{mode==="completed"?"Review completed downloads and open their details.":"Search, filter and inspect every download in one clean workspace."}</p>
      </div>
      <div className="library-summary-stats">
        <div><span>Total files</span><b>{downloads.length.toString().padStart(2,"0")}</b></div>
        <div><span>Completed</span><b>{totalCompleted.toString().padStart(2,"0")}</b></div>
        <div><span>In progress</span><b>{(counts.downloading+counts.queued+counts.paused).toString().padStart(2,"0")}</b></div>
      </div>
    </div>
    <div className="library-card">
      <div className="library-toolbar">
        <div className="library-filter-tabs" role="group" aria-label="Filter downloads">
          {(mode==="completed"?[
            {value:"completed" as const,label:"Completed",count:counts.completed}
          ]:[
            {value:"all" as const,label:"All files",count:counts.all},
            {value:"downloading" as const,label:"Active",count:counts.downloading},
            {value:"queued" as const,label:"Queued",count:counts.queued},
            {value:"paused" as const,label:"Paused",count:counts.paused},
            {value:"completed" as const,label:"Completed",count:counts.completed},
            {value:"failed" as const,label:"Failed",count:counts.failed}
          ]).map(tab=><button type="button" key={tab.value} className={filter===tab.value?"active":""} aria-pressed={filter===tab.value} onClick={()=>setFilter(tab.value)}>{tab.label}<span>{tab.count}</span></button>)}
        </div>
        <div className="library-tools">
          <label className="library-search"><Search size={15}/><input value={query} onChange={event=>setQuery(event.target.value)} placeholder="Search files or sources…" aria-label="Search files"/>{query&&<button type="button" onClick={()=>setQuery("")} aria-label="Clear search">×</button>}</label>
          <label className="library-sort"><SlidersHorizontal size={14}/><span>Sort</span><select value={sort} onChange={event=>setSort(event.target.value as Sort)} aria-label="Sort files"><option value="recent">Recently added</option><option value="name">Name A–Z</option><option value="progress">Progress</option></select><ArrowUpDown size={13}/></label>
        </div>
      </div>
      <div className="library-list-head"><span>FILE</span><span>PROGRESS</span><span>STATUS</span><span>ACTIONS</span></div>
      <div className="library-file-list">
        {visible.map(item=><article className="library-file-row" key={item.id}>
          <button type="button" className="library-file-main" onClick={()=>onOpen(item.id)} aria-label={"Open details for "+item.name}>
            <span className={"library-file-icon "+item.tint}><IconForFile kind={item.kind}/></span>
            <span className="library-file-copy"><b title={item.name}>{item.name}</b><small>{item.size}<i/>{item.source}</small></span>
          </button>
          <div className="library-progress"><div><b>{item.progress}%</b><span>{item.downloaded}</span></div><i><b className={item.status==="completed"?"complete":""} style={{width:item.progress+"%"}}/></i></div>
          <div className="library-status"><StatusBadge status={item.status}/></div>
          <div className="library-row-actions"><button type="button" onClick={()=>onOpen(item.id)} aria-label={"View "+item.name} title="View details"><ArrowDownToLine size={15}/></button><button type="button" className="remove" onClick={()=>onRemove(item.id)} aria-label={"Remove "+item.name} title="Remove from list"><Trash2 size={15}/></button></div>
        </article>)}
        {visible.length===0&&<div className="library-empty">
          {mode==="completed"?<CheckCircle2 size={27}/>:<File size={27}/>}
          <b>{query?"No matching files":mode==="completed"?"No completed downloads yet":"Your library is waiting"}</b>
          <span>{query?"Try another search term or change the status filter.":mode==="completed"?"Finished downloads will appear here when the engine completes them.":"Add a download to start building your collection."}</span>
          {query&&<button type="button" onClick={()=>{setQuery("");setFilter(mode==="completed"?"completed":"all");}}>Clear search</button>}
          {!query&&mode==="all"&&<button type="button" onClick={onAdd}>Add a download</button>}
        </div>}
      </div>
      <footer className="library-foot"><span><i/> LOCAL PREVIEW WORKSPACE · NO FILES ARE MOVED ON DISK</span><small>{visible.length} of {mode==="completed"?counts.completed:downloads.length} files shown</small></footer>
    </div>
  </section>;
}
