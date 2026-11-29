# 2026-11-29 — Owner requested Jump4 subset (first four original Jump6 poses)

## Decision / pending independent proof
- VERIFIED source before change: Private ca9debb5 and Public 16a00197. Native Jump6 80px six source frames passed prior full live release #46236217788; parallel 5/10/20/60 FPS test #46239337862 PASS 23s with 6 poses. Earlier evidence proves baseline ONLY, not new four-pose change.
- OWNER instruction: cut off last TWO F+G jumping frames and USE ONLY source indexes [0,1,2,3]. Keep 480x80 original six-cell alpha art for lossless rollback/source provenance, but runtime and presentation MUST never show indexes 4,5. Preserve motor, 60Hz collision, F/G chord, Idle12, Walk4, Punch4, Kick6.
- Public QA gate updated to check archive six vs active four; native parallel/serial four-FPS worlds, browser canonical exact draw path and preopened-tab all require four ordered frames with no 4/5. This Public commit is config-only; no game or Pages deploy allowed on config push.
- Pending: Private runtime/test/source manifest update, commit, ONE owner-authorized release request to Public, terminal native/Pages/browser/canary evidence and own-device review. DO NOT report deployed before observed real runs.

**Trạng thái: PARTIAL — chưa hoàn tất.**
