# 2026-11-30 — Draggable layered skin editing in Skeleton Studio (local-private assets)

## Owner need and grounded baseline
Owner asked how to manually drag hands/feet/limbs into correct positions on the **rendered character**, because independent AI-generated raster contact sheets look smooth but violate the agreed movement logic. Existing Skeleton Studio can drag joint points, but cannot grab layers of a flattened PNG. The source-based PRIVATE Idle was already segmented into 15 identifiable parts in checkpoint PRIVATE #00000052; most source-private parts were occluded in Idle and are explicitly **ART FAIL / NOT APPROVED** on Run.

Read AGENTS.md / docs/START_HERE.md and latest checkpoints in both repos before modifying. PUBLIC baseline was cp00000057, last strict live Pages #46371859713 / #46371859689 terminal success for same approved Physics V2 artifact, preserved source SHA `fe2d0d12b8c372d016090137d96c2c330cedcfb9`. PRIVATE HEAD before this feature `07fc53289599`, PRIVATE game unchanged.

## Implementation
- PUBLIC `static/skeleton-studio/skin-adjust.js` commit `84c8fd7df881` (latest `540ba0144b31`): browser-local input schema `beast-arena/local-skin-parts-pack-v1`, decodes individually masked local PNGs into parts with rest joint anchors, renders them on the exact current frame positions, near/far compositing order and per-frame optional art offsets. No fetch/network and **no PRIVATE PNG bytes in Public**.
- PUBLIC HTML `static/skeleton-studio/index.html` `3d55dcf604c8`: right-side `07 / Sửa chân tay trên hình da` with one-file local model picker, 2 edit modes (move pose joints vs offset skin part), per-part select, rotation, scale, optional skeleton overlay and 80px PNG/current atlas/adjusted-motion JSON exports. Canvas mode button `🎨 Sửa da kéo thả` changes the existing center stage to art pointer handles without losing frame selector.
- PUBLIC editor `editor-v2.js` commit `65ba15a4e918`: exposes `getFrameIndex` and a post-render event for the drag module. A drag preview updates only in memory; pointerup calls existing `SkeletonStudioAgentBridge.applyRemote`, which snapshots a single undo step and persists through the existing library. The underlying 15-joint skeleton remains owner/AI source-of-truth.
- Edits: `Sửa tư thế` translates the selected part's end joint and its descendants (subject to stance contact protection) on **current frame**; art follows joints. `Căn da` modifies current frame optional `skinParts[partId]={dx,dy,rotation,scale}` without touching joint coordinates; adjustable separately. No limb identity swapping or silent ungrounding. This is a MANUAL correction interface, **not** an automatic full IK or unsegmented PNG editor.
- Export: native PNG and all-frames atlas are composited directly with Canvas2D from locally decoded parts, not an SVG-image nested resource chain. JSON exports include pose changes + optional `skinParts`; art images remain local and absent from the JSON by design.
- PUBLIC editor-only deploy workflow `bfff06168974` and future full-game payload `a42393a27dd4` now ship `skin-adjust.js`. Dedicated strict live HTTP verifier `afeef4733537` requires actual HTML controls + editor bridge + separate JS URL and NO embedded Idle pixels. Later asset fix `540ba0144b31` requires fresh terminal deploy + HTTP proof.

## PRIVATE model pack handoff
- PRIVATE `art/skins/base_human/idle_parts_local_editor_pack.review.json` commit `02a857d84356`: 125,333-byte model bundle with 15 individual transparent RGBA cutouts and anatomical rest joint data based on owner-provided original Idle screenshot calibration; contains private art bytes and MUST NEVER be copied to this PUBLIC repository/Pages. Also available as a user-downloadable conversation artifact `/mnt/data/beast_arena_idle_skin_parts_PRIVATE.json` (verify runtime path in a new conversation) and personal Library `/Beast Arena/Skin Lab Editor Sources/`.
- The local skin pack is DRAFT/ART FAIL because the single Idle pose omits hidden surfaces when limbs move. This drag tool lets the owner correct pose position and art offsets; does **not** manufacture missing surfaces, preserve pixel-perfect approved Idle on Run, or convert flattened generated images automatically to layered parts.
- Pack content is stored in browser localStorage for convenience on that device. The Studio does not upload it, and the Public repo contains only generic JS/HTML.

## Evidence / owner acceptance boundary
- Local generic JS syntax inspected via `node --check` during source authoring; no native Godot engine/visual-art acceptance tests are authorized (`autocheck:false`). The owner must assess pointer behavior and actual drag intuitiveness on their desktop.
- GitHub editor deploy/latest strict marker run IDs: record terminal runs after receiving them, without equating code commit with published art.
- Owner manual use: open `/skeleton-studio/`, choose run clip, open the PRIVATE `idle_parts_local_editor_pack.review.json` as local file in right panel, click the center **Sửa da kéo thả** button, choose pose vs skin offset, click a visible body part and drag, rotate/scale using controls; export PNG or JSON; undo through existing Studio. Confirm F1/F2 right toe and F4/F5 left toe don't move. Visual art approval is distinct.

## Remaining issues
- The current PRIVATE Idle source-cutout pack still shows missing rear limb surfaces under big rotations; owner/artist must complete true closed vector parts for good RUN appearance.
- This MVP does not support automatic isolation of a single flattened AI PNG. For that, an owner must provide segmented PNG/SVG layers or use manual mask/region editing in a later scope.
- No full IK joint-length constraint solver for manual pose drags; base contacts/identity are retained, but changes can alter bone lengths and need owner motion review. No PRIVATE game sprite replacement or deployment.

**Trạng thái: PARTIAL — source/editor shipped; final Pages/HTTP proof and manual owner drag/art review pending; full vector skin source not yet approved.**
