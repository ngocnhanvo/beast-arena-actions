# 2026-11-30 — Skeleton Studio: canvas always visible, independent side-panel scrolling

## Owner evidence and issue
- Owner screenshot `image(20261130-070517).png` (~1667×896 desktop) showed deep page scroll: side controls visible mid-document, main canvas entirely above the viewport, empty center occupying most of screen. Owner complaint: "kéo lên kéo xuống để xem mệt quá".
- Root cause established in PUBLIC `static/skeleton-studio/index.html`: `.layout` used `min-height:calc(100vh - 70px)`, body was globally scrollable, both asides expanded to total content height; canvas was located near top of a very tall document and disappeared on scroll. Frame selector was below lengthy library and AI sections in left sidebar.
- No need to change pose geometry, skin or model; this is purely editor layout and navigation usability.

## Scoped implementation
- PUBLIC HTML commit `cbf38d4afd21ca59c3b795b421120f7a4f88b4f6`: fixed desktop body to `100dvh` flex column with viewport-filling three-column grid, independent left/right aside scroll and local SVG center view; `overscroll-behavior:contain` prevents scroll chaining; center canvas uses viewport-height max dimension, compact/collapsible help.
- `#frames` DOM relocated from left panel to one-row horizontally scrolling, keyboard/click accessible strip *under canvas*, preserving original ID and `editor-v2.js` delegated click listener. No frame or joint data modification and no JS handler rewiring.
- GitHub AI workspace panel folded by default to reduce sidebar height; `#agentStatus` moved outside accordion so follow status or conflict warning remains visible even when folded. All original IDs and live functions remain available.
- PUBLIC HTML follow-up `476da1ac079f` renames sidebar section from "Danh sách frame" to "Quản lý frame". Desktop three-column layout remains on normal laptop widths, legacy stacked layout only at <=820px. Mobile retains natural page scroll and canvas-first ordering. The unchosen Idle reference image now hidden until upload instead of rendering broken-image placeholder.
- PUBLIC live verification workflow `d020423a704d` requires exact new `frame-grid frame-strip` and `agent-fold` markers plus CSS `100dvh`, `overscroll-behavior:contain`, so old cached HTML cannot be marked correct by a mere 200 response.
- No change to PRIVATE repo, game physics, art, frame positions, cloud workspace JSON, or GH authentication. User `autocheck:false`: no autonomous artwork visual acceptance or engine build requested.

## Release evidence
- Public baseline before change: cp00000055, editor+agent workspaces Pages [#46369782489](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46369782489) SUCCESS, dynamic manifest HTTP [#46369963280](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46369963280) SUCCESS; PRIVATE main `b8465c75515d`, untouched.
- **Latest editor-only Pages deploy terminal SUCCESS:** [#46371256336](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46371256336) for HTML SHA `476da1ac079f7dcf7cec47688c56dbbeb47a4195`. Actual stage job `141688519458` and Pages publish job `141688662923` both terminal SUCCESS; original game artifact restored with `APPROVED_PHYSICS_V2_PCK_BYTES 1061492` and `SKELETON_AGENT_WORKSPACE_VALID_PASS 1`. Pages log: `Created deployment for 476da1ac079f7dcf7cec47688c56dbbeb47a4195`.
- **Strict live HTTP marker verification terminal SUCCESS:** [#46371266225](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46371266225), job `141688390720`. The actual log first showed `EDITOR_FIXED_STAGE_LAYOUT_MISSING` for 2 attempts before GitHub Pages propagation, then `PAGES_LIVE_EDITOR_PASS HTTP_200 bytes_checked=23595`, `PAGES_LIVE_GAME_PASS HTTP_200 bytes_checked=12954`, `PAGES_LIVE_RECEIPT_PASS HTTP_200 bytes_checked=372`, `SKELETON_STUDIO_LIVE_PASS_AND_GAME_PRESERVED`. This proves the new CSS/frame strip is hosted, not that real visual use is owner-approved.
- First work-in-progress HTML deployment [#46371231705](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46371231705) also terminal SUCCESS, but latest #46371256336 is authoritative for final heading and markup.
- DO NOT confuse HTML static release with user browser viewport QA; owner must check on their laptop and small screen.

## Owner acceptance / next action
- Reload `https://ngocnhanvo.github.io/beast-arena-actions/skeleton-studio/` with Ctrl+F5. At desktop resolution, independently scroll either side and confirm canvas/frame strip remains visible and frame switching works without vertical page scrolling. Open AI panel when needed; status should remain visible even folded. Verify shorter-height laptop and mobile layout by hand.
- If locally installed browser still shows old global document scroll, inspect exact new HTML/layout with cache bypass. If side scroll somehow leaks, inspect body height and CSS breakpoint cascade before modifying JS.
- PRIVATE PR #22 draft sync remains separate scope. No product art signoff.

**Trạng thái: PARTIAL — Pages/strict live HTTP PASS; chủ dự án chưa nghiệm thu thao tác trên laptop/mobile và PR private #22 vẫn chưa đồng bộ.**
