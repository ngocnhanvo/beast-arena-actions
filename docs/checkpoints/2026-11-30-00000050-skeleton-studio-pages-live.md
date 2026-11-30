# 2026-11-30 — Skeleton Studio 80×80 LIVE on GitHub Pages (Public checkpoint 00000050)

## Owner goal and design boundary
Owner requested publishing the already-created six-frame drag-and-drop skeleton editor to GitHub Pages. Publish only a **sanitized static HTML editor** in a separate `/skeleton-studio/` path. Do not replace or rebuild the approved game `/physics-v2/`, and do not reveal private Idle/Walk/Jump sprite pixels in a public repository.

## Source and implementation evidence
- PRIVATE source: `ngocnhanvo/beast-arena`, isolated draft `draft/skeleton-studio-80px-20261130`, PR #22, `tools/skeleton_studio/index.html`. Private main baseline remains `b8465c75515d45aced6e5c50a6e2cc1c7fb72aaf`. Private draft head before this deploy `8c9ffb39a9ddcc441127aa31c1bff513d19dbbfb`.
- PUBLIC main baseline before edits `8bcf1dfc4ba5f81e3bdf85edb08e2524a486ca7e`. Last approved compiled Web game `fe2d0d12b8c372d016090137d96c2c330cedcfb9`, publish run #46272404964 terminal SUCCESS, artifact #15314955570 still available.
- Public `static/skeleton-studio/index.html` added in commit `02f5aaa5b895d5faf644bf9e20149d96a4af1401`. Removed the inlined Base Idle reference preview (8,765-byte inline block) from PRIVATE HTML before copying. Verification: no `data:image/png;base64`, PNG signature, external `fetch(`, `eval(` or remote API calls in public editor. Owner can choose a **local PNG reference** in browser.
- Commit `39446198fbb89621e28b36b6bba3941998c318aa` amended regular full deploy workflow `.github/workflows/build.yml` to copy the PUBLIC editor into `game/build/web/skeleton-studio/index.html` before publishing. Existing manual Pages opt-in gate unchanged. Public config-only CI [#46343769950](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46343769950) terminal SUCCESS; no automatic game rebuild on config push.
- Commit `09f7f2e52e8ec2e6840f96df409c1f4c4973780f` added `.github/workflows/deploy-skeleton-studio.yml`. Its push-triggered one-shot deploy fetched **already approved GitHub Pages artifact** from #46272404964 via `gh run download`, safely extracted the official `artifact.tar`, verified existing game `physics-v2/index.html`, `index.pck` and `release.json` included exact approved `fe2d0d12...` SHA, then added just one static editor route. No PRIVATE game source, no Godot build, no game sprite replacement.
- **Actual deploy:** [#46343812398](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46343812398), both jobs **terminal SUCCESS**, including GitHub Pages deployment. Distinct follow-up [#46343913195](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46343913195) (workflow added SHA `7eca2cb0eff67b6f637d662d5d7ac01ef29e720d`) terminal SUCCESS and read real HTTP:
  - `PAGES_LIVE_EDITOR_PASS HTTP_200 bytes_checked=35607`
  - `PAGES_LIVE_GAME_PASS HTTP_200 bytes_checked=12954`
  - `PAGES_LIVE_RECEIPT_PASS HTTP_200 bytes_checked=372`
  - `SKELETON_STUDIO_LIVE_PASS_AND_GAME_PRESERVED`
- Published link: **https://ngocnhanvo.github.io/beast-arena-actions/skeleton-studio/**
- Approved game link remains **https://ngocnhanvo.github.io/beast-arena-actions/physics-v2/**.

## Current functionality and unresolved acceptance
The HTML editor renders a six-frame 80×80 skeleton with draggable labeled anatomical left/right joints, common body proportions, IK/free placement, stance-foot lock, local Idle reference upload, undo/redo, browser-local persistence and JSON/SVG/PNG exports. This is experimental UI; owner has **not** yet tried the hosted drag/drop interactions or approved the pose/skin. Public static HTML stores edits in user browser localStorage, not GitHub or server. Export JSON to send to the assistant. Do not claim that HTTP health check equals manual interaction acceptance.

## Next steps
- Owner uses hosted editor, checks the Idle-reference alignment and drag controls, exports `beast_arena_skeleton_6frames.json` for precise bone → skin artwork. Never deploy candidate art automatically.
- Any next approved game Pages deployment should continue copying PUBLIC `static/skeleton-studio/index.html` in `build.yml` before upload to retain the route. A production game release and standalone editor publishing are independent scopes.
- No Kaggle usage; rejected Kaggle workflow must remain removed.
- Source-only check and live URL verification PASS; **owner usability and art acceptance PENDING**.

**Trạng thái: PARTIAL — chưa hoàn tất nghiệm thu thao tác skeleton và hoạt ảnh.**
