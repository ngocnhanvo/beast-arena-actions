# 2026-11-30 — PUBLIC checkpoint 00000068 — source-locked ART-FIRST Idle ONE frame and 15 model pieces

## Owner request
The user explicitly switched from unsuccessful skeleton-first and RUN6 skin attempts to **"dựng bộ da Idle chuẩn 15 part dùng cho Skeleton Studio, không làm RUN6 trước."** Only one approved original Idle neutral source pose and matching art-derived 15-joint rig are authorized. The canonical 6-frame RUN model and real game are unchanged. No source-art or private artwork may enter PUBLIC git/Pages.

## PUBLIC source changes
Commit [`f16a55c91799c4f276524ee33f033f33a0c0609b`](https://github.com/ngocnhanvo/beast-arena-actions/commit/f16a55c91799c4f276524ee33f033f33a0c0609b) contains **only generic editor HTML/JS, skeleton-only JSON and code-level workflow guards**:
- New catalog entry `beast-arena/base-character/idle-art-first`; new skeleton-only `static/skeleton-studio/agent-workspaces/beast-arena/base-character/idle-art-first.json`: ONE frame ID `base-idle-art-first-f1`, 15 original anatomical joint IDs, coordinates fitted directly to source `362px/(362/80)`, `groundY=75`, 2 toe contacts. Existing canonical `run.json` byte-for-byte unchanged.
- New on-screen button `1. 🧍 Mở khung Idle 1 frame` uses existing agent-sync `Mở bản AI` flow, with user confirmation and separate `Beast Arena / Base Character / Idle art-first` library clip. No automatic overwrites of RUN6 or other clips.
- `skin-adjust.js` now recognizes LOCAL-only `skinCompatibility=ART_FIRST_IDLE_V1`, requires exactly 15 named body parts, `modelId` and `workspaceFrameId`. Only loads skin on exactly ONE matching Idle frame. On switching to RUN6, hides incompatible model and refuses export; per-model user offsets and width-preserving bone edits retained. Original static Idle reference pack support and legacy V4/V5 compatibility preserved.
- `ci/skin_pack_validator_smoke.cjs` synthetic marker `SKIN_ART_FIRST_IDLE_SINGLE_FRAME_GUARD_PASS`; Pages build checks one-frame skeleton and new button; live verifier checks new HTML/JS markers. **No private image, head pixels, PNG data URI or game sprite in PUBLIC repository**.

## PRIVATE art bundle/limits
PRIVATE draft PR [#26](https://github.com/ngocnhanvo/beast-arena/pull/26), source `tools/skin_pipeline/idle_art_first/{author_idle_first.py,segment_source_idle.py,export_original_idle.py,README_OWNER_VI.md}`. Source locked PRIVATE `art/source/base_idle_12_hd.aseprite` 12 frames 362x362 RGBA, first frame exact exported PNG SHA256 `120b9820219c4456c96b0cc82de2353ef2e5167c2a47fe2c4b59ac7d6320d183`. Actual owner-local model JSON `IDLE_ART_FIRST_15_PARTS_STUDIO_DRAFT.json` 156,042 bytes with 15 independent alpha PNG parts; at the neutral one pose source painted pixels recompose to **exact identical original RGBA: 0 changed pixels**. Separately editable full-geometry SVGs/PNG/ORA include inferred hidden surfaces, **NOT yet owner-art approved**, no claim that deformed limbs are beautiful/correct. Original Idle, all game clips unaffected.

PRIVATE ZIP 1,170,182 bytes and direct JSON plus 3-panel reference overlay delivered in current conversation and stored in owner private personal Library `/Beast Arena/Idle Art First 15 Parts 2026-11-30/`. No raw art in PUBLIC.

## Genuine workflow evidence
- [Editor-only Pages run #46435307220](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46435307220): **TERMINAL SUCCESS** stage & Pages publish. Source logs `SKIN_ART_FIRST_IDLE_SINGLE_FRAME_GUARD_PASS`, `SKIN_PACK_VALIDATOR_REGRESSION_PASS`, `PUBLIC_SKELETON_STUDIO_NO_PRIVATE_PIXELS_PASS`, immutable game `physics-v2/index.pck` SHA256 `d2a34cf5c25a1ad369f20780902174042908db537a4d7af1a7b4b11743495626`.
- [Real hosted verifier #46435307063](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46435307063): **TERMINAL SUCCESS**: actual hosted editor HTTP200 32,282 bytes, skin JS HTTP200 43,270 bytes, unchanged game and release receipt HTTP200, `SKELETON_STUDIO_LIVE_PASS_AND_GAME_PRESERVED`. Other triggered workflows skipped browser gameplay as out-of-scope; NOT false art/e2e claim.
- Verified no game rebuild, no RUN6 mutations, no owner art signoff.

## Required continuation
Owner opens https://ngocnhanvo.github.io/beast-arena-actions/skeleton-studio/ Ctrl+F5; press `1. 🧍 Mở khung Idle 1 frame`; accept user confirmation, select PRIVATE `IDLE_ART_FIRST_15_PARTS_STUDIO_DRAFT.json` in `↻ Nạp bộ da HD mới`, opt into `🎨 Xem da Idle 15 mảnh (nháp)`. Inspect one frame source/rest at 80px and zoom; drag selected yellow arm/leg handles, report where hidden shoulder/hip/elbow/knee surfaces look bad. Correct source authoring PNG/SVG on PRIVATE branch then deliver a new one-frame pack. **Do not initiate RUN02 or RUN6 until owner accepts neutral+limited drag**, no sprite game deployment. `autocheck:false`.

**Trạng thái: PARTIAL — art-first Idle one-frame import and Pages technical PASS, owner drag/quality review pending; actual final skin/art remains UNAPPROVED.**
