# 2026-11-29 — Scheduled QA must not deploy unapproved Private main

## Resumed verified state
- Previous checkpoint 00000012. Public HEAD before change `35f80eb971c6f4ae10e1d20980f3f300cd90d966`, Private HEAD `503e828cd0f7345efb76c9423892255f417e6b81`, most recent owner-directed release request pins approved compiled PRIVATE source `41fd9dfaa66ceb4090530f9042d066bace4f152f`.
- Real previous build #46183313871 terminal SUCCESS, shared running build protected from cancellation. Earlier canonical owner Shift+F8 receipt and actual Idle12/Walk4/Punch4/Kick4 PixelView proof PASS.

## Observed safety defect
- INSPECTED (not observed actual bad deploy): `.github/workflows/build.yml` scheduled hourly checks resolve PRIVATE `main`, but `Upload Web game as PUBLIC GitHub Pages artifact` had a broad condition with `github.event_name == 'schedule'` OR `vars.AUTO_DEPLOY_PAGES == 'true'`. Thus hourly checks could export and publish Private HEAD without a new one-file owner-approved art review request, overwriting the current approved Pages release with unapproved source. A separate `.ci-pages-success.txt` cache by source SHA encouraged treating automatic scheduled publishing as legitimate.
- Scheduled main QA and owner-approved release should remain separate: routine QA may read and check Private HEAD, but never publish canonical Pages. User explicitly authorized existing Pages, not unconditional automated publishing of unreviewed art. Explicit manual `workflow_dispatch` with `deploy_pages=true` is still a separately authorized operator action.

## Change and verification
- Public `a2bde2884f54a444514a42991e1880bbf0831759`: Pages upload condition now permits only Public CI `push` (which resolves the latest validated one-file approved source) OR manual `workflow_dispatch` with `inputs.deploy_pages == true`. Removes `schedule` and implicit `vars.AUTO_DEPLOY_PAGES` paths. Removes redundant schedule-only Pages cache restore, and scheduled compile cache-hit now skips rebuild without requiring Pages cache. The schedule still inspects/compiles Private main if its compile cache misses, but cannot upload the Pages artifact and so cannot deploy canonical Pages. Full build, timeout and strict artwork/review gates remain.
- Public `ci/validate.sh` adds static schedule non-deployment contract and asserts no opportunistic AUTO_DEPLOY_PAGES override or schedule path in Pages upload condition. This assertion is static and cannot by itself prove an actual scheduled event was executed.
- Actual Public [#46184044190](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46184044190) TERMINAL SUCCESS, created 2026-11-28T20:00:05Z, concluded 20:01:34Z. Both preflight + Godot import/export PASS; log `SCHEDULED_PRIVATE_MAIN_NONDEPLOY_CONTRACT_PASS`, source exactly approved 41fd9dfa; Web-family cache HIT; versioned pack SHA256 `6fba91faba58efa2279ce9023729fdec6ca2ac5167eb34bedaf470ce2111a513`. GitHub Pages `Reported success!` at 20:01:01.826Z; exact canonical no-query Chromium `PASS_CANONICAL_ALL_BASE_CLIPS_DRAWN` at 20:01:28.641Z.
- IMPORTANT: #46184044190 is a Public `push` test, NOT an actual `schedule` event. It verifies workflow gates and real regression, not end-to-end scheduled-event observation. No new source art or private compiled game modifications were made.

## Next action / original owner metric
- Future hourly `schedule` run should be observed to completion to separately confirm no Pages deploy job is invoked. Do not intentionally publish an unapproved Private main for test purposes. Do not fabricate schedule-run evidence.
- Original user asks at least 50% less elapsed time from instruction for a genuinely NEW owner-approved sprite (>15 minutes baseline) to visible game on the owner's PC (<7.5 minutes). Technical release portion already 66–79s in controlled Chrome, but NO genuinely new approved sprite or owner's real Shift+F8 receipt was provided in this continuation. Source preparation/visual approval timing therefore remains unmeasured and cannot be declared complete. Avoid repeated same-art deployments merely to optimize irrelevant seconds.
- Checkpoint ends with all deliberately started workflows terminal SUCCESS. Protect approved art, exact immutable source, one canonical /physics-v2/ URL.

**Trạng thái: PARTIAL — chưa hoàn tất kiểm chứng schedule thực tế và yêu cầu thời gian đầu-cuối trên thiết bị chủ sở hữu.**
