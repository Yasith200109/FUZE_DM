//! Turns untrusted names (server headers, URLs, user input) into safe file names.
use std::path::{Path, PathBuf};

pub fn sanitize(raw: &str) -> String {
    let last = raw.rsplit(['/', '\\']).next().unwrap_or("");
    let clean: String = last
        .chars()
        .map(|c| if c.is_control() || "<>:\"|?*".contains(c) { '_' } else { c })
        .collect();
    let mut name = clean.trim().trim_start_matches('.').trim_end_matches(['.', ' ']).to_string();
    while name.len() > 180 {
        name.pop();
    }
    let stem = name.split('.').next().unwrap_or("").to_ascii_uppercase();
    let reserved = matches!(stem.as_str(), "CON" | "PRN" | "AUX" | "NUL")
        || (stem.len() == 4 && (stem.starts_with("COM") || stem.starts_with("LPT")) && stem.as_bytes()[3].is_ascii_digit());
    if reserved {
        name.insert(0, '_');
    }
    if name.is_empty() { "download".into() } else { name }
}

pub fn from_disposition(header: &str) -> Option<String> {
    let mut plain = None;
    for part in header.split(';').map(str::trim) {
        let Some((key, value)) = part.split_once('=') else { continue };
        let value = value.trim().trim_matches('"');
        if key.eq_ignore_ascii_case("filename*") {
            let encoded = value.rsplit("''").next().unwrap_or(value);
            return Some(percent_encoding::percent_decode_str(encoded).decode_utf8_lossy().into_owned());
        }
        if key.eq_ignore_ascii_case("filename") {
            plain = Some(value.to_string());
        }
    }
    plain
}

pub fn from_url(url: &url::Url) -> String {
    let last = url.path_segments().and_then(|mut s| s.next_back()).unwrap_or("");
    percent_encoding::percent_decode_str(last).decode_utf8_lossy().into_owned()
}

/// Returns `name`, or `name (2)`, ... so that neither the file nor its partial exists.
pub fn unique(dir: &Path, name: &str, taken: &[PathBuf]) -> String {
    let (stem, ext) = match name.rfind('.') {
        Some(i) if i > 0 => (&name[..i], &name[i..]),
        _ => (name, ""),
    };
    let mut candidate = name.to_string();
    let mut n = 2;
    loop {
        let path = dir.join(&candidate);
        if !path.exists() && !dir.join(format!("{candidate}.fuzepart")).exists() && !taken.contains(&path) {
            return candidate;
        }
        candidate = format!("{stem} ({n}){ext}");
        n += 1;
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn blocks_traversal_and_reserved_names() {
        assert_eq!(sanitize("../../etc/passwd"), "passwd");
        assert_eq!(sanitize("..\\..\\.bashrc"), "bashrc");
        assert_eq!(sanitize("CON.txt"), "_CON.txt");
        assert_eq!(sanitize("a:b?.zip"), "a_b_.zip");
        assert_eq!(sanitize(".."), "download");
    }
    #[test]
    fn reads_disposition() {
        assert_eq!(from_disposition("attachment; filename=\"a.zip\"").unwrap(), "a.zip");
        assert_eq!(from_disposition("attachment; filename=x; filename*=UTF-8''%E2%9C%93.txt").unwrap(), "✓.txt");
    }
}
