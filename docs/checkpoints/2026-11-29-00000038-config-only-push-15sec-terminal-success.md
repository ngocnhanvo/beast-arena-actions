# 2026-11-29 — Real preflight-only CI-push isolation verified in 15 seconds

## Baseline and owner complaint
- Owner uploaded screenshots of verbose 30min sprite integration session and reports ~30 minutes task-to-game. First Jump6 release request parent `46235070438` was created 2026-11-29 06:47:31Z; successful final parent `46236202011` completed 07:06:18Z = 18min47s from first release to final success, **plus source preparation before first release**. This 18m47s is not the full user latency.
- Four owner Jump6 release children failed: `46235085170`, `46235447976`, `46235739328`, `46235978647`; final child `46236217788` and parent `46236202011` terminal SUCCESS. Causes: WebGL first/last frame skip; synthesized F-first key delay triggered punch; native scene baseline passed even when browser failed. Previous unneeded config pushes also built and deployed stale approved sprites.

## Safe patch and exact empirical proof
- Public config/isolation commit `37e813ba6c755f451884dc5cea146514d4f591cf` changes ONLY `.github/workflows/build.yml`, `ci/validate.sh`, runbook and checkpoint. Public `push` on `.github/workflows/**`, `ci/**`, `README.md` now executes preflight alone, in separate `beast-arena-public-config-qa` concurrency group. `build` is strictly `workflow_dispatch` or `schedule`; Pages upload is strictly an explicit manual `deploy_pages=true`. All five browser fastlane conditions require approved manual `workflow_dispatch`. `release_requests/*.json` still activates separate parent and approved child, with original native/Pages/Chrome/canary gates preserved. CI static assertions prevent config-push rebuild/deploy regression.
- **ACTUAL push run `46237328237` TERMINAL SUCCESS**, started 2026-11-29 07:17:42Z, finished 07:17:57Z (**15 seconds**). Exact jobs: Validate public CI configuration **SUCCESS**, Import/test/export game source **SKIPPED**, Publish Web game to Pages **SKIPPED**. No new sprite release request. The last approved live game source remains `6acfa78cd4ddad452e416d9baf7ac082e466814f`; the new config-only push was not deployed. Link: https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46237328237
- This isolates redundant Public tooling pushes; it does not yet demonstrate a measured 50% improvement in a real subsequent new-sprite task.

## Next optimization and boundary
- Add a fast deterministic *actual GDScript* visual sampling QA at low render cadence (5/10/20/60fps, ensure 6 ordered Jump6 cels, grounded finish, no extra punch/kick) **before Web export/Pages**, then confirm with one real approved release when a new owner-approved sprite task requires it. A synthetic Python model alone does NOT validate real Godot code; don't report it as complete.
- Measure task received → sprite approved/source staged → preflight PASS → request committed → parent/child queued → Godot → Pages → canonical browser draw → owner's personal visible receipt. The owner-reported ~30m baseline targets <=15m (50%) and stretch <=7.5m; no completed full end-to-end measurement yet.
- Preserve all approved Idle12/Walk4/Punch4/Kick6/Jump6 source, source-unit contract, physics and combat. NO additional release/deploy just for documentation or testing the preflight-only patch.

**Trạng thái: PARTIAL — Public config-push safety PASS; full task-to-owner 50% speed target and low-FPS early native gate remain unverified.**
