# 2026-11-30 — Skeleton Studio V2: unbounded frames, editable joint hierarchy and per-frame contact points

## Owner scope
Owner rejected fixed six-frame preset and fixed stance semantics. New tool must let user freely add/delete/clone/reorder frames, define stance contacts separately in each frame, and add/edit/re-parent/delete joints. 80x80 drawing coordinates remain, with no private character artwork in PUBLIC source and no gameplay change.

## Exact prior state / evidence
- Private HEAD observed `b8465c75515d`, earlier unmerged PRIVATE PR #22 `draft/skeleton-studio-80px-20261130`. Private repo has read-only connector permissions; do not push to Private main or auto-merge PR.
- Public prior editor v1 source `static/skeleton-studio/index.html`, Public checkpoint #00000050, release receipt source `fe2d0d12b8c372d016090137d96c2c330cedcfb9`.
- Baseline Pages #46343812398 SUCCESS and live HTTP #46343913195 SUCCESS before this change.

## Implementation
- `static/skeleton-studio/editor-v2.js` created at commit `057a0fa996d7`, replaces hardcoded six-frame state with arrays of arbitrary-length `frames` and `joints`, generic joint parent graph, per-frame `contacts` array, arbitrary frame names/durations/world X, event-driven interaction and undo/redo.
- `static/skeleton-studio/index.html` V2 UI commit `eaf38e353ad1` exposes add/duplicate/delete/reorder frames, add/reparent/rename/delete joints, per-frame contact selectors including added joints, local image overlay, JSON/SVG/PNG export, JSON v1 import/migration and browser-local persistence.
- `.github/workflows/deploy-skeleton-studio.yml` commit `74120dfc0653` now triggers on changed editor assets, copies both HTML and JS into the preserved approved game artifact, validates public hygiene.
- `.github/workflows/build.yml` commit `bdcd43c4843f` retains JS during future explicit game Pages deploys.
- `.github/workflows/verify-skeleton-studio-live.yml` commit `ca0c086669c0` verifies HTML, new JS, preserved game and pinned source receipt.
- No Kaggle, external API, embedded Idle pixels, or changes to the actual game.

## Acceptance notes
- Number of frames and joints is limited only by practical browser resources, not hardcoded to six. At least one frame and one joint must remain for a usable editor.
- Unlike physical IK retargeting, moving any editable joint optionally translates its descendants (branch); this is a **pose editor**, not a mathematically validated full-chain IK animation generator. Parent cycles rejected.
- Each frame stores its own stance contacts; multiple or zero anchors allowed, including custom joints. Color identity based on anatomical limb side persists.
- User `autocheck:false`: no visual owner approval until owner interacts with hosted UI. Native game/autonomous art QA not requested.
- Private draft source PR #22 still v1 and should be reconciled in a future authorized Private write session. Public canonical Pages is the user-facing editing surface.

## Evidence and follow-up
- PUBLIC deploy [#46360980695](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46360980695) terminal SUCCESS, stage job 141655840924 and Pages publish job 141655912887 each successful with all steps successful. Approved Physics V2 game artifact restored without rebuild.
- PUBLIC HTTP verify [#46361013601](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46361013601) terminal SUCCESS, job 141655939893 real live HTTP step SUCCESS for `/skeleton-studio/`, `/skeleton-studio/editor-v2.js`, `/physics-v2/` and `/physics-v2/release.json` pinned source `fe2d0d12...`.
- Source sanity on Public HEAD: 95 referenced HTML IDs present, zero missing/duplicate DOM IDs, no `fetch()` external requests, no hardcoded old six-frame navigation, JS linked correctly.
- Game and owner visual-art acceptance intentionally not retested (`autocheck:false`), and Private PR #22 remains unmerged.
- Owner should manually create 7+ frames, add a custom joint, re-parent it, set distinct contacts across frames, export/import JSON, then report UI issues. Only owner may accept poses.

**Trạng thái: PARTIAL — chưa hoàn tất nếu Pages/verification or owner manual acceptance pending.**
