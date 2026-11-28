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

### 2026-11-29 - first terminal end-to-end integration evidence
- PUBLIC pipeline source `c2c2fed6ba7609488591b0e8616b4b84c6f6c942`, Game PRIVATE `51caca5f01da58f48434114596cc989f2c0c0ed0`.
- [#46172727031](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46172727031) completed SUCCESS, created 2026-11-28 17:51:44Z, updated 17:53:20Z (96s). Preflight, native scene/Idle12/Walk4/Punch4/Kick4/combat, real Godot export postprocess, Pages and user canonical no-query Chromium G all PASS.
- Export log: `BEAST_VERSIONED_PCK_PASS`, real source SHA 51caca5..., revision suffix run 46172727031, pack SHA256 c1b91b260bfed4414133e8518566f0ee78e65e1789b704661bec60d2405f6211. Pages log `Reported success!`; Chrome `CANONICAL_KICK4_REAL_INPUT_AND_DRAW_PASS`. Cache warm.
- Stronger follow-up: assert **Godot browser network actually fetched** content-hashed PCK and manifest pipeline SHA, not merely HTTP200 when separately requesting pack. New run pending.
- Caveat: single-trigger manual `workflow_dispatch` path has been added but GitHub connector cannot dispatch it directly, so only Public push fastlane is end-to-end tested at this point. User's actual browser cache behavior still not measured.
**Trạng thái: PARTIAL — chưa hoàn tất.**

### Terminal browser PCK network verification
PUBLIC pipeline `43cd9d2d488546f3ef38d4bfb9e2c2dcc8e6ab55`, [#46172922898](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46172922898) completed SUCCESS 2026-11-28T17:54:00Z to 17:55:30Z (**90s**). Godot + Pages + exact canonical no-query Chromium PASS. Browser test now requires the *real Godot loader network request* to match content-hashed PCK, the manifest pipeline/source SHAs and actual 4 Kick4 drawn frames. A standalone test GET cannot create a false PASS. Native tests/real export `BEAST_VERSIONED_PCK_PASS` and browser `CANONICAL_KICK4_REAL_INPUT_AND_DRAW_PASS` in real job logs. The source SHA was `51caca5f01da58f48434114596cc989f2c0c0ed0`.
- New control: Public push always checks out the SHA in `ci/sprite-release-source.sha` instead of floating Private main; otherwise a Private docs-only checkpoint causes a false mismatch on the next Public release. Manual sprite release continues to checkout explicitly supplied SHA; scheduled and regular manual full QA checkout main. This change needs one final Public CI run before PASS.
**Trạng thái: PARTIAL — chưa hoàn tất kiểm chứng cuối.**

### 2026-11-29 - Terminal deployed proof and remaining user acceptance
- PUBLIC pipeline b17f974bedc4ad3c3e3d7aaf81d0a2da99e04650, Private compiled approved sprite SHA 51caca5f01da58f48434114596cc989f2c0c0ed0. Private latest docs-only HEAD 50642620872bbedaeca8b0f59ac3d9498871abff does not change pinned game art.
- GitHub Actions [#46173269926](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46173269926) completed SUCCESS (2026-11-28T17:58:06Z to 17:59:48Z, **102 seconds**): native Idle12/Walk4/Punch4/Kick4, combat/scale tests, export, Pages deployment, exact canonical no-query Chrome G and all 4 actually drawn frames PASS.
- Actual build log: Resolved immutable game revision 51caca5f01da58f48434114596cc989f2c0c0ed0; SPRITE_RELEASE_SOURCE_PIN_CONTRACT_PASS; BASE_KICK_4_REAL_GAME_PASS; BEAST_VERSIONED_PCK_PASS pack_sha256=92aaa8fe9a0223ec5948d1cb62817acaa40dae1b285b136de6350da3ea9e2cbc. Pages Reported success! and CANONICAL_KICK4_REAL_INPUT_AND_DRAW_PASS. Previous #46172922898 passed stricter browser assertion that the REAL Godot network loader requests the content-addressed PCK, not merely a test HTTP GET; the gate remains intact in the final passing workflow.
- The pipeline and public deployment are technically COMPLETE; unverified acceptance: actual owner browser/tab freshness and measured request-to-visible latency below 7.5m. Newly installed freshness JS cannot run in HTML still cached from before first installation until the browser reloads it. Manual workflow_dispatch inputs are implemented and guarded, but the current GitHub connector cannot trigger a manual run for live testing (static/contract PASS). No owner art aesthetic acceptance inferred.
- Next actual approved sprite request: timestamp assignment, artwork preparation, Private source commit, Public release trigger, Pages/Chromium proof, owner observed new sprite. Do not compare CI-only 102s to user's >15m wait.
**Trạng thái: PARTIAL — chưa hoàn tất kiểm chứng trên máy chủ sở hữu và manual dispatch.**
