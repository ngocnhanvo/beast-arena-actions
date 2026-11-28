# 2026-11-29 — End-to-end owner-visible sprite release

## OBSERVED (not just CI)
Owner reports more than 15 minutes from requesting integration to seeing the sprite in the game. Kick4 source integration started with Private commit 70b85d8e99ed at 2026-11-28 17:15:22 UTC, first successful canonical Chromium #46170012572 ended 17:21:54 UTC, already 6m32s **after** initial source commit, excluding drafting and the owner's browser refresh. Kick2 first source 0df2fbdcbf95 at 15:49:14 UTC to browser #46162634773 at 16:00:08 UTC: 10m54s after initial source. Kick4 failed closed twice: #46169582506 and #46169726924, because the test still compared an obsolete Kick2 clip key, causing unnecessary retries. Earlier 106-second warm run #46171158251 measured CI only, NOT owner wait.

## CHANGES
1. Public Actions build.yml has an exact-SHA ONE-TRIGGER manual workflow_dispatch: sprite_release=true, private_source_sha=full 40-character Private commit and deploy_pages=true. Private checkout uses exact ref, fastlane refuses mismatched SHA or missing deploy permission. Native sprite, scale, combat, root/Physics V2 export, Pages and exact canonical G browser run together; previous Public push SHA-pin and hourly/manual full QA retained. The independent full browser workflow skips redundant approved-sprite manual release by display title.
2. Public ci/version_web_export.py postprocesses Godot Web output, writes content-addressed index.<hash>.pck, leaves index.pck for legacy HTML and injects a release.json manifest and a focus/visibility/30s version freshness guard. Owner URL remains /physics-v2/ and should revert from a temporary cache-busting query after refresh. No artwork, moves, damage or collision changes.
3. ci/validate.sh runs synthetic positive/negative exporter tests. Canonical browser gates on release manifest/current revision, exact Private SHA, immutable PCK reachable, URL unchanged and all four ACTUALLY DRAWN Kick4 cels after real G.

## CAUTION
GitHub Pages/client cached old HTML cannot execute the newly installed guard until the owner reloads once or existing cache expires. Browser cache contribution to >15m remains a hypothesis without owner-device measurement. For fair speed measurement record request receipt -> native source commit -> Public trigger -> Pages publication -> real Chrome current-source proof -> owner sees sprite. Do not claim overall 50% until measured.

## NEXT
Run new CI to terminal and download/read exact evidence. If any format/runtime mismatch, fix without skipping assertions; update Private/Public checkpoint and engineering log. Owner aesthetic approval is separate.
**Trạng thái: PARTIAL — chưa hoàn tất (GitHub CI and real browser verification pending).**
