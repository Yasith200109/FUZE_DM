use fuze_engine::{Engine, Request, State};
use std::sync::atomic::{AtomicBool, AtomicUsize, Ordering};
use std::sync::Arc;
use std::time::Duration;
use tokio::io::{AsyncReadExt, AsyncWriteExt};

struct Server {
    url: String,
    ranged: Arc<AtomicUsize>,
}

async fn serve(body: Arc<Vec<u8>>, ranges: bool, delay_ms: u64, fail_first: bool) -> Server {
    let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
    let url = format!("http://{}/file.bin", listener.local_addr().unwrap());
    let ranged = Arc::new(AtomicUsize::new(0));
    let counter = ranged.clone();
    let failed = Arc::new(AtomicBool::new(!fail_first));
    tokio::spawn(async move {
        loop {
            let (mut socket, _) = listener.accept().await.unwrap();
            let (body, counter, failed) = (body.clone(), counter.clone(), failed.clone());
            tokio::spawn(async move {
                let mut buffer = vec![0; 4096];
                let n = socket.read(&mut buffer).await.unwrap_or(0);
                let head = String::from_utf8_lossy(&buffer[..n]).to_lowercase();
                let range = head.lines().find_map(|l| l.strip_prefix("range: bytes=")).and_then(|v| {
                    let (a, b) = v.trim().split_once('-')?;
                    Some((a.parse::<usize>().ok()?, b.parse::<usize>().ok()?))
                });
                let (status, slice, extra) = match range {
                    Some((a, b)) if ranges => {
                        counter.fetch_add(1, Ordering::SeqCst);
                        let b = b.min(body.len() - 1);
                        ("206 Partial Content", &body[a..=b], format!("Content-Range: bytes {a}-{b}/{}\r\n", body.len()))
                    }
                    _ => ("200 OK", &body[..], String::new()),
                };
                let header = format!("HTTP/1.1 {status}\r\nContent-Length: {}\r\n{extra}ETag: \"v1\"\r\nConnection: close\r\n\r\n", slice.len());
                if socket.write_all(header.as_bytes()).await.is_err() {
                    return;
                }
                let drop_early = slice.len() > 1 && !failed.swap(true, Ordering::SeqCst);
                let slice = if drop_early { &slice[..slice.len() / 2] } else { slice };
                for chunk in slice.chunks(16 * 1024) {
                    if socket.write_all(chunk).await.is_err() {
                        return;
                    }
                    if delay_ms > 0 {
                        tokio::time::sleep(Duration::from_millis(delay_ms)).await;
                    }
                }
            });
        }
    });
    Server { url, ranged }
}

fn body(len: usize) -> Arc<Vec<u8>> {
    Arc::new((0..len).map(|i| (i.wrapping_mul(31) ^ (i >> 11)) as u8).collect())
}

fn engine(dir: &std::path::Path) -> Arc<Engine> {
    Engine::open(dir.join("data"), dir.join("out"), Arc::new(|_| {})).unwrap()
}

async fn wait_for(engine: &Engine, id: &str, state: State) {
    for _ in 0..600 {
        let record = engine.get(id).unwrap();
        if record.state == state {
            return;
        }
        assert!(record.state != State::Failed, "failed: {:?}", record.message);
        tokio::time::sleep(Duration::from_millis(50)).await;
    }
    panic!("timed out waiting for {state:?}");
}

fn add(engine: &Engine, url: &str) -> String {
    engine.start(Request { url: url.into(), max_connections: Some(8), ..Default::default() }).unwrap()
}

#[tokio::test]
async fn segmented_download_is_identical() {
    let dir = tempfile::tempdir().unwrap();
    let data = body(5 * 1024 * 1024 + 17);
    let server = serve(data.clone(), true, 0, false).await;
    let e = engine(dir.path());
    let id = add(&e, &server.url);
    wait_for(&e, &id, State::Completed).await;
    assert_eq!(std::fs::read(e.get(&id).unwrap().path()).unwrap(), *data);
    assert_eq!(server.ranged.load(Ordering::SeqCst), 9, "probe + 8 segments");
}

#[tokio::test]
async fn pause_then_resume_after_restart() {
    let dir = tempfile::tempdir().unwrap();
    let data = body(4 * 1024 * 1024);
    let server = serve(data.clone(), true, 30, false).await;
    let first = engine(dir.path());
    let id = add(&first, &server.url);
    tokio::time::sleep(Duration::from_millis(400)).await;
    first.pause(&id).await.unwrap();
    let paused = first.get(&id).unwrap();
    assert_eq!(paused.state, State::Paused);
    assert!(paused.received_bytes > 0 && paused.received_bytes < data.len() as u64);
    drop(first);
    let second = engine(dir.path());
    assert_eq!(second.get(&id).unwrap().received_bytes, paused.received_bytes);
    second.resume(&id).await.unwrap();
    wait_for(&second, &id, State::Completed).await;
    assert_eq!(std::fs::read(second.get(&id).unwrap().path()).unwrap(), *data);
}

#[tokio::test]
async fn server_without_ranges_and_dropped_connections() {
    for (ranges, drop_first) in [(false, false), (true, true), (false, true)] {
        let dir = tempfile::tempdir().unwrap();
        let data = body(1024 * 1024);
        let server = serve(data.clone(), ranges, 0, drop_first).await;
        let e = engine(dir.path());
        let id = add(&e, &server.url);
        wait_for(&e, &id, State::Completed).await;
        assert_eq!(std::fs::read(e.get(&id).unwrap().path()).unwrap(), *data);
    }
}

#[tokio::test]
async fn never_overwrites_and_cancel_cleans_up() {
    let dir = tempfile::tempdir().unwrap();
    std::fs::create_dir_all(dir.path().join("out")).unwrap();
    std::fs::write(dir.path().join("out/file.bin"), b"mine").unwrap();
    let server = serve(body(2 * 1024 * 1024), true, 50, false).await;
    let e = engine(dir.path());
    let id = add(&e, &server.url);
    assert_eq!(e.get(&id).unwrap().file_name, "file (2).bin");
    tokio::time::sleep(Duration::from_millis(300)).await;
    e.cancel(&id).await.unwrap();
    assert!(e.get(&id).is_none());
    assert_eq!(std::fs::read(dir.path().join("out/file.bin")).unwrap(), b"mine");
    assert_eq!(std::fs::read_dir(dir.path().join("out")).unwrap().count(), 1);
}

#[tokio::test]
async fn rejects_other_schemes() {
    let dir = tempfile::tempdir().unwrap();
    let e = engine(dir.path());
    assert!(e.start(Request { url: "file:///etc/passwd".into(), ..Default::default() }).is_err());
}
