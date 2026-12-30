//! FUZE download engine: segmented HTTP(S) downloads with pause, resume and crash recovery.
mod names;
mod transfer;

use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::path::PathBuf;
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{Arc, Mutex, Weak};
use std::time::{Duration, SystemTime, UNIX_EPOCH};
use tokio::sync::Semaphore;
use tokio_util::sync::CancellationToken;

pub use names::sanitize;

pub const MAX_CONNECTIONS: u32 = 32;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum State {
    Queued,
    Downloading,
    Paused,
    Completed,
    Failed,
    Cancelled,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct Segment {
    pub start: u64,
    /// Exclusive. `u64::MAX` when the size is unknown.
    pub end: u64,
    pub done: u64,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Record {
    pub id: String,
    pub url: String,
    pub file_name: String,
    pub destination: PathBuf,
    pub total_bytes: Option<u64>,
    pub received_bytes: u64,
    pub state: State,
    pub message: Option<String>,
    pub resumable: bool,
    pub connections: u32,
    pub added_at: u64,
    pub etag: Option<String>,
    pub last_modified: Option<String>,
    pub segments: Vec<Segment>,
    #[serde(default)]
    pub bytes_per_second: u64,
    /// True when the caller chose the name, so the server's suggestion is ignored.
    pub fixed_name: bool,
}

impl Record {
    pub fn path(&self) -> PathBuf {
        self.destination.join(&self.file_name)
    }
    pub fn part_path(&self) -> PathBuf {
        self.destination.join(format!("{}.fuzepart", self.file_name))
    }
}

#[derive(Debug, Default, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Request {
    pub url: String,
    pub file_name: Option<String>,
    pub destination: Option<String>,
    pub max_connections: Option<u32>,
}

#[derive(Clone, Debug)]
pub enum Event {
    Progress(Record),
    State(Record),
}

pub type Sink = Arc<dyn Fn(Event) + Send + Sync>;

struct Job {
    record: Record,
    cancel: CancellationToken,
    task: Option<tokio::task::JoinHandle<()>>,
}

pub struct Engine {
    this: Weak<Engine>,
    jobs: Mutex<HashMap<String, Job>>,
    state_file: PathBuf,
    default_dir: PathBuf,
    sink: Sink,
    client: reqwest::Client,
    slots: Arc<Semaphore>,
    limiter: transfer::Limiter,
    serial: AtomicU64,
    /// Serialises pause/resume/cancel so that one partial file never has two writers.
    control: tokio::sync::Mutex<()>,
    save_lock: Mutex<()>,
}

fn now_ms() -> u64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_millis() as u64).unwrap_or(0)
}

impl Engine {
    pub fn open(data_dir: PathBuf, default_dir: PathBuf, sink: Sink) -> Result<Arc<Self>, String> {
        std::fs::create_dir_all(&data_dir).map_err(|e| e.to_string())?;
        let state_file = data_dir.join("downloads.json");
        let mut records: Vec<Record> = match std::fs::read(&state_file) {
            Ok(bytes) => match serde_json::from_slice(&bytes) {
                Ok(list) => list,
                Err(_) => {
                    // Keep the unreadable file for inspection instead of overwriting it.
                    let _ = std::fs::rename(&state_file, state_file.with_extension("corrupt"));
                    Vec::new()
                }
            },
            Err(_) => Vec::new(),
        };
        for r in &mut records {
            r.bytes_per_second = 0;
            if matches!(r.state, State::Downloading | State::Queued) {
                r.state = State::Paused;
            }
        }
        let client = reqwest::Client::builder()
            .user_agent("FUZE/0.1")
            .connect_timeout(Duration::from_secs(20))
            .read_timeout(Duration::from_secs(30))
            .build()
            .map_err(|e| e.to_string())?;
        let jobs = records
            .into_iter()
            .map(|r| (r.id.clone(), Job { record: r, cancel: CancellationToken::new(), task: None }))
            .collect();
        Ok(Arc::new_cyclic(|this| Self {
            this: this.clone(),
            jobs: Mutex::new(jobs),
            state_file,
            default_dir,
            sink,
            client,
            slots: Arc::new(Semaphore::new(5)),
            limiter: transfer::Limiter::default(),
            serial: AtomicU64::new(0),
            control: tokio::sync::Mutex::new(()),
            save_lock: Mutex::new(()),
        }))
    }

    pub fn list(&self) -> Vec<Record> {
        let mut all: Vec<Record> = self.jobs.lock().unwrap().values().map(|j| j.record.clone()).collect();
        all.sort_by(|a, b| b.added_at.cmp(&a.added_at).then(b.id.cmp(&a.id)));
        all
    }

    pub fn get(&self, id: &str) -> Option<Record> {
        self.jobs.lock().unwrap().get(id).map(|j| j.record.clone())
    }

    /// Bytes per second across all downloads; 0 means unlimited.
    pub fn set_speed_limit(&self, limit: u64) {
        self.limiter.set(limit);
    }

