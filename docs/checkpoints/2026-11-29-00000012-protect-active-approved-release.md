# 2026-11-29 — Protect in-progress approved sprite build from concurrent CI pushes

## Resume context and observed blocker
- Resumed Public main `12388e300d17526b4074008aa049d456ba36c2fe`, Private main `612ee267b57ee964e1559b020f2280e5a3605406`, checkpoint 00000011. Exact latest approved compiled source `41fd9dfaa66ceb4090530f9042d066bace4f152f` (Idle12/Walk4/Punch4/Kick4). All owner art and gameplay are protected.
- OBSERVED in Public `.github/workflows/build.yml`: shared concurrency group `beast-arena-public-ci` had `cancel-in-progress: true`. A routine Public CI tooling push or hourly run arriving while an approved sprite release was building could cancel the **running** release; the parent one-file request uses a separate concurrency group and would see its child release fail. This was verified as a code/configuration risk, NOT witnessed as an actual canceled approved run. This cancellation could add minutes from restart if it occurs, but no percentage speedup is proved.
- Current GitHub Actions queues may still replace a *pending* run even when cancel-in-progress=false. This change protects the **running** release; it does NOT guarantee preserving every pending release in unusual concurrency/rate scenarios. Do not overstate.

## Change
- Public `11bcd75a748f5c0a9fa7f72764258faa2f7cf8ec`: set shared build concurrency `cancel-in-progress: false`. Keep existing 35-minute build timeout, Pages deployment gates, one-file approval gate, exact latest-approval Private source resolver, and real Chromium QA. Preserves single-group serialization to avoid parallel Pages overwrites. Added static invariant in `ci/validate.sh` requiring group, false cancellation and timeout.
- No new source art, no Private compiled code changes, no additional manual one-file request or duplicate manual dispatch. GitHub Actions run tests the revised workflow on the same most recently approved Private source; it is a CI tooling deployment, NOT a new art-approval event.

## Terminal verified proof
- Public workflow [#46183313871](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46183313871) `2026-11-28T19:51:11Z`–`19:53:00Z` **TERMINAL SUCCESS**. Preflight config PASS, native game Godot import/test PASS (Base Walk4/Punch4/Kick4 with Idle12 preserved), Web-family template cache HIT, Pages `Reported success!` at `19:52:18.847Z`, canonical exact no-query Chromium `PASS_CANONICAL_ALL_BASE_CLIPS_DRAWN` at `19:52:54.592Z`.
- Build log: `Resolved immutable game revision: 41fd9dfaa66ceb4090530f9042d066bace4f152f`. New versioned pack sha256 `9cc67bbb1bc06043d91bad29975783a23f1bea3fc384d236685c412f0321baf7`. Owner Shift+F8 receipt remains available on published canonical URL. This success confirms functional regression gates, NOT empirical reproduction of concurrent cancellation/race.
- Last successful run terminal; documentation-only followups do not trigger a build.

## Scope, remaining requirement and next checkpoint
- The user's reported >15-minute wait starts from instruction for **new sprite art**, not CI dispatch. Improvements confirmed: ~74–79s GitHub request-to-controlled-Chrome for approved source (previous checkpoints), actual multi-clip game draw evidence, public SHA resolver, on-device opt-in receipt, and now protected running release. We have **not** measured total new art creation + review + source commit + approved request + owner PC observation under <7.5min. No owner new sprite assignment nor actual device receipt exists in this run.
- Next real approved NEW sprite: record message start timestamp, source art creation/approval (only owner signs off visual art), native source hash/clip/pivot, Private commit, one-file Public release request, wait for child and parent terminal, verify canonical real D/F/G game and owner Shift+F8 receipt. Do not invent owner timestamps or claim 50% improvement based only on compiler/Chrome. Further workflow changes should target a verified bottleneck; do not create speculative same-source releases.

**Trạng thái: PARTIAL — chưa hoàn tất mục tiêu tổng thời gian từ giao sprite mới đến game trên máy chủ sở hữu.**
