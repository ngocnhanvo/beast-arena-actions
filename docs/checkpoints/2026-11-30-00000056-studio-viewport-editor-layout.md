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
- New editor-only deploy run [#46371256336](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46371256336), latest HTML commit `476da1ac079f`. Intermediate deploy [#46371231705](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46371231705) may complete or be cancelled as GitHub serializes Pages.
- Fresh marker verifier [#46371266225](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46371266225) on workflow commit `d020423a704d`. Must record terminal success and actual fresh-marker live proof rather than assuming success from earlier checks.
- DO NOT confuse HTML static release with user browser viewport QA; owner must check on their laptop and small screen.

## Owner acceptance / next action
- Reload `https://ngocnhanvo.github.io/beast-arena-actions/skeleton-studio/` with Ctrl+F5. At desktop resolution, independently scroll either side and confirm canvas/frame strip remains visible and frame switching works without vertical page scrolling. Open AI panel when needed; status should remain visible even folded. Verify shorter-height laptop and mobile layout by hand.
- If locally installed browser still shows old global document scroll, inspect exact new HTML/layout with cache bypass. If side scroll somehow leaks, inspect body height and CSS breakpoint cascade before modifying JS.
- PRIVATE PR #22 draft sync remains separate scope. No product art signoff.

**Trạng thái: PARTIAL — chưa hoàn tất nghiệm thu trực quan của chủ dự án và đồng bộ bản nháp private; terminal release proof to record.**
