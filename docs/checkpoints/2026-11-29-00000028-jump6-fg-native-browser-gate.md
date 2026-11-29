# 2026-11-29 — Owner Jump6 F+G strict canonical gate

- PRIVATE compiled new source `b1ff78086921d5fd141ebdc0e54a727f6cac67b9` advances from docs-only `9d337086`. Full-body six-pose native 80×80 Jump6 RGBA sprite SHA256 `136734653f53dc5f35c03224b64a6c064a3dd06432664332089208db53139dc6` is bound to actual 60Hz F+G physics jump, no attack/collider modification.
- Public source gate now detects jump markers as pair; older last-deployed Kick6 source without Jump6 still valid for pipeline-only push, but NEW source must carry the complete Jump6 clip/asset contract, matching strict native smoke comparator and browser draw counters. Added regression tests for missing atlas pair, mutated jump PNG and stale native binding.
- Canonical no-query browser `ci/playwright_canonical_controls.py` now uses real overlapping F/G keydowns, asserts one physical jump and landing, all six frames PRESENTED and DRAWN by PixelView, no phantom F punch or G kick, native 80px height, plus all existing Idle12/Walk4/Punch4/Kick6. Preopened tab release canary similarly asserts Jump6 after new PCK.
- This commit changes only Public CI/browser gates/docs. It is NOT itself an owner-approved new-art release. Next create exactly ONE new Public release_requests JSON for Private full SHA, then watch parent+child workflows, Pages and real Chrome to terminal; record errors as FAIL not as false greens.
- Owner has requested in-game review; final cosmetic acceptance remains owner-controlled.

**Trạng thái: PARTIAL — chưa hoàn tất native/Pages/Chrome và owner review.**
