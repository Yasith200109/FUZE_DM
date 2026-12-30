# FUZE Phase 4 — Add URL and Video Grabber

Phase 4 replaces the basic URL placeholder and Video Grabber landing screen with two structured frontend workflows. Both continue to use the existing FUZE design tokens, shared controls, dark/light theme variables and responsive layouts.

## Add a download URL

- Accepts complete HTTP and HTTPS URLs only.
- Rejects malformed URLs, non-web protocols and URLs containing embedded credentials.
- Shows the parsed source hostname after local syntax validation.
- Suggests a filename from the final URL path segment, decodes it safely and strips filesystem-invalid characters.
- Allows the filename to be edited before the item is added.
- Displays a clear preview-mode boundary. The action adds a local item only; it does not make a network request or start a transfer.
- File type is inferred from common filename extensions for the local list preview.

## Video Grabber workspace

- Dedicated URL input and local HTTP/HTTPS syntax validation.
- Clearable input, invalid-state feedback and a source-host confirmation after validation.
- Quality choices for 2160p, 1080p, 720p and audio-only output.
- MP4 and WebM container selection for video profiles, with corresponding illustrative codec labels.
- Output summary includes sample duration profile, estimated size, codec and selected container.
- Queue preview creates a clearly nonfunctional local download-list item so the selection journey can be explored.
- Layout adapts to compact windows and respects reduced-motion preferences.

## Data and integration boundary

No remote media page is contacted. A valid URL only confirms that it can be parsed locally; it does not prove the source is supported, public, accessible or extractable. Quality rows, codec labels and file-size estimates are illustrative presets for a notional 10-minute clip, not detected source metadata.

No media extraction, stream inspection, downloading, transcoding, clipboard access or native file operations are performed in this phase. The native engine must later provide typed commands/events for source analysis, available format enumeration, transfer creation and progress reporting. Any extractor should follow applicable platform terms, copyright and access restrictions, and must not attempt to bypass DRM or access controls.

## Suggested verification

1. Add URL rejects empty, malformed, non-HTTP(S) and credential-bearing URLs.
2. Add URL accepts a well-formed HTTP(S) URL, previews its hostname and suggests an editable safe filename.
3. Video Grabber accepts valid URL syntax, offers all four sample profiles and switches MP4/WebM output labels correctly.
4. Selecting audio switches the output to M4A and hides the video-container choice.
5. Queue preview adds a local item and returns to Downloads with an explicit preview toast.
6. Dark/light themes, narrow layouts, keyboard focus and reduced-motion settings remain usable.
7. Confirm UI copy never describes preview information as live metadata or a real transfer.
