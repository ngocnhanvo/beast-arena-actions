# 2026-11-30 — Checkpoint 00000066 — Genuine Skin Studio 15 layers × 6 frame owner-import V4

## Owner screenshot / corrected scope
Owner is right: earlier AI rendered six separate images, while the actual browser Skin Studio still showed a gruesomely distorted cropped-skin composite with `Chưa chọn model`. User explicitly asked to **fix the skin parts for THIS tool**, not produce new standalone animation art. Preserve all owner-approved original Idle/body/game sprites and canonical RUN6 motion. `autocheck:false`: do not assert owner visual acceptance.

## PUBLIC generic Studio implementation
One code-only source commit [`a2e01711`](https://github.com/ngocnhanvo/beast-arena-actions/commit/a2e01711e95369a1129a1f07fad2ee557091c9a2) modifies only `static/skeleton-studio/skin-adjust.js`, editor HTML, source smoke and safe Pages/live checks:
- New optional LOCAL pack extension `skinCompatibility: POSE_AWARE_RIG_PARTS_V2`, `frameRestJoints[6]`, `frameIds[6]`, and 15 `parts[*].frameImages[6]` under existing `beast-arena/local-skin-parts-pack-v1` schema.
- Enforces exactly six names matching the selected canonical frame IDs. Validates 15 consistent joint IDs per frame, 90 image data URIs, correct dimensions and non-sparse source limb masks. Fails closed on wrong workspace/image rather than silently warping the wrong motion.
- Decodes 15×6 private images strictly from user-local JSON, then displays correct layer on selecting frame 01–06. Retargets a part from **that frame's own rest joint** when dragged, preserving canonical anatomical side identities and contact owner. Frame-based hit-testing and PNG atlas export use correct frame assets. If no model is active, old Canvas paint is cleared, fixing phantom/misleading ghost skin.
- Draft remains opt-in, clearly marked not approved; the original source-only Idle static reference mode and export safety remain intact. **No PRIVATE image/pixel/base64 was committed to PUBLIC.** No physics/game rebuild, and original approved PCK checksum still pinned.

## REAL evidence and truthful failures
- Initial editor-only Pages [#46424374196](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46424374196): **TERMINAL SUCCESS**, including synthetic `SKIN_POSE_AWARE_SIX_FRAME_PACK_SUPPORT_PASS`, incomplete-mask guard and no-private-pixels gate. One first live verifier [#46424374168](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46424374168): **FAILED** after Pages propagated because its exact old signature searched obsolete `ctx.drawImage(cache[id].img`, not the new valid per-frame `ctx.drawImage(asset.img`. Static code failure, not a new game rendering/art verdict.
- Verifier fixed in commit [`6353e061`](https://github.com/ngocnhanvo/beast-arena-actions/commit/6353e0611045bb43681d49f315ceccf64a908874), without bypassing the export or game-preservation assertions. Fresh strict actual web source [#46424768387](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46424768387) **TERMINAL SUCCESS**, hosted editor HTTP200/31,917B, skin JS HTTP200/38,667B, original Physics V2 game/receipt HTTP200, `SKELETON_STUDIO_LIVE_PASS_AND_GAME_PRESERVED`. Config workflow #46424768357 also terminal success. Owner browser/drag E2E is deliberately **NOT** assumed from HTTP checks.

## PRIVATE owner art pack
PRIVATE [PR #25](https://github.com/ngocnhanvo/beast-arena/pull/25) now has reproducible source `tools/skin_pipeline/run6_source_derived_review/build_skin_v4.py` and README. The owner-local JSON `beast_arena_SKIN_STUDIO_15_LAYER_RUN6_V4_UNAPPROVED.json` is ~696KB, with 90 independently authored 320×320 transparent PNG layers, the original approved Idle head only (SHA256-locked exact image), and newly drawn torso/limbs/shorts/feet. All six per-frame landmarks derive from exact canonical run.json, without reusing the broken original Idle cutouts. All data URI images/ZIP/contact/GIF remain in conversation/PRIVATE personal Library `/Beast Arena/Studio Skin RUN6 V4 Draft 2026-11-30/`, never PUBLIC.

## Owner action + blockers
- Ctrl+F5 https://ngocnhanvo.github.io/beast-arena-actions/skeleton-studio/
- Select Base Character / run canonical six-frame workspace. Click `↻ Nạp bộ da HD mới` and select new JSON. Expect `320×320 · 15 mảnh · 15 lớp x 6 frame RUN6 · NHÁP`; then click `🎨 Xem da RUN6 (nháp)` and inspect frames 1→6, drag a non-planted joint and inspect adjacent anatomy.
- **ART remains UNAPPROVED**, visible source proportions and lines are rougher than original Idle; no author-approved style parity, no seamless in-between run, no game asset merge/deploy. Further art work is correction of the 90 editable source-part images/junctions using owner feedback, not replacing the pack with more unrelated pictures.

**Trạng thái: PARTIAL — owner-importable skin model and safe hosted support technically live; manual owner review, final skin and separate game integration remain PENDING.**
