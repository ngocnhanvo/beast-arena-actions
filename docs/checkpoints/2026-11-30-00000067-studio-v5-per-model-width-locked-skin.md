# 2026-11-30 — PUBLIC checkpoint 00000067 — Pose-aware RUN6 model-specific edits and width-locked transforms (V5)

## Scope and verified finding
User expects **real 15×6 editable body skin inside Skeleton Studio**, not outside generated frame strips. Source V4 was loadable but had two real technical flaws:
- `transform` used `ctx.scale(ratio,ratio)`; changing limb length inflated width as well.
- `frame.skinParts` adjustments had no source pack identity, so saved V4 art dx/dy/rotation/scale could apply accidentally to V5 on the same RUN6 workspace. Selecting a near joint could also be intercepted by an unrelated frontmost part.

## PUBLIC code-only fix
Commit [`f7ce8a6d`](https://github.com/ngocnhanvo/beast-arena-actions/commit/f7ce8a6d524c52348063f0763fa1c90a28b503ee) modifies only the Skin Studio UI/JS and bounded code-only source smoke/live markers:
1. `skin-adjust.js` transforms pose-aware parts in the source bone axis: length scaling is axial `newLength/restLength`, cross-axis scaling stays `1/sourcePixelsPerNativeUnit`, keeping calf/forearm volume when joints move. `applyPartTransform` is used for both Canvas preview and PNG/atlas export. Inverse coordinate picking mirrors that exact transform.
2. New `pack.modelId` optional safe identifier. When `skinCompatibility=POSE_AWARE_RIG_PARTS_V2`, per-frame user edits now live under `frame.skinPartModels[modelId_or_status][partId]`. Old `frame.skinParts` and classic source-only modes remain supported and **are not deleted**. The Skeleton Studio `editor-v2.js` document validation permits these additional frame metadata fields; all actual canonical joint positions remain the motion authority.
3. Clicking the selected yellow pivot takes precedence over the overlapping image, so the owner can select a part dropdown and drag its actual handle. Updated mode hints; the edited JSON export is clarified as skeleton+pose-specific art corrections rather than new complete painted pack.
4. No asset/raw PRIVATE pixels/data URI were added to PUBLIC GitHub or Pages; no Godot game rebuild, no changes to RUN6 JSON or approved game/Idle.

## PRIVATE pack / source
PRIVATE PR [#25](https://github.com/ngocnhanvo/beast-arena/pull/25) new `tools/skin_pipeline/run6_source_derived_review/build_skin_v5.py` generates local V5 original Idle HEAD + drawn independent full limb PNG parts. Local `beast_arena_SKIN_STUDIO_15_LAYER_RUN6_V5_UNAPPROVED.json` is 678,269 bytes with 15 parts × six independent `frameImages`, 320×320 authoring canvas, `modelId=base-run6-skin-v5-bone-width-locked`, and `productionRenderAllowed=false`. Original Idle source and canonical motion unchanged. Owner-local source JSON/ZIP/contact remain in the chat and PRIVATE personal Library `/Beast Arena/Studio Skin RUN6 V5 Draft 2026-11-30/`; NEVER publish art in PUBLIC.

## Real pipeline, not aesthetic approval
- Editor-only deploy [#46426771211](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46426771211) **TERMINAL SUCCESS**, logs `SKIN_MODEL_SCOPED_WIDTH_LOCKED_EDIT_PASS`, `SKIN_POSE_AWARE_SIX_FRAME_PACK_SUPPORT_PASS`, `SKIN_PACK_VALIDATOR_REGRESSION_PASS`, `PUBLIC_SKELETON_STUDIO_NO_PRIVATE_PIXELS_PASS`, immutable approved `physics-v2/index.pck` SHA256 `d2a34cf5c25a1ad369f20780902174042908db537a4d7af1a7b4b11743495626`.
- Strict hosted editor/JS/approved-game HTTP [#46426771136](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46426771136) **TERMINAL SUCCESS** after three Pages propagation retries; JS 40,229 bytes, game+receipt HTTP200; `SKELETON_STUDIO_LIVE_PASS_AND_GAME_PRESERVED`.
- Owner `autocheck:false`: no autonomous user-visual-art signoff, real click/drag owner browser review pending; static CI PASS must not be called a finished Skin.

## Handoff and blockers
Owner Ctrl+F5 https://ngocnhanvo.github.io/beast-arena-actions/skeleton-studio/, choose canonical 6-frame Base Character/run; import **V5** local JSON with `↻ Nạp bộ da HD mới`, opt-in `🎨 Xem da RUN6 (nháp)`. Select a hand/calf from dropdown and drag its yellow joint pivot. Compare all six poses at 80px; V5 art still needs human acceptance of chest/shorts/limb-volume, has no 24 interpolated frames and was not integrated with Godot. Original game intact.

**Trạng thái: PARTIAL — technical edit tool and Pages done, real owner browser usability/aesthetic approval, finished layered skin and game deploy PENDING.**
