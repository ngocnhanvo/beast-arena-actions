# 2026-11-30 — Checkpoint 00000062 — PRIVATE hi-res original Idle parts are draft-only in PUBLIC Skin Studio

## Owner requirement and source boundary
Owner **explicitly requires keeping original approved Idle unchanged**; extra resolution/detail is allowed only to help paint/inspect continuous skin. No new character design, no overwrite of existing 12 Idle game frames, other approved clips, game Physics V2 or canonical RUN6 pose JSON.

PRIVATE `art/source/base_idle_12_hd.aseprite` independently inspected: one flattened `body` layer, twelve 362×362 RGBA cells. New isolated PRIVATE branch `draft/base-idle-source-preserve-hd-20261130`, PRIVATE #46413802147 TERMINAL SUCCESS exports 12 unmodified full-HD source cels and 1086×1086 authoring-only resamples; first full HD in PRIVATE source branch. The 15 source-visible RGBA masks recompose the original Idle pixel-exact in PRIVATE preview. Missing hidden anatomy in a separately reconstructed part pack is NOT visually approved. Its private ZIP and scripts are in owner personal Library, not Public.

## PUBLIC source changes, no private images
1. `static/skeleton-studio/skin-adjust.js` [`3d5beb8`](https://github.com/ngocnhanvo/beast-arena-actions/commit/3d5beb8fc82165254793c713094fa15bd3de6546):
   - Optional `sourcePixelsPerNativeUnit` permits 362px and other high-res LOCAL PNG pack coordinates while rendering correct 80-unit preview; 1-joint head/fists use original scale, dual bone transforms allow ratio below old hardcoded 0.25 only for hi-res.
   - Limb alpha occupancy is normalized to equivalent native 80px pixels before warning; large images cannot hide a missing forearm by simply having a bigger canvas.
   - `productionRenderAllowed=false` or DRAFT status remains in Skeleton mode until owner clicks `⚠ Xem da HD (nháp)` and confirms. Art exports require warning and filename `DRAFT_UNAPPROVED`. No owner art acceptance inferred.
2. `ci/skin_pack_validator_smoke.cjs` [`7f0a592`](https://github.com/ngocnhanvo/beast-arena-actions/commit/7f0a592660598ba2f9de567771f8186a79dfea5e) updates exact source function extraction, adds normalized high-res sparse mask and invalid scale regression.
3. `.github/workflows/verify-skeleton-studio-live.yml` [`e1dcc06`](https://github.com/ngocnhanvo/beast-arena-actions/commit/e1dcc06ea6f2371ecb5fd306204fee54d24eee81) requires exact hosted high-res/draft markers and original approved-game receipt.

## Real workflow and log evidence
- Initial Public deploy [#46414536936](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46414536936) **FAILED CLOSED** in source validator because smoke extractor was still pinned to the old function signature; it did NOT reach Pages publish.
- Corrected editor-only deploy [#46414563004](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46414563004) **TERMINAL SUCCESS**. Stage/Pages both success, logs `SKIN_PART_COMPLETENESS_GUARD_PASS`, `SKIN_PACK_VALIDATOR_REGRESSION_PASS`, `SKELETON_STUDIO_SAFE_PAGES_PAYLOAD_READY`, `APPROVED_PHYSICS_V2_PCK_BYTES 1061492`. No game export/rebuild.
- Strict fresh-marker HTTP [#46414739397](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46414739397) **TERMINAL SUCCESS**, live Skin JS HTTP200 25,685B and new marker `SKIN_HD_DRAFT_REVIEW_GATE_NOT_LIVE` check passed; Physics V2 game HTTP200 and `SKELETON_STUDIO_LIVE_PASS_AND_GAME_PRESERVED`. This is static technical PASS, NOT Playwright owner acceptance or art/game PASS.

## Handoff
- Owner may Ctrl+F5 https://ngocnhanvo.github.io/beast-arena-actions/skeleton-studio/, select the **PRIVATE local new 15-part draft JSON** and explicitly opt into `⚠ Xem da HD (nháp)` for diagnostic dragging. Do not distribute the private JSON in public static HTML.
- HD source fidelity is separate from skin completeness: 362→1086 upscale creates no hidden/occluded surfaces; parts require line/seam/correspondence correction. No actual RUN6 full-quality art yet.
- Next PRIVATE art step: refine hidden surfaces and rest landmarks, verify owner sees correct Idle likeness, THEN rig-binding + RUN6 preview + explicit visual owner approval. Any game deployment requires separate authorized release, not this editor deploy.

**Trạng thái: PARTIAL — generic HD Skin Studio published and live-source verified, but owner-approved complete skin, RUN6 and game deployment BLOCKED.**
