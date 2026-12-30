// No console window on Windows release builds.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use fuze_engine::{Engine, Event, Record, Request, State as DownloadState};
use serde::Serialize;
use std::sync::Arc;
use tauri::{AppHandle, Emitter, Manager, State};
use tauri_plugin_opener::OpenerExt;

type Shared<'a> = State<'a, Arc<Engine>>;

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct Progress {
    download_id: String,
    received_bytes: u64,
    total_bytes: Option<u64>,
    bytes_per_second: u64,
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct StateChange {
    download_id: String,
    state: DownloadState,
    message: Option<String>,
}

fn forward(app: &AppHandle, event: Event) {
    let result = match event {
        Event::Progress(r) => app.emit(
            "engine:progress",
            Progress { download_id: r.id, received_bytes: r.received_bytes, total_bytes: r.total_bytes, bytes_per_second: r.bytes_per_second },
        ),
        Event::State(r) => app.emit("engine:state", StateChange { download_id: r.id, state: r.state, message: r.message }),
    };
    if let Err(error) = result {
        eprintln!("fuze: could not send an event: {error}");
    }
}

#[tauri::command]
fn get_status() -> serde_json::Value {
    serde_json::json!({
        "mode": "native",
        "state": "connected",
        "version": env!("CARGO_PKG_VERSION"),
        "checkedAt": "",
        "capabilities": {
            "httpDownloads": true, "pauseResume": true, "segmentedTransfers": true,
            "filesystem": true, "bitTorrent": false, "mediaExtraction": false,
            "clipboard": false, "notifications": false, "scheduler": false
        }
    })
}

#[tauri::command]
fn list_downloads(engine: Shared) -> Vec<Record> {
    engine.list()
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct Started {
    download_id: String,
}

#[tauri::command]
async fn start_download(engine: Shared<'_>, request: Request) -> Result<Started, String> {
    engine.start(request).map(|download_id| Started { download_id })
}

#[tauri::command]
async fn pause_download(engine: Shared<'_>, download_id: String) -> Result<(), String> {
    engine.pause(&download_id).await
}

#[tauri::command]
async fn resume_download(engine: Shared<'_>, download_id: String) -> Result<(), String> {
    engine.resume(&download_id).await
}

#[tauri::command]
async fn cancel_download(engine: Shared<'_>, download_id: String) -> Result<(), String> {
    engine.cancel(&download_id).await
}

#[tauri::command]
fn set_speed_limit(engine: Shared, bytes_per_second: u64) {
    engine.set_speed_limit(bytes_per_second)
}

/// Takes an id, not a path, so the web view cannot open arbitrary files.
#[tauri::command]
fn show_in_folder(app: AppHandle, engine: Shared, download_id: String) -> Result<(), String> {
    let record = engine.get(&download_id).ok_or("Unknown download.")?;
    let path = if record.path().is_file() { record.path() } else { record.part_path() };
    app.opener().reveal_item_in_dir(path).map_err(|e| e.to_string())
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            let handle = app.handle().clone();
            let data = app.path().app_data_dir()?;
            // Linux systems without XDG user folders have no "download dir".
            let downloads = app.path().download_dir().or_else(|_| app.path().home_dir().map(|home| home.join("Downloads")))?.join("Fuze");
            let engine = tauri::async_runtime::block_on(async {
                Engine::open(data, downloads, Arc::new(move |event| forward(&handle, event)))
            })?;
            app.manage(engine);
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            get_status,
            list_downloads,
            start_download,
            pause_download,
            resume_download,
            cancel_download,
            set_speed_limit,
            show_in_folder
        ])
        .run(tauri::generate_context!())
        .expect("error while running FUZE");
}
