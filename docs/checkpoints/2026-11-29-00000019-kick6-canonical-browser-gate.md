# 2026-11-29 — Kick6 canonical browser gate

- Baseline Public main `7bba92d3ba4e4b70393971752d66fcb57854e1a6`, Private source `34d293cfe5c2d10cef2ab58c9127832fb159f296` (new owner-approved six-frame Kick6).
- Public Playwright canonical and live-tab canary now require `[0,1,2,3,4,5]` for both actual draw and presentation; base-only E2E similarly verifies new 6-cel clip. Continue checking Idle12/Walk4/Punch4 and immutable PCK release SHA; no alternate owner URL or query.
- A Public pipeline commit is NOT itself a new owner-art release. Use exactly one new release_requests/*.json entry for approved Private source. Inspect actual new release native+Pages+browser and terminal statuses before marking PASS.

**Trạng thái: PARTIAL — chưa hoàn tất kiểm chứng release Kick6 trên web.**
