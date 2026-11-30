# Beast Arena Actions — hướng dẫn AI/CI agent

TRƯỚC KHI THAY ĐỔI WORKFLOW:
1. Đọc docs/START_HERE.md và docs/CI_PLAYWRIGHT_RUNBOOK.md.
2. Đọc checkpoint mới nhất dưới docs/checkpoints/; đồng thời đọc docs/SETUP.md, SECURITY.md và WEB_E2E.md.
3. Đọc .github/workflows/build.yml, .github/workflows/web-e2e.yml, ci/playwright_smoke.py và helper scripts.
4. Kiểm tra main HEAD + GitHub Actions run/log gần nhất, Pages URL, Private Release; đối chiếu repo game PRIVATE/docs/START_HERE.md, checkpoint mới nhất.
5. Chỉ sửa phần đúng scope, commit/push đúng repo; khi lỗi Github API phải kiểm tra HEAD/path trước retry.
6. Ghi vào runbook/engineering log + checkpoint: triệu chứng, verified/hypothesis, run/job URL, commit, fix và kết quả.

QUY TẮC:
- Repo này PUBLIC; không đưa raw source PRIVATE, token, secrets, dữ liệu riêng tư, GitHub PAT vào commit/log/artifact.
- Game source ở ngocnhanvo/beast-arena (PRIVATE); build, Pages, Playwright ở đây (PUBLIC).
- KHÔNG suy ra game E2E PASS từ build PASS hay Pages deploy PASS.
- Các test chỉ gửi phím chưa chứng minh hành động xảy ra; gameplay cần trạng thái/screenshot.
- Nếu sửa workflow: cần check YAML, preflight và run thực tế. Không chỉ tạo workflow rồi kết luận đã chạy.
- Nếu asset upload/release gặp HTTP 500: phân biệt lỗi GitHub external, dùng retry idempotent, không loop vô hạn.
- Pages là PUBLIC đã được chủ repo đồng ý; PCK chứa scripts/assets export có thể bị trích xuất.
- Không sửa source ở repo Public và không chạy test build nặng trong Private.

- **2026-11-26 Physics V2 gate:** PRIVATE game now has
  `docs/architecture/PHYSICS_FOUNDATION_V2.md`,
  `docs/decisions/ADR_0002_UNIFIED_3D_PHYSICS.md` (PROPOSED) and
  `docs/testing/PHYSICS_V2_ACCEPTANCE_MATRIX.md`. Before creating
  new workflows for slope/3D gameplay, read these docs plus the newest
  Private checkpoint. No unapproved swap of public Pages main build.

- **Physics V2 reuse-first (2026-11-26):** Trước khi build/đưa controller
  bên thứ ba vào Public pipeline, đọc PRIVATE
  `docs/architecture/OPEN_SOURCE_COMPONENT_AUDIT.md` và checkpoint
  `2026-11-26-physics-v2-oss-audit.md`.
  Chỉ lấy code có license/pin commit, không lấy asset CC-BY-NC-SA;
  cần thử Web Compatibility, không đè P1.5 Pages.

- Physics0 hiện có staging riêng `/physics-v2/`. Khi kiểm thử Web
  cần Godot state + Playwright hình ảnh pixel (map nền không đen).
  Lỗi GitHub Pages 503 tạm thời phải phân loại với lỗi không phục hồi;
  đừng lờ lỗi rendering khi movement vẫn hoạt động.
- Native Map Editor của Godot GridMap/CSG đã có test riêng, giữ Private
  nguồn và tài nguyên authored scenes; đọc checkpoint mới nhất trước khi
  triển khai hoặc gỡ các bước smoke.

- **Slope visual acceptance fix 2026-11-26:** never claim an incline visible just because PhysicsServer normals/data pass. The Web E2E must visibly traverse each incline using `R` then `D`, capture slope-entry and mid-traversal screenshots, verify +/- physical Y >=1.2m and floor angle >=10deg. See latest `docs/checkpoints/2026-11-26-visible-slopes.md` and PRIVATE `VISIBLE_SLOPE_ACCEPTANCE.md`.

