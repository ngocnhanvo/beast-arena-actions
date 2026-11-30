# 2026-11-30 — PUBLIC checkpoint 00000070 — Art-first Idle V4 smooth 15-joint preview, original parts retained

## User goal and guarded source
Continue the isolated **one-frame original Idle / 15 editable anatomical parts** in Skeleton Studio. Original approved source 12×362 Idle, six-frame RUN6 and approved Physics V2 game remain unchanged; PRIVATE PNG/SVG/Aseprite source never in PUBLIC repo or Pages. Latest baseline PRIVATE 00000065 / PUBLIC 00000069 read with both AGENTS.md/START_HERE and real commit/Actions logs.

## Why existing V3 was not adequate
A local PRIVATE simulation of the exact currently used rigid per-bone affine transforms at elbow +25px and right knee +24px showed large visible cracks and detached narrow body fragments despite source-safe `jointImage` masks. The earlier V3 source-only rest compositor achieved zero changed source pixels, but pixel parity does NOT imply a deformable or attractive articulated model.

## Actual PUBLIC static code-only change
Commit `f6b2e71047bbd396577ef098a881e3632e4d835b` adds standalone `static/skeleton-studio/idle-soft-v1.js` (pure, no network/assets) and generic `skin-adjust.js` hookup plus visible optional checkbox `Da mềm Idle`.
- Only activated when the owner loads a LOCAL PRIVATE V4 `ART_FIRST_IDLE_V1` pack, `artSurfaceMode=REST_EXACT_SOFT_WARP_V1` with `softSourceImage` original Idle bytes. Defaults to the soft source **only** in `Sửa tư thế`; neutral pose paints exact original image, moved joints use continuous inverse-distance interpolation of original source pixels controlled by 15 owner-drawn rig landmarks.
- No separate production sprite frames, no RUN6/Run02 changes. `Căn da` or soft toggle OFF returns to original 15 independent image/jointImage/fullImage art source layers and model-specific edits. Alpha picking and PNG owner-preview export choose the same mode. The source pack remains `productionRenderAllowed=false` / owner ART UNAPPROVED. Strong distortion at large movements is still possible.
- HTML helper script loaded before skin-adjust; PRIVATE source PNG never embedded in PUBLIC. Old V1/V2/V3, V4/V5 RUN pack modes remain loadable.

## Evidence: actual failures + recovery
- Source commit `f6b2e710` first Pages run [#46441501400](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46441501400) **FAILED**: source smoke static assertion still expected old `const im=imageForPart(...)` in hit-testing after branch for soft-inverse selection. No game/Pages release from this failed run.
- Commit `c9c7a752cd5cf4c24d6ac85d6f59538ea7bf6d9a` corrected smoke to recognize BOTH soft inverse selection and 15 per-part fallback, did not weaken safe-public/image/PCK guard. Editor-only Pages [#46441645343](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46441645343) **TERMINAL SUCCESS**, logs `SKIN_IDLE_ART_FIRST_SOFT_EDITOR_ENTRY_PASS`, `SKIN_PACK_VALIDATOR_REGRESSION_PASS`, `PUBLIC_SKELETON_STUDIO_NO_PRIVATE_PIXELS_PASS`, approved PCK SHA256 `d2a34cf5c25a1ad369f20780902174042908db537a4d7af1a7b4b11743495626` immutable.
- Commit `c76ea0a348452c4e477b7939f0a93194e3675466` fixes live verifier's same obsolete pixel-pick assertion, adds separate actual hosted HTTP200 check and content markers for PUBLIC `idle-soft-v1.js`. At checkpoint creation fresh strict live [#46442081602](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46442081602) **QUEUED**; re-check its terminal conclusion and update docs accordingly. Never assert HTTP PASS until verified.
- PRIVATE [draft PR26](https://github.com/ngocnhanvo/beast-arena/pull/26) now has `author_idle_first_v4.py` / README V4, owner-local JSON 515213B, ZIP 2328803B, 15 editable art parts and one SHA-locked original Idle `softSourceImage`. Files/visual comparison in current conversation + PRIVATE user Library `/Beast Arena/Idle Art First V4 Soft Preview 2026-11-30/`; no private pixels in PUBLIC.

## Next and blockers
Owner Ctrl+F5 https://ngocnhanvo.github.io/beast-arena-actions/skeleton-studio/, open ONE `Idle art-first` frame, import owner-local V4 JSON. Enable `Da mềm Idle` + `Sửa tư thế` to move elbow/knee gently, and toggle OFF / switch `Căn da` to inspect individual 15 part source. Do NOT call V4 final finished art; owner has not performed or approved actual browser drag due `autocheck:false`. The 15 independent full hidden anatomical parts are not painter-approved and soft preview may deform badly at large joints. No RUN6, no game release.

**Trạng thái: PARTIAL — Pages code-only staged/published, strict hosted verify queued at checkpoint, final art/owner signoff still pending.**
