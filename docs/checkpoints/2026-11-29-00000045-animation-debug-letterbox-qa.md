# 2026-11-29 — Fix owner Animation Debug test with actual screenshot evidence

## 2026-11-29 — Animation Debug mouse QA letterbox fix
- OBSERVED: full release #46262422491 built game, original Jump4 real native 5/10/20/60fps PASS, Pages deployed, canonical normal animations PASS; Chrome gate failed when trying to CLICK the new Animation button. Actual failed screenshot: game canvas 1200x800, content centered 1200x675 with black bands y<62.5, visible Animation button at y72..110. Old Playwright Y calculation was 34 (black band). This is a proven QA-coordinate bug; not evidence of broken game button. Parent #46262403624 failed only downstream of child failure.
- FIX: map 960x540 Godot viewport to canvas via scale=min(width/960,height/540), add centered letterbox offsets. Keep genuine browser mouse events. Add live Chrome-only push QA when this one file changes, without rebuilding or redeploying already-published source; require real current manifest and Debug UI. Test normal URL and ?anim=1.
- Status: awaiting real live browser job; never infer E2E PASS from Pages PASS.

**Trạng thái: PARTIAL — chưa hoàn tất.**
