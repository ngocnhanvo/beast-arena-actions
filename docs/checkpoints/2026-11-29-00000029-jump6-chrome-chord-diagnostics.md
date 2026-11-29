# 2026-11-29 — Jump6 Chrome F+G runtime evidence capture

- PRIVATE first Jump6 source `b1ff78086921d5fd141ebdc0e54a727f6cac67b9`. PUBLIC original parent #46235070438/child #46235085170 terminal FAIL **only** after native and Web export PASS and Pages deployment succeeded.
- Child browser log has `Page.wait_for_function: Timeout 18000ms exceeded` at `ci/playwright_canonical_controls.py` after pressing overlapping F and G, waiting simultaneously for one accepted jump, landing, and all six PixelView draw frames.
- Child artifact #15300050655 `result.json` proved correct immutable source SHA, versioned PCK, native Jump6 6×80 presence and full G Kick6 PASS. The error snapshot was old idle after the 18s timeout but did not contain post-chord telemetry. No assertion that Jump6 draw is good is authorized.
- Browser diagnostics updated to press F 45ms before G and keep both down 40ms (overlap comfortably within 7×60Hz chord ticks), individually assert accepted physical jump, all six actually DRAWN frames, and landed state. On any FAIL print read-only `JUMP6_CHROME_DEBUG_FAIL` from real `window.__beastCanonicalInputProof` and fail closed; screenshots and result.json retained.
- No relaxation of source/native or accepted user quality checks. Child SHA must remain immutable. A fresh owner-requested release request with new Private checkpoint-only SHA is needed to re-run this corrected browser proof after actual code commit.
  
**Trạng thái: PARTIAL — chưa hoàn tất browser proof and new terminal release.**
