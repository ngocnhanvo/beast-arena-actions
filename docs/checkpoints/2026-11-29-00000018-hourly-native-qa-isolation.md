# 2026-11-29 — Hourly native QA isolated from approved sprite release

## Resume / live evidence BEFORE change
- Public prior HEAD `a48ffd5cb15d4c41144ca38ea9bb92d25d71839a`; Private HEAD `da57a77c7832f9348211050e7ad7834eb07206fc`; compiled approved Private Base remains `41fd9dfaa66ceb4090530f9042d066bace4f152f` with Idle12/Walk4/Punch4/Kick4 artwork unchanged.
- First real scheduled event after publication-safety fix: [#46188906702](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46188906702), `event=schedule`, UTC 2026-11-28 20:55:31..20:57:06, SUCCESS on Public `a48ffd5cb15d4c41144ca38ea9bb92d25d71839a` and Private main `da57a77c`.
- Actual build job #141114976893 reported Pages artifact upload **SKIPPED**; deploy-pages job #141115393371 **SKIPPED**; public binary artifact step skipped; `Resolved immutable game revision: main`, `SCHEDULED_PRIVATE_MAIN_NONDEPLOY_CONTRACT_PASS`. Downstream workflow_run #46189041943 publication gate SUCCESS but browser-smoke SKIPPED because no deploy.
- **New finding:** schedule nevertheless performed full Web + Windows exports, Web PCK versioning and PRIVATE repo release upload step **SUCCESS**. It occupied the same workflow concurrency group as approved sprite releases for ~95s. This is unnecessary work for hourly QA and can delay approved releases if queued at the same time; queue-delay impact is a HYPOTHESIS, not a measured overlapping release.

## Change (Public workflow and static QA guard only)
- Give `schedule` its own `beast-arena-hourly-native-qa` concurrency group, distinct from the uncancelled `beast-arena-public-ci` approved release group. Pages remains serialized by its existing separate deploy group. Keep `cancel-in-progress: false`.
- When `event=schedule`, run PRIVATE main import and native tests if uncached; SKIP export-template fetch/install, Web/Windows exports, Web PCK versioning, ZIP packaging, PRIVATE release write, PUBLIC binary artifacts and Pages deploy. Preserve success-SHA cache for repeated hourly checks and existing explicit/manual full-export paths.
- Enforce the above with a negative-contract check in `ci/validate.sh`; the static test also ensures key native tests remain enabled on schedule. Never treat static guards as proof of a real schedule execution.

## Verification status and next
- Public CI push will exercise validation, approved-source native/Web/Pages and all-four canonical Chromium regression with exact approved art. Check run and **wait until terminal** before labeling the Public change technically verified.
- The NEXT actual `schedule` event must show both exported artifacts and PRIVATE release steps SKIPPED, no Pages deploy, no cross-queue wait. If that event has not happened yet, mark runtime **PENDING**, not PASS.
- Original owner requirement >15 min from NEW sprite instruction to own-device visible, target <7.5 min: still **UNMEASURED**, requires genuinely new owner-approved sprite and Shift+F8 owner-device receipt. Never re-release unchanged art to fake the metric.

**Trạng thái: PARTIAL — chưa hoàn tất kiểm chứng CI/schedule và thời gian task-to-owner.**

## Live verification after commit (2026-11-29 UTC)
- First attempted Public commit `3ad34185a2fd0c451ff3fbed1ee4eedd1963dba1`: [#46210368458](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46210368458) terminal **FAIL CLOSED** before Pages. Preflight had an obsolete literal `group: beast-arena-public-ci` assertion and rejected the new event-specific group. This was a TEST-CONTRACT mismatch, not Godot/gameplay/art failure; no Pages deploy.
- Corrected `ci/validate.sh` to assert the exact event-aware concurrency expression at Public `c648da96bccd44a95e94fd83fca1709b26017703`. Actual run [#46210423833](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46210423833) **TERMINAL SUCCESS** (2026-11-29 01:18:23 UTC), preflight, Godot, Pages and canonical Chromium.
- Public preflight log `SCHEDULED_PRIVATE_MAIN_NONDEPLOY_CONTRACT_PASS` and `SCHEDULED_NATIVE_ONLY_NO_PRIVATE_RELEASE_CONTRACT_PASS` verified. Native Game Base original source unchanged, Pages `Deploy Pages (attempt 1)` SUCCESS, `Confirm Pages deployment completed` SUCCESS, canonical real no-query `CANONICAL_BASE_VISUAL_INPUT_AND_DRAW_PASS: status=PASS_CANONICAL_ALL_BASE_CLIPS_DRAWN` at 01:18:20.244 UTC. Child steps truly executed; no skipped-step false green.
- First actual `event=schedule` running NEW `c648da96` behavior **NOT YET OBSERVED**. Static check and push workflow cannot substitute. Next schedule must inspect job-level `Upload to PRIVATE repo release (optional)`, `Export Web and Windows`, `Export isolated Physics V2 Web preview`, `Version Godot Web pack`, `Package compiled exports only`, `Upload Web game as PUBLIC GitHub Pages artifact` all **skipped**, Pages job **skipped**, native core tests successful or explicitly cached.
- Original owner-PC new sprite task turnaround <7.5 minutes remains **UNMEASURED**, no new owner-approved art or actual Shift+F8 receipt. Owner artwork untouched.

**Trạng thái: PARTIAL — chưa hoàn tất schedule runtime sau thay đổi và phép đo end-to-end máy chủ sở hữu.**
