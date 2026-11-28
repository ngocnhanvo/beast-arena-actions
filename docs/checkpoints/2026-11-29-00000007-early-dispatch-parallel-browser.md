# 2026-11-29 — Early dispatch in parallel with browser preparation

OBSERVED old one-file run #46176731255 SUCCESS: file pushed 18:35:59Z, manual dispatch 18:36:35Z, live Chrome 18:38:04Z. ~36 seconds between push and dispatch, 90.43 seconds dispatch-to-browser, ~125 seconds file-to-visible. The prep delay includes queue/checkout/private SHA check/browser setup/old tab.

CHANGED: after exact source and owner-review-intent validation, trigger existing workflow_dispatch immediately through ci/dispatch_approved_sprite.py; record matching newly created run ID and Unix dispatch timestamp. Setup Python, install Playwright and open canonical Chrome while native/Pages run in parallel. ci/playwright_live_tab_canary.py reuses the pre-dispatched verified matching run, never duplicates the POST. If Chrome opens after that run already deployed, FAIL CLOSED rather than assert auto-update. Preserve all immutable PCK network, actual G four phase, Pages and clean URL assertions.

7 synthetic tests cover one POST, exact matching run, duplicate/ambiguity, missing token, bad SHA and absent run; preflight before native. Original sprites, visual art, physics, hitboxes unchanged.

Actual public CI+request E2E pending. Next run Public build terminal then one new file request (same already reviewed Kick4) and compare file-to-tab with ~125 seconds baseline. Owner assignment-to-personal browser remains unmeasured.

**Trạng thái: PARTIAL — chưa hoàn tất nghiệm thu build và cùng-tab.**
