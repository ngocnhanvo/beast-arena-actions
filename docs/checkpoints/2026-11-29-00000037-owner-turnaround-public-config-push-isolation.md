# 2026-11-29 — Release turnaround audit and public config-push isolation

## User-observed delay
- Owner reports ~30min from instruction "add newly approved F+G Jump6" to visually reviewing game. Do NOT substitute build time for user wait.
- This chat's exact first release-request parent `46235070438` started **06:47:31 UTC**; final SUCCESS parent `46236202011` completed **07:06:18 UTC**: at least **18m47s** spent from first release to last terminal confirmation, not counting preflight artwork segmentation/source preparation before 06:47.
- Five consecutive Jump6 release child attempts: FAIL `46235085170` (first Chrome chord/all-cel assertion), FAIL `46235447976` (frame 0 absent, Chrome [1..5]), FAIL `46235739328` (frame 5 absent, Chrome [0..4]), FAIL `46235978647` (45ms F-first browser lead became punch, jump_events 0), PASS `46236217788` (exact 6×80px F+G real-G-first, all frames drawn and physical landing). No manual device timestamp; full chat-to-owner 30m is user-reported, not server-measured.
- Public CONFIG-only pushes were unnecessarily running duplicate Godot source builds, Pages deployments and canonical full Chrome checks for older approved source (e.g. `46235060526`, `46235414297`, `46236171304`) while an owner-release parent+child was running. A config push could contend in shared `beast-arena-public-ci` concurrency group and deploy a different revision; this duplicated CPU/cloud and created stale-release/race risk.
- Native Godot scene test alone did not catch Chrome frame 0/5 loss under slow WebGL; both root causes eventually fixed with real Chrome instrumentation and logical visual-only tail. These costly failures must be prevented through deterministic presentation QA before production release in a separate future change; do not pretend that the current isolation patch alone achieves 50%.

## Public workflow change (NO SOURCE ART CHANGE)
- `.github/workflows/build.yml`: on Public `push` to CI/YAML/README, execute **preflight only**, no PRIVATE source checkout, no Godot, no PCK, no Pages or Chrome. Push runs now have dedicated `beast-arena-public-config-qa` concurrency group, separated from `beast-arena-public-ci` release and `beast-arena-hourly-native-qa` schedule.
- Explicit `workflow_dispatch` with `deploy_pages:true` remains full build, manifest/PCK/Pages and strict live canonical G/F+G Playwright. `release_requests/*.json` still triggers ONLY `approved-sprite-release-request.yml` parent with full SHA, then exactly one child build/release and preopened browser canary; the source-art approval gate is not weakened.
- Defense-in-depth: Pages-artifact upload also checks **manual deploy_pages:true only**. All five fastlane browser steps now require approved `workflow_dispatch`; stale config-push side effects cannot occur.
- `ci/validate.sh` protects no-push-build/no-push-Pages and isolated group. A real Public push needs terminal CI validation evidence to confirm; source-only/static inspection is not enough.

## Acceptance and next actions
- CI config push must show terminal SUCCESS, one preflight job only; `build` SKIPPED and `deploy-pages` SKIPPED; check the canonical deployed Private SOURCE SHA **still** `6acfa78cd4ddad452e416d9baf7ac082e466814f` and do NOT trigger an approved sprite release.
- Next release timing must record task assignment start, asset approved/source commit, one-file request, parent/child queue, Godot native, Pages deploy, real Chromium and owner's personal browser timestamp. Target at least 50% decrease from owner-observed ~30min (<=15min), stretch <=7.5min. These are not yet measured/verified.
- Next change: add a deterministic Godot presentation test at simulated slow rendering cadence (e.g. 5/10/20/60 FPS), require all Jump6 cels in order, actual single F+G jump/ground shadow fixed and zero phantom attacks before Pages. Need real workflow test/QA; do not edit approved art.

**Trạng thái: PARTIAL — Public CI config push and release safety still need actual terminal verification.**
