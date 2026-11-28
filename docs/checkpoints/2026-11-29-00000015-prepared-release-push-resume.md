# 2026-11-29 — Fix prepared one-file sprite release handoff, 11 tests and live CI/Pages/Chrome PASS

## Resumed contract and observed actual bug
- Private HEAD before change `1f59ff2388a1db309c71d047c0daee790eca663c`, Public HEAD `9923160ef9a160ab46336275fafb03f4f7cc388d`, previous checkpoint 00000014.
- Public `ci/prepare_approved_sprite_release.py` added default dry-run, optional `--write` and `--push` for an owner-directed one-file release. LOGIC BUG: `--write` creates an untracked request while `--push` demanded completely clean working tree, then rejected an existing file. Therefore an intended staged handoff `--write` followed by `--push` could NOT complete.
- This is a reproducible source bug with CI evidence, not a measured owner wait or appearance change. The source art, physics, animation clips, Private SHA `41fd9dfaa66ceb4090530f9042d066bace4f152f` remain unchanged.

## Fix and first failed trial
- Public `d28d1a5c8aaf44310e4a6aff179892b302d4b71a` adds exact prepared-request recognition: when existing path has EXACT bytes of the requested schema JSON, a push may reuse ONLY that one untracked path on otherwise clean local `main`. Symlink, tampering, staged unrelated files, dirty checkout, remote mismatch, duplicate source in older requests, invalid Private ancestry all fail closed. Preserve non-force single Git push, no automatic re-dispatch on ambiguous result. `--write` still never publishes, `--push --owner-confirmed` checks all gates and submits exact one-file commit.
- Three adversarial tests added: actual write-then-push to LOCAL temporary bare Git remote, tampered prepared request refusal, unrelated dirty file refusal; unit count becomes 11. Initial Public workflow [#46185767040](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46185767040) TERMINAL FAILURE before deploy, as intended: one legacy duplicate-error assertion expected a different error string, while a new test expected default `git status --porcelain` to list individual untracked file rather than its parent directory. No bad Pages deploy.
- Public `e31a4a7fe41e921318010ec0c28f6f27b16efab4` corrects diagnostics and asserts `git status --porcelain --untracked-files=all` consistently. Does NOT relax the clean-only-one-exact-request guard.

## Terminal proof
- Corrected Public [#46185814313](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46185814313) COMPLETED SUCCESS (native/build and independent preflight, Pages, real canonical no-query Chrome). Log: 11 tests PASS in preflight at 2026-11-28T20:19:55Z and 11 tests PASS in build. Exact approved Private source selected `41fd9dfaa66ceb4090530f9042d066bace4f152f`; Godot versioned pack SHA256 `6fc8cb0e707ca8706db168bc5673658c975a31f5e93f5acb677983f121be998d`; Pages `Reported success!` 20:20:41.185Z; canonical actual Base Idle12, D Walk4, F both-hands Punch4 and G Kick4 draw PASS 20:21:13.444Z. No new art or new Public release_request was pushed in this turn; the file-push path was exercised against a temporary LOCAL bare Git remote in automated tests.

## Remaining / next actual task
- Need first REAL owner-approved new sprite art, source commit, and measured original user instruction-to-owner-device total (<7.5m from reported >15m baseline). Without art approval and owner's own Shift+F8 device observation, controlled CI Chrome cannot satisfy this original 50% goal. Do not create artificial one-file redeploys to imply speedup.
- Post-fix `schedule` event after Public `a2bde288` remains unobserved (earlier scheduled SUCCESS with Pages skipped predates fix). Observe next genuine hourly run and verify Pages skipped; do not fabricate event success.
- Owner handoff: dry-run -> optional `--write --owner-confirmed` -> identical `--push --owner-confirmed` using the SAME slug, source SHA and owner request. Requires clean main other than exactly generated untracked JSON and remote/main parity, authorized local Git credentials and Private ancestry token. Monitor matching parent and child Actions through terminal; verify actual canonical release, then owner personal-device receipt.

**Trạng thái: PARTIAL — chưa hoàn tất mục tiêu 50% thời gian đầu-cuối và schedule sau sửa.**