- **AUTOCHECK MODE (owner 2026-11-26):** `autocheck: false` means do not autonomously iterate on visual-art signoff or pronounce the sprite aesthetically accepted. Build/publish only the scoped preview and let the user check real frames themselves. `autocheck: true` authorizes independent quality testing/repair loops with evidence. Always separate technical CI status from user's artistic judgment.

- **Animation source quality gate (2026-11-26):** Owner explicitly rejected current W/S Jade cut/paste arms/legs. Technical Godot/Chromium PASS is NOT visual PASS. New Public pipeline audits private editable .ase/.aseprite + tagged source with `PENDING_ART` (honest), never pretends sprite pixel hashes mean natural animation. Do not add autonomous style iterations while `autocheck: false`; see `docs/checkpoints/2026-11-26-zzzzzzzzzzzzzz-animation-v2-root-cause.md`.

- **Arcade V2 staged contract (2026-11-26):** `?controls=v2` (only) chooses 10 named clip intents, W/S both front-looking, A+A/D+D real sprint, F punch/G kick/F+G held chord jump/H guard. Legacy input remains default. PUBLIC browser `ci/playwright_arcade_v2.py` tests real 60Hz motor/attack inputs and exact deployed SHA; DO NOT label import-tag unit tests or browser green as owner-approved sprite animation. PRIVATE source-art audit PENDING_ART until ten editable full-body 80px clips. See `docs/checkpoints/2026-11-26-zzzzzzzzzzzzzzz-arcade-v2-ten-clips.md`.

- **Reusable guard fighter profile CI gate (2026-11-26):** Don't hardcode per-fighter atlas rows in pipeline. Public `ci/check_guard_profiles.py` validates PRIVATE `art/fighters/animation_profiles.json` and Web include_filter, build runs PRIVATE `tests/guard_animation_profiles_smoke.gd`, browser `ci/playwright_arcade_v2.py` verifies 4 guard profiles and actual motor/combat with exact SHA/run. Preserve separation **technical PASS vs PENDING_ART**; user `autocheck:false` decides visible guard-fist quality. Proven build #45791697419 and Chromium #45792314363 PASS, screenshots artifact #15103546473. Read latest guard reusable checkpoint.
2026-11-26 owner instruction: ALWAYS use one user-facing link https://ngocnhanvo.github.io/beast-arena-actions/physics-v2/ for Jade visual preview. No separate Pages paths or parameterized owner links. New six-frame 3/4 fighter source is a partial unapproved clip, technical CI/browser green is not artistic acceptance. Read latest checkpoint.


- **2026-11-26 REUSED 8-DIRECTION JADE GUARD WALK:** User accepts W/S compact shuffling guard and wants the SAME pose for A,D and all four diagonals. PUBLIC Chromium ci/playwright_jade_three_quarter.py checks all eight physical inputs (including mixed X/Z), correct semantic tags, reused W/S 6×80px source, left whole-body horizontal flip and 70px size parity. No fake per-direction art, no physical movement hacks. Only owner URL `https://ngocnhanvo.github.io/beast-arena-actions/physics-v2/`; `autocheck:false` means no autonomous art signoff. Build/Pages #45815352430 PASS; check real browser #45815615697. See latest eight-direction checkpoint.

- **2026-11-26 Jade pose-cadence parity:** Owner wants A/D and diagonals to step a little slower than W/S. Preserve physical 4.2m/s+diagonal normalization and real 70px sprite scale; only shared review pose distance W/S=0.30m, A/D=0.38m, diagonals=0.35m. Public browser test must validate all eight visual strides on SAME canonical /physics-v2/ Pages, not a test-only preview. #45819228268 Pages PASS; exact #45819571675 Chromium pending final signoff. Owner autocheck:false, no art VISUAL_ACCEPTED.

