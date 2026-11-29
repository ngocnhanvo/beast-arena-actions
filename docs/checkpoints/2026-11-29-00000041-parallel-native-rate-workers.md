# 2026-11-29 — Parallel native sparse-rate QA (verification in progress)

- Baseline checkpoint 00000040: native-only #46238439232 SUCCESS in 34s. Logs show each 5/10/20/60 FPS case costs ~2.15s serially, ~8.7s total; setup/import/queue time is separate.
- `ci/run_native_sprite_rates.py` starts four independent actual Godot processes, each strict-selected native rate at unchanged 60Hz. Separate engine logs; read-only imported project. Every rate must emit its exact six ordered frames, one jump and landing, altitude >0.7m, single-rate completion at physics_hz=60 and exit0 without runtime/compile errors. Missing/duplicate/incorrect evidence, nonzero exit and 45s worker timeout fail the whole gate; workers always joined.
- Same helper runs in build.yml BEFORE export/Pages and isolated no-deploy QA. Default is parallel only. Explicit QA request filename slug `benchmark-*` opts into original serial baseline then parallel on SAME source+runner; it grants no deployment authority and preserves strict three-key QA scope.
- Local validation: workflow YAML parses; full ci/validate.sh PASS including 10 new adverse worker tests (real thread barrier proves concurrent start). Existing release/approval/no-deploy protections retained.
- PENDING: real native same-runner A/B and invalid-rate Godot check. Full task→owner-device reduction remains unmeasured. No new art, source publication, Web export, artifact or Pages deployment.
- Next: exact-source QA benchmark, await terminal, compare all physical results, add run URL, timings and source SHA here and Private counterpart. Live game remains 6acfa78c.

Trạng thái: PARTIAL — chưa hoàn tất.

Pinned Private test-only source for benchmark: `45a3784bdccb1abcd57d94aca9b0339b38ae3397`.
