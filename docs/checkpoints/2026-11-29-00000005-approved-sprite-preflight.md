# 2026-11-29 — Approved sprite source preflight before Godot (fast integration)
## Root cause (observed)
Owner reports >15m assignment-to-visible even when release-only is 88.96s. Verified Kick4 failed two earlier native runs (#46169582506 and #46169726924) because the native source still compared the retired Kick2 clip. That should be detected at source checkout, not after Godot import/build. Manifest, runtime and native tests have separate clip identifiers and asset geometry; this is a repeatable failure mode.

## Change on Public
- Add pure-stdlib `ci/approved_sprite_gate.py` immediately after Private checkout and Public CI validation, BEFORE expensive Godot setup/import. It reads PRIVATE sources without printing sprite binary pixels, source paths restricted to res://art/base, compares active runtime/scene clip selection against the authoritative character-scale JSON, verifies RGBA PNG 8-byte signature/IHDR width/height, actual source SHA-256, full per-frame contact metadata, no pose auto-scaling. Asserts the native scene test currently samples the active punch/kick clip and rejects any obsolete literal.
- Add `ci/test_approved_sprite_gate.py` with 5 synthetic positive/negative tests: correct contract, stale old kick comparator, wrong PNG geometry, SHA change, absent ground-contact cel. Public preflight also executes these to fail early without checkout.
- For now the canonical browser acceptance is Kick4-specific. The preflight explicitly rejects changing the frame count without updating the actual native/Chromium acceptance together; this is a safeguard, NOT arbitrary automatic art rejection. Source artist acceptance still belongs to owner.
- No Private art, geometry, gameplay, physics, collider, hitbox or runtime code changed.
- Measure new Public workflow terminal and compare before/after; no claim of 50% full task-to-owner-visible before a new source-integration task and actual browser observation.

## Status at code commit
Public CI run pending. Keep required immutable exact Private SHA pin, Pages and actual no-query Chromium. Record real log evidence and update both checkpoints on PASS/FAIL.
**Trạng thái: PARTIAL — chưa hoàn tất xác minh GitHub Actions.**
