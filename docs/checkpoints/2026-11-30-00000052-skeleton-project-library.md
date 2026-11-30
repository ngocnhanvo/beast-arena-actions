# 2026-11-30 — Skeleton Studio V2: persistent Project / Character / Animation folders

## Owner request
Add organized reusable folders for different projects or characters so users can save and reopen their rigs and frame animations later. Keep unlimited frames/joints, per-frame contact anchors, and existing Physics V2 game release unchanged.

## Repository / baseline
- PRIVATE main `b8465c75515d`, DRAFT PR #22 still independent and not merged; PUBLIC editor owns public preview route.
- PUBLIC V2 checkpoint 00000051, Pages release `fe2d0d12b8c372d016090137d96c2c330cedcfb9`.
- PUBLIC GitHub App has write permission; Private source not modified in this task.

## Implementation
- PUBLIC `static/skeleton-studio/library-v1.js`, commit `5f2efd9d8f60`: local folder hierarchy (Project → Character → Animation), create/rename/delete per level, clone character with all animations, clone an animation, switch among saved docs, separate localStorage keys per animation, export library JSON and real-path ZIP, non-destructive JSON/ZIP import. ZIP uses uncompressed UTF-8 entries + CRC32, no external CDN or API.
- PUBLIC HTML commit `ed613c0eb83d`: added full folder management interface, import/export and storage notice. PUBLIC editor integration commit `c2d0ba8aa11f`: existing skeleton JSON v1/v2 migrated into the first saved animation; editor persist delegates to library's active clip; switching changes visible document and clears undo stack to avoid cross-character edits.
- PUBLIC deploy workflow `f0c4e03fce52`, build workflow `1357db245f6b`, independent live verification workflow `2d8256ebb015` include `library-v1.js` alongside HTML and editor JS; no Godot build for standalone editor.
- Integration audit: 76 HTML IDs, 110 referenced UI ID expressions, zero missing IDs and duplicate IDs; script ordering is library before editor.
- Existing v1/v2 JSON import into a single animation remains available. Full library backup is distinct `beast-arena/skeleton-library-backup-v1` format.
- Exact names and timestamps are metadata; imported folders get new IDs and are ADDED, not merged/overwritten. One project/character/clip minimum is retained; deletes prompt confirmation and advise exporting ZIP.

## Storage / safety
Folders are **virtual** in browser localStorage on the current origin/device, not directories in GitHub. ZIP export yields actual project/character/animation.json folder paths for archival and cross-device transfer. Local browser cache clear, private browsing, or storage limits can destroy local changes; users MUST regularly export backup. No cloud sync/account/login and no private sprite images in Public.
- The staged proof checks HTML/JS, no `fetch(` and no embedded PNG. Native game source/art remains unchanged. No autonomous visual-art acceptance with `autocheck:false`.
- GitHub workflow runs and owner device manual usability are acceptance evidence separate from code commit. Confirm terminal deploy and HTTP steps before declaring LIVE.

## Continue
- VERIFIED PUBLIC deploy [#46365084300](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46365084300) terminal SUCCESS. Stage job 141668845683 and Pages job 141668945252 all steps SUCCESS, including safe restored approved Godot site artifact, 3-file editor packaging, and actual Pages deployment.
- VERIFIED independent live HTTP [#46365093885](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46365093885) terminal SUCCESS; job 141668847833 `Curl published URLs with bounded propagation retries` SUCCESS for HTML, editor JS, library JS and pinned original game/receipt.
- Public configuration/preflight run [#46365093735](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46365093735) preflight PASS, skipped Godot/game Pages as designed.
- Owner test: create two projects, multiple characters, Walk/Run clips, edit one, switch and return to verify independent state; export ZIP, import ZIP into clean browser / new device, verify every animation; check deletion and migration. No owner acceptance recorded yet.
- PRIVATE draft PR #22 still older and requires separate authorized sync. No game sprite release required.

**Trạng thái: PARTIAL — Pages and real HTTP PASS; owner browser folder-switching/ZIP roundtrip and Private draft sync are still pending.**
