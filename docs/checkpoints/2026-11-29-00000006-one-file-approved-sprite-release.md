# 2026-11-29 — One-file approved-sprite request → real game tab

## Goal and scope
Owner's original real wait >15min starts when assigning approved artwork and ends when the game appears in their browser. Previous CI 90-112s and same-tab 88.96s only measure after integration. Minimize agent/API manual edits: after PRIVATE approved sprite SHA is committed, one NEW JSON file under Public `release_requests/` starts a trusted Public GitHub Actions workflow. No modification to approved art or physics here.

## Mechanism
- `.github/workflows/approved-sprite-release-request.yml` triggers on Public main push touching `release_requests/*.json`. Require the pushed commit ADD exactly ONE request file and no other changes. Reject edits, deletes, multi-file commits, and merge commits. Trusted main only, serialized and not silently canceled.
- `ci/release_request_gate.py`: strict file naming (date, Private SHA prefix and slug), schema_version 1, owner-requested in-game review scope, 40-digit exact Private SHA, single-line request note, no extra fields, no symlink/path traversal. Validate PRIVATE exact source is an ancestor of Private main using secret read-token GitHub Compare; no source contents logged or copied.
- Adapt `ci/playwright_live_tab_canary.py` so `BEAST_REQUEST_SOURCE_SHA` overrides historical pin, existing page may have a DIFFERENT source, and it finds only the manual run matching requested SHA. Hold the old game tab open FIRST; dispatch workflow_dispatch (native tests + Godot export + Pages + canonical browser). Then require fresh release revision, matching run ID/source, real versioned Godot PCK network request, canonical URL restored, ready and real G with four Kick4 phases actually drawn. The Kick4 check is a pinned regression, not proof of any future different animation art accepted.
- Add 11 synthetic pure-stdlib tests covering valid request, malformed fields/approval, SHA, symlinks and PRIVATE ancestry. Preflight includes them before Godot. Receipt-to-browser timing can be extracted from request push timestamp versus canary live tab result.
- User's actual browser/device cannot be inspected; always distinguish test Chromium from owner acceptance, and don't claim 50% task-to-owner speedup without a new owner-approved sprite integration.

## Current status
Code committed with workflow, tests and runbook; real Public CI and end-to-end file-trigger test pending. No active sprite art, collision/physics, hitbox, scene or game runtime changed.
**Trạng thái: PARTIAL — chưa hoàn tất kiểm thử thực tế từ request file đến game.**
