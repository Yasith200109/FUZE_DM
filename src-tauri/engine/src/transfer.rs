//! One download from probe to final rename.
use crate::{names, Engine, Event, Record, Segment, State};
use futures_util::StreamExt;
use reqwest::header::{ACCEPT_ENCODING, CONTENT_DISPOSITION, CONTENT_LENGTH, CONTENT_RANGE, ETAG, IF_RANGE, LAST_MODIFIED, RANGE};
use reqwest::StatusCode;
use std::io::SeekFrom;
use std::path::PathBuf;
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::Arc;
use std::time::Duration;
use tokio::io::{AsyncSeekExt, AsyncWriteExt};
use tokio::time::Instant;
use tokio_util::sync::CancellationToken;

/// Segments smaller than this are not worth another connection.
const MIN_SEGMENT: u64 = 256 * 1024;
const RETRIES: u32 = 4;

#[derive(Default)]
pub struct Limiter {
    rate: AtomicU64,
    next: tokio::sync::Mutex<Option<Instant>>,
}

impl Limiter {
    pub fn set(&self, rate: u64) {
        self.rate.store(rate, Ordering::Relaxed);
    }
    async fn take(&self, bytes: usize) {
        let rate = self.rate.load(Ordering::Relaxed);
        if rate == 0 {
            return;
        }
        let wake = {
            let mut next = self.next.lock().await;
            let now = Instant::now();
            let start = next.map_or(now, |n| n.max(now));
            *next = Some(start + Duration::from_secs_f64(bytes as f64 / rate as f64));
            start
        };
        tokio::time::sleep_until(wake).await;
    }
}

struct Probe {
    total: Option<u64>,
    ranges: bool,
    etag: Option<String>,
    last_modified: Option<String>,
    name: Option<String>,
}

async fn probe(engine: &Engine, url: &str) -> Result<Probe, String> {
    let response = engine
        .client
        .get(url)
        .header(RANGE, "bytes=0-0")
        .header(ACCEPT_ENCODING, "identity")
        .send()
        .await
        .map_err(|e| format!("Could not reach the server: {e}"))?;
    let status = response.status();
    let header = |name| response.headers().get(name).and_then(|v| v.to_str().ok()).map(str::to_string);
    let range_total = header(CONTENT_RANGE).and_then(|v| v.rsplit('/').next()?.parse::<u64>().ok());
    let (total, ranges) = match status {
        StatusCode::PARTIAL_CONTENT => (range_total, range_total.is_some()),
        // An empty file cannot satisfy any range.
        StatusCode::RANGE_NOT_SATISFIABLE if range_total == Some(0) => (Some(0), false),
        s if s.is_success() => (header(CONTENT_LENGTH).and_then(|v| v.parse().ok()), false),
        s => return Err(format!("The server answered {s}.")),
    };
    Ok(Probe {
        total,
        ranges,
        etag: header(ETAG).filter(|e| !e.starts_with("W/")),
        last_modified: header(LAST_MODIFIED),
        name: header(CONTENT_DISPOSITION).and_then(|v| names::from_disposition(&v)),
    })
}

fn plan(total: Option<u64>, ranges: bool, connections: u32) -> Vec<Segment> {
    match total {
        Some(total) if ranges && total > 0 => {
            let count = u64::from(connections).min(total.div_ceil(MIN_SEGMENT)).max(1);
            let size = total / count;
            (0..count)
                .map(|i| Segment { start: i * size, end: if i == count - 1 { total } else { (i + 1) * size }, done: 0 })
                .collect()
        }
        _ => vec![Segment { start: 0, end: total.unwrap_or(u64::MAX), done: 0 }],
    }
}

struct Part {
    url: String,
    path: PathBuf,
    validator: Option<String>,
    ranged: bool,
    start: u64,
    end: u64,
}

enum Failure {
    Retry(String),
    Fatal(String),
}

async fn fetch(engine: Arc<Engine>, part: Part, done: Arc<AtomicU64>, cancel: CancellationToken) -> Result<(), String> {
    let mut attempt = 0;
    loop {
        let before = done.load(Ordering::SeqCst);
        let result = tokio::select! {
            r = fetch_once(&engine, &part, &done) => r,
            _ = cancel.cancelled() => return Ok(()),
        };
        match result {
            Ok(()) => return Ok(()),
            Err(Failure::Fatal(m)) => return Err(m),
            Err(Failure::Retry(m)) => {
                attempt = if done.load(Ordering::SeqCst) > before { 1 } else { attempt + 1 };
                if attempt > RETRIES {
                    return Err(m);
                }
                tokio::select! {
                    _ = tokio::time::sleep(Duration::from_millis(400 << attempt)) => {}
                    _ = cancel.cancelled() => return Ok(()),
                }
            }
        }
    }
}

