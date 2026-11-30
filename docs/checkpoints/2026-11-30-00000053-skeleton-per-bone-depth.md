# 2026-11-30 — Skeleton Studio: independent anatomical R/L and per-frame bone depth

## Owner request
The owner approves the Studio library structure but reports incorrect self-occlusion in the 80×80 skeleton. Anatomical right is orange, left is blue. At the current right-near viewing angle, the owner expects orange to render over blue; the torso is gray in between. The previous renderer drew by joint list order, so the actual z-order was not the intended near/far relationship.

## Grounded baseline
- Public last known verified release: checkpoint 00000052, editor HTML + editor-v2.js + library-v1.js, Pages #46365084300 SUCCESS and HTTP #46365093885 SUCCESS.
- PRIVATE main `b8465c75515d`, untouched; DRAFT private PR #22 remains isolated/unmerged.
- Canonical game compiled source remains `fe2d0d12b8c372d016090137d96c2c330cedcfb9`, no game/character art modification authorized.

## Scoped source changes
- Public `static/skeleton-studio/editor-v2.js`:
  - `ef883996e551` stores `nearSide:'right'` (default) and per-frame `boneLayers` map keyed by child joint ID; old v2 documents with omitted fields remain valid; V1 import adds empty overrides; cloned frames copy overrides; deleted/re-rooted joints clear obsolete entries.
  - `dc72c1588746` adds `defaultBoneLayer`, `effectiveBoneLayer`, per-segment inspector; per-frame overrides -2..2 and revert to auto.
  - `1e90f02b96d8` sorts segments AND joint endpoints from negative to positive depth, so default BLUE (-1) → TORSO (0) → ORANGE (+1) in right-near view. Invisible hit targets keep all joints draggable. The white selection indicator is UI only, not anatomical recoloring.
  - `134f88f5a211` selects a child segment by clicking its line and excludes interactive invisible hit regions from exported SVG/PNG.
- Public `static/skeleton-studio/index.html` `9f0fa963282a` exposes near-side camera selection, per-frame segment depth, reset auto for current frame and explicit color legend.
- Public `.github/workflows/verify-skeleton-studio-live.yml` `664f7d5fe8c0` now requires new HTML depth UI markers and JS renderer functions before live HTTP PASS; protects against a false-green check on previously cached Pages.
- PUBLIC no external requests, no private Idle/Jump PNG, no new dependencies, no changes to the library ZIP shape or export schema v2; added JSON fields are optional for older docs.
- Depth is **draw order**, not 3D z coordinates/physics or collision. Each custom bone inherits automatic layer from its stable `right/left/center` anatomical side, and an explicit override applies to only its current frame. Camera near-side selection belongs to the current animation document.

## Release evidence to finalize
- **PUBLIC DEPLOY TERMINAL SUCCESS:** [#46366303028](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46366303028) on HTML commit `9f0fa963282a2f95302e5da7ac59be95485af165`. Stage job `141672838564` (original approved artifact restored, 3 editor files packaged) and Pages job `141672934408` (real deploy) both completed SUCCESS in actual GitHub step logs. Preserved official Physics V2 PCK bytes = 1,061,492, no game build or sprite modification. Earlier intermediate-push deploy runs cancelled due pending coalescing; they are NOT counted as evidence.
- **LIVE HTTP VERIFICATION TERMINAL SUCCESS:** [#46366323756](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46366323756), job `141672758269`, actual log: four retries `EDITOR_DEPTH_UI_MISSING` *before* Pages propagated, then `PAGES_LIVE_EDITOR_PASS HTTP_200 bytes_checked=16594`, `PAGES_LIVE_EDITOR_JS_PASS HTTP_200 bytes_checked=32750`, `PAGES_LIVE_LIBRARY_JS_PASS HTTP_200 bytes_checked=23036`, `PAGES_LIVE_GAME_PASS HTTP_200 bytes_checked=12954`, `PAGES_LIVE_RECEIPT_PASS HTTP_200 bytes_checked=372` and `SKELETON_STUDIO_LIVE_PASS_AND_GAME_PRESERVED`. This confirms actual new UI/JS markers and approved immutable game receipt, not browser interaction success.
- `autocheck:false`: no autonomous visual-art pass. Owner must judge orange front/blue rear and manual bone override behavior in their browser.

## Next actions / blockers
- Editor-only deploy and strict live-marker HTTP verification are already terminal SUCCESS. An initial 4× verifier retry on old cached Pages was expected and resolved after new publish; do not misreport as a failed release. Do not claim game E2E PASS.
- Owner manually tests: (a) default orange overlays blue across overlapping limbs; (b) clicking an arm segment, changing layer to -2 moves it behind torso; (c) per-frame overrides do not leak to other frames; (d) changes survive switching project/character and ZIP export/import; (e) drag still works.
- Private draft PR #22 still requires a separately authorized sync. No game deploy authorized.

**Trạng thái: PARTIAL — chưa hoàn tất nghiệm thu thao tác trực quan và đồng bộ private.**
