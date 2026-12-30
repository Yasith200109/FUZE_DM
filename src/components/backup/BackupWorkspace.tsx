import { useRef, useState } from "react";
import { Archive, CheckCircle2, Download, FileJson, HardDrive, ShieldCheck, Upload } from "lucide-react";

export interface BackupPayload {
  app: "FUZE";
  schemaVersion: 1;
  createdAt: string;
  data: {
    preferences: Record<string, unknown>;
    downloads: unknown[];
    activities: unknown[];
    removedDownloads: unknown[];
    queues: unknown[];
  };
}
type Props = {
  preferences: unknown;
  downloads: unknown[];
  activities: unknown[];
  removedDownloads: unknown[];
  queues: unknown[];
  onImport: (payload: BackupPayload) => void;
  onToast: (message: string) => void;
};
const panel: React.CSSProperties = { background:"var(--panel)", border:"1px solid var(--line)", borderRadius:14, padding:20, minWidth:0 };
const button: React.CSSProperties = { display:"inline-flex", alignItems:"center", justifyContent:"center", gap:8, minHeight:40, padding:"0 14px", borderRadius:9, border:"1px solid var(--line-strong)", background:"var(--panel-soft)", color:"var(--text)", fontSize:12, fontWeight:700, cursor:"pointer" };
function isObject(value: unknown): value is Record<string, unknown> { return !!value && typeof value === "object" && !Array.isArray(value); }
function validateBackup(value: unknown): value is BackupPayload {
  if (!isObject(value) || value.app !== "FUZE" || value.schemaVersion !== 1 || !isObject(value.data)) return false;
  const data=value.data;
  return isObject(data.preferences) && Array.isArray(data.downloads) && Array.isArray(data.activities) && Array.isArray(data.removedDownloads) && Array.isArray(data.queues);
}
export function BackupWorkspace({preferences,downloads,activities,removedDownloads,queues,onImport,onToast}:Props) {
  const inputRef=useRef<HTMLInputElement>(null);
  const [busy,setBusy]=useState(false);
  const [fileName,setFileName]=useState("");
  const [summary,setSummary]=useState("");
  const exportBackup=()=>{
    const payload:BackupPayload={app:"FUZE",schemaVersion:1,createdAt:new Date().toISOString(),data:{
      preferences:(isObject(preferences)?preferences:{}) as Record<string,unknown>,
      downloads,activities,removedDownloads,queues
    }};
    const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json"});
    const url=URL.createObjectURL(blob);
    const anchor=document.createElement("a");
    anchor.href=url; anchor.download="fuze-backup-"+new Date().toISOString().slice(0,10)+".json";
    document.body.appendChild(anchor); anchor.click(); anchor.remove(); URL.revokeObjectURL(url);
    setSummary("Backup exported successfully.");
    onToast("FUZE backup exported");
  };
  const importBackup=async(file?:File)=>{
    if(!file)return;
    setBusy(true);setFileName(file.name);setSummary("");
    try{
      if(file.size>10*1024*1024) throw new Error("Backup file exceeds the 10 MB safety limit.");
      const parsed:unknown=JSON.parse(await file.text());
      if(!validateBackup(parsed)) throw new Error("This file is not a supported FUZE backup (schema version 1).");
      onImport(parsed);
      setSummary("Backup validated and restored. Existing preview workspace data was replaced.");
    }catch(error){setSummary(error instanceof Error?error.message:"Unable to read this backup file.");}
    finally{setBusy(false);if(inputRef.current)inputRef.current.value="";}
  };
  const rows=[["Preferences",1],["Downloads",downloads.length],["Activity events",activities.length],["Recently removed",removedDownloads.length],["Queues",queues.length]] as const;
  return <section style={{display:"grid",gap:16,paddingBottom:20}}>
    <div style={{...panel,display:"flex",alignItems:"center",gap:16,background:"linear-gradient(120deg,rgba(124,58,237,.12),rgba(34,211,238,.06))"}}>
      <div style={{width:48,height:48,display:"grid",placeItems:"center",borderRadius:13,background:"rgba(124,58,237,.16)",color:"var(--fuze-accent)"}}><HardDrive size={24}/></div>
      <div style={{minWidth:0}}><div style={{fontSize:15,fontWeight:800,color:"var(--text)"}}>Workspace backup</div><p style={{margin:"5px 0 0",fontSize:11,color:"var(--muted)",lineHeight:1.6}}>Keep a portable copy of your preferences and local preview workspace data.</p></div>
    </div>
    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(230px,1fr))",gap:14}}>
      <div style={panel}>
        <div style={{display:"flex",alignItems:"center",gap:9,color:"var(--fuze-accent)"}}><Download size={18}/><b style={{fontSize:13,color:"var(--text)"}}>Export backup</b></div>
        <p style={{fontSize:11,color:"var(--muted)",lineHeight:1.7,minHeight:54}}>Create a versioned JSON file containing current preferences, download preview records, activity, recently removed items and queues.</p>
        <button type="button" style={{...button,background:"var(--fuze-accent)",color:"#fff",borderColor:"var(--fuze-accent)"}} onClick={exportBackup}><Archive size={15}/>Export JSON</button>
      </div>
      <div style={panel}>
        <div style={{display:"flex",alignItems:"center",gap:9,color:"var(--fuze-accent)"}}><Upload size={18}/><b style={{fontSize:13,color:"var(--text)"}}>Restore backup</b></div>
        <p style={{fontSize:11,color:"var(--muted)",lineHeight:1.7,minHeight:54}}>Validate a FUZE JSON backup before replacing the current local preview workspace. Invalid or unsupported files are rejected.</p>
        <input ref={inputRef} type="file" accept=".json,application/json" hidden onChange={event=>void importBackup(event.target.files?.[0])}/>
        <button type="button" style={button} disabled={busy} onClick={()=>inputRef.current?.click()}><FileJson size={15}/>{busy?"Validating…":"Choose backup file"}</button>
        {fileName&&<div style={{marginTop:9,fontSize:10,color:"var(--muted)"}}>{fileName}</div>}
      </div>
    </div>
    <div style={panel}>
      <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:14}}><ShieldCheck size={17} color="var(--fuze-accent)"/><b style={{fontSize:12,color:"var(--text)"}}>Included in this backup</b></div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(135px,1fr))",gap:9}}>
        {rows.map(([label,count])=><div key={label} style={{padding:12,border:"1px solid var(--line)",borderRadius:9,background:"var(--panel-soft)"}}><div style={{fontSize:10,color:"var(--muted)"}}>{label}</div><strong style={{display:"block",marginTop:5,fontSize:18,color:"var(--text)"}}>{count}</strong></div>)}
      </div>
      {summary&&<div role="status" style={{display:"flex",alignItems:"flex-start",gap:8,marginTop:13,padding:11,borderRadius:8,background:"var(--panel-soft)",fontSize:11,color:"var(--text)"}}><CheckCircle2 size={15} color="var(--fuze-accent)"/>{summary}</div>}
      <p style={{margin:"14px 0 0",fontSize:10,lineHeight:1.7,color:"var(--muted)"}}>Security: imports are limited to 10 MB and must match FUZE schema version 1. Restore replaces the current preview data. No remote upload occurs. Native engine state, actual downloaded file contents, scheduler rules and torrent session data are not included.</p>
    </div>
  </section>;
}
