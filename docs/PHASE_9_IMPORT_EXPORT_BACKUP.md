# Phase 9 — Import, Export, Backup & Restore

## Delivered
- Backup & Restore workspace added to primary navigation.
- Versioned FUZE JSON export containing preferences, download preview records, activity events, recently removed records and queue definitions.
- Import validates the FUZE identifier, schema version and required collection/object shapes before applying data.
- Imports are capped at 10 MB and malformed or unsupported backups are rejected.
- Restore replaces the current preview workspace after successful validation.

## Data boundary
This is a frontend backup of browser preview state only. It does not include actual downloaded file bytes, native engine tasks, scheduler rules held inside the scheduler component, torrent session state, secrets or OS-level configuration. It does not upload data to a server. Native backup/restore will need a versioned Rust/Tauri storage contract and migration tests.

## Manual verification
1. Change preferences and add/pause/remove preview downloads.
2. Export a JSON backup and confirm it downloads.
3. Change workspace state, then import the backup and confirm the preview state is restored.
4. Try malformed JSON, a different app identifier, an unsupported schema version and a file larger than 10 MB; each must be rejected without replacing current state.
5. Run `npm run build`.