- **2026-11-26 owner idle/run/strike visibility:** Original front idle=[0] static, front punch sprites are idle copies, kick heavy-punch alias; F/G control PASS does NOT equal action art. Provisional 2s 3.5% grounded inhale and real sprint six-cel W/S guard reuse now present (source 07d5df; build #45823598975 PASS, browser #45823930933 still pending). Source-authored original 4+ idle, 8+ run, 4+ punch and 5+ independent kick are still PENDING_ART. Only /physics-v2/ game URL and manual owner autocheck:false acceptance. Read latest checkpoint.

- **2026-11-26 six native Jade run poses:** owner wants reference-like full body 6-phase running integrated into game, NEVER an unrelated generated drawing. Actual original Jade source atlas has left/right 80px complete-body poses rows [1,3,4,5,19,2], left col1/right col2, 70px normalized body/foot pivot; per-fighter `run_review` manifest and generic runtime, real A+A/D+D, no limb compositing. Public Playwright verifies both real sprints and retains 8 walking directions on ONLY /physics-v2/ URL. First CI #45827624972 failed unsupported test-only hash API; corrected; #45827898517 Godot+Pages PASS; final #45828107215/#45828220564 needs terminal proof. Artistic signoff autocheck:false, strict final 8-tag run original remains PENDING_ART.

- **2026-11-26 OWNER NEW JADE 6-FRAME RUN ACTUAL GAME:** Native 480×160 transparent owner-design, full-body right frames0..5 and left whole-body mirrors6..11, 80px editable .ase, profile-driven selection, stable70px body and original W/S/A/D walks. Godot/Pages #45837312371 PASS; pinned real LibreSprite #45837312555 attempt2 PASS. Browser test must prove ALL six live phases under real A+A/D+D in ≤850ms, not hold key against a real wall while falsely concluding animation failure. PUBLIC ddcd9d8 fix, build #45839072298 pending exact browser. Only /physics-v2/ URL and owner autocheck:false art signoff. See newest owner-six checkpoint.


## OWNER OVERRIDE 2026-11-28: Procedural Base parity redraw rejected; PR #20 closed, never merge/reuse its artwork or base-parity-v2 output. Preserve approved Idle12/Walk4 source; no mannequin/primitive FK/IK redraw, restyling or replacement without explicit owner approval. Numeric QA is not artistic acceptance; autocheck does not override. Investigate perceived size with existing art/rendering first, no crouch forcing or alpha-bounds auto-fit. Earlier redraw instructions are superseded. No new build/deploy required for this documentation-only directive.

## 2026-11-29 — one-trigger owner-approved sprite release
Use Public build.yml workflow_dispatch sprite_release=true, private_source_sha=exact 40-hex Private commit, deploy_pages=true instead of second SHA-pin commit. Keep native QA, exact canonical browser proof and source/hash checks, and separate owner-art acceptance. Review latest checkpoint. Measure user assignment-to-visible, not only CI.

2026-11-29: For approved in-game art, create ONE new Public main release_requests/YYYYMMDD-SHA8-name.json file alone, not a manual SHA pin update. Use docs/CI_PLAYWRIGHT_RUNBOOK.md. Real #46176731255 auto-dispatch #46176786749 SUCCESS and real preopened Chrome 90.43s. No auto-art signoff.

2026-11-29: Approved sprite one-file workflow now early-dispatches Godot BEFORE Python/Chrome warmup. It reuses actual run ID and fails closed if Chrome loaded the new revision before opening; never trigger twice. Observed A/B unchanged Kick4 Public #46177966660 -> #46177984780 all SUCCESS, ~97s request-to-visible vs ~125s, ~22.6% improvement. Original chat-to-user-browser >=50% not measured. Follow checkpoint 2026-11-29-00000007.

2026-11-29: Keep newly verified Web release freshness: active tab checks manifest every 5s first 10min, 15s later; hidden tabs do not poll, focus/visibility immediate, no overlapping fetch. Both actual #46179084314 and #46179095862 terminal SUCCESS, request-to-live Chrome ~74s vs original ~125s; G four frames, immutable PCK and exact URL PASS. Preserve owner art signoff and do not claim task-to-owner-personal-browser 50% verified.

2026-11-29: Godot 4.7.2 Web sprite fastlane MUST cache all `web*.zip` variants, especially `web_nothreads_release.zip` and `web_nothreads_debug.zip`; cache only `web_release.zip` failed closed at #46179790723. Preserve fallback full template cache and hard four-template validation. Corrected seed #46179949555 + warm #46180111261 terminal SUCCESS; 84MB Web-family vs 1205MB full, but overall owner task-to-tab 50% remains unmeasured. See checkpoint 00000009.

2026-11-29: Canonical no-query browser must verify all actual approved Base Idle12/Walk4/right+left Punch4/Kick4 frame draws, not just legacy G. Private `41fd9dfa`, one-file parent #46181143002 and child #46181161231 terminal SUCCESS. Public CI pushes MUST resolve latest validated one-file approval instead of stale bootstrap pin; second fastlane guard must use SAME `steps.source-ref.outputs.ref`, corrected Public `5dc70e7c`, terminal #46181439500 SUCCESS. See checkpoint 00000010. Owner personal device/task-to-visible >=50% improvement still UNMEASURED, no automatic art signoff.

2026-11-29: Canonical Web `/physics-v2/` now supports opt-in Shift+F8 LOCAL owner-visible release receipt; no server upload. Public 7e5f580 HTML and 6df5bd12 Chromium test; #46182335559 and #46182498081 terminal SUCCESS, all-four native Base clips drawn, Pages PASS. Distinguish real user's PC from CI Chromium; copied timestamp uses device local clock and cannot prove 50% from new sprite task until owner supplies a genuine receipt. New checkpoint 00000011. Preserve already-approved artwork and latest approved source SHA resolver.

2026-11-29: Protect running approved sprite releases from concurrent Public CI pushes/hourly checks. Public build.yml `cancel-in-progress: false` (same static serialized group) + static invariant committed 11bcd75a; native/Pages/all-four canonical browser #46183313871 TERMINAL SUCCESS using approved source 41fd9dfa. Note false does NOT preserve every PENDING run on GitHub concurrency; no empirical overlapped-run test or new-art owner-latency proof. See checkpoint 00000012.

2026-11-29: Hourly schedule checks PRIVATE main, which may include unapproved art; NEVER permit schedule or vars.AUTO_DEPLOY_PAGES to publish canonical Pages. Public `a2bde288` now allows only CI push with last approved one-file source or explicit manual deploy_pages=true; static validation PASS + real push #46184044190 terminal Godot/Pages/canonical all-four PASS. Scheduled-event runtime itself not tested. Owner original >15min task-to-device 50% still unmeasured; see checkpoint 00000013.

2026-11-29: New local authorized one-command sprite handoff `ci/prepare_approved_sprite_release.py` (Public b65d6c72), ONLY after actual owner approval for IN-GAME REVIEW: default dry-run; `--owner-confirmed --push` verifies clean synced Public main, strict one-file request, PRIVATE main ancestry, duplicate prevention, non-force push. NEVER claim art acceptance from the flag alone; never trigger duplicate release when original git push acknowledgement ambiguous. Eight adversarial tests and actual native/Pages/canonical game #46184926003 terminal SUCCESS. No NEW art/owner device measured. Checkpoint 00000014.

2026-11-29: Prepared release `--write --owner-confirmed` followed by identical `--push --owner-confirmed` is now supported. Public d28d1a5c + test correction e31a4a7f allow ONLY exact prewritten untracked JSON on otherwise clean synced main; reject modifications, symlink, duplicates, stale main. Initial #46185767040 FAILED CLOSED on test expectation, final #46185814313 terminal 11-tests/native/Pages/canonical all-four PASS, original artwork Private 41fd9dfa unchanged. Checkpoint 00000015. No owner-device new-art time metric yet.

2026-11-29: One-file owner-approved release CLI now supports `--owner-confirmed --push --wait`; watcher `ci/watch_approved_sprite_release.py` is PUBLIC read-only, validates exact Public request commit, Private SHA child, parent canary and three mandatory native/Pages/browser job successes. On disconnect NEVER re-push: resume by exact Public SHA and known `--parent-run-id --child-run-id`; mismatched child/public SHA fails closed. Public 61d89b88/f08ae0b1/6020764c. Final CI #46187079876 terminal SUCCESS, 13 watcher tests + Godot/Pages/canonical all-four sprites. This is NOT owner personal PC visual signoff or full new-art latency. See checkpoint 00000016.

2026-11-29: Release watcher Public e993dafc now inspects ACTUAL parent preopened-tab Chrome step and child Pages successful deploy attempt, Pages confirmation and real canonical Chromium all-four-step success. Never accept green job if browser/Pages step skipped. 14 adversarial tests and Public #46188038266 terminal native/Pages/canonical Chrome success on approved Private 41fd9dfa. Historical parent #46181143002 child #46181161231 cross-checked via LIVE GitHub connector API. No new owner art or own-device 50% proof. Checkpoint 00000017.

2026-11-29: Hourly `schedule` no longer shares `beast-arena-public-ci` concurrency, it uses separate `beast-arena-hourly-native-qa`; native import/tests and source-cache remain, while Web/Windows exports, versioning, ZIP, PRIVATE Release, PUBLIC artifacts and Pages publish are excluded on schedule. Public c648da96, real #46210423833 terminal native/Pages/all-four canonical Chrome PASS; post-change actual schedule event still PENDING. No sprite art changed. See checkpoint 00000018.

2026-11-29 checkpoint00000041: use ci/run_native_sprite_rates.py for mandatory four independent native5/10/20/60fps cases, strict all-worker completion/error checks and unchanged60Hz physics. Compatible source45a3784b; Public4217199b. Real same-runner benchmark #46239263947 PASS8.797→2.413s (72.6% native interval only), normal #46239337862 PASS23s total. QA benchmark filename opt-in never grants Pages/release authority. No live source change or owner task50% proof; next genuine sprite release still needs actual full pipeline and canonical browser/owner-device evidence.

## 2026-11-30 — AI-editable Skeleton Studio workspaces
Owner requires any authorized AI (ChatGPT, Codex, other GitHub agents) to create/edit frames, joints, stance contacts, bone depth and project/character/animation catalogs **without interacting with the owner's browser localStorage or reimporting generated screenshots**.
- Read `docs/architecture/SKELETON_AGENT_WORKSPACE_PROTOCOL.md` and `static/skeleton-studio/agent-workspaces/index.json`.
- Use the connected GitHub app's scoped write permission to update PUBLIC skeleton JSON `static/skeleton-studio/agent-workspaces/**` with the file's observed Git blob SHA; for a new project/character/clip, create the JSON and update the manifest.
- Studio `/skeleton-studio/` can open a remote entry and follow updates every 30 s. Browser edits remain local until the owner explicitly publishes via GitHub with optional in-memory token or supplies a backup to an AI. Never claim to have seen unsynced local data. A first owner association is required to preserve existing drafts.
- The public workspace is for skeleton poses ONLY: no approved artwork, PRIVATE sprite files, tokens, credentials, or unlicensed assets. Studio agent commit is NOT approved game deployment or visual art acceptance. Protect original approved `/physics-v2/` PCK.
- Scope-specific structural CI and strict new-marker live HTTP verification required after remote/source change. `autocheck:false` means owner still signs off visual motion.
- Handoff checkpoint `docs/checkpoints/2026-11-30-00000055-agent-shared-workspace.md`.

## 2026-11-30 — Local layered skin adjustment (no PRIVATE artwork in PUBLIC)
- Owner requested dragging the actual arm/leg artwork to correct physical/visual placement rather than redrawing whole six-frame PNG sheets. A **generic client-only** `static/skeleton-studio/skin-adjust.js` was added to Skeleton Studio, see cp00000058.
- Skin must first be a separate layered part pack `beast-arena/local-skin-parts-pack-v1` selected from the owner's **local disk**. Do NOT place PRIVATE Idle sprites/part pack in this PUBLIC repo or embed `data:image/png;base64` pixels into HTML/JS.
- Drag mode Pose edits actual selected frame joint positions, preserves right/left identity and contact toes; art-offset mode adjusts per-frame `skinParts` without modifying skeleton. Exports PNG 80×80, atlas and JSON. Studio save/undo/library is reused.
- The current PRIVATE 15-part Idle cutout pack is **ART FAIL / unapproved** due missing hidden body surfaces. The dragger is an owner correction tool, NOT an auto-vectorizer, full IK solver, finished sprite, or gameplay release.
- When updating published editor, preserve the approved Physics V2 PCK and require exact live HTML + skin script markers and independent terminal Pages deploy. See `docs/checkpoints/2026-11-30-00000058-skin-adjust-drag-on-art.md`.

## Skin editor loading and section ordering (2026-11-30)
- PUBLIC `skin-adjust.js` must not enable skin mode or fade bones until **all** images in the user-local pack are decoded. User screenshot showed a local file picked, blank part selector and no rendered character while xương was dimmed. Show status/readiness/errors in CENTER beside canvas and ensure full Canvas2D painting from decoded parts (not nested SVG data URI previews).
- Right sidebar order MUST be 04 skeleton, 05 selected joint, 05B depth, 06 reference, 07 skin parts, 08 export. Skin loader is a distinct quickstart bar near the canvas; toggling the mode scrolls the independent right panel to 07.
- Preserve local-only private pack art, anatomical R/L, contact/toe/world rig, existing Studio save and export functionality. Current draft pack still lacks occluded surfaces and has no owner visual signoff; only source/HTTP gates PASS.
- See cp00000059 and actual Pages #46400559236 / live marker verifier #46400609891. Owner autocheck:false; no engine/art tests claimed.

## Skin pack TDZ regression requirement (2026-11-30)
- Do not rename a `validatePack(value)` loop iterator to `value` in `for(const value of Object.values(value.restJoints))`: TDZ ReferenceError prevented the owner opening a legitimate PRIVATE 15-part Idle JSON. Use distinct variable `restPoint`.
- Before any Skin Studio static release, package gate `node ci/skin_pack_validator_smoke.cjs` must PASS with synthetic public fixtures, and strict live HTTP must reject old shadowed-loop JS. Keep private source assets out of PUBLIC logs.
- Root-cause, exact commits, terminal deploy and HTTP receipts: `docs/checkpoints/2026-11-30-00000060-skin-pack-tdz-validation-fix.md`. User art is still draft; no owner/manual acceptance or game PASS from source tests.

## 2026-11-30 — Incomplete skin image art safety
- The currently user-loaded PRIVATE 15-part Idle cutout pack is NOT a usable complete character skin. The owner saw grotesque geometry on RUN6 despite correct joint poses. PRIVATE decoded pixel-count evidence: leftFore=5, leftShin=4, rightShin=5, rightFore=26 near-opaque pixels. PUBLIC source must not contain those PNGs.
- Generic skin loader now audits canonical limb mask coverage after decode; if below threshold, **do not automatically show malformed skin**, keep skeleton, warn precisely and let owner opt-in to draft inspection only. Synthetic PUBLIC regression + strict Pages marker prevent silent removal of this guard. Published in #46410007127; strict live #46410039648. See PUBLIC cp00000061, PRIVATE cp00000056.
- Do not "fix" missing source surfaces by dragging or claiming correct pose hash means art complete. Use actual PRIVATE editable Idle master and owner-approved full vector body-part shapes for next art phase. `autocheck:false`.

## 2026-11-30 — Original Idle / High-resolution PRIVATE skin draft
Owner explicitly requires preserving the approved original Idle12 1:1. PRIVATE source is 12×362px Aseprite with ONE flattened layer, not actual hidden anatomy. PUBLIC `skin-adjust.js` supports optional `sourcePixelsPerNativeUnit` local PNG models, equivalent-native-area quality warnings and opt-in-only DRAFT preview/exports. Do not embed any PRIVATE data URI/PNG in PUBLIC, and never treat `productionRenderAllowed=false` as game art approval. Pages editor-only #46414563004 and strict new HD JS/unchanged Physics V2 HTTP #46414739397 terminal success, but owner visual art acceptance remains pending. Read checkpoint `docs/checkpoints/2026-11-30-00000062-skin-studio-hd-draft-source-preserved.md` and PRIVATE cp00000058.

## 2026-11-30 — Old 72x88 model must not masquerade as the new HD draft
Owner screenshot of `BỘ DA CHƯA ĐỦ HÌNH` with forearm/shin mask counts 5/26/4/5 exactly matches the old PRIVATE 72x88 15-part cutout. A browser may still carry it in `beastArenaSkinPartsPackV1` localStorage. PUBLIC Skin Studio now recognizes that exact legacy pack and does NOT automatically activate it; users get explicit replace/clear controls and model dimensions. Clearing only this skin cache must NEVER delete Skeleton Studio Project/Character/Animation/motion positions. Exact SAFE source `e31b2870`; editor-only Pages #46415727361 and strict hosted verifier #46415727420 TERMINAL SUCCESS. Do not embed PRIVATE HD skin JSON or Base pixel art in PUBLIC repo. Read checkpoint `docs/checkpoints/2026-11-30-00000063-stale-local-skin-pack-recovery.md`, owner autocheck false requires owner browser signoff.

## 2026-11-30 — Full HD mask source is NOT a runnable skin; render as reference only
Owner's new 362×362 15-part HD mask screenshot on RUN02 is visually ART FAIL despite JSON decode working: shoulder source distance 18.56 art units vs canonical RUN02 2; shin body blown nearly 1.96x and masks include neighboring outlines. PUBLIC Studio must use `skinCompatibility=SOURCE_REFERENCE_ONLY` with locally loaded exact original Idle PNG, render ORIGINAL static image behind draggable RUN skeleton, and block fake PNG/atlas exports. No private art in PUBLIC source. Editor-only Pages #46417422350 and live #46417611996 terminal SUCCESS. Use newest nonexpired Pages artifact plus exact approved game PCK SHA256, NOT historical expired run 46272404964. Checkpoint docs/checkpoints/2026-11-30-00000064-idle-original-reference-only-run-guard.md. Owner autocheck false: static CI PASS does not imply correct skin/game visual art.

## 2026-11-30 — New PRIVATE source-derived RUN6 art draft must NOT be published on Pages
PRIVATE draft PR25 builds six editable SVG art poses from canonical Public run.json blob 32236b (90 joint coords unchanged) and original PRIVATE Idle HEAD pixels, but the body and shorts are NEW UNAPPROVED artwork. Owner preview GIF/PNG/ZIP lives only in chat+PRIVATE Library. PUBLIC studio's SOURCE_REFERENCE_ONLY rule remains authoritative until anatomy and art approved, so do not stage a game/PNG/PCK release or embed private source pixels into public route. Previous editor-only Pages #46417422350 and live #46417611996 remain green, not evidence for new art. Read cp00000065 and PRIVATE cp00000061; autocheck:false owner validates visual appearance.

## 2026-11-30 — Fix actual 15x6 Skin Studio parts, NOT disconnected generated poses
Owner reported body scraps after loading cutout model. PUBLIC editor code a2e01711 now accepts only LOCAL optional `skinCompatibility=POSE_AWARE_RIG_PARTS_V2` pack with 15 complete per-frame sources × 6 correct frame IDs and per-frame joint rest; maps painted art to current pose and allows direct drag. After clearing model, old cached art is erased from canvas. PRIVATE pack `beast_arena_SKIN_STUDIO_15_LAYER_RUN6_V4_UNAPPROVED.json` is stored in owner Library, NOT PUBLIC git. Pages #46424374196 terminal SUCCESS, first live #46424374168 FAIL from obsolete signature, corrected code-marker 6353e061 and actual live #46424768387 SUCCESS, original Physics V2 retained. Source authoring file PRIVATE PR25 `build_skin_v4.py`; original Idle preserved, body anatomy still ART DRAFT, owner autocheck:false. Read public cp00000066 / private cp00000062 before any change.

## 2026-11-30 actual Studio V5 pack edited by bone without width expansion
PUBLIC f7ce8a6d implements pose-aware width lock, inverse pointer transform and frame.skinPartModels[modelId] isolated corrections for PRIVATE 15×6 layered V5 JSON; no private image data in PUBLIC. In tool selected yellow pivot wins overlapping PNG hit test. Editor-only Pages #46426771211 and strict HTTP #46426771136 both terminal SUCCESS; immutable game PCK unchanged. V5 art body remains owner-unapproved. Read PUBLIC cp00000067 and PRIVATE cp00000063. autocheck false; do not conflate static checks with owner visual/drag acceptance.

## 2026-11-30 — Art-first Idle *single* pose for Skeleton Studio, not RUN6
Owner explicitly required complete 15-part skin first, followed by art-derived skeleton inside real Studio; no further RUN6 until owner approves Idle. PUBLIC `f16a55c9` introduces separate public-skeleton `Idle art-first` 1-frame workspace and matching `ART_FIRST_IDLE_V1` model gate (15 anatomical part IDs, modelId, workspaceFrameId), and an explicit confirmation button in UI. Owner's actual 362px source body pixels are packaged LOCAL/PRIVATE in PR26 output only, not committed to PUBLIC Pages. At neutral rest 15 PNG components compose identical original Idle pixel-for-pixel, yet artist-authored hidden limb surfaces are still DRAFT on drag. Pages #46435307220 and strict hosted HTTP #46435307063 SUCCESS; existing RUN6 and real approved game unchanged PCK SHA. Read PUBLIC checkpoint 00000068 and PRIVATE 00000064. `autocheck:false`: owner must manually judge shoulder/elbow/hip/knee seams before continuing RUN02; technical CI is not aesthetic acceptance.

## 2026-11-30 — Idle Art-first V3 joint-safe source/view, not RUN6
PUBLIC c41ac85f adds ART_FIRST_IDLE_V1 artSurfaceMode REST_EXACT_JOINT_SAFE_FULL_REVIEW: each PRIVATE owner-local 15-part V3 JSON piece has image exact neutral, jointImage bounded underpaint selected automatically for bone/art edits, and fullImage for an explicit *rough authoring* checkbox ONLY. Preview, hit-test, PNG export must agree on asset. Original art stays in PRIVATE PR26/owner Library; never push to PUBLIC. Static first #46437802549 failed Python variable-before-definition; fixed and actual Pages #46438753664 plus live #46438753794 terminal SUCCESS, original approved PCK SHA256 d2a34cf5... unchanged. Owner autocheck false, manual art approval pending. Checkpoint PUBLIC 00000069 / PRIVATE 00000065; no RUN02/RUN6 or game release.

## 2026-11-30 — Art-first original Idle V4 smooth PREVIEW with 15 editable parts
Source V3 moderate elbow/knee drag revealed ripped 2D PNG seams; neutral 15-mask parity alone not artistically acceptable. PUBLIC `idle-soft-v1.js` + skin-adjust adds LOCAL-only one-frame `REST_EXACT_SOFT_WARP_V1` using `softSourceImage` from owner PRIVATE JSON (no raw art in PUBLIC), plus `Da mềm Idle` toggle strictly in Pose mode; Art edit remains 15 independent PNGs. Private draft PR26 V4 art is still unapproved. First stage #46441501400 failed outdated source signature; fixed #46441645343 success and unchanged Physics V2 PCK; newest hosted run #46442081602 verify before claiming live. PRIVATE cp00000066 / PUBLIC cp00000070; autocheck:false means owner decides style. No RUN02/6 or game export.

## 2026-11-30 V4 source helper publish trap resolved
The static Pages workflow has an explicit JS file COPY allowlist. Adding idle-soft-v1.js to public repo and HTML does NOT publish it by itself. Fresh live #46442081602 attempt1 FAIL HTTP404 on helper; PUBLIC 0d7b21cf adds `shutil.copyfile('static/skeleton-studio/idle-soft-v1.js',dest/'idle-soft-v1.js')`. Editor-only deploy #46442428018 SUCCESS and strict #46442081602 attempt2 terminal SUCCESS: helper 3542B HTTP200, editor+skin+game+receipt HTTP200. Source still local image-only; original PCK unchanged. This confirms delivery, NOT owner acceptance of deformed body skin. Read cp70 and PRIVATE cp66; autocheck false.

## 2026-11-30 — NEW original FRONT neutral T-pose (not reconstructed Idle skin)
Latest PUBLIC checkpoint 00000071 / PRIVATE 00000067. Owner rejected further attempts to copy the one flattened approved Idle into skin geometry; old Idle is ONLY a visual style reference. New 15-piece 480px vector art source exists in PRIVATE draft PR27 and user-local JSON; PUBLIC repo contains only matching one-frame 15-joint skeleton with clip `beast-arena/base-character/neutral-tpose` and generic `ART_FIRST_NEUTRAL_V1` strict matching importer, no image data. Studio button `Mở khung T-pose mới` alongside old Idle. Source neutral has arms horizontal, legs straight, facing front, anatomical RIGHT on viewer LEFT. First CI #46447780081 failed Python read order, second #46448132406 failed standalone validator helper reference, fixes bded849f / 66e4773d. Editor-only Pages #46448340561 and hosted #46448340317 TERMINAL SUCCESS, old RUN6 & Idle retained and game PCK unchanged. Do NOT auto-merge final art, derive RUN02 or deploy game before owner manual visual/drag approval (`autocheck:false`).
