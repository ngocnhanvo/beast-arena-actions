# 2026-11-29 — Kick6 preflight and six-frame unit fixture correction

- Public prior main `5a75a408e0f08f22c55ffc24f1a852382d727a9a`; its first owner request `release_requests/20261129-34d293cf-owner-kick6-live-review.json` resulted in child `46231233435` FAIL due to indexed (not native RGBA) kick PNG. Parent `46231222451` FAIL as intended.
- Corrected Private source `f59f331da63976b33bd9af367eeb16e7d9fc7a15` with pixel-identical true RGBA image and updated contract SHA256.
- Public gate previously required `frames==4` irrespective of new art, so now requires six authored 120x80 kick frames and retains strict PNG RGBA, exact SHA256, 80px frame height, source/pivot and stale-literal checks. Gate unit fixture and PNG dimensions now use 6x120x80 for kick only; other slot counts remain unchanged.
- Must create **one new** owner-approved release request for corrected full SHA; previous failed JSON request and runs remain in history. Only exact new SHA's terminal native build, Pages and canonical browser test can satisfy owner integration.

**Trạng thái: PARTIAL — chưa hoàn tất việc phát hành và kiểm thử trình duyệt game.**
