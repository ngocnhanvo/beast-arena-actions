# 2026-11-29 — One-command safe owner-approved sprite handoff, terminal CI/Pages/Chrome PASS

## Resume and verified context
- From checkpoint 00000013: Public source head `1ad54423f6e9c86fb7251c876c422d07bc13d214`, Private source head `13e7ee176130dfe107f9292eeb0ca442cd1b0ee9`; most recent approved compiled Private game source `41fd9dfaa66ceb4090530f9042d066bace4f152f`. Original owner-approved Base Idle12/Walk4/Punch4/Kick4 pixels, pivots, clip timing, combat and physics must NOT be altered.
- A one-file request `release_requests/YYYYMMDD-SHA8-slug.json` already triggered dispatch+Pages+Chrome (~66–79s to controlled preopened Chrome). Slow human/agent transfer from approved Private artwork commit to a safe Public request was a plausible avoidable manual burden, NOT directly measured to consume minutes.

## Implementation
- Public `b65d6c72c842acd8e067e064b7edf8d446922360` adds `ci/prepare_approved_sprite_release.py` as a no-side-effects-by-default CLI, reusing existing `release_request_gate.validate_request` and `verify_reachable_on_private_main`.
- Inputs: exact 40-character lower-case PRIVATE SHA, a 4–48 char slug, literal owner instruction, and explicit `--owner-confirmed` if writing/pushing. `--write` prepares exactly one JSON only; `--push` requires authorized local Git identity on clean local `main`, fetches `origin/main`, checks exact local/remote parity, verifies Private/main ancestry with `BEAST_ARENA_READ_TOKEN`, forbids duplicate source by default, validates one-file schema, then commits exactly one request and pushes without force. `--allow-redeploy` must be deliberate. A possible ambiguous push acknowledgement is NEVER retried automatically; inspect remote and Actions. DO NOT use ordinary GITHUB_TOKEN pushes to trigger workflow-on-push; local authorized Git credentials are required.
- No approval inferred from tests or source SHA: `--owner-confirmed` represents a real owner instruction to put art IN GAME FOR REVIEW, distinct from final visual acceptance. No Private source art, credentials or unreviewed assets are added to Public.
- Usage from clean authorized public checkout:
  `python3 ci/prepare_approved_sprite_release.py --source-sha <EXACT_PRIVATE_SHA> --slug <descriptive-slug> --owner-request "<actual owner instruction>"` (dry run).
  Then after actual owner approval with a clean checked-out main:
  `BEAST_ARENA_READ_TOKEN=<credential-in-env> python3 ci/prepare_approved_sprite_release.py --source-sha <EXACT_PRIVATE_SHA> --slug <descriptive-slug> --owner-request "<actual owner instruction>" --owner-confirmed --push`.
  This triggers existing one-file workflow once; it does NOT synchronously wait for parent/child terminal. Release agent must watch both full workflows, Pages and exact canonical Chromium and preserve owner-local Shift+F8 receipt.
- Eight new adversarial `ci/test_prepare_approved_sprite_release.py` unit tests cover dry-run no write, owner signoff gate, strict schema, duplicate prevention, bad slug/sha/text, dirty git refusal, one-file push to local bare Git remote, stale origin/main rejection. `ci/validate.sh` runs them and compiles new script. These do NOT constitute a real fresh owner artwork release.

## Actual terminal verification
- Real Public Push [#46184926003](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46184926003) terminal SUCCESS: 2026-11-28 ~20:09:52Z–20:11:34Z; preflight 8 new tests PASS in ~0.22s, build reran the 8 tests in ~0.13s; reused approved source exact Private SHA 41fd9dfa, Web-family template cache HIT, Godot native tests and Web export PASS, immutable pack SHA256 `37cb890edbfb5bbbde7487c818305669be6aed3b55365476f7b58aa03b9e4e83`; Pages `Reported success!` 20:10:54.846Z, no-query canonical Chrome `PASS_CANONICAL_ALL_BASE_CLIPS_DRAWN` 20:11:28.736Z (Idle12 Walk4 Punch4 both hands Kick4 actual draws).
- Public build/Pages/Chrome ran on **unchanged already-approved Private source**, not a fresh approval; no newly created Public release request this turn. Docs-only changes do not trigger another build.

## Scheduled QA and original owner goal
- Eight historical hourly scheduled runs found; most recent [#46147332365](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46147332365) SUCCESS with Pages skipped, but predates Public schedule publish-gate fix `a2bde288`. No post-fix true `schedule` event yet in available results; it remains separately pending. Never claim a push run tests the `schedule` event.
- Original user goal **>15min from instruction for brand-NEW sprite through art creation/review/integration to actual owner's PC** reduced >=50% (<7.5min) remains UNMEASURED. The new CLI simplifies the manual handoff and was locally simulated, but no new owner-approved sprite or owner device receipt exists to measure its effect. CI Chrome timing is not equivalent to owner device observation.

## Next checkpoint action
Use new script only when genuine new approved original artwork and Private source SHA exist. Record instruction/approval/source timestamps; run dry-run, owner-confirmed one-file push with authorized local Git, wait terminal parent and child, compare exact source + immutable PCK, Pages + all requested pose frames, have owner copy Shift+F8 receipt from real PC. Compare whole task to <7.5m. Monitor next ACTUAL scheduled run after fix and ensure `deploy-pages` is SKIPPED. Do not redo already passing same-source bench or claim visual signoff.

**Trạng thái: PARTIAL — chưa hoàn tất đo tổng thời gian từ sprite mới đến máy người dùng và chưa kiểm chứng post-fix schedule event thực tế.**
