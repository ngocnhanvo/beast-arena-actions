# 2026-11-30 — Skin Studio stops presenting incomplete raster cutouts as usable character art

## User evidence
Owner posted actual Skin Studio frame 06 screenshot `image(20261130-112724).png`: head huge relative to dislocated/overlapping limbs, floating black silhouette fragments, torn shorts, poor resolution. The UI now loads the local PRIVATE 15-part model, but the resulting skin is **ART FAIL**. This is distinct from the previous TDZ loading failure.

## Verified root cause
- PRIVATE `art/skins/base_human/idle_parts_local_editor_pack.review.json`, 72×88 source crop from one Idle thumbnail, contains 15 semantically separated **visible cutouts** rather than complete body parts. Original Idle hides many surfaces that never entered each mask.
- PRIVATE mask diagnostic counted near-opaque pixels (`alpha>128`): leftFore 5, rightFore 26, leftShin 4, rightShin 5, while head has 549. The source's large head and low-res raster become conspicuous when stretched to the UI canvas. These figures are in PRIVATE `art/skins/base_human/idle_parts_local_editor_pack.quality.md`; **NO private PNG/data URI included in PUBLIC**.
- Existing generic JS rig correctly transforms each fragment by its assigned two-joint rest-to-current rotation and bone-length ratio; it cannot create missing surfaces. This produces holes, seams, floating fragments and unnatural overlaps even when pose/contact data are accurate. The source itself already had `status=DRAFT_ART_FAIL_NOT_PRODUCTION`; the editor was incorrectly ignoring the consequence and automatically activating Skin mode.

## Scoped code and safe behavior
- PUBLIC `static/skeleton-studio/skin-adjust.js`, commit `9ec22d9bc7ef1b5f7d4a04db49a3718fde94cdcb`, adds `inspectModelCompleteness` after the PNGs are decoded and before auto-activating. Generic opacity test for canonical two-joint limb masks `left/right Upper/Fore/Thigh/Shin`: fewer than 32 pixels with alpha≥128 marks a source part incomplete. This is a low-quality-source warning, NOT aesthetic certification of larger masks or a promise of production skin quality.
- When incomplete: display named missing parts and actual pixel count in CENTER near canvas; readiness says `15 mảnh · thiếu N đoạn`; keep skeleton visible and turn skin OFF by default (including on browser-local cached pack restoration). User can explicitly confirm `⚠ Xem da lỗi (nháp)` to inspect/correct a rough cutout. PNG export requires separate confirmation and filename includes `DRAFT_INCOMPLETE`. Motion JSON/frames, foot-stance, depth, original private art, game unchanged.
- PUBLIC synthetic/no-private-fixture regression `ci/skin_pack_validator_smoke.cjs` commit `c5e3407e996e0f0da6a8f4457b30be982f4a5706`, checks incomplete-shin classification and complete synthetic case. Public live strict verifier `.github/workflows/verify-skeleton-studio-live.yml` commit `c8b51a69817abbc094efd51aa3d382f79d66e244` requires exact quality/override markers and rejects cached old source.
- Source update does NOT construct missing vector body pieces, imply original art quality, or deploy game sprites; any owner request for a polished skin requires PRIVATE full-body model authoring from approved Idle master/additional approved views (see PRIVATE cp00000056).

## Actual technical evidence
- **Editor-only Pages deploy** [#46410007127](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46410007127) terminal SUCCESS for CI/test commit `c5e3407e`; stage `141818191775` and Pages publish `141818355069` both PASS. Actual stage log `SKIN_PART_COMPLETENESS_GUARD_PASS`, `SKIN_PACK_VALIDATOR_REGRESSION_PASS`, `APPROVED_PHYSICS_V2_PCK_BYTES 1061492`, `SKELETON_SKIN_ADJUST_JS_BYTES 23517`. Actual Pages log `Created deployment for c5e3407e996e0f0da6a8f4457b30be982f4a5706`.
- **Strict new-marker real HTTP** [#46410039648](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46410039648) terminal SUCCESS, job `141818263340`: hosted `PAGES_LIVE_SKIN_JS_PASS HTTP_200 bytes_checked=23517`, `PAGES_LIVE_GAME_PASS HTTP_200`, `PAGES_LIVE_RECEIPT_PASS HTTP_200`, `SKELETON_STUDIO_LIVE_PASS_AND_GAME_PRESERVED`.
- Lightweight source/hosting gates ≠ Chrome manual art PASS. `autocheck:false`: owner still checks live UX and visual quality. Do not report `ART PASS`.

## Next
1. Owner Ctrl+F5 reloads Studio; previous saved PRIVATE 15-part pack auto-loads and warns `15 mảnh · thiếu 4 đoạn`; canvas remains Skeleton, not shredded skin. Optional deliberate click `⚠ Xem da lỗi (nháp)` for diagnostic only.
2. **Do not ask owner to fix absent limb pixels with drag.** Owner motion is good; the model's body parts are incomplete. PRIVATE model authoring must complete continuous arm/leg silhouettes, shoulders/hips/seams at consistent scale from actual editable Idle source. Owner approves new rest model, then regenerate six rig-bound poses. Current art is not fit for game deploy.
3. Preserve PUBLIC privacy boundary: no private art images in Pages; user loads private pack locally only.

**Trạng thái: PARTIAL — technical UI safeguard deployed/verified, complete skin art unavailable; owner UI acceptance and aesthetic quality remain pending.**