async fn fetch_once(engine: &Engine, part: &Part, done: &AtomicU64) -> Result<(), Failure> {
    let disk = |e: std::io::Error| Failure::Fatal(format!("Disk error: {e}"));
    if !part.ranged {
        done.store(0, Ordering::SeqCst); // cannot continue a plain stream
    }
    let offset = part.start + done.load(Ordering::SeqCst);
    if offset >= part.end {
        return Ok(());
    }
    let mut request = engine.client.get(&part.url).header(ACCEPT_ENCODING, "identity");
    if part.ranged {
        request = request.header(RANGE, format!("bytes={}-{}", offset, part.end - 1));
        if let Some(v) = &part.validator {
            request = request.header(IF_RANGE, v);
        }
    }
    let response = request.send().await.map_err(|e| Failure::Retry(format!("Connection failed: {e}")))?;
    let status = response.status();
    if status.is_server_error() || status == StatusCode::TOO_MANY_REQUESTS {
        return Err(Failure::Retry(format!("The server answered {status}.")));
    }
    if part.ranged {
        let expected = format!("bytes {offset}-");
        let matches = response.headers().get(CONTENT_RANGE).and_then(|v| v.to_str().ok()).is_some_and(|v| v.starts_with(&expected));
        if status != StatusCode::PARTIAL_CONTENT || !matches {
            return Err(Failure::Fatal("The file on the server changed or stopped accepting resume. Remove it and add it again.".into()));
        }
    } else if !status.is_success() {
        return Err(Failure::Fatal(format!("The server answered {status}.")));
    }

    let mut file = tokio::fs::OpenOptions::new().write(true).open(&part.path).await.map_err(disk)?;
    file.seek(SeekFrom::Start(offset)).await.map_err(disk)?;
    let mut position = offset;
    let mut stream = response.bytes_stream();
    while let Some(chunk) = stream.next().await {
        let chunk = chunk.map_err(|e| Failure::Retry(format!("Connection lost: {e}")))?;
        let take = (part.end - position).min(chunk.len() as u64) as usize;
        engine.limiter.take(take).await;
        file.write_all(&chunk[..take]).await.map_err(disk)?;
        // tokio buffers writes: flush before counting the bytes as written.
        file.flush().await.map_err(disk)?;
        position += take as u64;
        done.store(position - part.start, Ordering::SeqCst);
        if position >= part.end {
            break;
        }
    }
    if part.end != u64::MAX && position < part.end {
        return Err(Failure::Retry("The connection ended early.".into()));
    }
    Ok(())
}

