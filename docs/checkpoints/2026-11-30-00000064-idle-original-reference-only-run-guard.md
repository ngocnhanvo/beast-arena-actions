# 2026-11-30 — Checkpoint 00000064: Real HD skin failure; original Idle reference mode

## Evidence and root cause
Owner's 2026-11-30 RUN02 screenshot showed a distorted fighter using the **new 362×362** 15-part HD pack. This is distinct from the earlier 72×88 browser-cache problem. The 15 raster masks were extracted from ONE flattened source Idle frame with guessed hidden surfaces, not complete riggable anatomy.

Observed geometry: source shoulders (217-133)/4.525 = 18.56 native art units apart, while RUN02 shoulders are x43 and x45 (2 units). The source right shin bone is 34.53 source px / 4.525 = 7.63 art units, RUN02 shin is ~15; old uniform scaling enlarged its width ~1.96x. A width-only normalization alone still leaves invalid cutout silhouettes. This is **ART FAIL**, not JSON or canvas decode failure.

## Scoped change, not game release
PUBLIC commit aa6cd155 adds source-only `skinCompatibility=SOURCE_REFERENCE_ONLY`; only a local, owner-selected `referenceIdleImage` is displayed as ORIGINAL static Idle behind draggable RUN6 skeleton. An explicit warning says the image does not follow motion. For source-only packs the Studio prevents false RUN PNG/atlas export. Older HD pack status `DRAFT_COMPLETED_FROM_ORIGINAL_NOT_OWNER_APPROVED` without reference fails closed. No PRIVATE pixels or data URI were checked into PUBLIC; no protected Idle, RUN6 or approved gameplay assets were modified.

PRIVATE draft PR24 includes reproducible script `tools/skin_pipeline/idle_hd/package_reference_only.py`. Generated owner-local JSON is `beast_arena_IDLE_GOC_DOI_CHIEU_REFERENCE_ONLY.json`, stored in PRIVATE Library; original Idle PNG SHA256 120b9820219c4456c96b0cc82de2353ef2e5167c2a47fe2c4b59ac7d6320d183.

## Real deployment outcomes
- Deploy #46417188308: FAIL CLOSED due JS size ceiling <33000.
- Deploy #46417222358: FAIL CLOSED because hardcoded old run 46272404964 no longer retained a github-pages artifact.
- Commit 096c6045 raises bounded size cap; 5a1be368 selects newest nonexpired public Pages artifact and checks unchanged approved Physics V2 PCK SHA256 d2a34cf5c25a1ad369f20780902174042908db537a4d7af1a7b4b11743495626 and release source SHA. It chose prior successful public Pages run 46415727361; PCK bytes 1,061,492.
- Editor-only deploy [#46417422350](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46417422350) **TERMINAL SUCCESS**, source smoke SKIN_IDLE_SOURCE_ONLY_GUARD_PASS and safe-public-pixels gate.
- Fresh hosted HTML/JS/unchanged-game [#46417611996](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46417611996) **TERMINAL SUCCESS**; actual HTTP200 editor 31,900B, skin JS 34,448B, physics-v2 and release receipt.
- Commit 5c2b5e2d adds optional dispatch of fresh real HTTP verifier. These are static/technical PASS, not owner art approval.

## Next
Owner Ctrl+F5 Studio, selects new local source-only JSON; sees recognizable original Idle unmorphed with bones on top, can drag skeleton. Actual owner browser/drag review pending due autocheck:false. Future full RUN6 skin requires independently closed and owner-approved 15 body parts with proper occlusion, seam and bone-width calibration, then a separate preview and game release. Existing original Idle and game remain unchanged.

**Trạng thái: PARTIAL — safe source-only review deployed; real RUN skin ART FAIL / owner review pending.**
