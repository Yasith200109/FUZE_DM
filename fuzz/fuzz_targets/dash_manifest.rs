//! A DASH manifest, as a site serves it, through variant listing and download planning.
#![no_main]

use libfuzzer_sys::fuzz_target;
use fuze_engine::Url;
use fuze_engine::fuzzing::dash_manifest;

fuzz_target!(|text: &str| {
    let url = Url::parse("https://cdn.example.com/video/manifest.mpd").expect("valid URL");
    dash_manifest(text, &url);
});
