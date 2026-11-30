# 2026-11-30 — Checkpoint 00000063 — Obsolete 72×88 Skin Pack persists after HD source delivery

## Owner screenshot / scope
Owner shows a real Chrome `/skeleton-studio/` confirm dialog on 2026-11-30: **BỘ DA CHƯA ĐỦ HÌNH**, leftFore 5, rightFore 26, leftShin 4, rightShin 5 painted pixels. These EXACT four numbers match previously measured PRIVATE 72×88 cutout model, not newly prepared 362×362 HD draft. Screenshot proves the **old model is active**, but does NOT by itself prove whether it was reselected manually or restored automatically. Public `skin-adjust.js` has a real `localStorage` auto-restore path; stale restoration is the likely root cause when the browser reloads.

## User intent
Original approved Idle must stay identical. Do not redraw Base, swap source art, modify canonical RUN6 JSON or publish PRIVATE PNG/data URI assets. The new PRIVATE HD bundle is only owner-review art: its ZIP contains `hidden_unapproved/PRIVATE_idle_source_15_complete_parts_DRAFT.json` (15 parts; `canvas: [362,362]`, `sourcePixelsPerNativeUnit: 4.525`, `productionRenderAllowed: false`). The chat contains a direct JSON convenience extraction; local-only, never in PUBLIC GitHub or Pages.

## Scoped PUBLIC fix
Single atomic main commit [`e31b28706c2b40ff525efc279f33896cdd6d0849`](https://github.com/ngocnhanvo/beast-arena-actions/commit/e31b28706c2b40ff525efc279f33896cdd6d0849):
- `index.html`: right next to the canvas, obvious `↻ Nạp bộ da HD mới`, `Gỡ bộ da đang lưu`, and model source/details text.
- `skin-adjust.js`: exact legacy signature is 72×88 + `DRAFT_ART_FAIL_NOT_PRODUCTION` + 15 cutout parts. On reload, **do not auto-decode/activate** this specific known-broken model. Leave old JSON in browser until owner explicitly replaces or clears it. Warn that the saved version is 72×88, and guide loading new 362×362 JSON.
- On explicit local file selection, display filename, actual dimensions, part count, draft status. The gỡ button removes **only** `beastArenaSkinPartsPackV1` from `localStorage`, not the Project/Character/Animation library, `run` frame positions or motion JSON.
- The new HD draft remains opt-in for visual inspection; it can never be auto-labeled owner-approved. All artwork stays PRIVATE/local.
- `ci/skin_pack_validator_smoke.cjs`: synthetic old vs new source recognition and targeted-removal marker. `.github/workflows/deploy-skeleton-studio.yml`: safe cap adjusted for the additional UX while preserving anti-PRIVATE-art checks. `.github/workflows/verify-skeleton-studio-live.yml`: exact new HTML + JS markers and unchanged game receipt.

## Actual pipeline
- GitHub Actions editor-only deploy [#46415727361](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46415727361) **TERMINAL SUCCESS**; stage and Pages publish steps success. Source job log: `SKIN_STALE_PACK_RECOVERY_PASS`, `SKIN_PART_COMPLETENESS_GUARD_PASS`, `SKIN_PACK_VALIDATOR_REGRESSION_PASS`, `PUBLIC_SKELETON_STUDIO_NO_PRIVATE_PIXELS_PASS`, unchanged approved `index.pck` 1,061,492 bytes.
- Strict live verifier [#46415727420](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46415727420) **TERMINAL SUCCESS**. Actual hosted content initially had stale HTML on propagation retries 1–4; attempt 5 saw **new** editor HTTP200 31,445 bytes, new skin JS HTTP200 29,167 bytes, unchanged game and release receipt HTTP200, `SKELETON_STUDIO_LIVE_PASS_AND_GAME_PRESERVED`. A pre-propagation 404/cache/marker miss is not an art failure.
- Public config push CI #46415727506 terminal SUCCESS. No gameplay rebuild, PRIVATE asset upload, manual browser drag acceptance or production sprite release.

## Owner instructions / remaining
1. Reload `https://ngocnhanvo.github.io/beast-arena-actions/skeleton-studio/` with Ctrl+F5. Existing old 72×88 saved skin should show **cần thay**, without a skin-preview confirm.
2. Click `↻ Nạp bộ da HD mới`. Choose the standalone `beast_arena_idle_hd_skin_parts_DRAFT.json` delivered in conversation (equivalent to file inside PRIVATE bundle ZIP). The model label should say `362×362` / `15 mảnh` / `nháp`.
3. Only if deliberately inspecting unapproved art, click `⚠ Xem da HD (nháp)` and confirm; skeleton/poses remain independent.
4. A real owner-browser test remains pending; HD source-skin underpaint still needs art/limb/seam corrections and owner visual approval before RUN6/game staging.

**Trạng thái: PARTIAL — stale-model UX source and actual hosted release verified, but owner-local browser/visual acceptance and finished skin/RUN6/game integration not complete.**
