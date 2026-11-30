# 2026-11-30 — PUBLIC checkpoint 00000071 — Independent neutral frontal T-pose 15-part workspace

## Owner specifically changed art strategy
Do NOT repeatedly patch the source-accurate flattened Idle pose's cutout parts. The approved Idle is ONLY a style reference (peach cel shade, faceless bald, black rounded outlines, shorts). All skin geometry and bone coordinates must be from an entirely **NEW front-facing T-pose with straight legs and arms held horizontally**, then animation only AFTER owner signs off original rest body and joint moves. No RUN6, original Idle, game/PCK changes.

Latest AGENTS.md, START_HERE.md and PUBLIC checkpoint 00000070 plus PRIVATE cp00000066 and actual head/run state read first.

## PUBLIC code-only separate-workspace work
Commit [`6cdde54e`](https://github.com/ngocnhanvo/beast-arena-actions/commit/6cdde54ef2b8ca72b7f05e063cfeb0a2e4eecb4e) adds:
- New PUBLIC skeleton-only catalog id `beast-arena/base-character/neutral-tpose`, new document `static/skeleton-studio/agent-workspaces/beast-arena/base-character/neutral-tpose.json`. Exactly ONE frame id `base-neutral-tpose-f1`, 15 complete original anatomical right/left joint labels. `facing=front`, right limb located to screen LEFT, straight legs, T arms. Original Idle clip and original canonical RUN6 `run.json` retained.
- Studio extra button `1. Mở khung T-pose mới (chính diện, tay ngang, chân thẳng)`; old Idle opener separately available for comparison, uses same existing explicit confirmation flow and separate clip in browser local library.
- Local-only art skin mode `ART_FIRST_NEUTRAL_V1` with `artSurfaceMode=NEUTRAL_COMPLETE_VECTOR_PARTS_V1`; validates exactly 15 canonical part IDs and `modelId/workspaceFrameId`. Strict single frame match means import cannot accidentally apply to old Idle or RUN6. Model-specific corrections still scoped, but no original PRIVATE PNG or data URI in PUBLIC JS/HTML/asset.
- `static/skeleton-studio/index.html`, `skin-adjust.js`, catalog, editor-only Pages script and strict hosted JS verifier updated only for new mode. No Godot sprites/art/pipeline changes.

## Actual negative and recovery
- First editor-only Pages [#46447780081](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46447780081) FAILED due Python CI `skin` reference before source read, fixed in [`bded849f`](https://github.com/ngocnhanvo/beast-arena-actions/commit/bded849fcc2c139bd623b4769c4d7d53a994a79b).
- Second editor Pages [#46448132406](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46448132406) FAILED due standalone validator extraction now calling out-of-scope `isArtFirstIdlePack`. Fixed `validatePack` pure to be extractable in [`66e4773d`](https://github.com/ngocnhanvo/beast-arena-actions/commit/66e4773d32565f3a400a1dd2b4c22d6c8ef3365a), synthetic mode tests still retained.
- Latest editor-only Pages [#46448340561](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46448340561) stage+publish both TERMINAL SUCCESS (SKIN_ART_FIRST_NEUTRAL_TPOSE_SAFE_WORKSPACE_PASS, SKIN_PACK_VALIDATOR_REGRESSION_PASS, PUBLIC_SKELETON_STUDIO_NO_PRIVATE_PIXELS_PASS, approved original game PCK SHA256 d2a34cf5c25a1ad369f20780902174042908db537a4d7af1a7b4b11743495626 immutable). Real hosted [#46448340317](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46448340317) TERMINAL SUCCESS: editor HTML HTTP200 33601 bytes, skin JS HTTP200 51730 bytes, new T-pose workspace one frame HTTP200, old RUN6 six frames/Idle one frame unchanged and available, game and release receipt HTTP200, SKELETON_STUDIO_LIVE_PASS_AND_GAME_PRESERVED. Human art acceptance STILL PENDING.

## PRIVATE assets and art proof, never PUBLIC
PRIVATE draft [PR #27](https://github.com/ngocnhanvo/beast-arena/pull/27) author file `tools/skin_pipeline/neutral_tpose_first/build_neutral_tpose.py` + master SVG and README, generates **15 independently drawn original 480×480 vector body parts** (full underpaint and distinct outlines) and source `NEUTRAL_TPOSE_15_PARTS_STUDIO_DRAFT.json` ~105 KB with all private image data. Editable 15 SVGs and 15 PNGs, ORA, 80 native preview and owner review image inside ZIP (~512 KB). The original approved Idle was style reference only, not a source of mask pixels or its bone pose. User-local files in current conversation and private Library `/Beast Arena/Neutral Tpose 15-Part Draft 2026-11-30/`.

## Owner next action / BLOCKER
After Pages terminal SUCCESS: Ctrl+F5 https://ngocnhanvo.github.io/beast-arena-actions/skeleton-studio/, select `Mở khung T-pose mới`, confirm Base Character / Neutral T-pose (one frame), import local JSON via `↻ Nạp bộ da HD mới`, click `🎨 Xem da T-pose 15 mảnh (nháp)`. Inspect silhouette and drag hand/elbow or knee in the live tool; owner `autocheck:false` is responsible for actual visual signoff. Correct fresh SVG parts before Run02. Do not treat hypothetical later motion approval as done. No game deploy.

**Trạng thái: PARTIAL — new code-only 1-frame T-pose workflow created, only owner skin-art approval and later animation (hosted release PASS).**