    pub fn start(&self, request: Request) -> Result<String, String> {
        let url = url::Url::parse(request.url.trim()).map_err(|_| "That is not a valid URL.".to_string())?;
        if !matches!(url.scheme(), "http" | "https") {
            return Err("Only http and https links are supported.".into());
        }
        let destination = match request.destination.as_deref().map(str::trim) {
            Some(d) if PathBuf::from(d).is_absolute() => PathBuf::from(d),
            Some(d) if !d.is_empty() => return Err("The destination must be a full folder path.".into()),
            _ => self.default_dir.clone(),
        };
        std::fs::create_dir_all(&destination).map_err(|e| format!("Cannot create the folder: {e}"))?;
        let chosen = request.file_name.as_deref().map(str::trim).filter(|n| !n.is_empty());
        let added_at = now_ms();
        let id = format!("{added_at:x}-{}", self.serial.fetch_add(1, Ordering::Relaxed));
        let record = {
            let mut jobs = self.jobs.lock().unwrap();
            let taken: Vec<PathBuf> = jobs.values().map(|j| j.record.path()).collect();
            let base = sanitize(&chosen.map(str::to_string).unwrap_or_else(|| names::from_url(&url)));
            let record = Record {
                id: id.clone(),
                url: url.to_string(),
                file_name: names::unique(&destination, &base, &taken),
                destination,
                total_bytes: None,
                received_bytes: 0,
                state: State::Queued,
                message: None,
                resumable: false,
                connections: request.max_connections.unwrap_or(8).clamp(1, MAX_CONNECTIONS),
                added_at,
                etag: None,
                last_modified: None,
                segments: Vec::new(),
                bytes_per_second: 0,
                fixed_name: chosen.is_some(),
            };
            jobs.insert(id.clone(), Job { record: record.clone(), cancel: CancellationToken::new(), task: None });
            record
        };
        self.save();
        (self.sink)(Event::State(record));
        self.spawn(&id);
        Ok(id)
    }

    fn spawn(&self, id: &str) {
        let Some(engine) = self.this.upgrade() else { return };
        let mut jobs = self.jobs.lock().unwrap();
        let Some(job) = jobs.get_mut(id) else { return };
        let cancel = CancellationToken::new();
        job.cancel = cancel.clone();
        let id = id.to_string();
        job.task = Some(tokio::spawn(async move {
            let permit = tokio::select! {
                p = engine.slots.clone().acquire_owned() => p.ok(),
                _ = cancel.cancelled() => None,
            };
            if permit.is_none() {
                return;
            }
            match transfer::run(&engine, &id, &cancel).await {
                Ok(true) => engine.set_state(&id, State::Completed, None),
                Ok(false) => {} // paused or cancelled: the caller sets the state
                Err(message) => engine.set_state(&id, State::Failed, Some(message)),
            }
        }));
    }

    async fn stop(&self, id: &str) -> Result<(), String> {
        let task = {
            let mut jobs = self.jobs.lock().unwrap();
            let job = jobs.get_mut(id).ok_or("Unknown download.")?;
            job.cancel.cancel();
            job.task.take()
        };
        if let Some(task) = task {
            let _ = task.await;
        }
        Ok(())
    }

    pub async fn pause(&self, id: &str) -> Result<(), String> {
        let _guard = self.control.lock().await;
        self.stop(id).await?;
        if matches!(self.get(id).map(|r| r.state), Some(State::Queued | State::Downloading)) {
            self.set_state(id, State::Paused, None);
        }
        Ok(())
    }

    pub async fn resume(&self, id: &str) -> Result<(), String> {
        let _guard = self.control.lock().await;
        let state = self.get(id).ok_or("Unknown download.")?.state;
        if !matches!(state, State::Paused | State::Failed) {
            return Ok(());
        }
        self.stop(id).await?;
        self.set_state(id, State::Queued, None);
        self.spawn(id);
        Ok(())
    }

    /// Removes a download from the list. Partial data is deleted; finished files are kept.
    pub async fn cancel(&self, id: &str) -> Result<(), String> {
        let _guard = self.control.lock().await;
        self.stop(id).await?;
        let Some(mut record) = self.jobs.lock().unwrap().remove(id).map(|j| j.record) else {
            return Ok(());
        };
        if record.state != State::Completed {
            // Only a download that got as far as creating its partial file owns it.
            if !record.segments.is_empty() {
                let _ = std::fs::remove_file(record.part_path());
            }
        }
        record.state = State::Cancelled;
        record.bytes_per_second = 0;
        self.save();
        (self.sink)(Event::State(record));
        Ok(())
    }

    fn update(&self, id: &str, change: impl FnOnce(&mut Record)) -> Option<Record> {
        let mut jobs = self.jobs.lock().unwrap();
        let job = jobs.get_mut(id)?;
        change(&mut job.record);
        Some(job.record.clone())
    }

    fn set_state(&self, id: &str, state: State, message: Option<String>) {
        let record = self.update(id, |r| {
            r.state = state;
            r.message = message;
            r.bytes_per_second = 0;
        });
        if let Some(record) = record {
            self.save();
            (self.sink)(Event::State(record));
        }
    }

    fn save(&self) {
        let _guard = self.save_lock.lock().unwrap();
        let records = self.list();
        let temp = self.state_file.with_extension("tmp");
        let written = serde_json::to_vec_pretty(&records)
            .map_err(std::io::Error::other)
            .and_then(|bytes| {
                use std::io::Write;
                let mut file = std::fs::File::create(&temp)?;
                file.write_all(&bytes)?;
                file.sync_all()?;
                std::fs::rename(&temp, &self.state_file)
            });
        if let Err(error) = written {
            eprintln!("fuze: could not save the download list: {error}");
        }
    }
}
