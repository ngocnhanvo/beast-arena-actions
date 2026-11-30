# 2026-11-30 — Fix exact Syntax/TDZ failure when loading PRIVATE 15-part Skin Pack

## User evidence and root cause
- Owner supplied actual UI screenshot `image(20261130-103744).png`: center quick-loader read **"Không mở được model da: Cannot access 'value' before initialization. Hãy chọn lại file JSON đúng."** and UI showed `Lỗi mở model`. The model had previously been selected normally. This is **not** the owner's malformed file.
- Inspecting PUBLIC `static/skeleton-studio/skin-adjust.js` established exact source bug:
  `function validatePack(value) { ... for (const value of Object.values(value.restJoints)) { ... } }`.
  A block-scoped loop iterator called `value` shadows the function parameter `value`, so the RHS expression `value.restJoints` is evaluated while the iterator is in the JavaScript temporal dead zone. JS throws `ReferenceError: Cannot access 'value' before initialization` **before any actual image decoding**.
- User's actual attached local source pack `/mnt/data/beast_arena_idle_skin_parts_PRIVATE.json` was inspected only in a PRIVATE local container (never uploaded/published). It has schema `beast-arena/local-skin-parts-pack-v1`, 15 parts, 15 rest joints, canvas `[72,88]` and all required positions/PNG URIs. Local structure check printed `USER_LOCAL_SKIN_PACK_STRUCTURE_PASS parts=15 joints=15`. Do not copy this file into the PUBLIC Actions repository.

## Fix
- PUBLIC `static/skeleton-studio/skin-adjust.js` commit `80fee1e3befb1c68cbd6b8a7513f91b61e65cae4` renames only inner loop variable from `value` to `restPoint` and uses it throughout numeric coordinate validation. No changes to motion, contact rules, art, user file, game or UI.
- PUBLIC `ci/skin_pack_validator_smoke.cjs`, commits `89497ddf` / `552627aa`: execute extracted **actual shipping** `validatePack` function against a synthetic PUBLIC one-part pack; valid input must PASS, invalid existing/rest joints and malicious image URI must FAIL. Does not include PRIVATE pixels. Regression would have failed on the previous TDZ code.
- PUBLIC `.github/workflows/deploy-skeleton-studio.yml` commit `3f8eb84339879b27af2837b003d35aaa90164d28`: execute `node ci/skin_pack_validator_smoke.cjs` as part of packaging gate before restoring/deploying approved game artifact.
- PUBLIC `.github/workflows/verify-skeleton-studio-live.yml` commit `a3850431548ec410848f17883c887f2e124c31e8`: strict HTTP must contain fixed `for (const restPoint of Object.values(value.restJoints))`, and must not contain old shadowing loop. An old cached 200 must NOT pass.

## Actual terminal release and verification
- **Editor-only Pages deploy** [#46402033140](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46402033140) source `3f8eb843` terminal **SUCCESS**; stage job `141790683711` PASS and publish job `141790816545` PASS. Actual stage logs: `SKIN_PACK_VALIDATOR_REGRESSION_PASS`, `APPROVED_PHYSICS_V2_PCK_BYTES 1061492`, `SKELETON_SKIN_ADJUST_JS_BYTES 20247`. Actual publish log: `Created deployment for 3f8eb84339879b27af2837b003d35aaa90164d28`.
- **Strict live Pages exact-marker verification** [#46402060543](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46402060543) terminal **SUCCESS**, job `141790769826`; actual logs `PAGES_LIVE_EDITOR_PASS HTTP_200 bytes_checked=30872`, `PAGES_LIVE_SKIN_JS_PASS HTTP_200 bytes_checked=20247`, `PAGES_LIVE_GAME_PASS HTTP_200`, `PAGES_LIVE_RECEIPT_PASS HTTP_200`, `SKELETON_STUDIO_LIVE_PASS_AND_GAME_PRESERVED`.
- No autonomous visual acceptance/Game Godot tests, per `autocheck:false`. Technical regression and HTTP PASS is not a substitute for owner pressing the file picker and dragging real art.

## Owner use and next steps
1. Refresh (Ctrl+F5) `https://ngocnhanvo.github.io/beast-arena-actions/skeleton-studio/`. Choose the SAME original `beast_arena_idle_skin_parts_PRIVATE.json` file from the center **Chỉnh tay chân ngay trên nhân vật** picker. No manual changes/new download required.
2. Expect `15 mảnh · đã sẵn sàng` and a filled `Chọn mảnh cần kéo` dropdown in RIGHT `07 / Chỉnh từng mảnh da`; the 15 source-cutout parts should be visibly painted on the stage. Then choose a named limb, `Căn da` or `Sửa tư thế`, and drag. Real user/browser manual acceptance remains pending.
3. If new JS error occurs after this fix, copy the exact **near-canvas status** and image. Inspect next runtime failure rather than assuming the user's file is invalid.
4. PRIVATE source skin pack, game assets, Physics V2 and PUBLIC JSON skeleton workspace remain unchanged. The source Idle cutout still has occluded-body gaps and is visually **DRAFT / ART FAIL** until upgraded; editing UX and aesthetic acceptance are separate.

**Trạng thái: PARTIAL — fix deployed with explicit JavaScript regression + exact live HTTP PASS; owner real browser load/drag acceptance and production skin quality still pending.**
