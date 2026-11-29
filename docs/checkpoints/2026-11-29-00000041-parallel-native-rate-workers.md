# 2026-11-29 — Parallel native FPS QA verified in real Godot

## Exact scope and revisions
- PRIVATE test-only source: `45a3784bdccb1abcd57d94aca9b0339b38ae3397`; PUBLIC implementation: `4217199b2f5669e221316f7ec61610262154f542`.
- Only native test argument selection and PUBLIC orchestration changed. Production source, approved Idle12/Walk4/Punch4/Kick6/Jump6 atlas pixels, authored poses, physics, combat, hitboxes and live game were not changed. No approved release request, Web export, public binary artifact or Pages deployment in this task.
- Live manifest checked before and after: source `6acfa78cd4ddad452e416d9baf7ac082e466814f`, pipeline `a7c06eef6a16bbad01bcf146da961bf1c83c9c9f`, build `46236217788`, pack `index.671f6788867070add7e6.pck`, SHA256 `671f6788867070add7e6403eb2b13a0c5e4f88d0655fc7942762799f789aac27` — unchanged.

## Observed bottleneck and implementation
- Previous successful native #46238439232 ran four ~2.15s cases in sequence (~8.7s of native test), while Godot install cost ~1.7s. Parallelizing cases addresses the larger measured interval.
- SAME original GDScript harness accepts one optional `--presentation-fps=5|10|20|60`; with no argument it retains original serial all-four behavior. Every worker asserts physics stays exactly 60Hz, instantiates its own real scene, feeds real G+F input, checks all original frame/pivot/ground-shadow/jump/landing/no-phantom-strike/Idle12 invariants. Unsupported/duplicate/unknown args fail.
- `ci/run_native_sprite_rates.py` concurrently launches four independent Godot processes against read-only imported project, separate engine log per process. Every worker must exit0, emit its exact ordered six-frame/rate/physical result and single-rate 60Hz completion, with no runtime/compile errors. Missing/duplicate evidence, wrong rate/frames, nonzero exit or timeout fails the entire batch. Always joins all workers; no silent serial fallback or orphaned children.
- build.yml invokes the same helper BEFORE export/Pages. QA-only default is parallel; validated filename slug starting `benchmark-` opts into bounded serial/parallel A/B without changing the strict 3-key LOW_FPS_NATIVE_NONDEPLOY scope or granting publication rights.

## Actual terminal evidence
- Public configuration [#46239226111](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46239226111) **SUCCESS**, 07:42:31Z–07:42:46Z = 15s. Preflight PASS (including ten new adverse worker/concurrency tests); Godot build and Pages jobs SKIPPED. Local workflow YAML parse and full preflight also PASS.
- One-file benchmark request `8e601d7a77fc8dcde49b2db2f8b7157f9521e17e`, [#46239263947](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46239263947) **SUCCESS**, 07:43:04Z–07:43:33Z = 29s including BOTH serial and parallel tests. SAME source, SAME runner:

| Measured native test interval | Seconds |
|---|---:|
| Original serial 4 rates | 8.797 |
| Four independent parallel worlds | 2.413 |
| Saved | 6.383 |
| Reduction | 72.6% |

- All four rates reported `cels=[0, 1, 2, 3, 4, 5] jump=1 land=1 max_altitude_m=1.09806847572327`; serial and parallel physical altitude matched within 0.00001m. Real unsupported rate7 produced nonzero exit and correct rejection, with no PASS marker: `NATIVE_INVALID_RATE_REJECTED: fps=7`.
- Normal parallel-only request `54d28e42240138f98803ef4deda833001fd9b5b4`, [#46239337862](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46239337862) **SUCCESS**, 07:44:03Z–07:44:26Z = **23s total**; parallel native test **2.409s**, all 4 rates PASS, exact Private SHA confirmed, benchmark-only extra step SKIPPED. Prior total 34s vs new 23s are separate runner samples; paired native 72.6% above is the controlled comparison.

## Completion and limits
- DONE: test-only implementation, commit, same-runner A/B, all-four native parity, actual negative-rate check, normal-path terminal QA and configuration isolation. No GitHub permission blocker; all workflows triggered by this task completed SUCCESS.
- NOT CLAIMED: actual GPU/Chrome draw, new Pages release, whole task→owner-device 50% reduction or artistic approval. No new art was supplied in this optimization task. The full approved release workflow now references the verified helper; execution inside its next genuine sprite release is still to be observed (not redeployed just for a benchmark).
- NEXT: on the NEXT actual owner-approved sprite use source containing this harness, approved one-file release, keep native→Pages→canonical Chromium/preopened-tab proof, record entire task start and owner Shift+F8 receipt against ~30min baseline/<=15min target. Continue investigating local predeploy WebGL QA to avoid the historical four late browser failures. Read HEAD and latest run first; do not repeat completed A/B or deploy old art merely to demonstrate speed.

Trạng thái: PARTIAL — chưa hoàn tất.
