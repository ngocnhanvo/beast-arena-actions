# 2026-11-29 — Owner requested Jump4 subset (first four original Jump6 poses)

## Decision / pending independent proof
- VERIFIED source before change: Private ca9debb5 and Public 16a00197. Native Jump6 80px six source frames passed prior full live release #46236217788; parallel 5/10/20/60 FPS test #46239337862 PASS 23s with 6 poses. Earlier evidence proves baseline ONLY, not new four-pose change.
- OWNER instruction: cut off last TWO F+G jumping frames and USE ONLY source indexes [0,1,2,3]. Keep 480x80 original six-cell alpha art for lossless rollback/source provenance, but runtime and presentation MUST never show indexes 4,5. Preserve motor, 60Hz collision, F/G chord, Idle12, Walk4, Punch4, Kick6.
- Public QA gate updated to check archive six vs active four; native parallel/serial four-FPS worlds, browser canonical exact draw path and preopened-tab all require four ordered frames with no 4/5. This Public commit is config-only; no game or Pages deploy allowed on config push.
- Pending: Private runtime/test/source manifest update, commit, ONE owner-authorized release request to Public, terminal native/Pages/browser/canary evidence and own-device review. DO NOT report deployed before observed real runs.

**Trạng thái: PARTIAL — chưa hoàn tất.**

## Actual terminal release evidence — 2026-11-29
- Owner-requested source PRIVATE commit `4eca05118cfab59c7b065ec386af9fe909b86ac2`; approved ONE-FILE Public release request commit `184998011e4277c0995f9a1af45e9edc2d5ea1c0`. Prior source and original PNG still archived, no image pixel changes.
- First Public config push `a45a68d9` #46242046559 FAILED on stale `ci/validate.sh` old step title; exact correction `653d934e` #46242114193 terminal SUCCESS (config-only, build+Pages SKIPPED). The earlier FAIL was not silenced; preflight unchanged mandatory.
- Real full child [#46242155248](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46242155248) terminal **SUCCESS**: source preflight PASS, native `BASE_JUMP_4_REAL_FG_PASS`, independent actual 5/10/20/60fps Godot 60Hz `BASE_JUMP_SPARSE_RATE_PASS` all ordered `[0,1,2,3]`, one jump+land, identical altitude `1.09806847572327m`, no phantom F/G strikes and Idle12 restored, parallel interval `2.411s`.
- Same release's Pages job terminal **SUCCESS**: real Pages deployment succeeded and exact owner canonical no-query Chromium draw gate `CANONICAL_BASE_VISUAL_INPUT_AND_DRAW_PASS: status=PASS_CANONICAL_ALL_BASE_CLIPS_DRAWN`. Browser reported `JUMP4_CHROME_PHYSICS_ACCEPTED`, runtime archive clip `base_jump_6_owner_review`, Playwright required exactly drawn/rendered `[0,1,2,3]` and rejected extra 4,5 before PASS. Original Idle12/Walk4/Punch4/Kick6 tests still mandatory.
- Real parent [#46242144479](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46242144479) terminal **SUCCESS** with `SPRITE_EARLY_DISPATCH_PASS run_id=46242155248` and `SPRITE_LIVE_TAB_CANARY_PASS run_id=46242155248 visible_seconds=71.65` on actual PRE-opened Chrome, not the owner's personal PC.
- DONE: committed source/CI, exact authorized one-file release, native all-FPS, deploy, canonical Chrome draw and same-tab canary. NOT CLAIMED: owner's own device observation/artistic signoff, nor full task-received-to-owner-device time reduction.

**Trạng thái: PARTIAL — chưa hoàn tất xác nhận trên thiết bị cá nhân của chủ dự án.**
