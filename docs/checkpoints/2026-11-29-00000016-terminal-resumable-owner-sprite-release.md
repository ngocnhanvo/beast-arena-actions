# 2026-11-29 — Terminal resumable one-file sprite release monitor (actual CI/Pages/Chrome PASS)

## Resume context and verified prior state
- Previous checkpoint 00000015. PRIVATE main at start `e3fa9e2effcd371b148d71ebee76a8e050c5c5e6`, PUBLIC main `94933ff3241227659845eb6bd9bf54a9fb65d764`.
- Owner-approved unchanged compiled game `41fd9dfaa66ceb4090530f9042d066bace4f152f` (Idle12/Walk4/Punch4/Kick4); no artwork, physics or gameplay edited.
- Previous CLI `ci/prepare_approved_sprite_release.py --owner-confirmed --push` only reported `PUSHED_PENDING_GITHUB_ACTIONS`, requiring manual tracking for the automatic one-file parent, its dispatched Godot child, Pages and canonical Chromium. This was a verified control/observability gap, NOT established duration savings.

## Code and fail-closed contract
- Public `61d89b88ce71265e4c072ef07e48a7b7baf5ff4a` adds `ci/watch_approved_sprite_release.py` (read-only GitHub Actions APIs) and offline adversarial test suite; `ci/prepare_approved_sprite_release.py --wait` prints one-file Public commit SHA immediately after a successful push, then waits for matching parent + child terminal. Parent is selected only if its `head_sha` equals exact authorized Public one-file commit, `path=.github/workflows/approved-sprite-release-request.yml`, push/main. Child must be dispatched build.yml, exact `display_title='Sprite release '+private_sha`, and run within parent runtime window. Parent terminal SUCCESS includes early preopened Chrome canary; child terminal SUCCESS alone is insufficient: 3 named jobs preflight, Godot import/export, and Pages+canonical browser must have conclusion success. This NEVER claims owner physical browser observation or aesthetic acceptance.
- Public `f08ae0b1ceead7302afb823e5b94ab0a9b83e669` pins child `head_sha` to exact same Public request commit and adds negative mismatch test; prevents incorrectly linking another dispatch of the same Private SHA.
- Public `6020764c993444a31a4bfde6146522f2f74c51c3` adds optional `--parent-run-id` plus `--child-run-id` to read-only monitor for recovery after long interruption when the release is no longer in the most recent 100 Actions; both run IDs are re-verified against immutable SHA/path/event. Tests include recovery without listing recent history and rejecting wrong child SHA/invalid ID.
- Timeouts are bounded, errors fail closed, and no automatic re-push, redispatch, hidden source/token output, or Private artwork copy occurs. Tests simulate the exact real parent #46181143002 and child #46181161231 run shape without touching production. This is NOT a real NEW sprite release using the watcher in this turn.

## Usage after *real owner-directed* approval
From a clean authorized Public main, after Private game sprite source committed and validated:
```sh
# Inspect intended request without effects.
python3 ci/prepare_approved_sprite_release.py --source-sha <FULL_PRIVATE_SHA> --slug <clip-slug> --owner-request "<literal owner approval>"

# Push exactly one request and await parent/child build+Pages+Chrome terminal.
python3 ci/prepare_approved_sprite_release.py --source-sha <FULL_PRIVATE_SHA> --slug <clip-slug> --owner-request "<literal owner approval>" --owner-confirmed --push --wait

# If terminal output disconnects AFTER a successful push, DO NOT re-push.
# Resume without write; both run IDs optional for recent runs, supply for old runs.
python3 ci/watch_approved_sprite_release.py --public-sha <ONE_FILE_PUBLIC_COMMIT_SHA> --private-sha <FULL_PRIVATE_SHA> --parent-run-id <PARENT_ID> --child-run-id <CHILD_ID>
```
- Requires Private Git ancestry token for new push; watcher only reads PUBLIC Actions and accepts optional GH_TOKEN. `--write` alone is not a publish; `--wait` without `--push` is rejected. Only real owner can authorize in-game art review; not automatic final art signoff.

## Real technical evidence (all launched workflows terminal)
- First implementation [#46186694168](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46186694168) terminal SUCCESS with native, Pages and canonical browser. Strengthened exact Public child identity [#46186740617](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46186740617) terminal SUCCESS (approved game 41fd source).
- FINAL after resumable ID enhancement [#46187079876](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46187079876) terminal SUCCESS. Preflight and build each ran **13 monitor tests PASS** including exact Public commit and historical run ID resume; immutable approved PRIVATE SHA `41fd9dfaa66ceb4090530f9042d066bace4f152f`; exported game pack SHA256 `000a16d758434e9dbeadf45c73bdaa4ffcdb8a03f894eb254d72e302ab3fdff7`; Pages `Reported success!` at 2026-11-28T20:35:14.140Z; no-query canonical `PASS_CANONICAL_ALL_BASE_CLIPS_DRAWN` at 20:35:47.859Z (Idle12, real D Walk4, both F Punch4, G Kick4 actually drawn).
- No owner-approved NEW sprite was created, reviewed or requested for deployment. These CI runs rebuilt same already accepted art and do not prove the new CLI's actual real GitHub one-file push + wait in production; tests use a simulated GitHub API and prior real run identifiers.
- First actual hourly `schedule` after `a2bde288` still unobserved; historical schedules predate patch. Current successful Public push is not a substitute.

## Original total time target (still open)
- The owner's baseline is >15 minutes from instruction to sprite actually visible on their own PC; target <7.5 minutes (50% reduction). Earlier ~66–79 seconds were one-file dispatch-to-controlled-Chrome only. We cannot substitute CI's Chrome or self-reported success for actual new art creation/owner approval/device receipt.
- For a genuinely NEW original approved sprite, log assignment start, source art and Private exact SHA, owner review, single Public request, monitor parent+child terminal, use actual owner Shift+F8 copyable device receipt, then compare whole timeline. Stop speculative repeating same-source releases without newly verified bottleneck.

**Trạng thái: PARTIAL — chưa hoàn tất đo tổng thời gian artwork mới đến máy người dùng, chưa có actual post-fix schedule event.**