/// Ok(true) = finished, Ok(false) = stopped on request.
pub async fn run(engine: &Arc<Engine>, id: &str, cancel: &CancellationToken) -> Result<bool, String> {
    let mut record = engine.get(id).ok_or("Unknown download.")?;
    engine.set_state(id, State::Downloading, None);
    let probe = tokio::select! {
        p = probe(engine, &record.url) => p?,
        _ = cancel.cancelled() => return Ok(false),
    };

    let same_file = !record.segments.is_empty()
        && probe.ranges
        && record.resumable
        && record.total_bytes == probe.total
        && record.etag == probe.etag
        && record.last_modified == probe.last_modified
        && record.part_path().is_file();

    if !same_file {
        if record.segments.is_empty() {
            // First start: now that headers are known, pick the final name.
            if let (false, Some(name)) = (record.fixed_name, probe.name.as_deref()) {
                let taken: Vec<PathBuf> = engine.list().iter().filter(|r| r.id != id).map(Record::path).collect();
                record.file_name = names::unique(&record.destination, &names::sanitize(name), &taken);
            }
            std::fs::OpenOptions::new()
                .write(true)
                .create_new(true)
                .open(record.part_path())
                .map_err(|e| format!("Cannot create the file: {e}"))?;
        }
        record.segments = plan(probe.total, probe.ranges, record.connections);
        let file = std::fs::OpenOptions::new()
            .write(true)
            .create(true)
            .truncate(true)
            .open(record.part_path())
            .map_err(|e| format!("Cannot create the file: {e}"))?;
        if let Some(total) = probe.total {
            if let Err(e) = file.set_len(total) {
                drop(file);
                let _ = std::fs::remove_file(record.part_path());
                return Err(format!("Not enough disk space: {e}"));
            }
        }
    }

    record.total_bytes = probe.total;
    record.resumable = probe.ranges;
    record.etag = probe.etag.clone();
    record.last_modified = probe.last_modified.clone();
    record.received_bytes = record.segments.iter().map(|s| s.done).sum();
    let snapshot = record.clone();
    engine.update(id, |r| {
        r.file_name = snapshot.file_name;
        r.segments = snapshot.segments;
        r.total_bytes = snapshot.total_bytes;
        r.resumable = snapshot.resumable;
        r.etag = snapshot.etag;
        r.last_modified = snapshot.last_modified;
        r.received_bytes = snapshot.received_bytes;
    });
    engine.save();

    let counters: Vec<Arc<AtomicU64>> = record.segments.iter().map(|s| Arc::new(AtomicU64::new(s.done))).collect();
    let stop = cancel.child_token();
    let mut workers = tokio::task::JoinSet::new();
    if probe.total != Some(0) {
        for (segment, done) in record.segments.iter().zip(&counters) {
            let part = Part {
                url: record.url.clone(),
                path: record.part_path(),
                validator: record.etag.clone().or_else(|| record.last_modified.clone()),
                ranged: probe.ranges,
                start: segment.start,
                end: segment.end,
            };
            workers.spawn(fetch(engine.clone(), part, done.clone(), stop.clone()));
        }
    }

    let part_path = record.part_path();
    let mut ticker = tokio::time::interval(Duration::from_millis(500));
    ticker.tick().await;
    let (mut last_bytes, mut last_time, mut speed, mut ticks) = (record.received_bytes, Instant::now(), 0f64, 0u32);
    let mut failure = None;

    // Counts are read BEFORE the data is synced, so a saved offset is never ahead of the disk.
    let checkpoint = |sync: bool| {
        let counts: Vec<u64> = counters.iter().map(|c| c.load(Ordering::SeqCst)).collect();
        let synced = sync && std::fs::OpenOptions::new().write(true).open(&part_path).and_then(|f| f.sync_data()).is_ok();
        if synced {
            engine.update(id, |r| {
                for (s, n) in r.segments.iter_mut().zip(&counts) {
                    s.done = *n;
                }
            });
            engine.save();
        }
        counts.iter().sum::<u64>()
    };

    loop {
        tokio::select! {
            joined = workers.join_next() => match joined {
                None => break,
                Some(Ok(Ok(()))) => {}
                Some(Ok(Err(message))) => { failure.get_or_insert(message); stop.cancel(); }
                Some(Err(error)) => { failure.get_or_insert(error.to_string()); stop.cancel(); }
            },
            _ = ticker.tick() => {
                ticks += 1;
                let received = checkpoint(ticks % 4 == 0);
                let elapsed = last_time.elapsed().as_secs_f64().max(0.001);
                let current = received.saturating_sub(last_bytes) as f64 / elapsed;
                speed = if speed == 0.0 { current } else { speed * 0.6 + current * 0.4 };
                (last_bytes, last_time) = (received, Instant::now());
                if let Some(r) = engine.update(id, |r| { r.received_bytes = received; r.bytes_per_second = speed as u64; }) {
                    (engine.sink)(Event::Progress(r));
                }
            }
        }
    }

    let received = checkpoint(true);
    engine.update(id, |r| r.received_bytes = received);
    if let Some(message) = failure {
        return Err(message);
    }
    if cancel.is_cancelled() {
        return Ok(false);
    }
    if probe.total.is_some_and(|t| t != received) {
        return Err("The downloaded size does not match the server's size.".into());
    }
    // Never overwrite a file that appeared while downloading.
    let mut name = record.file_name.clone();
    if record.path().exists() {
        std::fs::rename(&part_path, record.destination.join(format!("{name}.fuzedone"))).map_err(|e| e.to_string())?;
        name = names::unique(&record.destination, &name, &[]);
        std::fs::rename(record.destination.join(format!("{}.fuzedone", record.file_name)), record.destination.join(&name)).map_err(|e| e.to_string())?;
    } else {
        std::fs::rename(&part_path, record.path()).map_err(|e| format!("Could not finish the file: {e}"))?;
    }
    engine.update(id, |r| {
        r.file_name = name;
        r.total_bytes = Some(received);
    });
    Ok(true)
}
