# CI/CD & Playwright — Runbook thực chiến

## Mục đích và boundaries
Ngocnhanvo/beast-arena-actions là PUBLIC, dùng standard hosted runners để import/test/export Godot từ repo game PRIVATE. Web được publish qua Pages PUBLIC theo quyết định người dùng ngày 25/11/2026. Không xuất raw source hoặc token; chỉ build artifact được chỉ định.

## Release chain và cách xác minh
1. Xác nhận main HEAD game và actions, workflow version đang chạy.
2. Public Actions build.yml: preflight → read-only private checkout → Godot 4.7.2 install/import → combat test → smoke test → Web/Windows exports → ZIP.
3. Optional Private release upload qua BEAST_ARENA_RELEASE_TOKEN: tag ci-<12 chars source SHA>. Nếu đủ 2 ZIP thì skip upload, tránh GitHub 500 khi clobber.
4. Pages upload artifact: chỉ game/build/web (PCK có thể lộ scripts/assets). Pages deploy: retry 4 lần; ghi successful Pages SHA cache.
5. Browser web-e2e.yml: Playwright Chromium mở Pages URL, đo canvas, test D movement, gửi J/K/Space/U, screenshots/results. Một bước Playwright FAIL phải được xử lý; không bỏ qua.
6. Chứng cứ minimum khi báo hoàn thành: source SHA + Actions SHA + run URL + từng job status + Pages URL status + E2E result/screenshot.

## Known problems và xử lý
### A. Run được yêu cầu nhưng website 404
- OBSERVED run 45650309237: build/export/upload Pages artifact PASS, deploy Pages HTTP 500.
- Root cause khi đó: GitHub Pages API không tạo được deployment (external server HTTP 500); không phải lỗi Godot compile.
- Fix đã áp dụng: Pages deploy retry theo 20/40/60s, hourly schedule cron 17 * * * * ở Public, cache riêng cho build + Pages.
- Verification: Pages job PASS ở run 45651281051. Luôn kiểm tra site HTTP sau deploy nếu có thể.
- CẢNH BÁO: GitHub UI 'workflow run was successfully requested' chỉ xác nhận đã nhận lệnh.

### B. Private release upload lại lỗi HTTP 500
- OBSERVED run 45649259196: gh release upload --clobber trả 500 với asset đã có.
- Fix: check 2 file ZIP ở Release có sẵn thì không clobber; thiếu thì retry/backoff.
- Verification: run 45649451401 PASS sau fix. Không thử xóa assets nếu chưa xác minh.

### C. Playwright 'Godot canvas too small'
- OBSERVED runs 45652872940, 45653213044: browser smoke FAILED. Screenshot artifact được upload dù test fail.
- Vị trí: ci/playwright_smoke.py, assert bounding_box().width > 400.
- Chưa xác định root cause: có thể viewport/CSS, Web engine init hay DOM. Không được mặc định là một trong số này.
- Chẩn đoán theo thứ tự:
  1. Tải artifact 'beast-arena-browser-screenshots' ở run 45653213044; mở failure.png và result.json.
  2. In page.url, HTTP statuses, canvas count, natural width/height + getBoundingClientRect + computed CSS + viewport; ghi lỗi JS và WebGL context.
  3. Kiểm tra screenshot nội dung: loading screen vs game vs 404; tách mạng/site readiness khỏi game readiness.
  4. Thử điều kiện chờ Web app ready; chỉ nới threshold nếu có chứng cứ, không che game canvas thật bị thu nhỏ.
  5. Khi test qua, thêm assert player actually moves và states/hit; màu placeholder chỉ là test tạm, thay bằng debug hook khi thay art.
- Test U trước khi Beast meter >=50 không chứng minh transform; test J/K chỉ dispatch key, không chứng minh gây damage.
- Browser headless SwiftShader có thể khác GPU người chơi; cần bổ sung manual browser test/Android về sau.

### D. GitHub write API gặp timeout / 409
- OBSERVED ReadTimeout, GraphQL error và 409 'Timed out validating the rule' khi commit.
- Sau lỗi phải **đọc HEAD và file path trước khi retry** để tránh duplicate/overwrite; chia commit nhỏ hoặc git blob/tree với expected_sha lease, không khẳng định push nếu chưa xác nhận.

## Bảo mật và chi phí
- Runners nặng chỉ PUBLIC repo; Private source repo không có workflow build nặng.
- Public Pages và Web PCK có thể bị xem/trích xuất; không bao giờ publish secrets, private source, unlicensed material.
- PAT chỉ quyền tối thiểu, lưu trong Secrets; không đưa full token vào log/script/artifacts.
- Phân biệt GitHub Actions cache/artifact và GitHub Releases; kiểm tra billing policy GitHub hiện tại nếu có thay đổi.
- GitHub Pages public availability phụ thuộc dịch vụ bên ngoài; bảo vệ bằng retries hữu hạn và checkpoint, không giả định mọi outage tự giải quyết ngay.

## Ghi sự cố mới
Date/Repo SHA/Actions run & job/Expected/Observed error/Verified vs hypothesis/Fix SHA/Tests PASS FAIL NOT TESTED/Remaining blocker.

## 25/11/2026 — verified new evidence & P1 gates
- Browser screenshot artifact run 45654797567 showed Godot splash/progress bar still loading; premature canvas-size check was wrong readiness criterion.
- Fix first waited for actual arena pixel content. Run 45656492064 PASS: Web game rendered and player moved +266.2 pixels after D.
- Updated game P1 emits opt-in public diagnostic snapshot only with query ?e2e=1 (window.__beastArenaDebug). Updated Playwright waits ready=true then checks obstacles=2, Space increments jump event with z>0, J increments attack event, D actually changes player world x, and screenshots.
- P1 Godot import/tests/export/Pages run 45656838908 PASS (before F2 source). Earlier run 45656654819: GDScript Rect2.translated unavailable; Godot import returned exit 0 despite SCRIPT ERROR and smoke failed. Changed Stage to Rect2(pos+offset,size) and importer CI step to inspect logs for SCRIPT ERROR.
- F2 overlay and docs private source are newer than 45656838908; require final full build and browser run before claiming latest version verified.
- When Playwright fails, download artifact result.json and failure.png and inspect state/DOM/JS errors; DO NOT silence assertion to paint it green.

## 2026-11-25 — Final verified P0/P1a browser outcome
- Godot engine build+Pages #45657432571 and #45657606670 SUCCESS; source e3d3b3f with F2 debug layer.
- Browser #45657791050 SUCCESS. JSON snapshot: player x before=210, after=437.5 (+227.5); jumps=1 with positive Z; attacks=2; collision_debug=true; obstacle count=2; no critical JS/WASM/PCK asset error. Screenshot artifact arena-debug-overlays.png visually confirms red collision outlines and yellow spawn points.
- Use opt-in ?e2e=1 and explicit Godot debug-state readiness; no assumptions about loading splash or pixel color.
- Next engineering task is P1b frame-accurate combat hitbox model, NOT reopening P0 without new evidence.

## 2026-11-25 — Future P1.5 scrolling-map camera acceptance (NOT IMPLEMENTED)

Product requirement is recorded in PRIVATE game repository
`docs/architecture/P1_5_IMAGE_FIRST_MAP_CAMERA.md`.

Once game source adds Camera2D/StageData world bounds, extend Public Playwright:
1. Open stage larger than 960x540 viewport (e.g. 3000x1500), wait for ready.
2. Read opt-in `?e2e=1` snapshot: player world XY, camera world XY,
   world bounds and camera bounds. Assert D movement past visible frame makes
   camera X increase (do not just inspect screenshot).
3. Assert camera clamps near both limits; screenshots show no blank outside
   background image and F2 collision graphics still align with obstacles.
4. Jump with Space; player height Z changes but camera Y does not bob solely
   because of Z. UI remains fixed while world scrolls.
5. Check collision and AI continue outside viewport; test return to spawn
   and teleports reset smoothing.
6. Capture screenshot evidence and result.json, preserve code SHA & run links.

Current P1a E2E runs are PASS, but this **new scrolling-map camera feature is
NOT TESTED and must never be represented as shipped**.

## 2026-11-25 — P1.5 two map/camera test observed PASS

- Public build https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45660505234 SUCCESS: checkout private source 226d413e683e, Godot import, combat/smoke/P1 core, **new P1.5 map test**, Web/Windows export, private ZIP release and Pages.
- Browser https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45660829632 SUCCESS: HTTP 200, no JS/WASM/PCK errors, readiness via opt-in `?e2e=1`, D moved +220.5 world units, Space/J/F2, stages switch with key 2, F3 far camera, F4 return.
- Snapshot values: Moss Temple world 2560x1440, far camera X=2080 Y=1140; Night Docks world 3072x1536, far camera X=2592 Y=1220, return X=480 Y=520. Test asserts camera never exceeds limit_right-viewport_width/2.
- Screenshots in public artifact `beast-arena-browser-screenshots`: `arena-ready.png`, `moss-temple-far-camera.png`, `night-docks-start.png`, `night-docks-far-camera.png`, `night-docks-return.png`.
- P1.5b editable polygons in Godot EditorPlugin and P1.5c props/characters are NOT IMPLEMENTED; the current demo offers `@tool` map texture/region Resource Inspector preview only.

## 2026-11-26 — Obstacle graphics / footprint validation

- User requirement: objects must have real recognizable shapes and plausible
  height, inspired by Nekketsu's staged hazards, not flat rectangles.
- Game source now uses `ArenaObstacleData` (kind/material/footprint/height),
  `ArenaObstacleView` with shaded projected form and y-sort alongside players.
  Five distinct obstacles per map, StaticBody2D physical footprint separate.
- Browser test `ci/playwright_smoke.py` now requires >=5 collision bodies,
  five actual visual props and meaningful height metadata per stage.
- First CI run #45662885191 **FAILED** during Godot headless editor import:
  Stage @tool called get_obstacles() on non-@tool StageData placeholder.
  Private fix: mark StageData @tool. Rebuild must confirm this and any further
  parser/scene errors before Pages deploy.
- If FAIL: inspect job log and screenshots; don't bypass importer gate.
  Check that actual F2 footprint overlays align after camera scrolling.
- Height data currently affects visual projection and asset contract.
  Jump-vault/platform physics, hazards and destructible props NOT implemented.

## 2026-11-26 — Obstacle models and deployment confirmed

- First import #45662885191 FAILED because the StageData resource class
  lacked @tool while ArenaStage._draw was @tool. Private source fixed.
- CI #45663247335 **SUCCESS**: source ff19f0253c9c, Godot import,
  combat/P1/P1.5 tests, Web/Windows export, Private Release and Pages.
- Browser #45663585488 **SUCCESS**: 5 physical+5 actual visual props per
  map. Moss height [105,142,66,126,32]; docks [134,72,80,164,130].
  D +213.5 world units, F2 overlay, jump/attack, map switch, far camera.
  Screenshots artifact `beast-arena-browser-screenshots`.
- CHECKED: browser run error-free critical network/JS; F2 screenshot
  demonstrates foot outline + vertical height marks separate from silhouette.
- No claim yet for jumping across low rails, elevated surfaces, damage hazards,
  destructible props or production-quality pixel art.

## 2026-11-26 — Physics V2 architecture spike (PLANNED ONLY)

The owner asked for one unified physics design before any more slope/height
patches. Private architecture documents:
- `docs/architecture/PHYSICS_FOUNDATION_V2.md`
- `docs/decisions/ADR_0002_UNIFIED_3D_PHYSICS.md` (PROPOSED, not ACCEPTED)
- `docs/testing/PHYSICS_V2_ACCEPTANCE_MATRIX.md`

The proposed technical proof uses Godot CharacterBody3D, real XZ ground/Y
elevation, floor slopes/materials and orthographic 2.5D rendering. Risks:
migration of current Node2D art/stage/camera, WebGL2 Compatibility renderer
and game performance. The proof must be implemented ISOLATED from the
current main scene to avoid breaking public playable demo.

When the experiment exists, introduce a separate CI stage:
1. Godot 4.7.2 headless test for PHYS-01..PHYS-08, PHYS-14 + negative tests,
   floor normals, acceleration, low/high obstacle sweeps and raised platform.
2. Web export in Compatibility renderer to SEPARATE route/artifact,
   not overwrite the production GitHub Pages entrypoint.
3. Playwright Chromium confirm 2.5D visuals, 60Hz input telemetry,
   3D position/slope/contact/landing, camera ground following, screenshots
   and reported frame timing on reference browser.
4. Record source SHA and exact failed/passed jobs and artifacts.
5. Only after successful gate and explicit ADR change begin migration,
   with old 2-map E2E regression tests preserved.

No physics V2 workflow/test has been created in this documentation-only
commit; do not claim Web/Windows Physics V2 PASS.

## 2026-11-26 — Use existing licensed engine/controllers before implementing Physics V2

- PRIVATE game source audit committed in
  `docs/architecture/OPEN_SOURCE_COMPONENT_AUDIT.md`.
  Original engine Godot is MIT; official 3D platformer and kinematic examples
  selected as reference, GDQuest MIT code (DO NOT COPY CC-BY-NC-SA art),
  SUCC MIT optional comparison but FPS-specific. Source SHA pins in audit.
- **No new Physics V2 controller code has been imported or tested**.
  Current CI and browser validations remain for the P1.5 2D prototype.
- When separate V2 spike exists, use Public runner, inspect licenses/manifests
  in Private, compare official baseline vs optional SUCC on identical
  slope, 0.2m step, low/high obstacle, landing and Web rendering fixtures.
- Godot built-in Jolt and GodotPhysics3D backends need measured test.
  Default Web export templates lack GDExtension support: do not add
  standalone Jolt extension automatically.
- Preserve current Pages root until go/no-go approval, capture all real
  job logs, screenshots, FPS and camera/position telemetry before claiming
  a successful migration.

## 2026-11-26 — Isolated Physics0 and Web image-quality regression gate

- Public CI now imports `game/experiments/physics_v2/`, runs
  `physics_smoke.gd`, `map_editor_smoke.gd`,
  `obstacle_collision_smoke.gd`, exports second Web under
  `game/build/web/physics-v2/`. Public Pages root remains P1.5, not V2.
- Browser `ci/playwright_physics_v2.py` uses opt-in
  `window.__beastPhysicsDebug`, verifies real CharacterBody3D Y jump,
  X movement in meters, maps/camera and screenshot. A separate
  Pillow pixel test catches a prior BUG where the 3D floor was completely
  black even though gameplay and assets had loaded. Use screenshots
  not just state assertions.
- CI #45667841114 and #45668117043 success for early Physics0 import,
  movement and export. CI #45669118019 success for native GridMap
  paint/erase/collision + art scale (55.8px at 960x540);
  browser #45668562257 PASS initial physics but floor black.
- Browser #45668868363 FAIL recorded a **transient** 503 response
  for index.pck; game nevertheless booted and moved +4.155m. 
  Updated test retains a `transient_asset_warnings` report when
  complete game/visual assertions pass rather than failing solely
  because an earlier retry got 503.
- Visual fix in PRIVATE stage material: unshaded image albedo, WHITE
  tint on authored image texture. New pixel acceptance test for Moss
  and Night Docks is mandatory and pending fresh Web run.
- Full V2 design matrix, native stage authoring usability and low/tall
  collider tests are still ongoing; do not mark production migration ready.

## 2026-11-26 — Retest Web CSG authoring colors after screenshot review

Godot Physics0 Playwright #45669821453 passed both physics and P1.5;
Pillow proof `moss_visible_floor_fraction=0.989`,
`docks_visible_floor_fraction=0.987`, D +4.097m.
Screenshots confirm original SVG floor textures now render correctly.
However some bare editor-created `CSGBox3D` geometry was black because
the editor blocks used default shaded material; added an original
`@tool BeastPaintableBlock` subclass that assigns unshaded authored
colors in both editor and Web. `map_editor_smoke.gd` now asserts
CSG material is unshaded and CSG collision stays enabled.
New public build is required to verify latest Private source, not to
replace production P1.5 (staging remains /physics-v2/).

## 2026-11-26 — Latest Physics0 native Godot/Pages run

Game code a39af14ac7fe51785d36778ea0af440d366d2d88, Actions code 3a7233a027a7d87676e6def2399944223a2a6200.
Godot/Pages #45670308588 SUCCESS, including real slope tests, native GridMap/CSG unshaded editor prop validation, real jump over low rail/tall wall block, 55.8px sprite scale and Web export.
Earlier real Chromium #45669821453 PASS with Moss floor fraction .989 and Docks .987; new browser #45670647655 pending at this writing to examine latest CSG material. Never infer browser pass from Godot import success.

## 2026-11-26 — FINAL Physics0 staging Web QA

Godot/Pages run #45670308588 SUCCESS, browser #45670647655 SUCCESS,
exact game source a39af14ac7fe51785d36778ea0af440d366d2d88,
action source 3a7233a027a7d87676e6def2399944223a2a6200.
Downloaded Playwright artifact: Moss floor fraction .989, Docks .987,
movement dx=4.175m, page errors 0, critical asset errors 0; screenshots
reviewed and CSG block colors no longer black.
Retain the Pillow screenshot gate; CI success alone previously missed
the black-floor rendering bug. Physics0 only STAGING, don't replace root.

## 2026-11-26 — User cannot see slopes despite previous green physics/Web tests

- OBSERVED: P0 Moss X[-7,+7] +2.4m/14m ~9.7deg and Docks -2.8m/18m; both mid-map. Spawn and far-camera snapshots skipped the actual ramp. Same texture across flat and slope. Existing Playwright only checked nonblack ground, not readable slope.
- Code fix PRIVATE game `22c3e80`: +3.6m/12m (~16.7deg) in both directions, contrasted ramp albedo, 11 cross-path tread lines, retaining face in side view, yellow floor borders, world-space height labels, player spawn/camera at ramp, R to teleport to slope entry.
- NEW browser acceptance `ci/playwright_physics_v2.py` PUBLIC `4fee8eb`: require ramp visuals >=25, angle >=14deg, screenshots of BOTH map slope entry/mid-traversal, measure actor actual world Y changes >=1.2m up/down after D held 2.6sec, contact floor angle >=10deg.
- Godot build run #45672632606 started, strict import and native 3D tests passed in preliminary logs. Check **final** CI/Pages+browser and screenshots before claiming slope visible. Original P1.5 page remains untouched; V2 stages under `/physics-v2/`.

## 2026-11-26 — post-verification HUD/sign legibility pass

- Visual slope traversal Web #45672998414 SUCCESS for initial corrected
  functional source `22c3e80`: Moss Y +2.21m, Docks Y -2.44m, real floor
  normal >=10deg, 4 slope screenshots both maps, legacy P1.5 regression PASS.
- Screenshot review: striped ramps and retaining walls clearly visible,
  but previous five-line white debug HUD overlapped the map's altitude
  signs near top of viewport. PRIVATE follow-up commit
  `8e7b163bf59a62fc886046c1d9908b0b5b52c39d` uses a compact dark
  HUD panel and moves billboard labels to near camera-side ramp edge.
- New PUBLIC push CI should build this exact commit and run Playwright;
  do not claim UI overlap fixed until actual screenshots reviewed.


## FINAL VERIFIED 2026-11-26 — SLOPE VISIBILITY ACCEPTANCE PASS

- Final PRIVATE game functional SHA `8e7b163bf59a62fc886046c1d9908b0b5b52c39d`. PUBLIC source for build `ad26866feb2d2779d5453cc9281edc980d8c9f8f`.
- CI / Godot import / native physics smoke / GridMap editing / low-rail vs high-wall collision / Web+Windows exports / Pages: **SUCCESS** https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45673586733 . Logs verify game source 8e7b163.
- LIVE Web Chromium: **SUCCESS** https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45673951103 . P1.5 legacy regression PASS (D +213.5px) and Physics0 ramp proof PASS: physical **uphill +2.14m Moss**, **downhill -2.39m Docks**, real floor normal 16.7deg, player D movement +3.82m.
- Playwright screenshots downloaded and visibly checked, new slopes with distinct stone treads, 3D retaining faces and START / UP or DOWN / END elevation labels are clearly seen on two maps. Compact dark HUD prevents overlaying 3D slope labels.
- Artifact name `beast-arena-browser-screenshots` in run #45673951103 includes `physics-v2/moss-slope-entry.png`, `physics-v2/moss-ramp-mid-climb.png`, `physics-v2/docks-slope-entry.png`, `physics-v2/docks-ramp-mid-descent.png`, `physics-v2/result.json`.
- Previous invisibility complaint is fixed **on staging** https://ngocnhanvo.github.io/beast-arena-actions/physics-v2/ . Player: **R → D**, 1 uphill, 2 downhill.
- Original P1.5 root still does NOT have slope physics. V2 production engine migration and polished final art remain separate future work. No claims of full Physics V2 completion.

## 2026-11-26 — Fix unintended camera rotation in Physics0

- ROOT CAUSE inspected in `experiments/physics_v2/scripts/demo.gd`:
  `camera.global_position = camera.global_position.lerp(wanted,...)`
  together with `camera.look_at(dynamic_focus)` every frame.
  Translation follows with lag, look target instantly changes, so
  yaw/pitch appear to tilt whole map while moving or climbing/descending.
- NOT an intentional feature; 2.5D orthographic game should keep
  pitch/yaw/roll fixed while camera translates/clamps/follows terrain.
- PRIVATE patch SHA `d5bec34b89c406fe019d17fddfa0829fa7b14bd2`:
  fixed `CAMERA_OFFSET`, initializes camera orientation at reset only,
  removes per-frame `look_at` and exposes camera Euler angles in
  opt-in E2E snapshot.
- PUBLIC E2E patch SHA `e18cf4134e35fbba1774de60ba412ef61522485b`:
  Playwright checks camera rotation pitch/yaw/roll drift <=0.10°
  against initial frame after walk, Moss hill entry/climb, far teleport,
  Docks switch/downhill and far. Requires actual browser run (not
  only code assertion).
- New CI run started #45676396568. Must verify real private game
  source SHA on build, Pages deploy, follow-up Web browser result and
  screenshot; avoid claiming verified until tests PASS.

### Strict import regression found and corrected

First run #45676396568 FAILED in Godot Physics0 strict parser import:
`SCRIPT ERROR: Parse Error: Expected closing "}" after dictionary elements`
in demo.gd. Cause was a missing comma after the camera telemetry
dictionary; no Pages deploy occurred. PRIVATE source fix
`cf634df49426bdd893bdd674492424b4ef9d1121` restored the separator.
This public documentation push is intentional to trigger a new complete
public-runner build against the corrected PRIVATE source. Check new
run for exact game SHA and live Playwright camera lock, not assumed.


## FINAL VERIFIED — Camera no longer tilts the world (2026-11-26)

- PRIVATE game functional source SHA `cf634df49426bdd893bdd674492424b4ef9d1121`.
- PUBLIC Actions run head SHA `5b9fceb5b576b9c2a5910df869214271f62e8916`.
- First public build #45676396568 FAILED on syntax error in new game telemetry dictionary; detected strict Godot import. No Pages deploy. Patched missing comma in `cf634df`, then triggered fresh build.
- Godot import/physics/map/collision/export + Pages run **#45676762869 SUCCESS** on exact game SHA.
- Chromium browser tests **#45677121093 SUCCESS** for legacy P1.5 and new V2. Downloaded `beast-arena-browser-screenshots` and inspected `physics-v2/result.json`:
  - `status=PASS`, `camera_projection_locked=true`.
  - Camera reference pitch `-37.405356819751°`, yaw `0°`, roll `0°`; Playwright assertions guarantee drift <=0.10° at each walk/ramp/teleport/stage switch checkpoint.
  - Moss player climbed `2.137m`, Night Docks descended `2.476m`, flat dx `4.035m`. `page_errors=[]`, `critical_asset_failures=[]`.
- Staging https://ngocnhanvo.github.io/beast-arena-actions/physics-v2/ verified. Original P1.5 root remains unchanged.
- **CAMERA TILT REGRESSION CLOSED.** Smoothed camera POSITION is supported, per-frame angle changes are not. Preserve angle telemetry/acceptance tests.
- Evidence: https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45676762869 and https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45677121093


## 2026-11-26 — Visual-first Nekketsu acceptance: camera ANGLE PASS does not equal satisfactory 2.5D LOOK

- User continues to report `vẫn nghiêng` after source `cf634df`; the newly confirmed #45676762869 Godot+Pages SUCCESS and #45677121093 Web Chromium SUCCESS establish camera pitch/yaw/roll rotation drift <=0.10°, **not** satisfactory fixed 2.5D art composition. Existing camera pitch approx -37.405° may be visually too steep. Diagnose visually rather than weakening or removing the angle assertions.
- New plan in PRIVATE `docs/plans/NEKKETSU_VISUAL_FIRST_2026-11-26.md`: V0 camera/presentation → V1 original pixel-art system → V2 original stage → V3 human sprite → V4 human 2v2 → V5 transformation. Original main P1.5 and isolated `/physics-v2/` must remain separate.
- When implementing V0, add public diagnostic build/source ID on both routes, verify deployed PCK source SHA (watch Pages caching), capture idle/flat run/forward-depth run/ramp entry and middle/teleport/map-switch in identical viewport. Compare projected horizontal stage-axis and fixed landmarks before/after: **no world grid/skew rotation, no entire arena tilting as movement changes**, even while real physical Y of ramp varies.
- Review original authored pixel-art reference mockup versus actual browser screenshots: clean horizontal stage composition, 50–56px original fighters (960x540), nearest-neighbor pixel scaling, collision-foot anchors, foreground and obstacle occlusion. Visual status `VISUAL_ACCEPTED` requires human comparison and user approval; do not mark from telemetry alone.
- No proprietary Nekketsu sprite/ROM/map/audio extracted or published. Preserve source SHA, browser screenshot artifacts, JSON state, tests and review checklist in future checkpoint. New design/plan commits are DOCS-ONLY, not a new gameplay build claim.


## 2026-11-26 — V0/V1/V2/V3/V4 source test gate (new, not yet verified)

- PUBLIC workflow `.github/workflows/build.yml` now stamps exact `BeastBuildVersion.SOURCE_SHA`, public pipeline SHA and run ID into the isolated Godot project **before strict import**. Web diagnostics publishes those identifiers only with `?e2e=1`; Playwright requires 40-hex SHA and numeric run ID so stale PCK cannot accidentally pass new visual tests. These identifiers are not secrets.
- New strict Godot test chain in public runner: previous Physics0 native physics/map/obstacle checks, `tests/visual_smoke.gd` (shallow camera, art textures, floor UV, four original palette atlases), `tests/combat_v2_test.gd` (resource-driven 60 Hz startup/active/recovery, XY direction, Y elevation, one hit/window, KO), `tests/combat_scene_smoke.gd` (real 4-actor 2v2 team filtering and HP). No passing run on latest source confirmed.
- Public `ci/playwright_physics_v2.py` now asserts visual style ID, exact build provenance, camera angle and scene no-bob, two distinct original pixel tile/facade themes, 80-frame human sprite atlas, J real attack visualization, camera ramps + physical elevations, and a C-enabled 2v2 AI round with HP loss and screenshot `moss-human-2v2.png`. The Python preflight `ci/validate.sh` compiles both E2E scripts before expensive Godot import.
- Human gameplay remains experimental: G is only guard art; grabs, throws, frame-accurate hurtbox per body part, combo/cancel, terrain-aware AI navigation and multiplayer are NOT complete. V5 beast transformation intentionally deferred until V0–V4 accepted. No game P1.5 production swap.
- **NO NEW CI PASS CLAIM**: latest run IDs/logs/screenshot for these code commits were not available through current GitHub connector (only jobs-by-ID), and public Actions page fetch yielded DisabledError; terminal external network DNS unavailable. The known older successful runs #45676762869/#45677121093 apply ONLY to a previous functional source.
- Next: retrieve newest run ID manually from https://github.com/ngocnhanvo/beast-arena-actions/actions/workflows/build.yml or via future workflow-list tool; inspect strict Godot parser and headless/Pages jobs, then Chromium artifacts. Record exact PRIVATE SHA and new PUBLIC SHA, actual screenshot comparison and performance baseline; do not simply loosen tests to green. Current source milestone details in both repos `docs/checkpoints/2026-11-26-v3-v4-human-combat-source.md`.


### V4 HUD source-only extension — no live claim

- Source V4 now provides four original distinct-color player/ally/enemy HP bars on the fixed 960×540 CanvasLayer. Browser `ci/playwright_physics_v2.py` reads `combat_hp` and `hud_hp_bar_px` and must verify all four rendered widths match actual HP after 2v2 combat. `moss-human-2v2.png` must be inspected for visible contrast and overlapping labels.
- Private source through `da1313e`; public test commit `9167503`. **NOT VERIFIED** in new Godot/Chromium. See latest matching checkpoint in both repos.


### 2026-11-26 — Image material visibly absent despite green Physics0 E2E

- Verified historical/current Web run [#45682788253](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45682788253) PASS on private SHA `9e0a30b`: all physics, camera, teams/HP and asset nodes PASS. However screenshot artifact manually inspected showed **untextured flat green/blue floor**. Exact Moss interior crop `x=.13–.21w, y=.50–.61h` contained *one RGB color* `(100,141,116)` over 8,448 pixels; prior `visible_floor_fraction` (bright fraction .988) gave false confidence.
- Current `ci/playwright_physics_v2.py` additionally samples that same stage-safe crop on BOTH Moss and Docks. `floor_tile_diversity()` reports counts of dominant (>1%) RGB groups and largest-color share. Fail if groups <3 or largest >0.85. It also requires `visual_style_id=v1-visible-pixel-floor-20261126` to prevent stale Pages PCK pass.
- Underlying PRIVATE fix `9360b449` reverses ArrayMesh face winding, texture material disables backface culling and raises art plane; fixes distracting ramps and uses F2 to gate large debug labels. PRIVATE `b84f7994` checks 2-sided material and actual texture presence in Godot.
- Godot import/Pages [#45683483080](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45683483080) SUCCESS. Browser [#45683778280](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45683778280) pending at documentation time. Download artifact and inspect real floor colors/screenshots; a green build without this browser visual test is not a visual PASS.


## 2026-11-26 — New optional F5 pixel-2D stage presentation gate

- Private source `scripts/pixel_projection.gd` and `scripts/pixel_view.gd` are a **visual adapter** to SAME 3D world: screen X=480+(physicalX-focusX)*32, screen Y=339+(Z-focusZ)*6.5-(physicalY-stageDatumY)*31. 3D input/collision/ramp/motor/hitboxes/HP untouched. Existing 3D view remains default until visual acceptance.
- Public `build.yml` added `tests/pixel_projection_smoke.gd` to assert X-horizontal, true physical Y and Z-depth, correct two-map/4-actor link; no fake height is introduced. Public `ci/playwright_physics_v2.py` now presses F5 after traditional physics+2v2 traversal, checks `pixel_projection_mode`, >60 drawn original tiles and at least 2 fighters, screenshots `moss-nes-style-2d-preview.png`, checks visible tile colors, then toggles F5 back to 3D.
- Independently, `pixel_prop_skins=6` asserted on both Moss and Docks; each actual native collider has original pixel-art material (public source `c2b6048`). Build+Pages #45685202832 PASS. Browser #45685557148 and newer F5 builds #45685585437/#45685624341 had not been verified when this note was written.
- Explicit user visual acceptance REQUIRED after viewing screenshots. CI green for 2D mapping cannot by itself establish Nekketsu look and feel. No P1.5 migration or beast form V5 until gates pass. See latest checkpoint in both repos.


## 2026-11-26 — F5 browser result actually verified, next screenshot comparison

- Current PASS for optional physics-backed Pixel2D view: Build/Pages #45685585437 on private `49ca27ea`, Chromium #45685984297. Screenshot/JSON downloaded, `pixel_2d_overlay_pass=true`, 221 tiles, 4 actors, 25 combat hits, original camera still stable. This proves runtime but does NOT approve visuals.
- Visual QA FINDING: screenshot is closer to Nekketsu 2D orientation but sky blank and step/front gaps. Source `40f0cce` adds original parallax temple/harbor skylines plus world-height brick/metal risers, and private unique 80-frame silhouette additions. `ci/playwright_physics_v2.py` public `79f33d5` adds screenshots `moss-nes-style-2d-start.png` and `docks-nes-style-2d-start.png` before combat; keep after-combat F5 screenshot too. Review both maps and actual 3D physics matches.
- New private headless alpha silhouette test `67c1ac8` must be included in a later Godot CI run. Never mark `VISUAL_ACCEPTED` from pixels-per-frame test alone or migrate P1.5. See latest matching checkpoint.


## 2026-11-26 — Fix browser build/script race from verified FAIL
- OBSERVED #45688049122 FAIL `Four authored human portrait badges are missing` while new Test expected four portraits from source `9f27e53` but Page PCK still previous `3f088fc`. Correct source build #45687946574, Chromium #45688376830 PASS after Pages caught up, with visually verified four original portraits and `pixel_direct_url_pass=true`.
- FIX `web-e2e.yml` `3cfa440` pins scripts to `github.event.workflow_run.head_sha`; Physics0 E2E `3b9b9a` requires `first.pipeline_sha==BEAST_EXPECT_PIPELINE_SHA` and `first.build_run_id==BEAST_EXPECT_BUILD_RUN_ID`. Thus false positives/negatives from different build revisions show clear `STALE_PAGES`. #45688176577 build SUCCESS on `3b9b9a`, browser #45688659887 running when documented. A screenshot is still required to visually approve.
- New original pixel art renderer `BeastPixelView` now depth-sorts 3D native obstacle sprites and human body positions together, preserving occlusion with real Z. PRIVATE headless `pixel_projection_smoke.gd` enforces wall-in-front/back order and Public CI must check source after `0911450`. Do not claim PASS based on older #456881.

## 2026-11-26 — Latest actual Web verified 0.5m ramp and round result proof
- Godot+Pages [#45691649914](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45691649914) SUCCESS source `d1a22bae199ba80296e6af850906e95241619f9b` PUBLIC `df8f1ff7ee145bf88f327a05bcadfd6eaa913011`; `tests/pixel_projection_smoke.gd` and the scene `match_scene_smoke.gd` PASS.
- Chromium [#45691975794](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45691975794) SUCCESS with actual screenshot artifact. `result.json` statuses: P1.5 and Physics0 PASS, direct pixel URL same source, Moss start 468 tiles, Docks start 576 tiles (old 234/288), both 4 fighters, no runtime page error. F5 2D surface tessellation now 0.5m along real 3D inclines and unchanged 2m plain spans; screenshots confirm smoother slopes. G guard and 90s round / T reset confirmed from snapshot. SHA and run identity live in `?e2e=1` and F2 UI; display does not scatter developer diagnostics over ordinary play.
- Do not mark artistic approval automatically. Old Web screenshot before/after mosaic assembled locally for human review. Future must measure performance on multiple devices, add level art and full human combat before P1.5 migration/beast form. **PARTIAL**.


## 2026-11-26 — VERIFIED original 8-bit contact feedback on live browser

- **CI/Pages/Web SUCCESS:** [#45693164657](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45693164657), source `4ab090e33e51822cc4639d6165ac8d4319a9be37`, PUBLIC SHA `59a244842d3b45345f892fc7ea66cc1305e8383d`. All Godot strict import, new `hit_effects_smoke.gd`, real 2v2 hit-to-one-FX test, pixel 0.5m real ramps, 60Hz match/G guard, Web+Windows export and Pages deploy PASS.
- **Chromium SUCCESS:** [#45693795373](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45693795373), actual screenshot ZIP `beast-arena-browser-screenshots` downloaded, `physics-v2/result.json.status=PASS`; `pixel_combat_fx_events_pass=true` and real 3D 2v2 hits=20, original pixel render contact events=20. Direct `?pixel=1`, exact source SHA, all 4 fighters, AI/HP, G press/release, 90s round/KO/T restart, headless 0.5m physical ramps and P1.5 existing route PASS. Actual `moss-nes-style-2d-preview.png` looked at: human sprites, 4 portraits, shallow horizontal perspective, fine incline remain legible.
- Art/VFX: original amber damage burst and cyan block burst, 0.20sec finite lifetime, 24 event bounded queue; visual-only `BeastHitEffects` projected from true world XYZ. **Unverified:** browser battle had `pixel_guard_fx_total=0` (no real front block in that particular battle) and screenshot after 2v2 may not contain the transient 0.2sec visual spark. Do NOT claim a real captured cyan-block screenshot or final artwork approval. Model tests for guard event pass; next agent should stage actual guard hit + screenshot.
- **Not complete:** visual user signoff and original fighter animation polishing, map/foreground variety, advanced combo/grab/throw and obstacle-aware AI, robust editor, mobile performance, P1.5 root migration and V5 original beast transformation remain. Use private matching checkpoint as authoritative; do not trigger beast early.

**Trạng thái: PARTIAL — chưa hoàn tất**


## 2026-11-26 — Fix scheduled-cache browser false FAIL; stronger live cyan shield screenshot proof

- **Evidence:** Scheduled public CI #45728104476 SUCCESS but its `Publish Web game to GitHub Pages (PUBLIC)` job SKIPPED (source+Pages successful cache hit). Follow-up browser #45728174303 FAIL after P1.5 PASS, with exact `STALE_PAGES: loaded PCK run 45694618558 instead of triggering build 45728104476`. This was a false E2E deployment assumption, not a gameplay regression; unchanged PCK was not redeployed and cannot carry new run ID.
- **Fix:** `.github/workflows/web-e2e.yml` commit `7dadcfd01c4630d3bbf3166398d15142e368b726`: new `publication-gate` queries GitHub run jobs under read-only `actions:read`; only release E2E when the exact triggering Pages job concluded SUCCESS. If Pages is SKIPPED, downstream `browser-smoke` job is SKIPPED with notice. Missing/failed job status causes gate FAILURE rather than silently asserting PASS. Direct manual browser dispatch stays supported. Existing exact pipeline-SHA/build-run-ID test remains STRICT for real deployments.
- **Verified LIVE success branch:** GitHub build+Pages #45729838736 SUCCESS; new downstream browser #45730089391 SUCCESS. `publication-gate` job log explicitly shows `Pages deployed by triggering run 45729838736`; no test bypass on actual deploy. **Skipped branch NOT YET directly verified**; next scheduled no-change run is its required gate.
- **Pixel art visual QA upgrade:** PRIVATE source `f94dbe484068ad891b1620e306ecc6193d1e1a00` extends truly blocked-hit cyan shield artwork to 0.55s (normal amber contact 0.20s), original brighter shield border/spokes, and a new active-cyan-only diagnostics counter. Godot import/tests, export and Pages #45730152150 SUCCESS, PUBLIC `ci/playwright_physics_v2.py` commit `b62c92265db0fd62afe558d51d96feab4cf32a27` requires at least 40 cyan-looking pixels in actual PNG `moss-cyan-guard-contact.png` while real blocking happens; prior screenshot did NOT actually capture color despite counters.
- **Next:** inspect Chromium #45730411190; check `physics-v2/result.json` and PNG itself, repair from real screenshot/log if FAIL. Do NOT claim cyan art screenshot PASS merely because guard event counter >0 or prior browser PASS. Update private matching checkpoint. This is still visual-first Nekketsu-like original asset prototype, root P1.5 unchanged, V5 not started.

**Trạng thái: PARTIAL — chưa hoàn tất**


## 2026-11-26 — Confirmed four original pixel skyline variants on BOTH stages

- PRIVATE exact source `e1e2c74853f1db1d5408b113062f1eacead115c9`, PUBLIC build source `a20aa6c6090d476e68f072b78d7bc738f8d743fb`. [Godot+Web+Windows+Pages #45730978934](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45730978934) SUCCESS, with strict parser/3D physics/0.5m visual ramps/guards/2v2 hit effects/team rounds all PASS.
- [Chromium E2E #45731247515](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45731247515) SUCCESS, real `publication-gate` + P1.5 + Physics0 tests all PASS, screenshot ZIP downloaded and inspected: `physics-v2/moss-nes-style-2d-start.png` displays original shrine/torii/trees/pagoda (468 tile spans, 4 fighters), `physics-v2/docks-nes-style-2d-start.png` displays original warehouse/crane/tank/container silhouettes (576 tile spans, 4 fighters). Fixed horizon and physical inclines remain; no cloned one-shape skyline. Human-first graphics are still prototype and require user visual review.
- Real cyan blocking and screenshot pixel check continue PASS on the new stages: `real_guard_contact.blocks=1`, `real_guard_contact.visible_cyan_pixels=1662`, HP=97, real 3D contact feedback count matches visual VFX; `round_restart_pass`, direct pixel URL and 2v2 HP PASS.
- The **scheduled SHA-cache no-deploy branch** for `publication-gate` remains to be proven by next natural cached scheduled workflow. Its real deployed build branch already passed #45730089391. Never mislabel #45728174303 stale-run failure as a game rendering defect.
- Next user-visual acceptance, richer original human poses/props/editor, grab/throw/combos and obstacle-aware team AI; benchmark mobile hardware. Keep root P1.5 separate; do not begin V5 beast art until human map gameplay approved.

**Trạng thái: PARTIAL — chưa hoàn tất**


## 2026-11-26 — 64 distinct human poses and physics-speed animation verified in real Web

- EXACT PRIVATE game source built `191842e4948d6f0a5a864a4c2c5815b240b2fd03`; PUBLIC pipeline `156e6d86c2fa7914ef5224dca77e437e73a3dbac`. Godot+Web+Windows+Pages [#45734392214](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45734392214) **SUCCESS** incl. four imported 80-cell original human SVG atlases, 64 changed jump/knockdown/getup/KO cells and strict `visual_smoke.gd` pose geometry gate plus real 60Hz combat, physics, slope, maps, AI, guard/round tests.
- Real Chromium [#45734623244](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45734623244) **SUCCESS**, actual ZIP screenshots + JSON downloaded and inspected: `status=PASS`, `physics_driven_run_art_pass=true` (actual physical vx≈4.2, original running row3), `original_human_jump_pose_pass=true` (row5 at physically airborne Y=0.855m), both Moss 468 and Docks 576 floor spans with 4 fighters, 2v2 hit/HP/AI, fixed camera, T reset and P1.5 legacy route all PASS.
- Test-timing repairs based on actual FAIL: first #45732537827/#45732600754 `ART-10` tried to verify gait before spawned body had landed, private test `82b94b` waits actual Godot contact. Browser #45733022775 prematurely demanded idle at fixed 250ms while real motor retained inertia; script `1198ce3` waits for both true speed<0.20 and displayed idle. Later Chrome pass verifies.
- Intermittent #45733685336 and #45734022726 `visible_cyan_pixels=0` were screenshot timing (0.55-second spark had expired), despite real front blocks and HP. Private capture opt-in `?e2e=1&capture_guard=1` holds only the artwork frame of a genuinely resolved block, keeping combat independent and normal playing duration intact; Godot unit tests verify opt-in semantics. Chrome #45734623244 screenshot now **1501 vivid cyan pixels**, true front block=1, HP=97. Real game without `capture_guard` retains natural VFX duration.
- **UNVERIFIED NEXT visual evidence:** PUBLIC `ci/playwright_physics_v2.py` `a8f49cc` adds *actual F5 horizontal 2D running screenshot* `moss-running-horizontal-pixel-2d.png` after observing older screenshot `moss-running-real-speed.png` was taken in intentionally oblique 3D comparison mode. Public build #45735133772 was running when documented. Confirm Godot+Pages+Chromium and inspect original 2D snapshot before marking screenshot PASS. Keep root P1.5 unchanged.
- User art quality acceptance still OPEN; human grab/throw/combos, editor foreground, obstacle AI, mobile FPS and V5 beast transformation still pending. `PARTIAL` not full game completion.

**Trạng thái: PARTIAL — chưa hoàn tất**


## 2026-11-26 — V4 visual timeline: stale E2E assumption confirmed

- **Actual new combo source built & Pages:** private `0af48c861537b1f8dd1bc6ff7d791a588cf0c62c`, public pipeline `8a151d2ad42968549344ebc2999f163f725a984e`, build+Pages [#45742050996](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45742050996) **SUCCESS**. Godot log explicitly `COMBO V4 PASS`, `VISUAL SPIKE PASS`, both Web+Windows export success.
- **New Chrome failure #45742273520:** P1.5 PASS `dx=210.0` but V2 failed `AssertionError: J did not start the original light attack visual preview`. **Verified cause (source+assertion):** the authoritatively timed physical attack now clears old optional `human_visual_action` preview to avoid stale art past recovery; obsolete E2E was asserting preview string rather than true attack frame/pose. This is a **test expectation mismatch**, not evidence of broken 3D hitbox or map geometry. Do not ignore the failure.
- **Fix PUBLIC** `ci/playwright_physics_v2.py` commit `95281046c042f9ce214aee716590ef8ae59494e5`: require genuine `human_visual_gait == "attack"`, positive physical 60Hz `human_attack_frame`, and original sprite row 7/8. Keep the early-press and pixel screenshot requirements. Test method must not require a deprecated art preview flag.
- **Revalidation target:** [#45742647411](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45742647411) Godot+Pages, then automatically spawned Chromium run matching exact pipeline/source/build IDs. Verify both actual statuses/logs/artifacts before labeling PASS. A separate PRIVATE physical-up/down backdrop skyline fix is underway and needs its OWN later build/visual acceptance.
- **Regression lesson:** A reference implementation's presentation debug field can be deleted/changed while fixed-tick combat stays correct. Read `human_attack_frame` + rendered row, not a display-only preview flag, for strict Web E2E. Human art approval and V5 are still open.

**Trạng thái: PARTIAL — chưa hoàn tất**


## Final V4+flat-skyline pipeline acceptance — PASS (2026-11-26)

- Game functional source `b06e131c955f09e50593d890244e8fbe47b44dc2`, PUBLIC CI commit `441048d2dc92a4c477aa95a985f88c19317ff6c7`.
- [GitHub Actions Godot+Windows+Web export+Pages #45743279673](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45743279673) **SUCCESS**. Verified actual build-job log prints expected private SHA; `VISUAL SPIKE PASS`, `2D VISUAL ADAPTER PASS` including up/down map horizontal skyline `PRES-12`, `COMBO V4 PASS`, `All export checks passed` and `Isolated Physics V2 Web preview exported`.
- [Actual Chromium #45743526820](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45743526820) **SUCCESS**, strict EXPECT pipeline `441048d2`, EXPECT build run `45743279673`; P1.5 PASS dx=220.5, Physics V2 PASS Moss climb=2.12m, Docks descent=2.39m, real ground contact angle>=10deg, dx=11.41m.
- Downloadable screenshot/JSON artifact [ID 15082730310](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45743526820/artifacts/15082730310); actually downloaded ZIP, read `result.json` status `PASS` and visually examined both original `moss-nes-style-2d-start.png`, `docks-nes-style-2d-start.png` before/after 173px fixed skyline correction. Distant facade now horizontal across true slopes, while physical grade remains visible. Both 4 human fighters shown; 468 Moss tiles / 576 Docks tiles; original running sprite and live cyan guard screenshots PASS.
- Earlier `#45742273520` browser FAIL traced to stale `human_visual_action` preview expectation; PUBLIC fix `95281046` now checks physics-timed gait/attack frames, successfully retested Chrome `#45742922283` and final `#45743526820`. No Godot physics/attack tests removed to force a pass.
- **Web preview:** https://ngocnhanvo.github.io/beast-arena-actions/physics-v2/?pixel=1 ; root P1.5 production still separate. This is validated Web tech preview, **NOT** user visual approval of final original NES-quality assets.
- Unfinished: detailed original fighter art fidelity/approved animation and stages, editor ergonomics, environmental props, human grab/throw, AI obstacle avoidance, device perf, main-route migration, V5 original beast. Continue from PRIVATE latest checkpoint before next source change.

**Trạng thái: PARTIAL — chưa hoàn tất**


## 2026-11-26 — Verified after PRES-13 recovery: 64px humans + anchored ground art on real Chromium

- **Exact PRIVATE compiled game:** `7a661ab099cca2b13753614bb456d8413c9d2ffb`; **PUBLIC pipeline:** `100b417a41c42028853506e79cac036604c86db8`.
- [Actual Godot 4.7.2, Web + Windows export, Pages #45745650475](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45745650475) **SUCCESS**: `PRES-13` reverified with Moss 66/Docks 78 world-space floor anchors after 3.0m authored spacing, `PRES-14` requires 64px pixel-view fighter cell; original 60Hz combat, V4 chains/guard, two real 3D ramps and P1.5 regression still pass.
- [Actual published Chromium #45745833887](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45745833887) **SUCCESS**, strict linked build/source. Parsed `physics-v2/result.json` **PASS**: Moss visible 32 original ground details / 468 floor strips, Docks visible 30 / 576; physically uphill +2.19m and downhill -2.50m; F6 Jade Scarf real pixel screenshot comparison `changed_visible_pixels=10894` with same HP/map, true G guard snapshot PASS.
- [Screenshots artifact ID 15082749502](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45745833887/artifacts/15082749502) downloaded; directly inspected actual `moss-jade-scarf-concept.png`: sprite visibly larger/clearer, ground has new small moss tuft/stone accents on actual slope and plains without changing far horizontal skyline or collider silhouettes. User's visual art approval is still **OPEN**; this proves rendered feature not final aesthetic quality.
- First failed run #45745395296 `PRES-13` Moss 57 anchors <60 remains documented; subsequent fix `84a6bd89` not weakened acceptance and full browser pass is proof.
- **New independent SOURCE still UNVERIFIED:** later `jade_concept_atlas.gd` original painted image-generated 80-cell draft and `P` compare mode currently undergoing its OWN strict CI from PRIVATE later HEAD (do not attribute it to #45745833887). Next verify new source, P-mode headless decode and Chromium screenshot before claiming high-detail sprite mode delivered.

**Trạng thái: PARTIAL — chưa hoàn tất**

## 2026-11-26 — Final Paint Jade artwork A/B from ACTUAL Web + Chromium, verified

- **Game exact compiled source**: PRIVATE `4923704a1fa933300ea7e892582aced9733c43ed`; PUBLIC exact pipeline E2E `b862d848a2ebc5c253de0aba523bad2a03757d61`. New private documentation-only commits after source do not affect the deployed PCK.
- **Build+Pages**: [#45746214982](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45746214982) **SUCCESS**, Godot 4.7.2 strict import and all headless P1.5/Physics V2/Pixel View + ART-17/18 (loaded real original WebP image 256×1280, 80 nonblank 64px cells, painted portrait + physics/HP invariant), V4 60Hz combo, slope/obstacle/guard/round, export Web+Windows and deployed Pages.
- **Real Chromium browser test**: [#45746420155](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45746420155) **SUCCESS**, exact pipeline `b862d848...` and build run ID `45746214982` checked against embedded source SHA `4923704a...`; actual `physics-v2/result.json.status=PASS`.
- **Real screenshot artifact [15083925898](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45746420155/artifacts/15083925898)** downloaded and unpacked; images inspected: `physics-v2/moss-nes-style-2d-start.png`, `moss-jade-scarf-concept.png`, `moss-jade-painted-concept.png`, `docks-nes-style-2d-start.png`, `moss-running-horizontal-pixel-2d.png`, and `moss-cyan-guard-contact.png`. Generated truthful 3-way original Web comparison `/mnt/data/beast-arena-jade-three-variants-chromium.png` locally to show owner, **not** third-party NES art.
- **Measured REAL screenshot changes**: Painted Jade P toggle `original_jade_painted_art_comparison.changed_visible_pixels=12369`, vector Jade Scarf F6 toggle `...changed_visible_pixels=10190`. Both tests confirm **same combat_hp and same map**, 4 real fighters, physical Moss up +2.155m, Docks down -2.370m and contact angle >=10°; 468/576 2D ground strips, 32/30 on-screen original floor details; real blocked hit shield `visible_cyan_pixels=1501` with real block=1/HP=97, P1.5 unchanged, original true 2D running/horizontal horizon screenshot pass.
- **User-facing preview**: `https://ngocnhanvo.github.io/beast-arena-actions/physics-v2/?pixel=1&art=painted` and `?pixel=1&art=concept`; **P** toggles Painted vs Classic, **F6** toggles vector Scarf vs Classic, **F5** switches 2D/oblique 3D comparison. Prototype visible size 64px source cells; native 3D physics is still sole authority.
- **Visual judgment is NOT user acceptance:** Painted variant has noticeably better original expressive facial/hair silhouette compared with flat SVG placeholder at actual 64px; levels retain blocky placeholder geometry; 80 atlas logical cells are **NOT 80 individually polished keyframes** (some poses mirrored/reused and floor anchors prone/KO need hand-authoring). User pixel-art signoff remains OPEN. Do not mark V5 beast, grab/throw, navigational AI, foreground art or production migration done.
- **Prior actual FAIL and fix preserved:** #45745395296 `PRES-13` FAILED (57 original Moss floor markers below 60), fix `84a6bd8921` => 66 Moss/78 Docks physical anchors, then #45745650475 Pages and #45745833887 Chromium PASS. Continue only from this exact checkpoint.

**Next**: solicit/record user art preference between Classic / Scarf / Painted in real game; refine ONE original approved human silhouette and unique animation loops (walk/run/attack/get-up) at 64px; make foreground/props/stages higher visual fidelity (physical Y respected). Then complete grab/throw, obstacle-aware AI, editor, device FPS, P1.5 parity before V5 original beast transformation.

**Trạng thái: PARTIAL — chưa hoàn tất**

## 2026-11-26 — Approved illustration real PNG A/B visual gate PASS

- PUBLIC pipeline `5ba8919f938b54fae5a1eaaab6b98c3048a7204b` built PRIVATE `03a34e696c1d48fe0910294637bcb98bfa8a59db`. [Build/Pages #45751045283](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45751045283) SUCCESS and [Chromium #45751278124](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45751278124) SUCCESS.
- `ci/playwright_physics_v2.py` takes real A/B canvas captures `moss-nes-style-2d-start.png` and `moss-jade-approved-exact-art.png` after pressing F7; asserts flag, actual 80px atlas cell, same HP/map, >=700 visibly different pixels. Real result: **17,155** changed pixels, all previous P1.5/V2/2v2/guard/slopes tests pass. GitHub Actions screenshot artifact [15085976043](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45751278124/artifacts/15085976043); both comparison images downloaded and visually inspected.
- Learned: a visual-art requirement must be validated against **the exact approved source image** as imported asset and actual rendered game screenshot; do not substitute source-level texture loading, pixel count alone, or AI-generated concept page. Existing maps/roster still stylized blocky by scoped user direction; do not widen feature work until 1-fighter approval.
**Trạng thái: PARTIAL — chưa hoàn tất.**


## 2026-11-26 — approved Jade rear movement screenshot gate: timeout corrected

- PRIVATE code source `2c0bc2fc9612538c5a25779aaf802fb2e23be44f` adds presentation-only original-art rear motion repair; front/side 60 cells unchanged and knockout uses the original artist's fallen pose rather than a standing back silhouette. Godot validates via ART-22, physical Y/HP/60Hz combat still independently tested.
- First PUBLIC build+Pages [#45752674592](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45752674592) **PASS**; real Chromium [#45752879529](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45752879529) **FAIL**, not a silently skipped test. Source+published build matches. Artifact `15086207295` contains `moss-jade-approved-rear-motion.png` **successfully captured** and displays visually distinct rear-running original sprite with stage visible. Old P1.5 browser smoke independently PASS.
- Verified failing statement: NEW fixture required speed <0.2 AND `visual_gait=idle` within 6s AFTER releasing W on an actual slippery/uphill 3D map. This condition is NOT part of the new rear animation acceptance and can be delayed by authentic physics. Failure in Playwright `Page.wait_for_function: Timeout 6000ms exceeded`, not Godot import or asset decoding. Do not disable existing physical-stop or slope tests lower in the script.
- Public test fix `fbe363e73c26112625c12ee9919654ba35ff14f5`: keep hard assertion while W held (`human_sprite_frame %4 ==3`, walk/run gait, 80px atlas, screenshot captured), release W + short UI settle, no false strict idle requirement; old physical movement/stop/slope tests remain. Build+Pages retest [#45753203544](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45753203544) **SUCCESS**; spawned Chromium [#45753426222](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45753426222) QUEUED at this note — its result must be checked before Browser PASS claim.
- Takeaway: tests should prove WHAT the new feature promises and must not impose an unrelated instant motor-stop contract on real slope contact. Compare genuine PNG screenshot to approved user illustration separately from headless state checks. Keep `result.json` and exact source SHA/build/run identity in acceptance.

**Trạng thái: PARTIAL — chưa hoàn tất**


## 2026-11-26 — FINAL VERIFIED Jade rear gait release (SUCCESS, art still not approved)

- **Authoritative functional asset implementation:** `jade_approved_motion.gd` `3ef221bd`; `demo.gd` `111e900d`, `visual_smoke.gd` ART-22 `2c0bc2fc`. Original expressive user-approved `jade_approved_80f.png` source is UNMODIFIED; 60 non-rear cells byte-identical, four rear walk/run rows animated, rear prone/KO no longer upright. Provisional rear attack rows still use same artist's side silhouettes. Physics, speed, hitboxes, HP and original stages untouched.
- **EXACT PRIVATE GAME compiled into verified release:** `3ba321b322918288dbe6baa402184319747fcba8` (docs-only changes after functional source); **PUBLIC CI commit** `1442efc120d3de898da11588e0e86571769ce4d5`.
- **FINAL strict Godot, Web, Windows export and GitHub Pages:** [#45753711701](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45753711701) **PASS**; actual log contains `APPROVED JADE ART PASS: source-preserved 80 PNG cells, fixed rear gait/KO, unchanged 3D foot and HP`, `VISUAL SPIKE PASS`, `2D VISUAL ADAPTER PASS`, `COMBO V4 PASS`, `All export checks passed`.
- **FINAL REAL Chromium** [#45753939789](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45753939789) **PASS**, strict EXPECT pipeline `1442efc1`, EXPECT build ID `45753711701`. Browser log `PASS P1.5 ... dx=210.0`; `Physics V2 Web PASS: climb=2.08m, descent=2.41m, actual contact angles >=10deg, dx=8.84m`. Real downloaded [screenshot/report artifact 15086424989](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45753939789/artifacts/15086424989). `physics-v2/result.json.status=PASS`; `user_approved_jade_rear_motion={active:true,direction:3,pose_row:4,gait:"run"}`; approved F7 80px changes 16061 actual canvas pixels with identical HP and map; 4 fighters, 32 visible Moss and 30 Docks ground details. Actual real WebGL image `physics-v2/moss-jade-approved-rear-motion.png` personally inspected.
- **Do not hide earlier FAILS.** First Chrome #45752879529 failed AFTER capturing rear-run image because added test improperly waited for instantaneous idle speed on actual physics slope; fixed public E2E `fbe363e7`. Second Chrome #45753426222 failed old D-run gate (`gait=airborne`, vx=4.2) due to NEW W sprite fixture contaminating real Z/airborne state before the next test; fixed `1442efc1` by invoking existing T reset after W capture. Third Chrome #45753939789 PASS. No physics tests weakened/removed.
- **Critical visual honesty:** In actual Chromium screenshot, Jade's leg silhouettes extend sideways, making W rear-running look unusually horizontal/airborne. The repair eliminates frozen rear gait but is NOT final visually acceptable authored back-running animation. The original user art reference is approved direction, not final animation signoff. Next artist task MUST draw authentic rear 4+ walk and run keyframes from the approved style, full-body punch contact rows 8/10 at consistent size and back-facing take-hit/knockdown/get-up, not crop/translate/fake source silhouettes. Then test real Web PNGs. Do NOT prematurely polish map/beast/AI before user sees finished one fighter.
- **Play:** https://ngocnhanvo.github.io/beast-arena-actions/physics-v2/?pixel=1&art=approved ; hold W for rear movement, F7 toggles original classic vs approved illustration, F5 toggles 2D/3D. Root P1.5 unchanged.

**Trạng thái: PARTIAL — chưa hoàn tất**


### 2026-11-26 — WJK browser false-negative due Web test running off stage (verified)
- **Corrected-source Godot/Pages** [#45757152728](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45757152728) **PASS** compiling PRIVATE `52751133013b5ad1cc59fb4163c73f8cf101180c`. Real logs show `APPROVED JADE WJK PASS`, full-body J/K on all four facings, four unique run phases, preserved physics/combat/slopes, exports Web/Windows and Pages success.
- Auto browser [#45757397328](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45757397328) **FAIL** with `AssertionError: W did not alternate four distance-driven foot phases: {'phases': [], 'distance': 11.90024876594544}`. P1.5 browser PASS; `moss-jade-approved-rear-motion.png` screenshot successfully captured, user-facing hand-painted Jade rendering visible. **Verified cause:** new Python→Chromium 22× `snap(page)` loop held W long enough that the real 3D player crossed almost 12m and fell off the compact stage, so later snapshots all showed `gait=airborne`. This is test-induced extra motion, not evidence of no alternating steps.
- **E2E-only fix PUBLIC `a49a07a549b3eb09215a52a5e65bcefce0800c9b`:** collect every `requestAnimationFrame` debug state inside Chromium during an 850ms W stride, then require ALL 4 phases, correct rear facing and >0.9m native `move_and_slide()` ground distance. No physics speed, hitbox, gravity, stage bounds or source art changed. New public [Godot/Pages #45757669329](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45757669329) **PASS**; automatically triggered Chromium [#45757885478](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45757885478) **QUEUED** when checkpoint written, must be checked before Browser PASS claim.
- First two earlier failures remain documented: corrupt PNG IDAT base64 corrected with matched Git blob hash, and ART-24 fixture tried running before landing. All addressed with strict tests retained.
**Trạng thái: PARTIAL — chưa hoàn tất**


## 2026-11-26 — Sprite pivot drift / genuine physical air separation

- **Source screenshot user `image(7).png` confirmed visible Jade boots off ground** on Pixel 2D Moss. Review of original PNG cell bounds verified root art problem: approved idle bottom opaque y=76 of 80 (3px transparent), W rear run bottom ~70–71 (8–9px transparent), side run bottom ~69–70 (9–10px), J/K rear bottom y=76 (3px). The previous `Sprite3D` and `PixelView` both placed the opaque artwork as if every PNG cell were filled to y=79. Changing W/J/K poses therefore changed visible foot height even with identical physical actor world Y.
- **Engine source fixes** `sprite_foot_anchor.gd` (`80a24b8`), `character.gd` (`0fa8f8b`), `pixel_view.gd` (`1b1952d`): lazy cached per-frame opacity scanning, shared physical shoe-pivot from Sprite3D.offset.y=-padding (Godot Y UP) and PixelView rect +padding (Canvas Y DOWN). Grounded only; jumps continue using actual native CharacterBody3D height. No world/collider, HP, attack timing, slope or AI changes.
- `visual_smoke.gd` ART-25 (`0d493fd`) checks 40 grounded cells four directions incl W J/K guard/idle, both viewport pivot equations, actual Sprite3D offset on 4 physical W gait phases. `demo.gd` (`a55620b`) exports opt-in telemetry `human_sprite_foot_padding_px`, `human_sprite_offset_y`, `human_sprite_grounded`, `human_physical_ground_clearance_m`; public E2E `aed5cda` resets genuine grounded spawn before sampling W 4 distance-driven phases and asserts real native floor contact + screen pivot, takes real W/J/K screenshots.
- **Standard authoring tools:** Aseprite/LibreSprite slice foot pivot+animation tag + PNG/JSON export; native Godot SpriteFrames/AnimatedSprite3D for eventual authored animation migration, no unknown addon installed. Doc `docs/art/SPRITE_ATLAS_PIPELINE_STANDARD.md`; private `tools/sprite_atlas_audit.py` flags transparent shoe padding and exports JSON for artists before any import.
- **Observed prior FAIL** real Chromium [#45757885478](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45757885478): zero grounded W samples after extended test; must distinguish true airborne actor from PNG gap. Do not hide the failure or clamp sprites down while physically airborne.
- **NEW Godot+Web/Windows+Pages #45758868968 PASS** compiling exact private gameplay `a55620bee0a78f6b974c897b4abe7d703d6b5fff` with public `aed5cda897a32ce64ae46efc1c37d7608347aa54`; actual log `APPROVED JADE WJK PASS: 4 foot phases + shared physical shoe pivots for W/J/K...`, `VISUAL SPIKE PASS`, `2D VISUAL ADAPTER PASS`, `COMBO V4 PASS`, exports PASS. Automatic strict Chromium [#45759115851](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45759115851) underway at time of this log; cannot claim Browser PASS yet.
- **NEXT:** inspect real Chromium status, debug sample array (including physical grounded/world height) and actual W/J/K screenshots. If W transitions into genuine airborne without jump, investigate native motor floor contact separately (see unified 3D physics ADR); correct that physical issue instead of hiding it in art. If screenshots only show planted feet, update both checkpoints with exact art/physics verification and seek user approval.
- **Remaining roadmap:** full editable Aseprite source with authored 4-direction clips, map art quality, editor, AI, grabs, V5 beast and P1.5 migration not complete. This update is a scoped repair, not an assertion of a finished game.

**Trạng thái: PARTIAL — chưa hoàn tất**


## 2026-11-26 — Jade WJK real Chromium green-floor PASS / data-driven 3D map UV release check

- **Real old 2D floor bug resolved and visually verified**: Godot+Web+Windows+Pages [#45761478440](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45761478440) SUCCESS; Chromium [#45761680082](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45761680082) SUCCESS. Screenshot artifact [15090520425](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45761680082/artifacts/15090520425) downloaded; real `moss-jade-approved-rear-motion.png`, `moss-jade-approved-W-J.png`, `moss-jade-approved-W-K.png` **all inspected**. W 4 actual animation phases [0,1,2,3], 8.47m real grounded movement, 33 grounded samples, 0px shoe pivot error, J8/K9 actual attacks, both grass source image fractions 0.936, HP unchanged; original P1.5 + physical slopes PASS.
- **Further authored-map architecture change** (must be separately tested): PRIVATE exports `BeastPhysicsMap.floor_texture_walkable_start_y_px` from Godot Inspector, Moss 64px and Docks 80px; PixelView no longer switches by `map_id`; native Godot 3D floor material UVs now share same source region to keep wall art off physical floor. PRIVATE PRES-16 validates metadata-driven 2D sourcing; PRES-17 validates left, slope and raised native 3D ground meshes in both maps. Runtime character collider and combat unchanged. Source doc `docs/art/MAP_TEXTURE_SOURCE_STANDARD.md`.
- **Critical release gate**: this PUBLIC doc commit starts a NEW Godot/Pages pipeline for the latest private source. Record exact PRIVATE source SHA from job log, Godot parser/import, PRES-15/16/17, ART-25, Web+Windows and Pages, then auto-triggered Chromium. Retain strict real PNG WJK + green-floor tests; do not count older Chromium as proving new 3D UV source. If this CI fails, inspect the actual error and fix.
- Do not alter P1.5 production entrypoint or expose private source/keys. User must visually approve final art; many roadmap stages remain unfinished.

**Trạng thái: PARTIAL — chưa hoàn tất.**


## 2026-11-26 — strict WJK Chromium phase sampling: two verified 3/4 omissions, now multi-real-run

- Private/game refactor changes are **already built on Pages**: `2410c6c0974bfafc2d269f4130f3e09c9ed49543` / public pipeline `1f53d3799f943c5ba46dd4e26618bd9155918f43`; Godot+Web+Windows+Pages #45762463118 **SUCCESS** with all 3D/2D walkable texture source tests PRES-15/16/17. Native PNG screenshots after running show actual grass under the Jade shoes; numeric pivot 0px remains independent of texture.
- **Actual Chromium #45762495699 FAIL** `W phase=[0,2,3], grounded=30, travel=5.25m`. **Actual Chromium #45762740141 FAIL** `W phase=[1,2,3], grounded=32, travel=6.37m`. Both have correct native is_on_floor() and Y-ground clearance around 0.001m with real negative W vz (~4.2m/s), no jump/teleport. Each renderer-frame sampling window occasionally misses a fast source gait pose (each 0.35m at 4.2m/s ~83ms) under slow software WebGL. This is a **known observable flaky capture test**, not verified real gait regression; do not hide FAILs.
- PUBLIC `ci/playwright_physics_v2.py` `1fb2b8cab04558c0d2fc99d31c4d3aa4467696d2`: robust strict test now captures union of **all four actually rendered gait phases** over at most three independent physical W runs. After each reset T, require real grounded idle, Canvas keyboard focus, correct -Z velocity, rear-facing run, >0.9m true stride distance, actual physical Y-floor clearance and per-frame toe pivot; combine phase observations, never synthesize a frame/alter game speed/relax four-phase acceptance. J/K physical attack and pixel screenshot checks remain mandatory. Public CI #45763494277 in progress at this note; browser gate must be checked separately.
- Future improvement: if low-FPS engine actually skips visual poses on real player displays, introduce a proper tagged frame scheduler / SpriteFrames with minimum on-screen pose visibility. Do not modify authoritative 60Hz collision/combat to rescue a render-only issue; validate visuals with real screenshots.
- Original WJK source artwork remains unchanged, but full named-clip Aseprite/LibreSprite authoring migration and final aesthetic signoff are still open.

**Trạng thái: PARTIAL — chưa hoàn tất**


### FINAL 2026-11-26 — Sprite ground/UV integration visually verified on TRUE deployed Chromium

- **SOURCE CONTROL**: exact compiled PRIVATE `660093be13f55dae0aa30a8eb5d6a72818e87a56`, PUBLIC test+pipeline `da8094c23464457e50e350283565198ea14ab79d`; later commits only docs and checkpoint. Godot+Windows+Web+Pages [#45764000051](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45764000051) success. Actual Chromium [#45764224828](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45764224828) success with strict expected pipeline+build ID. Screenshot/report artifact [#15091725487](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45764224828/artifacts/15091725487) downloaded and all W/J/K PNGs inspected (grounded chibi Jade against green actual Moss floor, no wall-textured ground).
- **ACTUAL telemetry**: `status=PASS`; four W gait poses [0,1,2,3], native floor movement 6.44m from one capture run (32 grounded samples), 0px rendering offset error; J windup row7, K windup row9, HP unchanged, original approved Jade atlas 80px with 16,887 actually changed pixels, J/K image green fraction 1.0 each, P1.5 and actual 3D slope climbs +2.23m / descent 2.27m PASS.
- **Root cause pair**: (1) different transparent pixels below Jade shoes in approved gait rows (3px idle vs 8–10px W), fixed via frame-specific authoritative `BeastSpriteFootAnchor` consumed by 2D & Sprite3D, ART-25; (2) vertical wall strips from map SVG were incorrectly treated as walkable floor art, fixed with `BeastPhysicsMap.floor_texture_walkable_start_y_px` (Moss64 / Docks80), resource-driven PixelView AND native 3D floor UV, tests PRES-15/16/17. No collider/velocity/combat/HP adjusted.
- **Honest debugging**: Two browser runs #45762495699, #45762740141 missed different individual fast frame phases due software WebGL sampling while both moved on floor; browser #45763700972 ran past map edge due E2E W repetition and then invalidly tested J while falling. PUBLIC browser fixture `da8094c` retains strict all-4 rendered-phase requirement but samples up to three independent physically grounded W runs, stops each at safe z=-7.5 instead of wall-clock hold, and resets/restores real back-facing ground before J/K; final browser PASS. No test threshold or original physics weakened.
- **Follow-up**: Owner aesthetic signoff pending; full editable Aseprite clip/tag/pivot source and Godot SpriteFrames import, stronger authored four-direction foot-contact poses, stage art, editor/AI/combat/beast roadmap remain. Checkpoint at `docs/checkpoints/2026-11-26-zzzzzzzzzz-jade-sprite-foot-pivots.md` in both repos. Scoped WJK ground issue PASS; overall game **PARTIAL**.

**Trạng thái: PARTIAL — chưa hoàn tất**


## 2026-11-26 — owner `autocheck: false` for sprite visual review

For this native-80px Jade artwork revision, user is the visual signoff gate, NOT an automated screenshot/style-acceptance loop. A single normal Public CI build/export/Pages publish is the technical delivery route; pre-existing E2E smoke may execute automatically by `workflow_run`, but its pass must not be described as the owner liking the sprite style. Keep exact compiled game SHA, public pipeline SHA, build and Pages status separate. Do not autonomously adjust artwork repeatedly based on guessed preference. The selected source is the approved 80px art, with original 40px motion pack no longer in runtime. When `autocheck: true`, design and execute explicit end-to-end quality checks to the stated goal, then still record owner art approval as distinct.


## 2026-11-26 — user-facing W and S MUST use same front sprite

User rejected the skating rear-facing animation. Real game W moves up world -Z with physical combat facing unchanged, but chooses front sprite column0, identical to S/down at the same gait phase. The approved native 80px atlas now composites alternating shoe/leg poses from original right/left contact artwork. ART-27 covers four distinct shoe bands and front face preservation; Public Playwright `ci/playwright_physics_v2.py` requires physically grounded -Z stride with visible front-facing sprite (`%4==0`), not stale back-facing 3. The browser screenshot name is now `moss-jade-approved-up-front-motion.png`. Existing strict technical CI can compile/publish; `autocheck:false` explicitly reserves artistic acceptance for owner visual check, no self-directed screenshot style loops or automatic aesthetic PASS. Preserve build vs Pages vs Chromium and owner verdict separately.


## 2026-11-26 — exact Web evidence for W front-facing while physically moving -Z

- Source `96274aff...`, public `daaae873...`; Godot/Pages #45768105863 PASS, real Chromium #45768366561 PASS with expected source+build IDs, P1.5 dx220.5 and PhysV2 climb2.15m/descent2.37m. Browser screenshot artifact #15092424367 created. Older browser #45768153673 checked older pipeline/build; do not conflate.
- Physical W/up stays -Z but visual sprite facing0; S/down shares facing0. ART-27 checks four native source shoe-strip phases and preserves front face. Technical browser success is not owner artistic review.
- Owner explicitly set `autocheck:false`; do not self-loop stylistic screenshot acceptance. Await manual animation review and produce proper 80px authored frames if current native compositing still slides.

**Trạng thái: PARTIAL — chưa hoàn tất.**


## 2026-11-26 — W/S run cycle must move arms OPPOSITE feet

- Owner observed gliding: prior original-resolution atlas had four unique leg bands, but upper arms were rigid. FRONT upper band was copied unchanged, and slow walking selected only two phases. This is source-verified, not a physics or map issue.
- PRIVATE native 80px pixel arm compositor now clears/offsets separately masked left/right glove/forearm patches four ways opposite the contacting leg, protects original head/vest/scarf and keeps feet attached to the real stage. ART-28 independently checks left and right hand regions, four poses and opposite swing; ART-29 checks four slower walk poses. No 40px asset or world/attack changes.
- Under autocheck:false run the one standard CI/Pages publication, inspect exact compiled source SHA and logs, then let USER judge if movement feels natural. Technical frames distinct != owner aesthetic PASS. Previously successful #45768105863 and #45768366561 are from BEFORE this implementation.

**Trạng thái: PARTIAL — chưa hoàn tất.**

## Verified 2026-11-26 browser J-press observation, robust event fixture
- [First actual Chromium #45770517662](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45770517662) **FAIL** (not art failure by itself). PRECISE evidence: test pressed J momentarily and sampled after fixed 55ms, saw `human_visual_gait=idle`, `human_sprite_frame=0`, `human_attack_frame=0`, player actually grounded with real clearance ~0.00084m, no damage, full source/pipeline match `eb2e32ae...` / `cb53bf4...`. P1.5 passed (224px move); Godot build #45770278285 already technically PASS. This snapshot cannot distinguish missed short keydown vs too-late frame capture; do NOT assert one particular cause.
- Browser fixture source `ci/playwright_physics_v2.py` [PUBLIC `5c68ec7c1d16996a526b7d49d18fb3e6b75f53ad`](https://github.com/ngocnhanvo/beast-arena-actions/commit/5c68ec7c1d16996a526b7d49d18fb3e6b75f53ad) corrects **technical event observation** without gameplay code or extra style/quality loops: focus real Godot canvas, hold one authentic Chromium J (then K) key-down until source Godot debug state proves `human_attack_frame>0` and visual row 7/8 (or 9/10), record exact observed attack data in JS at that moment, finally release key; wait actual attack/recovery end before K. This keeps failure strict on unresponsive keys, no manually injected debug/gameplay state or false positive from mere dispatch.
- The new PUBLIC build+Pages [#45770958180](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45770958180) has succeeded with exact compiled PRIVATE source `32b514546e6d2dec8d20381bd0cdcc204d1ce6f0`, PUBLIC `5c68ec7c1d16996a526b7d49d18fb3e6b75f53ad`; headless Godot ART-28/29 arm and 4-phase walk tests PASS. [Second Chromium #45771214382](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45771214382) was IN PROGRESS at first note. Check its final status independently; do not reuse old browser PASS to cover the new E2E.
- Owner autonomy: `autocheck:false`. Existing Chromium E2E checks engine functionality, not taste. Owner inspects real native 80px arm/leg counter-swing manually after publication; no art approval recorded.

**Trạng thái: PARTIAL — chưa hoàn tất** (new browser verdict and owner art approval pending).

## FINAL scoped technical verification 2026-11-26 — real Godot/Pages/Chromium PASS
- EXACT PRIVATE built source `32b514546e6d2dec8d20381bd0cdcc204d1ce6f0`, PUBLIC pipeline and real browser test `5c68ec7c1d16996a526b7d49d18fb3e6b75f53ad`. Later commits are docs-only and do not affect compiled game.
- [Build/Web/Windows/GitHub Pages #45770958180](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45770958180) **SUCCESS**: full Godot import/tests, ART-28 four source-native opposing arm poses independently for left/right and unchanged face, ART-29 four slow-walk phases, anchored shoes, exports and real Pages deploy.
- [EXACT real Chromium #45771214382](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45771214382) **SUCCESS**, expected pipeline `5c68ec7...` and expected build run `45770958180`. Browser P1.5 dx213.5px PASS, V2 physical ramp climb2.15m, descent2.43m, contact angles >=10deg, real dx12.55m PASS. J/K now confirmed via real focused Chromium held keydown + authoritative attack state. [Screenshot artifact #15094660972](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45771214382/artifacts/15094660972) exists.
- Preserve real earlier Chromium #45770517662 **FAIL** after 55ms J press/late snapshot returned idle; no proof of broken combat. PUBLIC `5c68ec7` corrected test real keydown/state acquisition with no game physics/combat/art changes. New exact browser pass supersedes old technical failure for that fixture, NOT the manual artistic check.
- **USER `autocheck: false`**: no autonomous appearance approval. Owner must play https://ngocnhanvo.github.io/beast-arena-actions/physics-v2/?pixel=1&art=approved and decide if the 80px left/right arm swing counter to shoe contacts looks natural W/S and if F5 views remain clean. This remains a native-pixel compositing preview, not authentic full hand-authored four-way Aseprite animation. Overall game roadmap remains open.

**Trạng thái: PARTIAL — chưa hoàn tất** (technical build/E2E PASS; owner graphic signoff + full roadmap not completed).


## 2026-11-26 — Additional authored-animation source readiness gate

- Current Jade PNG atlas has 4x20 tile positions but *no editable .ase/.aseprite timeline and no full genuine independently drawn run cycle*. Do not treat ART-28/29 hash/offset tests as visual acceptance; owner explicitly rejected their result. Root cause detailed in PRIVATE `docs/architecture/ANIMATION_SYSTEM_V2.md` and checkpoint `docs/checkpoints/2026-11-26-zzzzzzzzzzzzzz-animation-v2-root-cause.md`.
- After Private checkout, `build.yml` runs `python3 game/tools/animation_source_audit.py`. Expect explicit `PENDING_ART` with `visual_accepted:false` until native 80px editable clips plus PNG+JSON tag/slice export exist. Malformed inventory should FAIL. Keep PENDING visible in GitHub Actions summary. STRICT tool mode is for source-quality gate before art migration, not routine Godot technical build.
- Godot/Pages #45773624934 SUCCESS on Private `1f165ac9...` / Public `6c717f3...`, but its source audit accurately reports `jade_human: no complete editable animation source + exported clips`. This is a **BLOCKED art production step**, not a failure of engine compilation. No new sprite art should be published as visually solved. `autocheck:false` remains in force.

**Trạng thái: PARTIAL — chưa hoàn tất.**

## 2026-11-26 — Technical Chromium J snapshot boundary, NOT art approval
- Real [Chromium #45773861575](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45773861575) **FAIL**: P1.5 genuinely passed dx213.5, but later Physics V2 script pressed J momentarily, slept fixed 180ms, observed `human_visual_gait='attack'`, sprite index30 (light punch row7), `human_attack_frame=0`. This is a timing-sensitive mismatch between debug/render and 60Hz simulation snapshots; it does **not** by itself demonstrate that the player never attacked, nor that animation visually improved. Preserve this failure history.
- Public `ci/playwright_physics_v2.py` [commit `a7df35a34d39bd3da40c5ce7f5417d8eca9263aa`](https://github.com/ngocnhanvo/beast-arena-actions/commit/a7df35a34d39bd3da40c5ce7f5417d8eca9263aa) changes this ONE technical fixture: focus real canvas, hold one real J keydown, poll Godot's authoritative attack_frame>0 and actual row7/8, capture that state synchronously in the page, release in finally. **No fake gameplay state, retries to force PASS, new graphics, or physics edits**. Normal Public build [#45774607358](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45774607358) was still pending when recorded; new Chromium run not verified, so DO NOT claim new E2E PASS.
- This further motivates V2: deterministic one-place AnimationPose resolved from simulation state and fed consistently to native Sprite3D and PixelView, instead of independent row/clock sampling. The core ART BLOCKER remains zero authored editable full-body clips and owner's explicit visual FAIL; `autocheck:false` manual visual review still applies.

**Trạng thái: PARTIAL — chưa hoàn tất.**


## 2026-11-26 — Arcade V2 real browser and source-art gate (owner-controlled)

- New real Web test `ci/playwright_arcade_v2.py` runs after legacy P1.5+PhysicsV2 tests and checks genuine `?controls=v2&art=approved&pixel=1` inputs: W/S real -Z/+Z with both face visible; A single walks, A+A runs LEFT, D+D runs RIGHT, actual character motor acceleration and CLI clip intent, F attack_id light_punch, G attack_id front_kick, F+G jump_events increases while attack_id stays empty. Requires same public pipeline SHA + build run ID as deployed PCK. This is a **functional** test and NEVER proves sprite motion aesthetically correct.
- Gameplay mapping is opt-in only, old J/K/Space/G guard is intact. New V2 uses F/G chord delay 7 *physics ticks*, horizontal doubletap window 16 ticks and independent kick source combat data. Real 80px exported animation clips remain entirely missing, therefore source audit continues to emit PENDING_ART and player HUD warns the prototype drawing is still legacy, not final.
- Godot V2 smoke validates every clip name, Aseprite tagged Frame/foot-anchor importer (synthetic test-only 80px texture) and deterministic chord/doubletap. Initial public Godot/Pages #45780007709 SUCCESS, PENDING_ART truthful; owner `autocheck:false` means art approval withheld.
- Real browser failures recorded: #45779061468 was stale *expected* build (newer Pages race), not proven game defect; concurrency now cancels superseded browser runs; #45779338957 threw JS ReferenceError `abs is not defined` AFTER normal game E2E PASS, fixed with `Math.abs` in public `9dea165f`. Do not report newer Chromium V2 PASS without reading exact latest log.
- Local sprite authoring: PRIVATE `tools/export_animation_sources.py` uses Aseprite/LibreSprite --list-tags/--list-slices/PNG+JSON and strict audit; never run an unlicensed executable on public CI or synthesize fake full-body art. Art production details PRIVATE `docs/art/JADE_TEN_CLIP_ANIMATION_PRODUCTION_2026-11-26.md`.

**Trạng thái: PARTIAL — chưa hoàn tất.**


## 2026-11-26 — Final SpriteFrames live-instance V2 gate and exact-source release

- PRIVATE current source `56e935d4a2bf62bed705ff7614e55cc114813d6` now runs the tagged 10-clip 80px Aseprite metadata parser in a headless Godot test, and **actually instantiates** a `BeastPhysicsCharacter` with synthetic test-only `AtlasTexture` animation data. Assert Sprite3D grid is exactly 1x1, no stale 4x20 frame, texture is native authored-slot AtlasTexture, foot_anchor y=76 produces source offset -3 and physics-airborne pose requests `jump_front`. No test-generated art is shipped; no visual quality assumed.
- Real user source remains PENDING_ART, requiring 10 independently authored editable whole-body clip timelines, PNG+JSON export, valid pivot, original 80px character details and owner visual acceptance. `autocheck:false` means functional CI/E2E does not approve art.
- Prior Public build #45780007709 SUCCESS for PRIVATE `73e1b806...` and PUBLIC `9dea165f...`, but **predates** the additional Sprite3D live-instance test and final sprite grid ordering. New non-skip CI must compile exact current private SHA, export Web and prove real Chromium against same Pages build before reporting technical PASS.
- Previous Public E2E #45779061468 superseded by newer Pages during run; #45779338957 JS `abs` typo fixed; script `ci/playwright_arcade_v2.py` now tests actual V2 W/S motion, A+A/D+D motor, F punch, G kick and F+G jump, with strict PCK provenance and honest source PENDING_ART. Save exact new results in both checkpoints.

**Trạng thái: PARTIAL — chưa hoàn tất.**

## VERIFIED LATEST LIVE WEB FINAL CONTROLS GATE (2026-11-26)
- Build actually compiled PRIVATE `56e935d4a2bf62bed705ff7614e55cc114813d6a` with PUBLIC pipeline `4fa9bf428e3a67aac42efd8e993d172f20545591`. [Godot/Windows/Web/Pages #45781105819](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45781105819) **SUCCESS** (all preflight/import/test/export/Pages jobs). Godot V2 test includes a REAL instanced Character Sprite3D with synthetic unit-test-only 80px AtlasTexture, grid 1x1 and original foot anchor: `ANIMATION V2 FOUNDATION PASS`; standard P1.5/Physics/Combat tests PASS. Source audit logs `PENDING_ART` because editable full-body animation files do not exist.
- [EXACT real Chromium #45781380420](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45781380420) **SUCCESS**, expected PUBLIC SHA `4fa9bf4...` and Pages build run `45781105819`, P1.5 two scrolling maps dx203px PASS, Physics V2 real climb2.14m/descent2.50m, angle>=10deg and displacement12.16m PASS, new `ARCADE V2 WEB PASS: W/S front, A+A/D+D sprint, F punch, G kick, F+G jump; visual PENDING_ART`. [Screenshot artifact #15098676738](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45781380420/artifacts/15098676738) is available. No unresolved technical build/browser failure in this final exact release.
- Owner playable controls preview: https://ngocnhanvo.github.io/beast-arena-actions/physics-v2/?controls=v2&art=approved&pixel=1&v=45781105819 . Opt-in, normal game controls unchanged.
- PRECISE limitation: ALL TEN **clip names/input/metadata paths** now implemented/tested, BUT authentic distinct editable 80x80 full-body Jade sprite sequences have NOT been authored. Kick G still shows legacy heavy-punch placeholder and current Jade running uses user-rejected old leg/arm compositing. Script deliberately says `animation_source_ready=false`/`PENDING_ART`. CI and Chromium PASS do NOT equal user visual approval (explicit `autocheck:false`).
- Next work is source-art production and strictly validated import of ten *independently drawn* Aseprite/LibreSprite clip timelines (private production brief `docs/art/JADE_TEN_CLIP_ANIMATION_PRODUCTION_2026-11-26.md`), followed by manual owner artistic inspection and preview; no further pixel-fragment "fixes". If no editable clip source, keep status BLOCKED_ART_SOURCE.

**Trạng thái: PARTIAL — chưa hoàn tất.**


## 2026-11-26 — Verified actual Jade atlas orientation; no fake W/S 4-frame gait assertion

- Owner screenshot forced source reinspection: 4x20 original `jade_approved_80f.png` horizontal rows mix RIGHT / LEFT / RIGHT / BACK views for rows1..4; row0 contains FRONT/FRONT/FRONT/BACK. Earlier test incorrectly treated 4 columns as one-direction motion and accepted hand/leg cut-paste on W/S. That is a **real source-alignment defect**, not rendering latency.
- New PRIVATE direction-safe movement lookup and ART-30: W/S physically move ±Z but intentionally render one WHOLE authentic front idle 80px sprite (PENDING_ART until a new walk animation exists). A/D use ORIGINAL col1 left/col2 right, WALK rows1/2 vs RUN rows3/4, two actual poses per gait. All original motion source rows1..4 remain byte-exact; no hand/leg collage on movement. Don't require 4 fabricated W foot frames or claim gait art approved from full-image hashes.
- New PUBLIC `ci/playwright_physics_v2.py`: samples real WebGL W movement, ground anchor and **row0/col0 FRONT** consistency; retains exact SHA, active J/K, ramp/grass floor and legacy side direction smoke. Do not confuse technical Pass with aesthetic finish. Source status remains `PENDING_ART` until independent editable Aseprite clips exist, owner `autocheck:false`.
- Exact build [#45785263338](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45785263338) SUCCESS, compiled PRIVATE `d6ae5c26...` with PUBLIC `1142c019...`. Actual browser [#45785507440](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45785507440) must be read for verdict. Source code and runbook checkpoint `docs/checkpoints/2026-11-26-zzzzzzzzzzzzzzzz-jade-verified-direction-cells.md`.

**Trạng thái: PARTIAL — chưa hoàn tất.**


## 2026-11-26 — Browser chord snapshot can miss an actual 60Hz jump; keep strict persistent physics gate

- Technical source correction (actual mixed-direction Jade PNG): [new Build+Pages #45785263338](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45785263338) PASS, but its [browser #45785507440](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45785507440) FAIL after REAL P1.5 dx217px and Physics V2 climb2.15m/descent2.46m/dx11.91m passed. Failure occurs ONLY in opt-in Arcade V2 F+G test; fixture demanded simultaneously `jump_events > before`, momentary `vy > 0`, no attack and `animation_clip_intent == jump_front`, then timed out. That snapshot alone does not prove physics never jumped; it may have missed airborne interval or input chord. No unverified attribution to the atlas fix.
- PUBLIC Playwright `ci/playwright_arcade_v2.py` [`badde0f3bec9b1c5bcf7fecd35d9a4ca88664e61`](https://github.com/ngocnhanvo/beast-arena-actions/commit/badde0f3bec9b1c5bcf7fecd35d9a4ca88664e61) now requires actual persistent authoritative `jump_events` increment and empty attack id; keeps real Chromium F/G keydown, always keyup in finally, prints complete Godot debug state on failure. No JS injection of gameplay, fake animation or retries to force PASS. This is a technical test fix only; not aesthetic auto review (`autocheck:false`).
- Exact second [Godot/Web/Windows/Pages #45786335073](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45786335073) PASS (PRIVATE checkout `d89ec256a0559bd5d606505470e1d0602d947d50`, PUBLIC pipeline `badde0f3bec9b1c5bcf7fecd35d9a4ca88664e61`; code SHA `d6ae5c26...`). New real browser [#45786635605](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45786635605) IN PROGRESS at writing; inspect outcome before claiming exact E2E PASS.
- ALWAYS retain owner art status `PENDING_ART`: W/S front whole-body idle placeholder, A/D only two genuine side walk poses and two side run poses each. Full 10 independent 80px animation source still missing.

**Trạng thái: PARTIAL — chưa hoàn tất.**


## 2026-11-26 — Reusable four-fighter guard stance source profile contract

- Owner reference: idle/walk/run all keep fists raised. ONE engine profile and ten clips per fighter, no runtime limb displacement and no unique animation scripts for Jade/ally/rival. PRIVATE profile catalog `experiments/physics_v2/art/fighters/animation_profiles.json`; Web export `include_filter` must retain `art/fighters/*.json` or every character silently loses guard intent/profile.
- Public `build.yml` mandatory `tests/guard_animation_profiles_smoke.gd`; profile data 4 fighters/10 named clips, W/S distinct but front-facing, 80px tagged spritesheet min frames, feet, actual native Sprite3D rendering. Browser `ci/playwright_arcade_v2.py` requires `animation_profile_count=4`, Jade ID and `guard` stance, new guard-clip intents, physical W/S A+A/D+D F/G/F+G. This is *technical only*.
- [Public #45790727518](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45790727518) **FAIL** on `GUARD-203`/native 80px despite correct JSON dimensions; numeric Array equality between JSON Variant and GDScript integer literal was broken. Fix PRIVATE `d2f3b4fc...` verifies parsed dimension elements numerically. Fresh exact CI/Pages/Web required. Previous browser [#45786635605](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45786635605) FAIL due PhysicsV2 10s wait predicate; do NOT claim new Chromium success without its real log.
- All four source/status `PENDING_ART_GUARD_FRAMES` until new original hand-drawn high-guard keyframes exist. Under `autocheck:false`, no visual acceptance loops; owner manually compares hand height, alternation, contact and natural stride against provided reference.

**Trạng thái: PARTIAL — chưa hoàn tất.**


## FINAL 2026-11-26 — four-fighter guard source E2E proof

- Corrected profile JSON parser `pixel_size` int/float variant bug (prior #45790727518 FAIL); exact [Godot/Windows/Web/Pages #45791697419](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45791697419) SUCCESS, PRIVATE compiled `5abb1a1f418e30b28ea5492fce8324d9ae66fc19`, PUBLIC `1e0557bc5b2ad57efa6bb596ca8a89d027a540e7`. Mandatory Python static guard catalog/PCK audit and Godot four-fighter 10-clip native 80px import both PASS; all four source statuses remain PENDING_ART.
- [Chromium #45792314363](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45792314363) **SUCCESS on same build**: P1.5 two maps dx210px, true Physics V2 climb2.27m/descent2.33m, four guard profiles loaded from deployed Web PCK, W/S front, A+A/D+D, F/G/F+G physical controls. Screenshot artifact #15103546473. Do not replace this exact provenance with older stale E2E results.
- User `autocheck:false`; full-body raised-guard animation sprites actually still absent, so technical pass != sprite quality; continue at `docs/checkpoints/2026-11-26-zzzzzzzzzzzzzzzzz-guard-stance-reusable.md`.

**Trạng thái: PARTIAL — chưa hoàn tất.**

## 2026-11-26 — LibreSprite art CI separate from player gameplay visual approval

- REAL official LibreSprite 1.3 Linux SHA256-pinned AppImage installed in runner using ci/setup_libresprite.sh; no FUSE; real app verified with --version. .github/workflows/libresprite-art.yml uses secure actions/checkout of PRIVATE game and does not release private art to public artifacts or Pages.
- Real [#45796842259](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45796842259) **SUCCESS**: roundtrip test-only 80px .ase 4 cels + metadata and full 58 test-only cels/10 guard tags with actual PRIVATE source exporter; [#45797269317](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45797269317) **SUCCESS** also verifies secure private checkout. Actual original editable Jade source remains PENDING_ART.
- Historical FAIL #45796083150/#45796479653 due test-only .ase NUL/JSON corruption; fixed and preserved. PRIVATE tools/libresprite_export.py replaces unsupported --list-slices with manually-authored .foot.json per original timeline cel and runs strict native RGBA8 80px tag validation. PRIVATE source tag drift detector added.
- First Jade native 80px six-frame high-guard walk-down DRAFT editable .aseprite, PNG/GIF and foot sidecar exists in current chat as sandbox artifact, NOT committed to private git or published to Pages. Full source requires 58 authentic artist frames and user aesthetic signoff under autocheck:false.
- See docs/LIBRESPRITE_RUNBOOK.md and latest LibreSprite checkpoint. Never equate real exporter technical PASS with Jade art completeness.

**Trạng thái: PARTIAL — chưa hoàn tất.**

## 2026-11-26 — Both W/S Jade short-step clips at canonical /physics-v2/
- New browser test ci/playwright_jade_three_quarter.py exercises real W AND S physically, verifies native six-cell Sprite3D frames for walk_up_guard_front and walk_down_guard_front, and screenshot each direction. Query flags are read-only test diagnostics on SAME document, never an alternative owner URL.
- Actual test #45811584096 SUCCESS on PUBLIC df20da9 / PRIVATE source 316d597, with screenshots artifact #15114441535. Preexisting game physics/Arcade tests PASS. Rendered game is at https://ngocnhanvo.github.io/beast-arena-actions/physics-v2/ only.
- A separately pinned LibreSprite CLI re-export of the NEW two ASE files is NOT yet evidenced. Prior source test belongs to former 1-clip asset; do not transfer its conclusion to new pair. Art aesthetic signoff remains owner-gated.

**Trạng thái: PARTIAL — chưa hoàn tất.**

## 2026-11-26 — Regression: equal native cel != equal visible fighter height

- Real Godot source proof: old idle/run painted silhouette 70px; new W/S painted 64px inside same 80x80 RGBA cell. Fixed PRIVATE `sprite_foot_anchor.gd` with alpha-visible bbox and one non-jittering ratio; actor Sprite3D and PixelView now use same 1.09375x W/S multiplier, preserving ground-shoe alignment and unmodified physics.
- Public `ci/playwright_jade_three_quarter.py` asserts while REAL W and S are moving the read-only telemetry `review_reference_body_height_px`, `review_walk_painted_height_px`, `review_effective_body_height_px` show <=1px mismatch after normalization, plus native 80px Cel and animation frame motion. No debug-only separate public game URL; internal query uses same document.
- Godot/Pages run #45813542941 SUCCESS on PUBLIC 4ca521/PRIVATE 5c2eb9. New exact browser run #45813823212 must be checked for final PASS/FAIL. Never conflate old #45811584096 PASS with newly fixed PCK.
- Owner `autocheck:false`: technical size match isn't aesthetic approval.

**Trạng thái: PARTIAL — chưa hoàn tất.**

## 2026-11-26 — canonical 8-direction Jade guard browser gate

- On real Pages route only `https://ngocnhanvo.github.io/beast-arena-actions/physics-v2/`, test W, S, A, D, W+A, W+D, S+A, S+D using read-only `?review=1&e2e=1` diagnostics on SAME underlying document. No alternate user-facing link.
- Each direction must have actual 60Hz motor velocity on correct X/Z sign and the expected unchanged combat action tag. A/D and diagonals are *semantic* `walk_left/walk_right` even when the ART source is reused from `walk_up/walk_down` by Z input. Mirror bit true only for leftward whole-body original sprite. Confirm six-cell frame advances and alpha-painted visible body scales to 70px; capture 8 screenshot files including visible map floor.
- This is reuse of TWO original candidate 6x80px art sources, not eight new original sprite strips, and it never reports full 10-tag art VISUAL_ACCEPTED under `autocheck:false`.
- Actual compiled source `0d2d2bdf`; PUBLIC `dbb3d32b`; [Build/Pages #45815352430](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45815352430) SUCCESS; [Chromium #45815615697](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45815615697) final outcome must be read before reporting web PASS. Earlier #45813823212 checked only W/S.

**Trạng thái: PARTIAL — chưa hoàn tất.**

## 2026-11-26 — 8-way Playwright attempt-2 failure diagnostic and isolated retry

- Initial exact Chromium run [#45815615697](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45815615697): attempt 1 FAIL in old Physics V2 test when first J input had no observed attack; attempt 2 PASS for main game, Physics V2, Arcade V2. **New 8-way Jade test still FAILED before S+A**, after successfully capturing W/S/A/D/W+A/W+D screenshots.
- Retrieved real attempt-2 artifact #15116556189 (`jade-34/result.json`): at terminal timeout the player was `x=-40.10, z=28.92, y=-2111.74, grounded=false, human_visual_gait=airborne`. E2E had held the S+A input while waiting 15 seconds for a condition that did not become true, leaving the playable stage; this is NOT evidence that the first 6 directions or 3D native clip rendering failed. Exact cause of missing S+A predicate is not proven. Repeated A/D taps may cause true double-tap sprint (16 physics ticks) and is a *hypothesis*, not a verified root cause.
- Public `ci/playwright_jade_three_quarter.py` committed fix `5d1462b086ee1f8b2867d18cf8c87ffce05fa3c9`: give >16 ticks (340ms) between keys, teleport via existing `R` to actual safe ground before every one of 8 cases, assert player grounded/near stage/velocity stopped/no sprint, lower direction predicate timeout to 5s, print failing label and full read-only Godot telemetry on failure. No game source/physics/visual changes; no test bypass.
- New real pipeline [#45817043378](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45817043378) is pending at checkpoint update, must verify matching PRIVATE `0d2d2bdfbccd3a331062aaeb7ee402774b3ecba0`, new PUBLIC `5d1462b086ee1f8b2867d18cf8c87ffce05fa3c9`, native PASS, Pages PASS, then fresh Chromium run and 8 actual inputs. Owner link stays unchanged.

**Trạng thái: PARTIAL — chưa hoàn tất.**

## Final verified evidence — 2026-11-26

- [Godot/Windows/Web/Pages #45817043378](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45817043378) **SUCCESS**; compiled PRIVATE SHA `d56c61d9539303cf50c81972e5c134883f896140`, pipeline PUBLIC SHA `5d1462b086ee1f8b2867d18cf8c87ffce05fa3c9`. Native 8-compass-direction art test PASS.
- [Real Chromium #45817369199](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45817369199) **SUCCESS**, ALL four tests PASS (P1.5 dx220.5; Physics V2 up2.23m/down2.33m; Arcade V2 combat and run; Jade W/S/A/D/W+A/W+D/S+A/S+D). Exact build run ID and source SHA verified in live PCK.
- [Screenshot artifact #15115119696](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45817369199/artifacts/15115119696) has nine Jade screenshots (idle + eight directions), `jade-34/result.json` with `PASS_TECHNICAL_OWNER_ART_PENDING`, 8 unique physical X/Z velocity directions (cardinals ±4.2m/s, diagonals ±2.97m/s), correct `walk_left_guard`, `walk_right_guard`, `walk_up_guard_front`, `walk_down_guard_front` semantic intents; two W/S original sources selected and full-cel mirror flags correct; all normalized painted fighter heights = 70px.
- Prior browser #45815615697 FAILED (attempt1 old J keyboard flake, attempt2 eight-way test held S+A until Jade wandered off the map). This is documented, not erased. Public test-only fix 5d1462 adds real stage-R reset and >16 tick doubletap separation between each of 8 directional probes, without weakening game/physics assertions. New complete exact build/E2E succeeded.
- ONLY owner game link: https://ngocnhanvo.github.io/beast-arena-actions/physics-v2/ . Eight walking inputs now technically implemented and deployed. Original 8 unique directional art sets and full ten-tag fighter archive remain PENDING_ART, owner visual signoff must be manual under `autocheck:false`.

**Trạng thái: PARTIAL — chưa hoàn tất.**

## 2026-11-26 — cadence parity across W/S, A/D and diagonal

- Distinguish 4.2m/s physical world motion from artistic frame rate and 2D projection X32px/m/Z6.5px/m. Same previous 0.30m/pose gave 14 poses/s for all directions, but side looked hurried. Owner W/S clip is baseline.
- Private shared frame pacing: W/S=0.30m/pose (unchanged), A/D=0.38, diagonals=0.35; no motor/slope/attack/run changes, no sprite compositing. Native exact test #45819228268 PASS source 5c229eae1f52 / PUBLIC 7b6e31a94ed7; browser #45819571675 must verify all 8 actual inputs and report screen shots.
- One canonical user URL /physics-v2/; auto visual acceptance prohibited under autocheck:false. More authentic original directional art later.

**Trạng thái: PARTIAL — chưa hoàn tất.**

### Exact browser proof (2026-11-26) — not just CI configuration

## Terminal 8-direction cadence verification — exact released artifact

- [Godot/Windows/Web/Pages #45819228268](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45819228268) SUCCESS; compiled PRIVATE SHA `5c229eae1f526834d8e38a6cc9565e835b66e60b`, PUBLIC pipeline SHA `7b6e31a94ed75d9ffcbdc7a8fb03688167e1c6c9`. Native logs printed exact eight-direction `JADE-WALK-PACE` values and successful Web/Windows export/Pages deploy.
- [Real Chromium #45819571675](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45819571675) SUCCESS: game P1.5 dx217px, Physics V2 climb2.19m/down2.48m, Arcade V2 attack/run, and `ONE CANONICAL /physics-v2/ JADE 8-DIRECTION PACE PASS`.
- Screenshot artifact [#15117192266](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45819571675/artifacts/15117192266) `jade-34/result.json` independently inspected: `PASS_TECHNICAL_OWNER_ART_PENDING`, exact source/pipeline/build IDs, W/S stride0.30m/pose ≈14/s, A/D stride0.38m/pose ≈11.05/s, all diagonals0.35m/pose ≈12/s, true world velocity magnitude4.2m/s for EVERY direction (diagonals X/Z ±2.969848m/s), all eight height70px, full-body source frame/mirror correct. Nine screenshots show idle + eight directions on map.
- One owner URL ONLY https://ngocnhanvo.github.io/beast-arena-actions/physics-v2/ . Scoped technical work is **PASS**. Do not claim overall game finished or art VISUAL_ACCEPTED; owner `autocheck:false` still reviews visual feel, complete ten-tag authored library still PENDING_ART. New evidence supersedes earlier "Chromium pending" within same checkpoint.

**Trạng thái: PARTIAL — chưa hoàn tất.**

## 2026-11-26 — Differentiate command PASS from genuine strike sprite movement
- Original Jade FRONT punch cells rows 7..10 are painted via copies of idle, and kick is heavy-punch alias. Playwright F/G success is gameplay proof only. Whole-body breathing and real sprint guards now previewed but they are not independent artist-authored keyframes. Explicit debug ART_PENDING statuses prevent false marketing.
- New public browser test checks two distinct timed idle scales, real W/S walking and A/D diagonals, plus real doubletap D run from 6×80px original guard source and screenshot, on same /physics-v2/ URL.
- [Godot/Pages #45823598975](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45823598975) PASS; browser [#45823930933](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45823930933) pending at initial checkpoint. Source authenticity remains PENDING_ART for punch/kick and dedicated run/idle. Never cut-and-paste gloves/legs.

**Trạng thái: PARTIAL — chưa hoàn tất.**

### Live browser proof and missing authored strike pose caveat

## Exact terminal verification (2026-11-26)

- Build [#45823598975](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45823598975) SUCCESS (PRIVATE source `07d5dfb453815ecc221b0f62712c4ea540483e4c`, PUBLIC pipeline `8568d1516dfd1ce64f0a8557e42e3bfb136092aa`): native idle/run pilot smoke, Godot/Windows/Web exports and Pages deploy PASS.
- Browser [#45823930933](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45823930933) SUCCESS, all four gates PASS: game P1.5, Physics V2 up2.21m/down2.33m, Arcade V2 inputs and same-URL 8-way guard/idle/run.
- Real extracted screenshot artifact [#15118938172](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45823930933/artifacts/15118938172), `jade-34/result.json`: `PASS_TECHNICAL_OWNER_ART_PENDING`, exact SHA/build ID, all 8 walks, real idle inhale 1.030577/exhale 1.001149 whole-body scale at same shoe contact, screenshots of both; real doubletap D sprint 6 native 80px frame source sampled frame3, 0.56m/cel, vx6.479m/s, screenshot `canonical-guard-run-right.png` shows map/actor/floor.
- Crucial honesty: BREATH is whole-body visual-only micro-scale, not a native 4+ idle art clip; RUN is the previously accepted short-guard walk 6 source cels reused, not independent 8+ run poses. Existing `punch_front` is static FRONT idle cells; `kick_front` is a heavy-punch alias; these **remain PENDING_ART**, notwithstanding real F/G combat input PASS. Only one game link for owner https://ngocnhanvo.github.io/beast-arena-actions/physics-v2/ and `autocheck:false` visual signoff.
- Need next: author original editable fully posed Jade idle ≥4, run_left/run_right ≥8 each, punch ≥4 and kick ≥5; per-frame guard/scarf/foot pivots; enable the existing generic profile importer; run strict LibreSprite source audit and actual Web E2E before owner acceptance. Never crop/shift limbs to synthesize them.

**Trạng thái: PARTIAL — chưa hoàn tất.**

## 2026-11-26 — Six native original running body cells instead of W/S short-shuffle

- The owner supplied 6-frame running reference and explicitly requested integration into source/game, NOT outputting image. Direct inspection of the actual original Jade RGBA 4×20 atlas found 6 existing full-body running cells per side at native 80px, rows 1,3,4,5,19,2, col LEFT1/RIGHT2. No composing hands/legs or falsifying source authorship.
- Actor `run_review` sourced from per-fighter manifest has six unique native originals each direction, size normalization 70px, per-frame shoe pivot and 0.50m/frame at real 6.51m/s. Walk W/S/A/D/diagonal unchanged. Native CI #45827898517 PASS source hashes and exports. Initial build #45827624972 failed only a TEST API mismatch, correctly repaired.
- Playwright now requires BOTH A+A / D+D native run frames, actually moving at sprint speed, source orientation and screenshots on SAME `/physics-v2/` URL; final #45828107215/#45828220564 pending terminal proof. Final strict eight-frame run library separately PENDING_ART; owner autocheck:false decides visuals.

**Trạng thái: PARTIAL — chưa hoàn tất.**

### Real six-pose Jade sprint screenshots/HUD source parity

## Live run evidence and final HUD-only refinement
- Actual [Chromium #45828568096](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45828568096) **SUCCESS** on PRIVATE 97591b1c/PUBLIC 0374aa6b, [artifact #15121851401](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45828568096/artifacts/15121851401) directly inspected: both genuine A+A/D+D run rows/columns and selected real Sprite3D.frames; RIGHT source cell 22 with velocity 6.479m/s, LEFT cell 21 with velocity -6.510m/s, six distinct originals each, frame3, stride0.50m, eight previous walks and idle inhale unchanged. Screenshots of both running in actual game, floor/map visibly drawn.
- The in-game upper HUD was then found to show stale `W/S SMALL-STEP GUARD REVIEW` even during real 6-cell sprint. PRIVATE `demo.gd` now displays correct state-aware `RUN: 6 ORIGINAL WHOLE-BODY POSES / OWNER REVIEW`; no motor/source graphics changed. Final playable PRIVATE SHA `a58d8dd83f693018063069354c7c2b7d63112323`, PUBLIC browser test SHA `0294f435d0c2d32aa4a7e62e4e984f6f36ae9bfd` also asserts the actual rendered atlas frame equals six-pose source frame in both directions.
- [Latest Godot/Web/Windows/Pages #45829650691](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45829650691) **SUCCESS**, compiled exact a58d8dd and deployed the corrected HUD. [Latest Chromium #45830012021](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45830012021) **still IN PROGRESS** when checkpoint written. Read final browser verdict and screenshot artifact before claiming latest E2E PASS. Previous #45828568096 still proves actual run-content behavior, which was unchanged by HUD.

**Trạng thái: PARTIAL — chưa hoàn tất.**

## 2026-11-26 — Owner six-pose NEW Jade running: E2E + LibreSprite

- Check PRIVATE source `jade_run_owner_six_12.png` 480×160 transparent native 80×80: right frame indices [0,1,2,3,4,5], left indices [6,7,8,9,10,11] are whole-body mirrored, NOT concatenated legacy 4×20 rows; source provenance and editable `.aseprite` both available.
- REAL pinned LibreSprite #45837312555 attempt2 PASS all four candidate sources (walk115ms, new run85ms) with exact export/source PNG equality. First attempt FAIL from bad test-only fixed 100ms assumption. Keep per-clip declared frame duration, source foot sidecars remain owner draft.
- Native Godot/Pages #45837312371 PASS private SHA6c89df6, PUBLIC fa5714e. New browser must check real movement 6.51m/s both A+A/D+D, exact 6×2 Sprite3D atlas indices, six cycling phases in a bounded 850ms sample, stable painted 70px, 8 walks, idle, Physics V2 and Arcade, and screenshot artifact. Do not block indefinitely waiting for a specific frame while player can hit a real wall; art is displacement-based and stops legitimately when physical movement stops.
- Initial browser #45837687033 failed after Physics/Arcade PASS because old per-index 2s wait let left-going player reach obstacle and stop. Public `ci/playwright_jade_three_quarter.py` now samples within 850ms, still demands all six phases; exact next build #45839072298 pending at first checkpoint. No new public URL and no automatic owner aesthetics approval.

**Trạng thái: PARTIAL — chưa hoàn tất.**

## 2026-11-26 — Fix E2E real-W travel overshooting Moss floor, not physics

- #45839451719 FAIL in prior unrelated `ci/playwright_physics_v2.py` after holding W too long waiting for both grounded and z<-7.5; actual sampling artifact #15127775589 proved actor fell with z=-56.5958/y=-1018 after passing floor boundary z=-13. This is Playwright input-lifetime risk, not a source run art/motor regression.
- Public code de0746f changes to z<-3.2 safe within floor, 6s timeout, 35ms polling and unconditional immediate Playwright W release in finally. Following assertions still require >0.9m physically traveled on grounded floor, correct side/front art and shoe pivot, J/K visuals.
- Build #45844347100 SUCCESS, PRIVATE compiled 0dd6, Pages OK. Browser #45844648520 must be read before PASS, and strict real A+A/D+D six live phases remain compulsory. No disabling game tests, no alternate URLs.

**Trạng thái: PARTIAL — chưa hoàn tất.**

## 2026-11-26 15:09 — Slow-WebGL six-run-pose regression and renderer fix
- Previous Chromium #45844648520 on Pages #45844347100: P1.5 PASS, Physics V2 PASS (climb2.21m/down2.54m), Arcade V2 PASS; Jade D+D strict six-phase check FAIL `rAF=[0,2,3,4,5]` (missing pose1). In-game source genuinely 6×2 native80, velocity6.479m/s, body70px, on floor. Physical-distance-to-frame direct `floor(metres/0.50)` can leap painted body poses under low WebGL FPS; rAF-only collection can also miss a transient frame.
- Fixed **game** in PRIVATE `animation_intent.gd`+`character.gd`: maintain a displayed sequence phase separately from 60Hz distance, advance no more than one next full-body pose per render tick, reset on direction/gait switch; no motor, map, collision, walk or source sprite changes. `review_run_presented_phase_mask` records actual Sprite3D frame selections. Native simulated distance steps `0,2,5,7,11,14` require displayed phases `0,1,2,3,4,5`; PUBLIC `ci/playwright_jade_three_quarter.py` now asserts 0x3F actually selected both A+A and D+D and still demands rAF observations of all six. No weakened checks.
- PRIVATE commits 98f495/34a170/56f2d0/092586, PUBLIC test `77c1aa8b1d9c1230e0c14d3986912b17207abf64`; Godot/Web/Windows/Pages #45846134771 triggered. **Check terminal build and subsequent Chromium results** before claiming E2E PASS. Original source PNG and editable Aseprite unchanged; pinned LibreSprite #45837312555 attempt2 PASS. One user URL https://ngocnhanvo.github.io/beast-arena-actions/physics-v2/; autocheck:false owner visuals and full ten-tag art still pending.

**Trạng thái: PARTIAL — chưa hoàn tất.**

## 2026-11-26 — Real rAF sprint loop vs internal Sprite3D phase mask
- Prior #45846453321 Jade E2E: selected pose mask 0x3F but browser rAF observed only [1,2,3,5] left. Treat rAF and actual selected phase as distinct evidence. Earlier [0,2,3,4,5] right. Pages build PASS alone is insufficient.
- PRIVATE presentation now requires each source pose's 85ms duration plus >=2 rendered passes, preserving authoring/projection/physics and 5→0 wrap. PUBLIC Jade browser gate samples up to 1850ms, still demanding all six phases on A+A AND D+D, no test skip. Initial full build #45848128995; next retrieve exact Chromium and screenshots.
- `autocheck:false` means art visual approval belongs to owner at the single canonical /physics-v2/ link; source still 6 pilot frames and missing full independent 8+ source, punch/kick clips.

## 2026-11-26 22:27 ICT — CONFIRMED: six-body render hold and WebGL phase coverage
- VERIFIED: PRIVATE bfb07f867dcaaaae6c6ec38a4dd8250161bd5766 / PUBLIC 6f2c7c837a3ce68c082997058937fedad0b90b8d, build/Pages #45848128995 SUCCESS. Native `JADE SIX RUN FRAME HOLD PASS`, 5→0 wrap, full six source frames both sides, physics unchanged.
- VERIFIED: exact Chromium #45848462724 SUCCESS: all six source phases A+A/D+D on canonical /physics-v2/; existing walking/Arcade/slope tests PASS. Report screenshots artifact ID 15133260807.
- SOURCE-AUDIT FINDING: `jade_run_owner_six_right.foot.json` and `left.foot.json` currently contain constant `[40,75]` draft foot pivots per cel and `pivot_review_required:true`. Potential planted-foot continuity issue is HYPOTHESIS, not proven reason for owner's last-leg perceptual defect.
- NEXT ART: owner visual review `autocheck:false`; if still limping, author additional complete 80x80 body contact poses and accurate per-frame source pivots in editable ASE, no runtime limb patch. Full ten-clip original art still PENDING_ART.

## 2026-11-26 — Jade 8-phase A+A/D+D exact WebGL gate
- User requested real game run 4+4 opposite-leg eight-phase source. Active PRIVATE run atlas 640x160, 8x2 80px cels, original editable ASE sidecars, y74 baseline. Public ci/playwright_jade_three_quarter.py now requires real eight rAF poses and Sprite3D mask 0xFF, sources 0..7 RIGHT, 8..15 LEFT on same /physics-v2/ Pages. Must check latest build #45856559025/#45856647084 and browser; screenshot evidence and owner autcheck:false art signoff separate. Do not call eight distinct hashes proof of anatomical leg switch.

## 2026-11-26 — WebGL _process pose selection is not post-draw proof
- OBSERVED: Pages/Libresprite #45856928823/#45856928793 SUCCESS, but browser #45857553417 FAIL Jade D+D actual rAF=[2,4,6] while Sprite3D SELECTED mask127, vx6.48m/s and 8x2 source loaded; preceding Physics/Arcade PASS. Renderer may draw fewer browser-visible poses than update-frame bookkeeping predicts.
- FIX: source b074b377 and 37766233 connect RenderingServer.frame_post_draw to recording actual GPU frame events, hold each full-body source phase >=2 drawn frames/85ms; publish drawn mask + chronological phase history. PUBLIC 6b43d5d demands drawn 0xFF, sequence 0..7 and 7->0 seam both A+A/D+D. Browser rAF samples remain diagnostics only, not art signoff.
- PENDING: build #45858816783 and exact E2E; owner autocheck:false must judge perceived anatomy. No motor/foot pivot/collision changes.

## 2026-11-26 — TECHNICAL PASS: WebGL post-draw run cycle, strict rAF sampling limitation
- OBSERVED: prior E2E #45857553417 D+D rAF sampled [2,4,6] though internal pose selection mask 127; browser rAF polling can under-sample actual GPU sprite draws. Do not infer visible frame coverage from _process indices.
- FIX: PRIVATE RenderingServer.frame_post_draw per-sprite phase history, requiring source duration 85ms and >=2 real drawn passes before phase advancement, then actual 7->0 seam; PUBLIC E2E asserts rendered history [0..7], seam [7,0] and mask255 for both A+A/D+D.
- VERIFIED: PRIVATE 377662336768992b4d33bfc6244ea00e5cc612fc, PUBLIC 6b43d5d48c7b4da44556bd6a2aa85045ac0e8326; build/Pages #45858816783 SUCCESS, Chromium #45859142995 attempt2 SUCCESS. LibreSprite source #45856928793 PASS 8+8 native ASE/PNG parity. Screenshots artifact 15137297866.
- CAUTION: Chromium same build attempt1 failed J input capture in Physics V2; attempt2 passed with unchanged gameplay source, intermittent fixture remains monitoring candidate. User autcheck:false never auto labels visual art accepted. If run still looks wrong, remake editable whole-body contact/passing cels rather than masking it by frame index tests.

## 2026-11-26 — preserve accepted legs; solve uneven running arms at original source
- Owner observed even 8-frame legs but inconsistent arm pump. Root cause source art middle arm poses did not progress along a complete counter-swing, NOT input/cadence/Godot phase selection (prior #45859142995 8 GPU-drawn frames PASS).
- Fixed in source-only complete 80px Jade cels: frames 2,3,4,5 edited for a bent guard near-arm swing. Re-exported editable tagged 8-frame Aseprite & PNG for both directions; LEFT mirrors whole cels, not runtime limb crops. Baseline pre-retouch source archived. All 8 accepted right/left leg shapes (rows55..79) exactly unchanged, foot y74 and source 85ms held.
- Added native smoke exact pixel comparisons for all eight shoe/leg source regions and changed upper-body frames, plus source/provenance metadata.
- TEST in progress: Public Godot/Pages #45862343065, LibreSprite #45862342943, then exact Chromium run. `autocheck:false` means owner alone visually accepts hands; independent punch/kick still PENDING_ART.

## 2026-11-26 — terminal QA of Jade 8-pose source arm retouch (owner review pending)
- Root cause: owner accepted two 4-phase leg halves but saw an uneven hand swing, a **source pose staging** issue not renderer chronology. Repaint right 80px whole-body arm geometry in frames2–5 and whole-body mirror to left; enforce accepted source leg/shoe y55–79 byte-for-byte. No engine state machine, physics/collider, cadence85ms, or foot y74 changes.
- Real PRIVATE checkout source `efe38067a`; PUBLIC build #45862343065 SUCCESS and Pages actually deployed. Real LibreSprite #45862342943 SUCCESS right/left tagged eight-frame PNG pixel parity; Godot native `JADE RUN ARM CADENCE SOURCE PASS`.
- Real Chromium #45862698015 SUCCESS: P1.5/Physics V2/Arcade, real Jade eight-run right/left all post-draw phases + 7→0. Screenshots artifact 15137984673. Root art question still **PENDING_OWNER_REVIEW** under `autocheck:false`.
- LESSON: track what owner HAS accepted (legs) as immutable source-pixel contract before touching animation art. Distinct frames/green E2E do not establish aesthetic quality of arms. Next work should edit editable source pose, never patch limb Rect2i at runtime.

## 2026-11-27 — Wrong "hand balance" fix drew over existing full-body arms
- Verified source original clean 8-right+8-left eight-pose PNG vs overpaint: frames2..5 had additive black/dark glove polygons over unchanged previous fist, producing a large black rectangular/doubled limb; byte diffs 578/681/652/553 in 80x80 right cels; all leg pixels stayed identical. Sprite root issue is ART OVERPAINT, not missing input or 60Hz motor glitch.
- Real Playwright diagnostic #45864460748 (actual canvas/video) and #45865195144 (uninterrupted rAF/video) demonstrate renderer-selected all indices != necessarily rAF-observed all indices under SwiftShader; rAF may stall up to 1.139s. Screenshot capture itself causes severe pauses and MUST NOT serve as cadence benchmark. Stable source identity and actual owner GPU still need visual acceptance.
- Repaired PRIVATE cd4b919d: rollback five binary source assets to original editable tagged source, no new limb compositing; updated metadata/status and strict native full 16-cel pixel identity guard. This removes overlay regression; accepted leg poses and run/physics unchanged; last-clean arm rhythm is not claimed final.
- Verification new build/Pages/real LibreSprite/exact Chromium pending. `autocheck:false` owner assesses aesthetic quality; do not confuse E2E PASS with natural counter-swing.

## 2026-11-27 — VERIFIED: no double-glove source overlay; video-only Playwright vs GPU history
- Owner complaint after source arm repair was real: additive rectangle/ellipse over original 80px whole-body arms at phases2–5 created a black oversized fist with old fist still present. Contrasting clean original vs corrupted atlas showed byte changes 578/681/652/553; DO NOT use additive drawing on top of existing limb in pixel-art source. PRIVATE source fix cd4b919d restores original PNG/ASE for 8 right and mirrored 8 left, tests whole 16x80px exact parity against original baseline (not merely alpha hashes or legs).
- Real CI proof: compiled PRIVATE e4a315627; PUBLIC pipeline 0435bbbc; Godot+Pages #45865611937 SUCCESS, real LibreSprite #45865611946 SUCCESS, exact Chromium #45865959570 attempt2 SUCCESS, all Jade/8 walks/physics. Initial E2E attempt1 J-input intermittent FAIL (same phenomenon as #45859142995) must be analyzed separately.
- Real Playwright video-only rAF #45865195144 rerun PASS diagnostic collection from corrected Pages build, but SwiftShader callback max gap up to 1045ms, selected GPU phases all8 while rAF samples sparse; this does NOT mean human browser on GPU drops same frames. Synchronous screenshot collection freezes browser and must not be used as definitive motion smoothness proof.
- Future: owner manually judges arm aesthetics `autocheck:false`. Use full native cel art reauthoring in LibreSprite rather than runtime limb slices or thick glove strokes. Preserve source-good leg pixels/physics and same one Pages URL.

## 2026-11-27 — Native full-body counterguard arms, preserve approved legs
- User rejects continuing original arm style and asks in-game original redesign, not detached art. Created AI-assisted complete native 8×2 transparent whole-body source with four distinct upper guard/fist poses symmetrically paired [0,7], [1,6], [2,5], [3,4] to avoid abrupt unmatched last-first arm reversal. Every original approved full-body lower 25px per frame and head/hair top 37px preserved pixel-exact, same 70px visual scale and 85ms/0.50m pose cadence. Source code for motor, camera, collider unaffected.
- Original arm overpaint incident taught that retaining old gloves while layering new black polygons creates giant ghost hands. New source reconstructs upper body as native complete cels, exports matching PNG/ASE right and whole-body mirrored left, and adds a smoke gate on both approved regions and symmetric arm pairs, not just eight unique pose hashes. Source art remains AI-assisted and not owner accepted.
- TECHNICAL: Public build #45869792252, real LibreSprite #45869792258 triggered by public documentation commit cd545a3; wait for exact Godot/Pages/Chromium log before claiming PASS. User manual review `autocheck:false` separate from CI. Full fighter idle/attack art still pending.

## 2026-11-27 — verified native 4+4 Jade hand counterguard technical PASS
- Actual game commit a1d7088 built in public pipeline cd545a3. Godot/Pages #45869792252 SUCCESS; LibreSprite #45869792258 SUCCESS (editable 8+8 PNG/ASE parity); exact Chromium #45870099632 attempt2 SUCCESS A+A/D+D 8 full-body GPU phases, 7→0 wrap, walks, Physics V2, Arcade. Browser artifact 15141429141 screenshot real game shows restored, compact fist shape; do not equate that with owner art approval.
- Four original AI-assisted upper-body guard shapes intentionally paired through 8 leg phases [0,7],[1,6],[2,5],[3,4], not a claim of eight different arms. Source thumb/arm editing is applied to COMPLETE native80 source cels, not live cropped-limb attachments, and original legs y55..79 and head/hair y0..36 are pixel-exact to accepted baseline.
- Technical acceptance gates prove atlas/content/integration; browser rAF sampled sparse [0,1,2,4,6] under SwiftShader while actual RenderingServer post-draw history sequential 0..7. Owner `autocheck:false` must judge temporal animation quality on actual game; never auto-label VISUAL_ACCEPTED based on phase mask. Physics J fixture attempt1 flaky but retry attempt2 passed unchanged source. Keep issues separate.

## 2026-11-27 — PRIVATE Codex Issue/PR art handoff and PUBLIC CI boundary
- Private Jade expert Issue #1 https://github.com/ngocnhanvo/beast-arena/issues/1 has accepted head/legs, editable native Aseprite, 8+8 frame, video evidence, draft PR and owner signoff contract. Keep raw art, issue content and user MP4 PRIVATE; no PUBLIC mirror.
- This documentation commit does not trigger tests. After approved artwork integration, verify PRIVATE and PUBLIC source SHAs, real pinned LibreSprite export, Godot/Web, Pages and exact Chromium A+A/D+D. Pre-existing flaky Physics V2 J-key E2E #45885316036 is a separate test issue, not evidence of bad new Jade sprites.

## 2026-11-27 — no-copy Codex and ChatGPT API bridge in PRIVATE repo
- PRIVATE `.github/workflows/jade-agent-bridge.yml` runs two Codex edit turns with one independent GPT API review, posts Issue #1 feedback and opens PRIVATE draft PR only. Uses PRIVATE secret `BEAST_AGENT_OPENAI_API_KEY` and only an owner-authorized trigger; not installed in this PUBLIC repo and not equivalent to a finished sprite change.
- GitHub GITHUB_TOKEN bot comments do not trigger arbitrary new Issue workflows: the bridge sequences roles inside one run with bound 2+1, thus no comment polling or circular model loops. No public source leakage or auto-merge/deploy. Public native Godot/LibreSprite and actual Chromium must run only after authorized source integration; old E2E cannot validate new art.

## 2026-11-27 — Jade sprite specialist ACK, no new art CI
- PRIVATE Issue #1 specialist created branch but no source changes or PR at review. Reviewer posted https://github.com/ngocnhanvo/beast-arena/issues/1#issuecomment-7208739403 with 8-frame editable native asset, animated loop and owner acceptance requirements.
- Existing art build/Pages #45930802938 SUCCESS; Chromium #45930986653 FAIL in Arcade V2 `Page.wait_for_function: Timeout 4000ms exceeded` (after P1.5/Physics V2 PASS), independent from sprite handoff. Do not confuse pipeline success of old art with quality/availability of future new cels. No new deploy by this documentation commit.

## 2026-11-27 — Private Jade PR #2: no new art build, reviewer requested fixes
- [Private DRAFT PR #2](https://github.com/ngocnhanvo/beast-arena/pull/2) has native 8+8 source and review GIFs but remains unmerged pending [source-art reviewer changes](https://github.com/ngocnhanvo/beast-arena/pull/2#issuecomment-7208990299). Do not import private PNG/ASE/GIF into this PUBLIC repo for review.
- Current PUBLIC Pages #45930802938 built old art and Chromium #45930986653 FAIL Arcade timeout. When source is authorized, run pinned LibreSprite and Godot/Pages for exact new PRIVATE SHA then full Chromium 8-phase A+A/D+D, 7→0 seam, idle transition and owner visual review. Status PENDING_ART, not automated source quality PASS.

## 2026-11-27 — Jade PR #2 REAL isolated source QA PASS; gameplay E2E pending
- Dedicated PUBLIC [isolated QA #45936962296](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/45936962296) pins PRIVATE `51f3d8e12cb8d46071d9cdbd3ba0ab028b50aad7`, source-only test pipeline `a1fd527f1db7b34f4ece96a1744ff4e77adc734c`: Python native verifier, LibreSprite 1.3 exact RGBA RIGHT/LEFT, Godot import/profiles/three-quarter smoke, Chromium GIF local 8/8 + 9/9 and F7→F0, ALL PASS. This is NOT Godot Web export, Pages deployment, gameplay run or art owner signoff; no public private-art artifacts.
- Private reviewer [PR #2](https://github.com/ngocnhanvo/beast-arena/pull/2#issuecomment-7209501006) confirmed revised source improvements and opened separate run→idle Issue #3. When authorized for actual game integration, verify original 8-way walking, P1.5/Physics/Arcade, exact A+A D+D 8 render phases and run→idle separately on sole canonical Pages URL. Avoid conflating old PUBLIC Arcade V2 timeout #45930986653 with the new source-only QC PASS.


## 2026-11-28 — Base Character cutover Web E2E

The owner retired Jade and all earlier in-game fighter appearances. The canonical `/physics-v2/` serves one neutral Base Character in four team slots, with 12 independently authored guard-breath cels at 100ms/frame. Real Chromium regression is `ci/playwright_base_only.py`: pinned Pages pipeline/run, four active Base identities, 12×1 source, 80px native cell, grounded shoe offset and observed animated idle frames, no F6/F7/P old-art switch, real world movement and 60Hz attack F/G plus screenshots. Legacy `playwright_physics_v2.py` Jade A/B comparisons, `playwright_arcade_v2.py` Jade profile and `playwright_jade_three_quarter.py` are archived checks against retired art, not runnable acceptance of Base. Keep the independent P1.5 root `ci/playwright_smoke.py`. CI PASS is distinct from the owner's aesthetic review of the actual deployed loop. Movement/strike art remain `PENDING_ART` and display guard hold, not invented Jade frames. New public builds should run the new Base-only native scene smoke rather than `visual_smoke.gd` which requires a legacy 4×20 atlas.

## 2026-11-28 — FINAL Base-only actual Chromium evidence
Public Pages [#46119628413](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46119628413) and exact [Chromium #46119796147](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46119796147) PASS on PRIVATE source `814f088b7735c53a2d8c5076dd110f02f2357651`, PUBLIC `5d7df02c9af17f72728b52e7a48039290958a776`. Live screenshot+numeric artifact `15252958649`, `base-only/result.json`: 4/4 Base fighters (no Jade visible), 12 native breathing body cels, 10 browser-observed distinct cels, old F6/F7/P art toggles blocked, physical D +2.6858m, F accepted `light_punch` attack instance 1, G accepted `front_kick` attack instance 2, zero JavaScript errors. Root P1.5 smoke also PASS. **Critical QA lesson:** 60Hz gameplay hits are shorter than some Chromium GPU/debug snapshot intervals; do not assert instantaneous renderer and physics states in the same polling step. `human_attack_instance` and `human_last_attack_id` are sourced from the real persistent Godot combat system and prove accepted F/G events without changing motor/combat. Continue checking original-art motion once new authored action cels exist. Historical failure runs stay recorded; do not conflate source-only checks or previous screenshots with final Chromium.


## 2026-11-28 — Owner Base Walk 4 full-body gait, physical cadence test (release plan)

The owner approved four 180ms original whole-body cels (neutral/right-foot step/neutral/left-foot step) based on their supplied GIF. New `base_walk_4_80.png` 320x80 RGBA alpha baseline y75, immutable original `base_idle_12_80.png` for idle; all 4 native fighters use same `base_human` attached walk. Browser test `ci/playwright_base_only.py` must see Base actors=4, original idle 12, new 4×80 walk atlas during real **D** physical movement, 4 different live index states over time, stable negative-four foot padding and nonzero movement X. On release, input up must restore idle 12. Preserve real F/G attack-instance tests. New `base_walk_4_smoke.gd` validates ground displacement gating and correct scene binding in Godot 4.7.2 before export. Do NOT accept old Chromium #46119796147 as source proof for the new walk. This draft is PENDING source QA, exact SHA Pages, and Chromium result. Non-approved 4-direction/depth animation remains PENDING_ART, old Jade art must not reappear.

### Production Walk 4 and Idle 12 actual result (2026-11-28)

Verified exact source compiled PRIVATE `8aa79c18825904203e08a7a760cf00b9a2cb7d43` / PUBLIC `fd4003ee10380f6f150d754fcf85597b7b57eb3b` with Pages run #46127709383 SUCCESS and Chromium run #46127852101 SUCCESS. Artifact #15256288140 includes `base-only/result.json`, `base-walk-4-live.png`, `base-idle-after-walk.png`. Browser observes all 4 original full-body owner-approved native walk cels [0,1,2,3] under physically sampled D/world move, original 12 Idle cels [0..11] and correct fallback on STOP, all 4 avatars Base, shoe foot anchor -4, no old Jade art toggle, F punch `light_punch` #1 and G kick `front_kick` #2 (physics data only), zero JS errors, actual scene floor visible. Previous code-specific CI failures are in checkpoint. User review focuses on motion/scale of new Walk 4; DO NOT overinterpret software-rendering travel distance +25.335m as 180ms effective frame cadence (the engine timing varies with physical velocity and renderer). Old source files remain private only and no unapproved gameplay art is declared complete.


### 2026-11-28 — pose-invariant actual art scale release audit

The same owner-approved Base character may stand, crouch, lie or fall; never normalize visible alpha bounds to one fixed 80px height. PRIVATE `experiments/physics_v2/art/base/character_scale_contract.json` specifies one native 0.020m/source-pixel and per-frame semantic ground supports; `character_visual_contract.gd` maps both Sprite3D/PixelView to the same pivot, while 60Hz physics remains authoritative. PUBLIC source audit uses Pillow hash/geometry plus Python unit tests; expected strict art mismatch is Idle head 26 vs Walk 29px (10.3448%) and remains `PENDING_ANATOMY_REAUTHOR`, **not** a release blocker for technical scaffolding but a blocker for visual-art signoff. Native Godot `character_visual_contract_smoke.gd` checks unchanged 80px idle/walk support and synthetic 128×80 prone contact/mirror. Actual Chromium `ci/playwright_base_only.py` must enforce new `visual_contract_schema=1`, `visual_contract_auto_fit=false`, shared 0.020m pixel unit, clip switch idle→walk→idle, original native frame images, frame samples, real movement and unchanged F/G events; check same Pages build/run/private SHA and visible floor screenshot. New lying artwork and body-model redraw are explicitly outside initial scaffold and may not be called visually accepted.

### 2026-11-28 — Pose-invariant scale production verification final

Verified source PRIVATE `c99c02ec2fc598975ed8581d5d1fb930ae8a4d2d`, PUBLIC compiled `5ec083a8a35051a0bd66791465899efef56b0519`, full Godot/Web/Windows/Pages #46130966383 SUCCESS, real Chromium #46131126049 SUCCESS, screenshot+numeric artifact #15258161112. Browser reads shipped PCK metadata through FileAccess, confirms `visual_contract_schema=1`, `visual_contract_meters_per_art_pixel=0.02`, `visual_contract_auto_fit=false`, idle→walk→idle actual render and physically grounded movement, no old Jade, F/G combat events and no JS errors. Static PUBLIC `ci/check_guard_profiles.py` now rejects an export preset omitting `art/base/character_scale_contract.json`. Source Pillow audit independently measured Idle head 26 vs Walk head 29 px: 10.34% discrepancy, therefore `PENDING_ANATOMY_REAUTHOR`, strict authoring gate intentionally exits nonzero. Technical architecture PASS does **not** correct old art nor prove a lying pose or crouch-to-stand animation. Owner must review genuinely redrawn complete poses against a common anatomical model sheet before visual signoff.


### 2026-11-28 — Owner-authorized Walk +2px trial (verification requested)

Private source `3143db3e78a531806bcdeab254eb214f9192795d` contains the approved image-only change, exact four-frame RGBA comparison, unchanged idle and source contact/width/cadence. Existing pipeline runs private source audit and updated native scene assertions (Walk heights 76/74/76/75) before deployment. Keep strict anatomy discrepancy as pending; this is not authorization for procedural redraw or auto-fit. Verify exact source and pipeline SHA, public build+Pages terminal result, downstream actual browser result, all four actors and four walk phases, idle return, F/G, floor screenshot, zero JS errors. No raw private sprites published as CI artifacts. This docs commit requests the unchanged build workflow; no workflow changes.


## Second Walk +2px (2026-11-28)
Prior build #46141254963 and Chromium #46141414052 PASS. New source bc8b5249f00e754d61660f1125bf419c9f39f9d4; verify all four walk cels, offset -2 during walk and original -4 upon idle return. No physical changes. Wait for actual new Pages and Chromium.


## Base Punch4 — 9613c3dc0b3266cfee038cf9b7dfe6b4da4087eb
Owner-approved four complete punch poses, 96x80 cells at Idle calibrated source density. Previous Walk build #46142238765 and browser #46142407412 PASS. Browser now requires all four attached punch atlases and actual right/left render histories per accepted F attack; unchanged idle/walk/kick. Native, Pages and exact Chromium pending. See docs/checkpoints/2026-11-28-zzzzzzzz-base-punch-4.md.

## 2026-11-28 — Kick2 browser proof / Punch render safety
Private `0df2fbdcbf951d0fe71c13f8eb014ba55ccc7f21` captures authoritative 60Hz attack phases to reusable presentation FIFO so 3-tick contact cannot be skipped under slow WebGL. Owner-approved kick two whole-body 120×104 cels, root (52,100), same native 0.02m/pixel, right leg kick while left supports. In canonical /physics-v2/ E2E, require actual F right+left contact drawn by PixelView, actual G kick both frames and extended contact actually drawn, post-kick Idle12, plus prior Walk4 and zero JS errors. Asset master and game source stay PRIVATE; public pipeline contains only assertion code. Build, Pages, Chromium pending.

# Sprite-release fastlane (2026-11-28)
- Public pushes in ci/ carry exact private-source SHA in ci/sprite-release-source.sha; mismatch blocks deployment before import.
- Public docs-only changes do not trigger a new Godot build. Full coverage still available on hourly schedule and manual workflow_dispatch.
- Fastlane retains Godot 4.7.2, native Base Idle/Walk/Punch/Kick actual scene tests, source scale audit, combat timing/pixel projection, isolated Web export, Pages deployment, actual Chromium E2E. Skips unrelated root P1/P1.5/Windows export/map-grid tests and private release upload only on fastlane; scheduled/full runs retain these.
- Verification MUST include a separate browser test at EXACT canonical no-query URL: ?e2e=1 is a distinct instrumented environment and its PASS does not certify the user's experience.
- Open issue: no-query G unresponsive for owner, even after diagnostic test PASS. Source fix private d7ec67d3068179bc2bedda5c33ee25be93b2237d standardizes Web controls and uses _input instead of _unhandled_key_input, but only exact successful build and owner-url E2E can confirm.


# Canonical owner G and fast sprite release: production evidence (2026-11-28)

- Private gameplay code `131d77eb84149b7d89eb1c90ecac98497b19010d`; new Private docs-only checkpoint HEAD `a74ec1b56cc441a8cac9343764f3d9f770631a33` does NOT alter compiled game content. Public workflow code `4dd00566fdb91ebb4e1b2efa4df34a9b5f5e7d6f`.
- Godot native gameplay + Web root/Physics V2 export + GitHub Pages: [#46164999940](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46164999940) completed SUCCESS. `BASE_KICK_G_INPUT_PASS` proves actual native G down/up routed to front_kick (not just directly calling request_attack).
- Canonical *no-query* Playwright: [#46165143974](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46165143974) completed SUCCESS, artifact #15271307376. Browser report `PASS_CANONICAL_G_REAL_INPUT_AND_DRAW`: HTTP200 root and Physics V2, URL exact, activeElement=CANVAS, no test click, g_keydown_count 0→1, accepted_kick_count 0→1, last_attack_id `front_kick`, source SHA matches, PixelView actually drew kick poses [0,1], no JS errors. The screenshot after the fact is not evidence of an exact visual frame; actual PixelView draw recorder is.
- First custom screenshot sampler #46164495394 FAIL was not proof kick did not fire: repeated synchronous screenshots in SwiftShader were slower than 180ms contact and sampled idle. Replaced by two-stage durable G input and actual rendered frame evidence on canonical URL. Old testing depended on ?e2e=1 and missed user's no-query mode.
- Fastlane from public `ci/sprite-release-source.sha` requires exact pinned private source hash or fails closed. Build checks native sprite/combat/render geometry, exports root AND Physics V2, deploys Pages; no Windows export, private release upload, unrelated map regressions per sprite push. Browser push runs exact canonical action. Hourly scheduled/manual full testing stays available. Public docs-only pushes do NOT trigger build. Observed sample run durations: build+Pages 129s old vs 95s fast, browser 97s old vs 48s fast; no promise same runtime every run.
- No new CSS/screens, sprite art, damage, hitboxes, physics, movement altered by this fix. Owner must visually confirm G appearance/feel; technical PASS not visual acceptance. Canonical link only: https://ngocnhanvo.github.io/beast-arena-actions/physics-v2/.

**Trạng thái: PARTIAL — chưa hoàn tất owner manual visual signoff.**


## 2026-11-28 — Kick2 native cell height = 80px
Private source `50304af00807137b3cd5b85003ab2c6fef8611d5`: 2×120×80 source frame geometry for owner's exact PNG link (filename base_kick_2_120x104.png remains compatibility alias). Real source `base_kick_2_120x80.png` and archival original are private. Uniform 0.8 whole-pose shrink, pivot [52,76], 0.02 m/art pixel, native head widths [24,21] now differ slightly from Idle: **PENDING_ANATOMY_REAUTHOR**, owner must visually inspect. Actual static source bboxes and SHA audited in private test; Godot Sprite3D, PixelView and source contract updated. Public canonical G test adds kick_native_cell_height ==80 check in read-only user-path G probe, plus actual key / combat / drawn frame test; no query parameters. Fastlane exact source pin; build/Pages/Chromium pending. No game physics/hitbox/damage/other Idle-Walk-Punch art changed.
### Kick2 native 80px — final release evidence
Private game source `0d18d3f2c7224d033419cda341b3fef060f2faa5` (private docs-only head `a845007c8e235163890353822a73821432b7340e`), Public pipeline `e6228cac84bca7aaa58e860703fdf1a47a11d34d`. Godot+Web root+Physics V2 export+Pages #46166188666 SUCCESS. Canonical no-query G Playwright #46166327247 SUCCESS, artifact #15271931772, status PASS_CANONICAL_G_REAL_INPUT_AND_DRAW, kick_native_cell_height=80, G down 0→1, front_kick accepted 0→1, PixelView drew both [0,1], root HTTP200 and no JS errors. Native Kick atlas `base_kick_2_120x80.png` 240x80; legacy owner GitHub filename `base_kick_2_120x104.png` also now contains identical 240x80 pixels, old 104px version archived in Private source. User requested uniform reduction: head-size parity remains owner-review pending, not an anatomical QA PASS. Public docs-only followup must NOT trigger CI.


# Owner Kick4 canonical 4-frame E2E

Owner explicitly asked to integrate the newly revised right-leg kick with curved navy shorts folds. Private source `70b85d8e99edd709bb3cd2b05cced9dc6969fc00` embeds the source master and native RGBA atlas 4×120×80. Public fastlane now pins exactly that SHA and browser must confirm native cell 80, frame count 4, canonical no-query G accepted, and every source phase [0,1,2,3] actually DRAWN by PixelView as well as presented. Native test also requires 4 frames and idle restore. All prior Idle/Walk/Punch and old 2-cel Kick2 source remain unchanged. Images are owner-requested **in-game visual review**; owner must confirm aesthetics. Native/Pages/Chromium results pending as of checkpoint.

**Trạng thái: PARTIAL — chưa hoàn tất.**



### Kick4 exact production terminal evidence
Private compiled source `7a36ef4bde3b0e4e254e4b95a200a06a7bbbe8b8`, later Private docs-only checkpoint `ce9e2f04d5deb172e82f967e957a347801aed629`. Public pipeline source `1dfbc0dcfeee29da8f3ca105040c221f883bfcae`. Native Godot, Pages deployment, root and Physics V2 export #46169863419 SUCCESS. Canonical no-query Playwright #46170012572 SUCCESS. Downloadable CI artifact #15272962474 `canonical-g/result.json` proves real g_keydown_count 0→1, accepted_kick_count 0→1, 4 native 120×80 frame cells, `kick_presented_frames` and actually `kick_drawn_frames` both [0,1,2,3]; exact source SHA, no JS errors. Screenshot is post-animation and is NOT a substitute for frame telemetry. Native log `BASE_KICK_4_REAL_GAME_PASS`; Punch4 and G input native tests PASS; old Idle/Walk/Punch/Kick2 art retained. Earlier runs #46169582506/#46169726924 failed closed on stale native Kick2 test comparator and did not deploy; corrected source passed. Canonical owner URL unchanged: https://ngocnhanvo.github.io/beast-arena-actions/physics-v2/. Owner *visual art* acceptance remains pending, separate from technical PASS. Public documentation-only checkpoint must not trigger another build.
**Trạng thái: PARTIAL — chưa hoàn tất owner visual signoff.**

## 2026-11-29 — OBSERVED / DECISION sprite-release fastlane
# Approved sprite fastlane v2 / goal 50% less waiting (2026-11-29)

OBSERVED successful Kick4 build/Pages #46169863419: 91s 2026-11-28 17:19:36 to 17:21:07 UTC; follow-up canonical browser #46170012572: 44s 17:21:10 to 17:21:54 UTC. End-to-end baseline 135s, excludes art authoring or owner signoff.

DECISION: parallel preflight+build, Pages requires both jobs PASS; version-pinned Godot 4.7.2 templates cache (only PUBLIC SDK files; NEVER cache private game assets); same Pages deploy runner executes canonical no-query real G input, accepted attack and ALL 4 actually drawn Kick4 frames using hosted Chrome with pinned Playwright Chromium fallback; still keep independent scheduled/manual full E2E.

Security/fidelity: require exact Private source SHA (docs-only head ce9e2f04d5deb172e82f967e957a347801aed629 after compiled 7a36ef4bde3b0e4e254e4b95a200a06a7bbbe8b8), bounded CDN retry, preserve native Idle12/Walk4/Punch4/Kick4, source scale and combat gates. Original art/physics not modified.

ACCEPTANCE target: <=67s on WARM cache from public push run created_at to terminal embedded browser proof. Cold-cache and hosted services can vary. No measurement yet for new pipeline; await actual run and precise jobs/logs.

**Trạng thái: PARTIAL — chưa hoàn tất.**

## 2026-11-29 - real terminal measurements (all PASS)
- NEW pipeline code `5cee0e60751638f42678fac772c6757d60e4c579`: cold build/Pages + in-deploy Chromium [#46170940787](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46170940787), created 2026-11-28T17:31:35Z, completed 17:33:34Z: **119s**, 11.85% faster than old 135s.
- SAME game SHA `ce9e2f04d5deb172e82f967e957a347801aed629`, docs-only benchmark trigger Public `3922eff47965dfb517deba3675514a998d4be860`: warm cache [#46171158251](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46171158251), created 2026-11-28T17:33:59Z, completed 17:35:45Z: **106s**, 21.48% faster than 135s. Exact cache hit `beast-arena-public-godot-export-templates-4.7.2-linux-v1` from build log; Godot native `BASE_KICK_4_REAL_GAME_PASS`; Google Chrome 158.0.8127.36; canonical no-query browser `CANONICAL_KICK4_REAL_INPUT_AND_DRAW_PASS`. Pages and all jobs SUCCESS. Separate push-triggered browser run skipped by design; no omitted native/browser verification.
- **TARGET NOT MET**: 50% requires <=67.5s; warm run was 106s, gap 38.5s. No claim that goal was achieved. Further work: profile export-root/isolated imports and Pages browser startup on measured job logs, evaluate safe immutable Web root artifact reuse ONLY with source/path hash provenance, lightweight browser runtime without losing real WebGL test. Preserve exact Game SHA, native art contract, canonical G and 4 drawn phases, full hourly/manual QA. NO workflow newly pending.
**Trạng thái: PARTIAL — chưa hoàn tất mục tiêu giảm 50%.**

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

### 2026-11-29 - Terminal deployed proof and remaining user acceptance
- PUBLIC pipeline b17f974bedc4ad3c3e3d7aaf81d0a2da99e04650, Private compiled approved sprite SHA 51caca5f01da58f48434114596cc989f2c0c0ed0. Private latest docs-only HEAD 50642620872bbedaeca8b0f59ac3d9498871abff does not change pinned game art.
- GitHub Actions [#46173269926](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46173269926) completed SUCCESS (2026-11-28T17:58:06Z to 17:59:48Z, **102 seconds**): native Idle12/Walk4/Punch4/Kick4, combat/scale tests, export, Pages deployment, exact canonical no-query Chrome G and all 4 actually drawn frames PASS.
- Actual build log: Resolved immutable game revision 51caca5f01da58f48434114596cc989f2c0c0ed0; SPRITE_RELEASE_SOURCE_PIN_CONTRACT_PASS; BASE_KICK_4_REAL_GAME_PASS; BEAST_VERSIONED_PCK_PASS pack_sha256=92aaa8fe9a0223ec5948d1cb62817acaa40dae1b285b136de6350da3ea9e2cbc. Pages Reported success! and CANONICAL_KICK4_REAL_INPUT_AND_DRAW_PASS. Previous #46172922898 passed stricter browser assertion that the REAL Godot network loader requests the content-addressed PCK, not merely a test HTTP GET; the gate remains intact in the final passing workflow.
- The pipeline and public deployment are technically COMPLETE; unverified acceptance: actual owner browser/tab freshness and measured request-to-visible latency below 7.5m. Newly installed freshness JS cannot run in HTML still cached from before first installation until the browser reloads it. Manual workflow_dispatch inputs are implemented and guarded, but the current GitHub connector cannot trigger a manual run for live testing (static/contract PASS). No owner art aesthetic acceptance inferred.
- Next actual approved sprite request: timestamp assignment, artwork preparation, Private source commit, Public release trigger, Pages/Chromium proof, owner observed new sprite. Do not compare CI-only 102s to user's >15m wait.
**Trạng thái: PARTIAL — chưa hoàn tất kiểm chứng trên máy chủ sở hữu và manual dispatch.**

## 2026-11-29 — TERMINAL PASS: true workflow_dispatch + same pre-opened Chrome tab
- Trusted main Public commit c341c7068bc000377dc4da65d8e61c9c7491b2df caused source build [#46174290773](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46174290773) SUCCESS 2026-11-28T18:09:22Z to 18:10:49Z.
- One-shot trusted workflow_run canary [#46174429779](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46174429779) SUCCESS 18:10:51Z to 18:12:54Z. It opened the canonical no-query Pages game FIRST and held that SAME tab while publishing another revision.
- Actual GitHub workflow_dispatch POST succeeded 18:11:11.049Z. Manual [#46174459349](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46174459349) SUCCESS 18:11:10Z to 18:12:46Z, with sprite_release=true, exact approved Private SHA 51caca5f01da58f48434114596cc989f2c0c0ed0, deploy_pages=true and public_artifacts=false.
- Measured exact real Chromium release dispatch -> SAME tab updated = **88.96 seconds**. Guard detected new release.json revision; browser automatically requested fresh immutable hashed Godot PCK, restored exact canonical no-query URL, game loaded, real G strike drew and presented all 4 Kick4 frames [0,1,2,3]. GitHub log: SPRITE_LIVE_TAB_VISIBLE_SECONDS=88.96, SPRITE_LIVE_TAB_CANARY_PASS. Evidence artifact #15275435105 includes Chrome screenshot and result.json. No art, timing, hitbox, damage, physics or source changes.
- Canary can only be triggered by a successful trusted main push whose commit message contains [sprite-live-canary]. Manual dispatch cannot recursively trigger it. All started runs have terminal SUCCESS; no outstanding build.
- This proves **approved source release -> updated pre-opened test browser**. It does NOT measure the full user complaint (>15 min from task assignment, including drawing/source work, to personal owner's browser), because no new sprite source task was assigned in this turn and owner's live device cannot be inspected. Previously cached HTML from before the guard may need a one-time hard refresh.
- Next actual sprite release: timestamp task receipt, approved-art SHA, Private source commit, one workflow_dispatch, Pages, same-tab revision G test, owner-observed time; compare actual end-to-end latency to <7.5m target. Do not claim 50% task-to-owner wait proven from a release-only canary.
**Trạng thái: PARTIAL — chưa hoàn tất kiểm chứng thời gian task-to-owner chính chủ.**

## 2026-11-29 — TERMINAL actual preflight + Godot + Pages + Chrome PASS
- Public pipeline commit c5d4d7c60840870477ef5da8da506ef54f529df6, actual source pin PRIVATE 51caca5f01da58f48434114596cc989f2c0c0ed0, final [GitHub Actions #46175492891](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46175492891) COMPLETED SUCCESS, 2026-11-28T18:22:20Z to 18:24:12Z, 112 seconds (includes GitHub Pages retry overhead). All Public preflight, native tests, exports, Pages and real no-query Chromium G Kick4 PASS.
- 5 synthetic positive/negative preflight test cases PASS in 0.005 seconds (public config job) and 0.012 seconds (game build job). Actual PRIVATE fixture audit printed APPROVED_SPRITE_SOURCE_PREFLIGHT_PASS: idle=idle_guard_front/12cels, walk=base_walk_4_approved/4cels, punch=base_punch_4_approved/4cels, kick=base_kick_4_owner_review/4cels at 18:22:28.412Z. This runs after private checkout and before Install Godot, addressing failed historical kick comparator #46169582506/#46169726924.
- Real Web export BEAST_VERSIONED_PCK_PASS SHA256=67850107516c16b208806564f1ae775a2c91148e9255bddef1df3604a32321bb. Pages Reported success! 18:23:38.522Z. Exact canonical no-query browser CANONICAL_KICK4_REAL_INPUT_AND_DRAW_PASS 18:24:07.177Z, G accepted and [0,1,2,3] really drawn. No approved art/physics altered.
- No claim of further improvement to actual release-only latency: this run 112s end-to-end workflow vs previous 88.96s true-dispatch-to-visible in same tab. Main benefit is avoiding expensive bad-build retries when future sprite metadata/clip tests drift, not shaving seconds off a healthy release.
- Status of full original user requirement: User-reported >15m includes time between instruction and completing *new* source integration, not just release. No newly approved art to integrate in this user turn, and personal tab isn't remotely accessible; therefore >=50% reduction for actual assignment-to-owner-visible remains UNVERIFIED. Next real requested new sprite, collect task-received timestamp, source commit, dispatch, Pages, Chrome, actual owner arrival and compare with <7.5m. Do not invent this result.
- No unfinished workflows. CI #46175492891 terminal SUCCESS. Future agents should not reproduce the entire preflight/release engineering work.
**Trạng thái: PARTIAL — chưa hoàn tất đo 50% tổng thời gian giao nhiệm vụ đến bản mới trong trình duyệt của người dùng.**


### One-file owner-approved sprite release (technical proof 2026-11-29)
After explicit owner direction to publish in-game review and Private source commit, ADD exactly ONE new JSON file in Public main at release_requests/YYYYMMDD-SHA8-name.json, with schema_version=1, private_source_sha=exact 40hex Private commit reachable from Private main, approval_scope=OWNER_REQUESTED_INGAME_REVIEW, owner_request=a grounded one-line description (8..300 chars). Four keys only; SHA8 matches filename. Commit that file ALONE. Never edit an existing request or change ci/sprite-release-source.sha.
Public workflow approved-sprite-release-request.yml verifies the one-file new commit, exact private ancestor, opens old game Chrome tab, dispatches existing build.yml via actions:write, waits Godot/Pages/canonical Chromium and same-tab refreshed versioned PCK, and uploads result.json + screenshot. Per-animation aesthetic acceptance remains separate. Current G Kick4 regression is hardwired, so when frame counts or controls change, update native and browser checks intentionally before publishing.
Latest actual request #46176731255 -> released #46176786749 both SUCCESS, 90.43 seconds dispatch-to-visible, ~125 seconds file push-to-visible.

## 2026-11-29 — TERMINAL one-file true push and live browser PASS
Public implementation 52e060d3a964855ef8630ee789c66e0d5ae01db5; source request single-file main commit e51f370334b897c6d83a3cf19604f0db35cb10d6, release_requests/20261129-51caca5f-approved-kick4.json.
- Real [#46176562510](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46176562510) implementation tests, native Godot, Pages, canonical Chrome COMPLETED SUCCESS.
- Single-file push automatically launched [#46176731255](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46176731255), COMPLETED SUCCESS (18:35:59Z–18:38:16Z). Log APPROVED_SPRITE_REQUEST_PASS 18:36:08.601Z, POST workflow_dispatch 18:36:35.194Z, found run 46176786749 at 18:36:41.807Z.
- Actual released [#46176786749](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46176786749) COMPLETED SUCCESS 18:36:34Z–18:38:07Z (93 seconds). Godot native, original root and Physics V2 exports, versioned PCK and Pages PASS. SHA pack 92e5d5fdca8bae2b1f7c202d56b609c6dcdca2545de5419a63018193d7d795ce. Pages reported success 18:37:43.879Z. Canonical no-query Chrome G Kick4 four real displayed and drawn frames at 18:38:04.158Z.
- Preopened Chrome tab automatically refreshed to the SAME exact canonical URL, matching new manifest run id and Private source SHA 51caca5f01da58f48434114596cc989f2c0c0ed0, actual new immutable PCK network request, game ready and accepted G all four cels. Log SPRITE_LIVE_TAB_VISIBLE_SECONDS=90.43 at 18:38:04.463Z, SPRITE_LIVE_TAB_CANARY_PASS at 18:38:12.502Z. GitHub request creation (18:35:59Z) to tab visible (~18:38:04Z): ~125 seconds. Artifact 15275833169 includes screenshot+JSON, 15275524489 canonical G, 15275916774 Pages.
- No visual art, scene physics, hitboxes, movement or collision altered. No manual SHA pin commit or workflow-dispatch click needed. All workflow runs from the test TERMINAL SUCCESS.
- This is an unchanged approved Kick4 regression, NOT a newly authored sprite task. The original user measured >15 minutes starting at chat instruction, including artwork and source integration, until a PERSONAL browser. The one-file benchmark starts after the Private source is already integrated, using isolated Chromium. Claiming full >=50% actual assignment-to-owner improvement from this narrower measurement would be false.
- Next actual new approved sprite task: timestamp assignment, author and commit only approved Private artwork, add exactly one new JSON release request in Public main, await terminal native/Pages/Chromium and preopened-tab proof, record actual owner observation; compare under 7.5 min. Existing browser with pre-guard HTML may need first refresh.
**Trạng thái: PARTIAL — chưa hoàn tất đo mới từ lúc nhận việc đến chính trình duyệt người dùng.**

### Verified early dispatch before browser dependency install
After exact one-file owner-directed request and Private ancestor validation, start native build immediately and record matching run ID/Unix timestamp, then prepare Chrome while Godot runs. Chrome must observe OLD revision pre-deploy, later NEW revision with exact run ID, source SHA, actual versioned PCK network and real G Kick4 phases. Fail closed if Chrome opened after deployment. Verified #46177966660/#46177984780 SUCCESS; ~97s file-to-tab vs ~125s old. 
## 2026-11-29 — Terminal verified early-dispatch performance
- Implementation Public SHA 5edeccbb0e21bf3f640ece82647c648df05b3fcf; full implementation native, export, Pages and canonical G browser [#46177799893](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46177799893) TERMINAL SUCCESS 18:48:03Z-18:49:45Z. 7 adversarial dispatch tests PASS in Public preflight and build. No gameplay or artwork changes.
- A/B exact same approved unchanged Private Kick4 SHA 51caca5f01da58f48434114596cc989f2c0c0ed0. File-only Public commit b90a99f03c8606778eda1452efbacfb51a817705; new request release_requests/20261129-51caca5f-parallel-kick4.json. Automatic parent workflow [#46177966660](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46177966660) TERMINAL SUCCESS 2026-11-28T18:49:58Z-18:52:03Z, actual matching child [#46177984780](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46177984780) TERMINAL SUCCESS 18:50:10Z-18:51:55Z. Parent log: APPROVED_SPRITE_REQUEST_PASS 18:50:08.785Z; SPRITE_EARLY_DISPATCH_PASS 18:50:13.335Z; SPRITE_CANARY_REUSED_EARLY_RUN 18:50:34.561Z; SPRITE_LIVE_TAB_VISIBLE_SECONDS=85.35 at 18:51:34.697Z, SPRITE_LIVE_TAB_CANARY_PASS 18:51:57.762Z.
- Child Godot versioned pack PASS 18:50:56.754Z actual new PCK SHA256 eff07597ea0d5b572d380337bada47cd5c58a1e6b2a262479b25912bd0ea324c, Pages Reported success! 18:51:21.006Z, exact canonical no-query G all four Kick4 rendered/presented 18:51:50.079Z. Parent preopened tab had the OLD release before new deploy, then real Godot request of new PCK and exact manifest/run ID/source, G input, no JavaScript errors.
- Measurement comparable to previous same-source one-file #46176731255: request creation-to-live Chrome **~97s** (18:49:58Z to 18:51:34.697Z) vs **~125s** (18:35:59Z to 18:38:04.463Z), **~22.6% faster** (28s saved), not a >=50% request-phase cut. Start-up to dispatch ~11s vs 36s (~69% less). Dispatch-to-visible 85.35s vs 90.43s (~5.6% less), so the core build/Pages is still the largest share. Do not compare workflow terminal at 125s to actual visible at 97s.
- Parent browser artifact #15276353044 contains result.json and screenshot. Child browser artifact #15276058171 and Pages artifact #15275748607. No outstanding workflows from this work.
- Existing canary legacy path still dispatches after opening tab. New fast path starts dispatch first, fails CLOSED if browser loaded already-new manifest before opening (cannot prove auto-refresh), and never doubles dispatch. Keep new source/art approval and user tab verification separate.
- Remaining original owner objective is >=50% faster from NEW SPRITE assignment (>15m) to appearance on owner's actual machine (<7.5m). No newly supplied sprite this turn; all A/B release tests use unchanged already-integrated Kick4 and controlled Chrome. Therefore original end-to-end owner goal remains UNMEASURED; cannot truthfully mark COMPLETE from these metrics. Next actual new approved sprite task should record assignment timestamp, first source commit, new one-file release, Pages, preopened Chrome and owner visual observation. Stop redoing passing infrastructure without new evidence.
**Trạng thái: PARTIAL — chưa hoàn tất thời gian tổng từ việc mới đến máy người dùng.**

### 2026-11-29 active-tab manifest freshness measured
New exported Web HTML uses 5s visible-only manifest checks during first 10min, then 15s; focus/visibility immediate; no hidden periodic calls or overlapping requests. Verified native/Pages/Chrome #46178875410, exact one-file parent #46179084314 and child #46179095862 all terminal SUCCESS. Preopened Chrome request-to-visible ~74s vs 97s vs 125s prior. Pages deploy-to-visible 1.74s. Checkpoint docs/checkpoints/2026-11-29-00000008-visible-tab-fast-poll.md. New-art owner device 50% NOT proven.


## 2026-11-29 — Web template cache family v2: actual warm-hit proof
- The initial 10MB `web_release.zip`-only cache FAILED on no-thread Web export (#46179790723) because `web_nothreads_release.zip` and `web_nothreads_debug.zip` were required. CI correctly blocked Pages. Full cache fallback #46179615754 had already PASS.
- `build.yml` now caches all four `web*.zip` Godot 4.7.2 Web variants in versioned `beast-arena-public-godot-web-family-4.7.2-linux-v2`, retains original full templates fallback for cache misses and full/Windows lane, and asserts four files before export. `ci/validate.sh` guards contract. No PRIVATE game source cached.
- Actual seed/fallback #46179949555 SUCCESS. Actual warm #46180111261 SUCCESS native+Web root/Physics V2+Pages+canonical G four frames; new compressed Web-family cache 88,337,297 bytes (~84MB) vs old full 1,263,385,557 bytes (~1205MB), about 93% smaller; direct cache restore transfer ~2.8s warm vs ~4.7s fallback in observed logs. End-to-end workflow acceleration NOT proven from these variable samples; full chat-to-personal-user-device <7.5min still UNMEASURED. See checkpoint 2026-11-29-00000009-web-template-cache.md.
**Trạng thái: PARTIAL — chưa hoàn tất mục tiêu thời gian tổng.**


## 2026-11-29 — Canonical every-approved-Base-clip actual draw proof
- Fix prior green-Kick-only blind spot: Private `41fd9dfaa66ceb4090530f9042d066bace4f152f` exports read-only native PixelView draw history for Idle12 and Walk4 plus Punch4 actual draw and presentation; no approved art or gameplay changed. Public `ci/playwright_canonical_controls.py` now requires real 12 Idle frames, 4 Walk poses via physical D, right+left F punch phases, and 4 actual G Kick poses on exact no-query `/physics-v2/` URL. Older Kick4-only telemetry explicitly labelled legacy, never `PASS_ALL_BASE_CLIPS_DRAWN`.
- One-file release parent [#46181143002](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46181143002) + actual build/Pages/browser [#46181161231](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46181161231) TERMINAL SUCCESS. Browser log `PASS_CANONICAL_ALL_BASE_CLIPS_DRAWN`; verified release versioned PCK, actual G/F/D, source SHA, all source frame draws. Preopened Chrome `SPRITE_LIVE_TAB_CANARY_PASS`, 66.22s dispatch-to-visible, ~78s from file request creation, compared with old ~125s request baseline (distinct runs). Art approval and owner's physical device not measured.
- Public CI push after one-file release MUST select latest ADDED/validated `release_requests` file from Git history, NOT bootstrap `ci/sprite-release-source.sha`; else a tooling code push will silently roll back approved game source. New resolver `ci/latest_approved_source.py`, 3 unit tests, and build.yml source-ref check. First [#46181386277](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46181386277) FAIL CLOSED because a second fastlane check still used stale pin. Corrected Public `5dc70e7caf323da4ed932ff20498e2ecb57dadb6`; [#46181439500](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46181439500) TERMINAL SUCCESS: exact approved private SHA 41fd, all native/export/Pages/canonical browser checks PASS, no stale rollback. Public docs-only commits never trigger rebuild.
- **Remaining owner goal:** real NEW sprite assignment-to-user's personal game visible <7.5min vs reported >15min; no new sprite/art creation or personal-device observation in this continuation. Preserve exact same canonical URL and art protection. Checkpoint `docs/checkpoints/2026-11-29-00000010-multiclip-owner-proof-no-rollback.md`.
**Trạng thái: PARTIAL — chưa hoàn tất người dùng quan sát thời gian end-to-end trên sprite mới.**


## 2026-11-29 — Actual device receipt instead of guessing owner-visible timestamp
- Public exported `ci/version_web_export.py` (commit `7e5f580`) injects local-only **Shift+F8** panel on `https://ngocnhanvo.github.io/beast-arena-actions/physics-v2/`. Requires manifest `current`, game ready, matching exact source SHA and visible canvas/tab. Receipts contain device UTC timestamp explicitly `device_clock_not_server_verified`, source/pipeline SHA, build run ID, immutable pack basename and hash, last manifest check and actual drawn Base frame counts. Click **Sao chép biên nhận**, paste into chat; no POST/cookies/upload or persistent tracking.
- Public browser `ci/playwright_canonical_controls.py` commit `6df5bd12` now presses real Shift+F8, checks parsed JSON against actual current source+PCK manifest, captures screenshot, clicks **Đóng** and asserts closure. Browser label `PASS_BROWSER_SIMULATION_NOT_OWNER_DEVICE` differentiates machine under test from owner PC. HTML/unit checks verify on-device only.
- [#46182335559](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46182335559) and strict interaction [#46182498081](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46182498081) terminal SUCCESS for real Godot native, Pages and canonical all-four actual-draw browser. Second exact pack hash `0d21d700f941c363d1b5988719e529e90785dafa18165aea85c57c9796842967`. Browser report artifact #15277044985 includes owner-receipt screenshot/JSON.
- Owner's personal-device time and new sprite creation/review have NOT occurred in this test. To verify original >15min -> <7.5min objective, timestamp genuine next NEW art request and record copied receipt from owner's own PC; distinguish device clock from server times. See checkpoint `docs/checkpoints/2026-11-29-00000011-owner-device-receipt.md`.
**Trạng thái: PARTIAL — chưa hoàn tất mục tiêu đầu-cuối trên thiết bị người dùng.**


## 2026-11-29 — Prevent active owner-approved sprite release from cancellation by CI changes
- OBSERVED config risk: Shared Public build.yml group `beast-arena-public-ci` with `cancel-in-progress: true` means concurrent tooling pushes/hourly checks could cancel an already RUNNING approved child build while parent one-file request remains alive. No real canceled approved run was witnessed; do not claim direct historical evidence.
- FIX Public `11bcd75a748f5c0a9fa7f72764258faa2f7cf8ec`: `cancel-in-progress: false` for the same serial group, native timeout retained, static CI `ci/validate.sh` invariant. GitHub may still replace queued pending workflow under concurrency; only running-job cancellation protected. Do not parallelize Pages deployments with per-run group without a separate serialization design.
- VERIFIED real [#46183313871](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46183313871) completed SUCCESS: exact Private 41fd9dfa, Godot native Idle12/Walk4/Punch4/Kick4, Web-family cache hit, Pages success at 19:52:18.847Z, canonical no-query actual-draw browser PASS 19:52:54.592Z; immutable pack sha256 `9cc67bbb1bc06043d91bad29975783a23f1bea3fc384d236685c412f0321baf7`. This proves no functional regression in the new workflow, not a measured speed improvement under concurrent push. Source artwork untouched.
- New sprite creation-to-owner-device 50% objective still unmeasured; take a real owner Shift+F8 receipt for a genuinely NEW approved art task. Checkpoint `00000012-protect-active-approved-release.md`.
**Trạng thái: PARTIAL — chưa hoàn tất tiêu chí toàn chuỗi.**


## 2026-11-29 — Hourly Private main QA must NOT publish unapproved art
- Found Public `.github/workflows/build.yml` scheduled hourly Private `main` compilation combined with a Pages artifact condition accepting `schedule` OR `vars.AUTO_DEPLOY_PAGES == true`. Could replace canonical game with unapproved Private main; no actual improper deploy witnessed. This risks manual sprite review semantics.
- Public `a2bde2884f54a444514a42991e1880bbf0831759` fixes Pages upload gate to authorized Public push (latest validated one-file approved Private source) OR explicitly manually dispatched `deploy_pages=true`. Scheduled QA may inspect/build Private main but MUST NOT deploy; implicit AUTO_DEPLOY_PAGES no longer overrides manual false. Removes unnecessary scheduled Pages-cache-hit requirement. Static `ci/validate.sh` assertion prints `SCHEDULED_PRIVATE_MAIN_NONDEPLOY_CONTRACT_PASS`; strict existing native/browser gates retained.
- Live push [#46184044190](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46184044190) TERMINAL SUCCESS, approved exact source SHA 41fd9dfa, Godot native + Web cache HIT, Pages reported success at 20:01:01.826Z, canonical actual Idle12 Walk4 Punch4 Kick4 browser PASS 20:01:28.641Z. Versioned pack SHA256 `6fba91faba58efa2279ce9023729fdec6ca2ac5167eb34bedaf470ce2111a513`.
- Limitation: this was a push, NOT actual `schedule` event. Static condition proves guard is present, but a subsequent real schedule run must be inspected to verify no Pages deploy job. No new sprite/owner-local receipt, so original >15min to <7.5min owner full wait still UNMEASURED. See checkpoint 00000013.
**Trạng thái: PARTIAL — chưa hoàn tất mục tiêu chính và lịch schedule thực tế.**

## 2026-11-29 — Safe one-command release request from owner-approved Private SHA
After the owner explicitly instructs an IN-GAME REVIEW, commit approved art only in Private and obtain its exact immutable 40-hex SHA. In an authorized, clean Public `main` Git checkout with an up-to-date `origin/main`, use:

```bash
# Inspect generated request destination without writing or publishing:
python3 ci/prepare_approved_sprite_release.py \
  --source-sha "<EXACT_PRIVATE_COMMIT_SHA>" \
  --slug "name-of-approved-motion" \
  --owner-request "Owner explicitly authorized this exact sprite for in-game review."

# Only after actual owner signoff and with BEAST_ARENA_READ_TOKEN
# already securely set in the shell environment:
python3 ci/prepare_approved_sprite_release.py \
  --source-sha "<EXACT_PRIVATE_COMMIT_SHA>" \
  --slug "name-of-approved-motion" \
  --owner-request "Owner explicitly authorized this exact sprite for in-game review." \
  --owner-confirmed --push
```

- Default is no-side-effects DRY RUN. `--write --owner-confirmed` only prepares JSON locally, no Git commit/push. `--push --owner-confirmed` checks local clean `main` identical to fetched `origin/main`, verifies Private ancestry with `BEAST_ARENA_READ_TOKEN`, refuses same-source repeat unless explicitly overridden, checks the shared release request schema, commits exactly one NEW `release_requests/*.json` file and pushes using authorized local Git credentials (no force). Do not run with ordinary GitHub Actions GITHUB_TOKEN expecting recursive push-triggered workflow; it is a local authorized Git workflow.
- If push response is ambiguous, INSPECT remote commit and Actions before any retry. Do NOT silently create a second request. A successful push is only `PUSHED_PENDING_GITHUB_ACTIONS`, not deployment proof. Watch one-file parent, triggered child, native/Pages/actual canonical Chrome and gather owner Shift+F8 receipt. Actual art owner approval is distinct from automatic tests.
- Public b65d6c72 adds eight adversarial tests, including real one-file push to temporary LOCAL bare Git remote, dirty and stale checkout refusal; no actual NEW sprite released by this tool on this turn.
- Verified real build [#46184926003](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46184926003) terminal SUCCESS: preflight eight tests (~0.22s), build eight tests (~0.13s), exact approved Private 41fd9dfa, template cache HIT, Godot, Pages 20:10:54.846Z, canonical four-clip real browser 20:11:28.736Z, PCK SHA256 `37cb890edbfb5bbbde7487c818305669be6aed3b55365476f7b58aa03b9e4e83`. This verifies CLI tests + same-source regression, NOT new-art source-to-owner performance.
- Next post-fix actual `schedule` execution needs separate evidence of Pages job SKIPPED. Original new art assignment >15m to actual user PC <7.5m remains UNMEASURED. See checkpoint 00000014.
**Trạng thái: PARTIAL — chưa hoàn tất.**


## 2026-11-29 — Staged prepared owner-approved request write → push
- BUG in first CLI revision: `--write` created an untracked file; later `--push` rejected every dirty tree and existing file. Documented staged procedure could never finish.
- FIX Public `d28d1a5c8aaf44310e4a6aff179892b302d4b71a`, test correction `e31a4a7fe41e921318010ec0c28f6f27b16efab4`: `--push --owner-confirmed` accepts ONLY the exact byte-identical JSON generated by a previous `--write --owner-confirmed` using the SAME SHA/slug/request/day on otherwise clean local `main` matching `origin/main`, with Private ancestry token and original strict release gate. Refuses tampering, symlinks, unrelated untracked/staged files, already published Private SHA and stale main. `--write` alone does NOT publish and `--push` never retries an ambiguous Git result.
- Automated tests include actual LOCAL bare Git repository staged write-then-push and adversarial tamper/unrelated modifications; now 11 tests. First run [#46185767040](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46185767040) terminal FAILURE before Pages from two test assumptions (Git default porcelain displayed parent folder; duplicate error differed), no bad game deploy. Corrected [#46185814313](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46185814313) TERMINAL SUCCESS: 11 tests both preflight/native, Godot exported exact approved Private 41fd9dfa, Pages reported 20:20:41.185Z, canonical all-four real PixelView draws PASS 20:21:13.444Z. PCK SHA256 `6fc8cb0e707ca8706db168bc5673658c975a31f5e93f5acb677983f121be998d`. No newly approved owner artwork; this is regression-only real build, simulated local remote push.
- Post-fix actual hourly schedule run and original >15min to <7.5min newly created owner sprite task remain unmeasured. Checkpoint `00000015-prepared-release-push-resume.md`.
**Trạng thái: PARTIAL — chưa hoàn tất.**

## 2026-11-29 — Await terminal approved sprite release and recover after chat disconnect
- Previously one-file CLI ended after Git push with `PUSHED_PENDING_GITHUB_ACTIONS`; the agent might stop before Godot/Pages/browser. New Public `ci/watch_approved_sprite_release.py` is read-only, can monitor the exact parent Public one-file push and dispatched child for the approved Private SHA. `ci/prepare_approved_sprite_release.py --wait` prints one-file Public commit ID immediately after push then waits; on error it DOES NOT re-push or redispatch.
- After genuine owner-directed review approval and original art in PRIVATE, from clean PUBLIC main (after a default dry-run with the same parameters), run:
```sh
python3 ci/prepare_approved_sprite_release.py --source-sha "<PRIVATE_SHA40>" --slug "<short-clip-slug>" --owner-request "<actual owner instruction>" --owner-confirmed --push --wait
# If chat disconnects after the file was pushed: do NOT invoke --push again.
python3 ci/watch_approved_sprite_release.py --public-sha "<PUBLIC_ONE_FILE_COMMIT_SHA40>" --private-sha "<PRIVATE_SHA40>"
# If old release disappears from the most recent 100 Actions, supply both known real IDs:
python3 ci/watch_approved_sprite_release.py --public-sha "<PUBLIC_ONE_FILE_COMMIT_SHA40>" --private-sha "<PRIVATE_SHA40>" --parent-run-id <PARENT_ID> --child-run-id <CHILD_ID>
```
- Parent MUST be `approved-sprite-release-request.yml` on Public main with exact one-file commit SHA; child MUST be `build.yml` workflow_dispatch with exact same Public SHA, Private source display title and child creation within parent window. Parent SUCCESS contains preopened-tab actual G evidence; child SUCCESS and mandatory jobs preflight, Godot, Pages+canonical actual animation browser must all pass. Timeout, failure, ambiguous run, altered SHA and incomplete jobs fail closed. CLI returns `CI_PAGES_CANONICAL_CHROMIUM_PASS_OWNER_PC_NOT_VERIFIED`; NEVER call that owner aesthetic approval.
- Implementation Public `61d89b88`, `f08ae0b1`, `6020764c`; 13 offline adversarial tests including historical exact run-ID resume (simulated prior real #46181143002 parent and #46181161231 child shape). Real Public [#46186694168](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46186694168) PASS, [#46186740617](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46186740617) PASS, final [#46187079876](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46187079876) TERMINAL SUCCESS. Final approved source 41fd9dfa, versioned pack SHA256 `000a16d758434e9dbeadf45c73bdaa4ffcdb8a03f894eb254d72e302ab3fdff7`, Pages success 20:35:14.140Z, canonical all-four actual Idle/Walk/Punch/Kick PASS 20:35:47.859Z.
- No genuinely NEW owner art was pushed through --wait during these tests; only mocked GitHub monitor and same old approved source CI. User instruction-to-own-PC 50% target still UNMEASURED. Next real post-fix hourly schedule event still needs Pages SKIPPED evidence. Checkpoint `00000016-terminal-resumable-owner-sprite-release.md`.
**Trạng thái: PARTIAL — chưa hoàn tất.**


## 2026-11-29 — Green Actions jobs with skipped browser steps are NOT browser proof
- Bug found in Public `ci/watch_approved_sprite_release.py`: all mandatory Godot/Pages JOBS concluding success was not sufficient, as conditional browser tests or actual Pages deploy steps may have been SKIPPED inside successful jobs. Public commit `e993dafc721916bbc6cbd00a3b85145780c010a0` now explicitly requires parent `release-and-watch-existing-tab` step `Watch PRE-deploy Chrome tab and verify exact already-triggered release`; child Pages `Confirm Pages deployment completed`, `Verify real canonical G and ALL 4 rendered frames`, and at least one successful `Deploy Pages (attempt N)` step. Requires status=completed and conclusion=success on every named step and its job; retries 2–4 may be skipped if 1 succeeded. The watcher remains read-only, no duplicate release.
- Added 4 adversarial `skipped` variants (parent Chrome, child Chromium, Pages confirmation, all deployment attempts) with green jobs. Watcher tests now **14** PASS both preflight and Godot. Real Public [#46188038266](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46188038266) TERMINAL SUCCESS, exact Private approved 41fd9dfa, PCK SHA256 `579b03c626230064c340339d42163ecd126c82585f057d37027836178425397b`, Pages success at 20:46:07.760Z, canonical no-query Base Idle12/Walk4/Punch4/Kick4 actual-draw at 20:46:40.255Z. Live historical approved parent #46181143002 and child #46181161231 matching Public efc523a0 and Private 41fd SHA, 13s dispatch and real Chrome steps SUCCESS were checked through GitHub connector, NOT by running local Python with live network (local DNS unavailable).
- Original >15min NEW artwork instruction-to-user-own-PC goal <7.5min remains UNMEASURED, as no new art task or on-device Shift+F8 receipt. Real post-fix scheduled QA event not observed; earlier 8 schedules are too old. Checkpoint 00000017.
**Trạng thái: PARTIAL — chưa hoàn tất.**

## 2026-11-29 — Hourly QA isolated from approved sprite queue (checkpoint 00000018)
- Real old schedule [#46188906702](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46188906702) had Pages SKIPPED but still ran Web/Windows export and Private release upload on shared sprite CI queue; this was observed, not just a hypothesis. No detected unapproved Pages deployment.
- Public `3ad34185` added schedule-specific concurrency `beast-arena-hourly-native-qa` and native-only schedule guards; first push [#46210368458](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46210368458) FAIL CLOSED on an obsolete static assertion. Corrected with `c648da96`; [#46210423833](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46210423833) TERMINAL SUCCESS. Preflight prints `SCHEDULED_NATIVE_ONLY_NO_PRIVATE_RELEASE_CONTRACT_PASS`, Pages deploy and actual canonical all Base clips Chrome PASS on unchanged approved Private 41fd9dfa.
- Still **PENDING actual schedule after modification**: inspect first event=schedule run at/after Public `c648da96`; require Web/Windows export, pack, Private Release, Pages artifact and Pages job SKIPPED; native tests PASS (or cached). Avoid manually dispatching schedule to fake evidence. Need a genuinely new approved sprite and owner's device receipt to measure original >15min to <7.5min task-to-visible target.
**Trạng thái: PARTIAL — chưa hoàn tất.**

## 2026-11-29 — Owner approved Kick6 source replacement
- New private source `34d293cfe5c2d10cef2ab58c9127832fb159f296` replaces active Kick4 (and removes historical Kick2/Kick4 from working tree) with 6×120×80 visual frames, support [52,77]. Original Idle12/Walk4/Punch4 kept.
- Public canonical no-query browser and preopened-tab canary must prove all **six** actual PixelView drawn AND presented G kick cels, alongside original Idle12, Walk4, Punch4, and exact PCK/SHA. No silent old Kick4 fallback. Playwright base-only test now verifies six phases.
- First public CI push after test change may still compile latest previously approved Private 41fd9dfa; never mistake this for new 34d293cf integration. Release only by one-file Public approval request after tests are committed, then inspect terminal parent/child native+Pages+Chromium linked SHA and device receipt.
- Source owner approval means permission to place new art into game, but does not prove browser aesthetic parity. Keep legacy historical docs in Git, remove only obsolete active source files.

## 2026-11-29 — RGBA strict gate caught Kick6 indexed asset
- Release SHA `34d293cf` child `46231233435` FAIL preflight: indexed PNG color type 3 forbidden; failed parent `46231222451` as intended. Corrected Private `f59f331da63976b33bd9af367eeb16e7d9fc7a15` is same decoded sprite pixels with native RGBA type 6 and fresh approved hash.
- Public gate also needed 6-frame kick count; update preflight+unit fixture while preserving all invariant checks, then send new one-file release request. Do not retry old SHA or mistake old CI push for valid Kick6 deployment.

## 2026-11-29 — Successful owner-approved Kick6 80px release
- Final **deployed exact Private source SHA**: `b5e97f707ba37bdc02c22f091d3b9090dd08058a` with new six-frame sprite, old Kick2/Kick4 removed, idle/walk/punch and combat unaffected. Public exact release commit `bf961c482e96569cc83eaa44d57788703b9604f7`.
- Child `46232069590`: terminal SUCCESS native, Web export, GitHub Pages, real canonical Playwright `G` + all Base clips drawn. Parent `46232054973`: terminal SUCCESS, preopened-tab canary 69.02s. Native/Pages/Chromium proof PASS; owner own device visual acceptance remains pending.
- Private doc-only HEAD advanced to `9d337086509202e54e9568bbd7aa14670ebed143`; don't let this change pinned release SHA or trigger an unnecessary rebuild of identical art. Checkpoint 00000026.

## 2026-11-29 — Original Jump6 F+G integration
- PRIVATE source owner-approved 6×80×80 transparent full-body Jump6, RGBA IHDR color6, scale fixed 0.274 compared with original Idle12; strict source PNG SHA, alpha/foot bbox and head parity via `pose_scale_audit.py`.
- The generic input mapper still distinguishes F punch, G kick, overlapping F+G jump, and double-tap sprint at 60Hz. New visual clip selects only from actual accepted physical jump; native and 2D PixelView never derive altitude from art. Existing Idle12, Walk4, Punch4, Kick6 must stay unchanged.
- Public preflight is backward-compatible with previous Kick6-only source but requires exact 6×80×80 source/contract/native comparators and read-only draw counters whenever either Jump6 marker is present. Canonical Playwright must hold real F+G keys, prove six drawn and presented poses + physical jump/land without a phantom strike; preopened-tab Chrome must confirm the same after fresh immutable PCK release.
- One new approved Private SHA requires one-file Public release request and terminal parent+child+Pages browser verification; prior successful Kick6 proof cannot be reused as proof of Jump6.

## 2026-11-29 — Chrome Jump6 chord diagnostic requirement
- First release child #46235085170: native+Pages succeeded, canonical real F+G returned Timeout while waiting for combined jump+landing+six drawn frames. Browser proof artifact #15300050655 lacked post-FG probe; cannot infer root cause. Public fix staggers held keys (F before G 45ms then both held 40ms, within 7 input ticks), splits diagnostic conditions, prints full safe read-only proof on failure, retains fail-closed invariant. Run fresh exact SHA release; no claim that deploy is quality-verified until Chrome PASS.

## 2026-11-29 — Playwright G-first F+G chord
- Child #46235978647 logged jump_events=0, accepted_punch_count=1, so F-first artificial 45ms delay caused an ordinary punch in slow runner. Updated canonical and preopened-tab test to down G immediately followed by F, hold both 65ms, release F then G. Never remove jump=1/no phantom strike/all 6 frames requirements. New owner-release checkpoint must await terminal native/Chrome proof.

## 2026-11-29 — Terminal SUCCESS real native Jump6 F+G
- **Deployed immutable Private source SHA**: `6acfa78cd4ddad452e416d9baf7ac082e466814f`; Public release `a7c06eef6a16bbad01bcf146da961bf1c83c9c9f`; child #46236217788 terminal SUCCESS full Godot/Pages/canonical Chrome; parent #46236202011 terminal SUCCESS same-tab canary (140.8s). Exact browser source + versioned PCK matched, Jump6 6×80px all frames DRAWN and PRESENTED, physical one F+G jump and landing/no additional punch or kick, Idle12/Walk4/Punch4/Kick6 regressions PASS.
- Fixes validated: cap source pose by rendered count to prevent slow WebGL skipping first pose, bounded grounded visual tail finishes last pose without modifying real jump altitude/physics, use immediate G-first then F overlapping key event (hold both 65ms) instead of artificial F lead. No behavior relaxation. File checkpoint 00000036, owner personal visual review pending.

## 2026-11-29 — User-observed ~30min Jump6 turnaround root cause and config-only push isolation
- Owner's wall-clock is task-to-visible, not CI 2–3min. First Jump6 release parent 46235070438 (06:47:31Z) through final parent 46236202011 (07:06:18Z) = 18m47s just within release/retry window; initial art prep adds more time. Four failed child releases before success: 46235085170/46235447976/46235739328/46235978647. Native tests were not sufficient to catch low-FPS WebGL skipped first/last frames and an artificial Playwright F-first gap accidentally triggered punch.
- Critical workflow waste: a PUBLIC `push` editing browser QA or CI scripts also built and DEPLOYED the last approved source, overlapping owner-approved request. Change Public build.yml so push only runs `preflight`, put it in isolated `beast-arena-public-config-qa` group, skip Godot+Pages+full Chrome on config pushes, restrict Pages upload to explicit manual deploy; preserve one-file exact SHA approved release and all native/Pages/real-Chrome gates. Static `ci/validate.sh` asserts that boundary. Checkpoint 00000037 tracks actual first push verification.
- Outstanding future optimization: test slow WebGL render cadence and strict F+G frame order locally in CI BEFORE deploying; include actual task-to-user timing. Never claim 50% improvement without a measured new task.

## 2026-11-29 — Real native low-FPS Jump6 fail-closed predeploy QA

- Trigger: a single new `qa_requests/YYYYMMDD-SHA8-name.json` file on Public main, containing only `schema_version:1`, exact 40-hex `private_source_sha`, and `qa_scope:"LOW_FPS_NATIVE_NONDEPLOY"`. No approval/deployment is implied. A separate `.github/workflows/native-sprite-low-fps-qa.yml` uses PUBLIC read-only checkout + PRIVATE exact SHA readonly checkout, installs pinned Godot 4.7.2, imports real isolated Physics V2 scene, runs `tests/base_jump_low_fps_smoke.gd`. It has no Pages, Web export, artifact upload, workflow dispatch or ability to deploy.
- The source test instantiates REAL playable Godot CharacterBody3D and Sprite3D, feeds real Arcade V2 G+F input through demo._input, keeps 60Hz physics while sampling only at 5/10/20/60 fps with actor._process disabled; calls common production `acknowledge_base_jump_drawn` after actual sampled Sprite3D pose. Checks [0..5] order, source 80px pivots, shadow on physical ground, exactly one jump/landing and zero phantom strike, Idle12 restored after bounded visual tail. Native sparse-frame proof is NOT actual GPU draw, which remains required separately in canonical Chrome release.
- Approved sprite build.yml now invokes the same native test STRICTLY **before** Web export, Pages upload and real Chromium. `ci/validate.sh` static assertions + QA-request unittest ensure build-gate order, immutable source, and no unauthorized QA deploy. A source/test/metadata failure cannot publish a new Web PCK.
- Previous verified config push isolation #46237328237 took 15sec, preflight only and Pages SKIPPED. The new QA-only run needs terminal status for exact Private SHA before claiming native PASS; no new owner-art release just to verify CI.
- User baseline ~30min to see new sprite; release+retries alone 18m47s on Jump6. The 50% task-to-owner-target remains UNMEASURED until a subsequent actual owner-approved sprite and personal device receipt.

## 2026-11-29 — Native slow-fps gate terminal QA evidence
- Public CI config commit `0cde69d01e496594c630c646c7f22d41d800fbbb`, preflight-only #46238282495 TERMINAL SUCCESS, build/Pages SKIPPED.
- First exact native-only request #46238321277 FAILED early due missing shared draw API in Private source; no deploy. Fixed target `03f89029d823ecacff8b12cdb99b86750e9689ab`.
- Second exact native-only request #46238439232 TERMINAL SUCCESS in 34s. Godot real scene motor remains 60Hz, renderer sampled at 5/10/20/60 FPS; each had [0..5] ordered 80px poses, jump=1, land=1, max height ~1.098m, no extra F/G attack, fixed ground shadow, Idle12 restored. Full build.yml now blocks Web export/Pages on this native test; QA-only workflow never deploys.
- This proves a formerly late native/scene failure can be caught before export. True slow GPU/browser Chrome still requires actual owner-approved deployment; user task-to-own-device <=15min target not yet measured. Checkpoint 00000040.

## 2026-11-29 — Parallel real native rate workers (checkpoint 00000041)
- Implementation Public4217199b, compatible test-only Private45a3784b. Native helper `python3 ci/run_native_sprite_rates.py --project game/experiments/physics_v2` (pipeline/ prefix in build.yml) starts four actual Godot processes, strict single-rate result and 60Hz assertion, separate logs, joins all, fails closed on any error/timeout/nonzero/missing or wrong evidence. Ordinary QA parallel only; `benchmark-*` validated QA filename opts into original serial baseline then parallel on same source/runner; no deployment permission.
- Actual config #46239226111 SUCCESS15s (preflight including10 adverse tests; build/Pages SKIPPED). Actual SAME-source/runner benchmark #46239263947 SUCCESS29s: serial8.797s, parallel2.413s, saved6.383s/72.6%; same physical altitude1.09806847572327m and all six poses at5/10/20/60fps; real invalid rate7 rejected. Normal QA #46239337862 SUCCESS23s total, native2.409s, benchmark-only step correctly SKIPPED. Previous total34s vs23s are separate runner samples; controlled comparison applies only to native test interval.
- Source/default serial harness kept, authored art/production gameplay/physics unchanged. No Web export or Pages deployment. Manifest before/after still6acfa78c, pipelinea7c06eef, build46236217788, PCK671f6788867070add7e6. Full task→owner-device50% not measured; next genuine approved sprite must exercise helper in full build/Pages/canonical Chrome and capture task start+owner Shift+F8 receipt. No new art task or permission blocker; all workflows triggered here terminal SUCCESS. Detailed checkpoint00000041.


## 2026-11-29 — Jump first-four approved owner cut, pre-release setup
- Owner selected only original Jump6 source cels 0,1,2,3 for actual F+G jump. Keep original six-cell PNG archived and SHA-pinned; never select original cels4,5 in the active 4-pose playback. Real 60Hz motor/collision, Idle12/Walk4/Punch4/Kick6 are unchanged.
- Public preflight checks source6/active4 metadata/runtime, real Godot native 5/10/20/60 FPS each exactly [0,1,2,3] with jump/landing/no stray attacks/Idle12, canonical no-query Chrome and preopened tab actual four drawings plus zero 4,5. One-file owner release required before claiming deployed. See checkpoint 00000042.

## 2026-11-29 — Animation Debug mouse QA letterbox fix
- OBSERVED: full release #46262422491 built game, original Jump4 real native 5/10/20/60fps PASS, Pages deployed, canonical normal animations PASS; Chrome gate failed when trying to CLICK the new Animation button. Actual failed screenshot: game canvas 1200x800, content centered 1200x675 with black bands y<62.5, visible Animation button at y72..110. Old Playwright Y calculation was 34 (black band). This is a proven QA-coordinate bug; not evidence of broken game button. Parent #46262403624 failed only downstream of child failure.
- FIX: map 960x540 Godot viewport to canvas via scale=min(width/960,height/540), add centered letterbox offsets. Keep genuine browser mouse events. Add live Chrome-only push QA when this one file changes, without rebuilding or redeploying already-published source; require real current manifest and Debug UI. Test normal URL and ?anim=1.
- Status: awaiting real live browser job; never infer E2E PASS from Pages PASS.

## 2026-11-29 — F6 Animation Debug / ?anim=1 LIVE independent browser PASS
- GAME PRIVATE source `bfc96f8811488647ea0aadee226e0c6f26b9abae` was compiled and PUBLIC Pages deployed by run [#46262422491](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46262422491); source SHA and immutable pack confirmed in browser release manifest. Its original full release ended FAILURE because canonical Chrome click test used independent X/Y scale without Godot centered letterbox offsets. Real failed screenshot shows visible button near x1030..1187 y72..110 while computed click landed in black band (y~34). Parent #46262403624 failed because child failed. Never interpret first overall FAILURE as lack of deployed game.
- Public browser map fixed using uniform aspect ratio+letterbox padding (commit `eaef50fe6fbfb3915a98c1e0872bf7864cb8ff25`). First rerun #46263332252 attempt2 independently FAILED at flaky unrelated F+G chord before reaching Debug UI, so it cannot prove Debug is broken.
- Added isolated browser-only live UI acceptance `ci/playwright_animation_debug.py` (no new game build) and CI trigger. Final [#46263541094](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46263541094) **TERMINAL SUCCESS**. Actual log: `ANIMATION_DEBUG_LIVE_CHROMIUM_PASS: ?anim=1, actual buttons, Jump4, restored 60Hz`. Artifact `beast-arena-browser-screenshots` includes `animation-debug/direct-open-25pct.png`, `jump-frame-4.png` and `result.json` with `status=PASS`, all five checks: direct URL auto-opens 25%, real pointer opens frame mode and freezes game, Jump4 original frames0–3 only, button restores 100%/60Hz, canonical no-query normal. Screenshot visually inspected, game character and panel visible.
- Public browser-only validation only, does not rewrite or redeploy game; original in-game actual Pages build remains source bfc96f88. Owner personal-device visual acknowledgement remains pending. No current external blocker for debug user test.

## Actual deployment evidence — 2026-11-29
- PRIVATE `a6d7865d41b3d45faee35f8f8d367d5446646547`; PUBLIC single authorized request `cefd7ada5c66550d060e6108b3db506c14144d4e`. Canonical reviewed game: `https://ngocnhanvo.github.io/beast-arena-actions/physics-v2/?anim=1`.
- Child [#46269395125](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46269395125) terminal **SUCCESS** — static preflight, strict Godot import, `BASE_JUMP_IDLE_SKIN_MATCH_PASS` (brighter warm skin while dark outline pixel-identical to prior owner-approved result, archived source frames4/5 intact, all four actors and F6 use same texture), grounded frame2 physical Jump4 smoke, parallel 5/10/20/60fps all PASS (same 1.09806847572327 m peak), Pages deployment, `ANIMATION_DEBUG_CHROMIUM_PASS`, canonical real Chrome `CANONICAL_BASE_VISUAL_INPUT_AND_DRAW_PASS`.
- Parent [#46269376076](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46269376076) terminal **SUCCESS** — new exact source loaded into an already-open Chrome tab; `SPRITE_LIVE_TAB_CANARY_PASS run_id=46269395125 visible_seconds=75.2`. Previously unresolved synthetic F+G canary **PASSED** in this actual release, with no relaxation of gate.
- Owner has already approved the outline, but has **not yet viewed/approved the NEW skin tone** on their own device; do not mark visual art complete without that acceptance. Scope complete technically; owner aesthetic sign-off is next.

**Trạng thái: PARTIAL — chưa hoàn tất nghiệm thu màu da trên máy chủ dự án.**

## Terminal release evidence — 2026-11-29
- First attempt PRIVATE `0101731d11ffc799ec7226396fab0dc9c707c87b`, Public request `add17280c7ca44a6e7bf35992508871f0d9e67ad`, parent [#46272220997](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46272220997), child [#46272245393](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46272245393) **FAIL** only in the added combined Godot assertion `CHARACTER-SCALE-315`; Pages SKIPPED. Diagnosis in the follow-up proves that the incidental `opaque_outline_pixels>200` threshold was invalid: `visible_outer_edges=0` because painted outer silhouette pixels have sub-unity antialias alpha. The requirement is **exact per-pixel source alpha** (including antialiased pixels), not a made-up count of fully opaque outer-edge pixels. Preserve this as a historical FAIL, do not erase it or weaken the real alpha guard.
- Exact corrected PRIVATE release `fe2d0d12b8c372d016090137d96c2c330cedcfb9`, authorized one-file PUBLIC request `6eef0004cf515a6991448925520f2d1be78734c1`, parent [#46272384866](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46272384866), child [#46272404964](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46272404964): **both terminal SUCCESS**.
- Real native log: `BASE_JUMP_CRISP_ALPHA_DIAG: changed=5394 brightened_skin=3930 preserved_rgb=true exact_alpha=true visible_outer_edges=0 shared_f6=true`; `BASE_JUMP_CRISP_ALPHA_PASS` confirms every active Jump4 pixel retains source alpha while RGB outline/skin is preserved, two archive source poses identical, all four fighters and F6 share identical derived atlas; `BASE_JUMP_IDLE_SKIN_MATCH_PASS`. Native 5/10/20/60 FPS each `BASE_JUMP_SPARSE_RATE_PASS`, 1 jump and landing, identical 1.09806847572327m maximum altitude, no phantom attacks, original Idle12 restored; `ANIMATION_DEBUG_NATIVE_PASS` 25% physics equivalence.
- Pages deployment job terminal SUCCESS; real Chrome `ANIMATION_DEBUG_CHROMIUM_PASS` (mouse, four actual 80px poses, exit to 100%) and `CANONICAL_BASE_VISUAL_INPUT_AND_DRAW_PASS` exact no-query URL. Parent preopened-tab `SPRITE_LIVE_TAB_CANARY_PASS run_id=46272404964 visible_seconds=100.46`: actual already-open Chrome refreshed to this exact source.
- New compiled revision is LIVE at the owner's single canonical `https://ngocnhanvo.github.io/beast-arena-actions/physics-v2/` and optional `?anim=1` visual review. Source original Jump6 PNG/hash, body size, 60Hz physics, foot contacts and skin/outline RGB are unchanged. Only jump-derived outline alpha is restored to original. Owner personal-device **visual sharpness confirmation remains pending** and must not be replaced by any technical green.

**Trạng thái: PARTIAL — chưa hoàn tất nghiệm thu trực quan trên máy chủ dự án.**

## 2026-11-30 — Skeleton Studio stand-alone Pages path and no-game-rebuild release
- Owner authorized publishing isolated six-frame skeleton editor without changing approved game. PUBLIC `static/skeleton-studio/index.html` is a sanitized copy of Private Draft PR #22 HTML; no embedded PRIVATE Idle preview. The user can select a local PNG reference in the browser and export JSON locally.
- One-shot Pages workflow `.github/workflows/deploy-skeleton-studio.yml` restores exact previously deployed official Pages artifact #15314955570 from approved game run #46272404964. It asserts `physics-v2/index.pck` and approved game source SHA in `release.json`, adds `skeleton-studio/index.html`, uploads complete Pages package then deploys. [#46343812398](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46343812398) terminal SUCCESS.
- Dedicated HTTP check `.github/workflows/verify-skeleton-studio-live.yml` [#46343913195](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46343913195) terminal SUCCESS: editor HTTP 200, game HTTP 200 and release.json exact approved source SHA HTTP 200. Browser drag interaction and pose fidelity still require owner visual QA.
- Future **manual approved game** Pages deploys copy `pipeline/static/skeleton-studio/index.html` into `game/build/web/skeleton-studio/index.html` before `upload-pages-artifact`. Do not bake Private source sprites into Public Pages. No Kaggle pipeline.
- Published editor: https://ngocnhanvo.github.io/beast-arena-actions/skeleton-studio/ ; approved game: https://ngocnhanvo.github.io/beast-arena-actions/physics-v2/ ; checkpoint `docs/checkpoints/2026-11-30-00000050-skeleton-studio-pages-live.md`.


## 2026-11-30 — Skeleton Studio V2 static Pages deployment (no game rebuild)
- User requested arbitrary frame count, per-frame stance anchors and user-created joint hierarchy. Old Studio V1 hardcoded six frames and stance enum; do not implement future frame features on V1.
- Public Studio V2 uses static `static/skeleton-studio/index.html` + `editor-v2.js`. Both must be copied for a dedicated editor-only deploy and for future explicit game Pages deploy (`build.yml`). The editor-only workflow restores immutable approved Pages artifact #46272404964 and verifies pinned Physics V2 source `fe2d0d12b8c372d016090137d96c2c330cedcfb9`, so editing the public UI does not change game PCK.
- Real Pages deploy [#46360980695](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46360980695) terminal SUCCESS, independent HTTP check [#46361013601](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46361013601) terminal SUCCESS. Source audit showed all 95 referenced element IDs exist and no bundled private PNG/external fetch.
- Editor currently supports free-position branching, **not a full constrained FK/IK animation solver**. Multiple stance anchors are per-frame; actual animation art and per-device usability remain owner-review. No Kaggle workflow.
- Pitfall: passing a static HTML HTTP 200 alone fails to detect a missing companion `.js`. Future health checks must require both files and the preserved Physics V2 release receipt. See checkpoint 00000051.

## 2026-11-30 — Skeleton Studio library folders / backup
- Public editor now adds `library-v1.js` (must load BEFORE `editor-v2.js`) with 3-level browser-local Project / Character / Animation storage. Each animation keeps separate full 80x80 skeleton JSON including dynamic joints, frame list, and stance contact anchors. Switching autosaves active clip first.
- Export ZIP is a portable archive of real `Project/Character/Animation.json` files plus `skeleton-library-backup.json`. Import ZIP or backup JSON ADDs new folders under new identifiers; single animation JSON import still handled by editor.
- Browsers do not let static GitHub Pages create persistent folders on the hosting server: localStorage is per browser/device, so recommend regular ZIP backups. No GitHub auth, private art, or server data upload.
- When deploying static editor, package HTML, editor JS and library JS; check all three are HTTP 200 with expected markers while pinned original approved game receipt stays unchanged. Beware false-positive early HTTP checks against old Pages, require new library HTML and JS markers and terminal deployment.
- See checkpoint `docs/checkpoints/2026-11-30-00000052-skeleton-project-library.md`.

## 2026-11-30 — Skeleton Studio bone draw depth / owner camera semantics
- Anatomical orange = right and blue = left, immutable ID/color. This is NOT a z-order rule. Public Static Studio previously drew bones in joint declaration order, causing side limbs to visually cross in the wrong order.
- Public editor V2 now separates each segment's depth from anatomical identity: current animation `nearSide` defaults to `right` (BLUE -1, neutral GRAY 0, ORANGE +1); `frame.boneLayers[childJointId]` overrides draw order for a single frame within -2..2. Click segment or select child joint, then choose depth in inspector; `auto` clears just that override. Drawing sorts full colored segments AND visible joint endpoints. Invisible joint-hit SVG nodes preserve drag interaction but are stripped from exported SVG/PNG.
- Legacy V2/JSON documents lacking `nearSide` or `boneLayers` remain valid; the project/character/animation library + ZIP backup is unchanged. No game physics/art/source modified.
- Dedicated Pages static deploy restores immutable approved #46272404964 game artifact; live HTTP verification requires new exact `cameraNearSide`, `boneLayer`, `defaultBoneLayer`, `effectiveBoneLayer` markers to rule out stale content. Verify Pages deployment and live-marker job both terminal SUCCESS; a config-push preflight alone cannot prove publication. See checkpoint 00000053.
- `autocheck:false`: editor owner visual/usability acceptance remains pending; game/animation E2E and art approval not part of this change.

## 2026-11-30 — RUN six editable skeleton poses loaded inside browser-local Studio clip
- Owner corrected output medium: do NOT draw an unrelated contact-sheet image; author real editable 80×80 rig frames inside `/skeleton-studio/`, existing `Beast Arena / Base Character / run` animation.
- GitHub Pages is static; a Github commit cannot directly write the owner's localStorage. PUBLIC `run6-template.js` supplies an original reproducible FK arms / analytic IK knees + planted-foot world-lock guide; `editor-v2.js` exposes `loadRun6` button scoped only to active clip named `run`. On user confirmation it replaces just that clip's frames, keeps custom joints, saves through SkeletonLibrary, and leaves other clips untouched. On persistence failure the in-memory state is restored. Full-library ZIP backup is recommended before overwrite.
- Six frame tags: RIGHT_CONTACT, RIGHT_LOAD, NO_STANCE_RIGHT_TOE_OFF, LEFT_CONTACT, LEFT_LOAD, NO_STANCE_LEFT_TOE_OFF. Root advances 10 world px per sample; right foot frame1–2 and left foot frame4–5 are world-locked. Each frame has 90ms default duration, correct orange right/blue left identity; no sprite skin/approved artwork.
- Editor static deploy and future full approved game Pages payload now include `run6-template.js` in addition to HTML + editor + library. HTTP verifier requires specific `loadRun6` / `BeastRun6Template` markers and separate JS URL, not merely 200 from stale editor HTML.
- Never treat PUBLIC source commit or Pages PASS as proof the owner's local browser `run` has been populated; they must click the button. `autocheck:false` leaves art and gameplay acceptance to owner. See checkpoint 00000054.

## 2026-11-30 — GitHub-backed shared AI skeleton workspace (agent delegations)
- Root cause: GitHub Pages is a static site; `localStorage` belongs only to the user's browser, so even a GitHub-connected assistant could not operate the user's existing `run` directly. Chat image / one-time button imports did not meet the owner's request for repeatable agent delegation.
- New canonical PUBLIC skeleton workspaces live at `static/skeleton-studio/agent-workspaces/index.json` and individual `agent-workspaces/<project>/<character>/<animation>.json` files; a stable `beast-arena/base-character/run` entry contains editable draft RUN6 (stance right F1/F2, left F4/F5). Data schema is the existing editor v2 schema; no frame-count limits. A remote agent with GitHub Contents write can create/update files using observed SHA and update the manifest; the user-facing page consumes the GitHub Pages JSON.
- Browser integration `agent-sync.js` loads catalog, imports owner-confirmed remote document to the matching local project/character/clip, optionally follows published updates every 30s while tab visible, and **refuses to overwrite local edits when both sides changed**. Owner can optionally PUSH via GitHub Contents API with a short-lived, repo-only fine-grained token kept only in input/memory (never stored/logged or sent to assistants). This is not account OAuth or a private backend.
- Workflow `deploy-skeleton-studio.yml` now verifies/manifests and packages HTML, library, run template, editor, agent sync and complete agent-workspaces directory along with immutable approved Physics V2 artifact. `build.yml` retains all these files in a future explicit game deploy. `verify-skeleton-studio-live.yml` checks exact hosted editor and current dynamic manifest entries, not a fixed six-frame rule.
- Source/agent manual guide: `docs/architecture/SKELETON_AGENT_WORKSPACE_PROTOCOL.md`. Public visibility means no private art/token. Do not claim owner's browser copied or saved remote data until they choose "Mở bản AI" for initial link. No automatic owner visual approval with `autocheck:false`.
- Initial deploy [#46369782489](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46369782489) terminal SUCCESS, strict live AI assets [#46369800969](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46369800969) terminal SUCCESS (exact HTML/editor/agent JS/manifest/run JSON/game receipt). Later generic count/catalog verifier update `812cf9fd` requires a fresh verify result, tracked in checkpoint 00000055.

## 2026-11-30 — Studio workstation viewport layout
- User desktop screenshot (1667×896) demonstrated a global scrolling editor: controls appeared midway down page while canvas above viewport was no longer visible (large empty center). Real root cause in static HTML/CSS: `.layout` only had `min-height`, side panels grew with content and scrolled BODY instead of independently.
- FIX: `static/skeleton-studio/index.html` desktop body `height:100dvh;overflow:hidden;display:flex;flex-direction:column`, viewport-sized 3-column `.layout`, each aside with independent `overflow-y:auto` and `overscroll-behavior:contain`, stage dimension limited by viewport height. The main SVG stays visible as left/right tool panels scroll; centered `#frames` horizontal scroll strip under canvas keeps frame switching immediately accessible.
- Agent panel uses collapsed `<details>` but `#agentStatus` remains outside so AI-conflict/status is always visible. IDs and event handlers were preserved. Missing Idle thumbnail hidden until image loaded; helper text made optional/collapsible; under 821px restores stacked canvas-first page with natural scrolling.
- New strict live HTML gate searches `frame-grid frame-strip`, `agent-fold`, `100dvh`, `overscroll-behavior:contain` before declaring Pages success. No JS, skeleton pose, private art, Physics V2 game or GitHub workspace JSON altered; user `autocheck:false` handles manual viewport acceptance.
- Checkpoint: `docs/checkpoints/2026-11-30-00000056-studio-viewport-editor-layout.md`.

## 2026-11-30 — Skeleton Studio per-limb depth order + quick toolbar
- Owner screenshot 07:09 showed orange right arm drawn behind orange right leg and specified desired occlusion: RIGHT ARM over RIGHT LEG, LEFT LEG over LEFT ARM, with gray torso between. Previously camera-side default gave each same-side arm/leg the SAME depth and broke tie by joint declaration order, so orange leg was always painted over orange arm by accident.
- Correct new depth model for `nearSide:'right'`: left arm -2, left leg -1, center torso 0, right leg +1, right arm +2. `nearSide:'left'` reverses it symmetrically. Only defaults changed; explicit `frame.boneLayers` overrides still take priority, anatomical side/color and FK/IK skeleton coordinates untouched. Custom descendants of standard shoulders/knees inherit the corresponding limb's automatic depth.
- Editor now presents `quickDepthPart`, `quickDepthLayer` and `quickDepthApplyAll` immediately above canvas, for one chosen limb group, with per-frame override or all-frames application (confirmation, single undo). Detailed 05B per-segment inspector remains in right panel. Auto dropdown shows resolved depth.
- Studio JS `0fefbd45` / `d547662b`, HTML `dd5a73a3`, strict live verifier `65f83ebc`. Existing RUN agent workspace JSON has no explicit overrides, so updating the renderer automatically corrects all six poses without modifying browser-local saved pose geometry. User `autocheck:false`: no autonomous visual art acceptance. See PUBLIC cp00000057.

## 2026-11-30 — Drag rendered limbs on Skeleton Studio without leaking private artwork
- Owner can now upload a **local** JSON skin pack of separate masked Idle body parts; no remote fetch, no credentials or embedded PRIVATE imagery. Public source `static/skeleton-studio/skin-adjust.js`, HTML mode button `skinModeToggle`, canvas `skinOverlay`, right panel `skinModePanel`.
- Pose dragging edits the actual Skeleton Studio v2 JSON joints of the active frame only, respecting fixed right/left labels and planted toes; reuses existing bridge `applyRemote` as one Undo/autosave action after pointerup. Art dragging edits per-frame `skinParts[partId]` offsets, rotation and scale independently of bones. Rendering uses a private local part pack in browser localStorage; future agents see exported JSON but not unsynced source PNG cutouts.
- Flat contact-sheet PNGs cannot be auto-layered. The PRIVATE pack `art/skins/base_human/idle_parts_local_editor_pack.review.json` belongs in PRIVATE only, exists also in owner Library/Sandbox. Cutout pack lacks occluded surfaces, so manual pose fixes do not imply visual/production approval.
- PNG/atlas output is Canvas2D composition `async function rasterize` and `ctx.drawImage(cache[id].img`, avoiding browser restrictions on nested PNGs inside serialized SVG-as-image.
- Important CI incident: verifier #46397647194 terminal green but checked previous 17,309-byte skin JS just before latest 17,271-byte asset propagated; workflow guard was strengthened at `0e87473b` to require new Canvas2D marker and avoid stale Pages false-green. New strict live run must be checked separately. Editor-only deploy #46397647226 completed SUCCESS and restored same approved Physics V2 PCK 1,061,492 bytes.
- No native game build, canvas drag owner approval or visual art QA under `autocheck:false`. Checkpoint cp00000058.

## 2026-11-30 — Fix skin editor onboarding and SVG-only preview
- **User screenshot:** private pack file selected and skin mode button says `Về xương`, but underlying frame is just faintly visible, part picker empty, while right sidebar heading says 07 then immediately 04. Visual issue is a code UX bug, not proof of corrupted 15-part model. The private JSON had correct schema and 15 embedded 72×88 PNGs readable by PIL.
- **Verified source defect:** `skin-adjust.js` allowed skin mode ON with `pack===null`, fading SVG skeleton to .28 and leaving empty overlay; no progress feedback for asynchronous part decoding, status hidden at bottom of right panel. Nested `<svg><image data:...>` is a browser compatibility risk (not proven cause); solved via direct Canvas2D preview.
- **Solution:** center `skinQuick` displays local picker/readiness/error beside the canvas; 15 PNGs are fully decoded before enabling, Vietnamese part labels appear, and skin images are painted on `#skinPaint` using the same Canvas2D transforms as PNG exports. Transparent SVG `#skinOverlay` only handles hit-testing/guides. Refuse skin mode without pack; clicking toggle with no model opens picker. Automatically scroll right sidebar to controls after successful load. Side-panel order corrected to 04/05/05B/06/07 skin/08 export.
- **Source:** PUBLIC HTML `bb8c52c9`, JS `287008f2`, editor-only CI `1076cad1`, strict live HTTP verifier `728dda45`. Site retains unchanged original Physics V2 PCK.
- **Real evidence:** editor-only Pages [#46400559236](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46400559236) terminal SUCCESS, stage 141785852134 and publish 141785973651 PASS, `SKELETON_SKIN_ADJUST_JS_BYTES 20222`, `APPROVED_PHYSICS_V2_PCK_BYTES 1061492`. Strict live HTTP [#46400609891](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46400609891) terminal SUCCESS, HTML 30872 bytes and JS 20222 bytes with new markers, game and release receipt PASS.
- **Limit:** owner autocheck:false. No user drag test or art visual pass, native Godot QA, runtime game deploy. Remaining skin pack is draft/occluded-limb ART FAIL; separate character model work needed.
- **Next:** user reloads Studio, loads their PRIVATE pack from local file directly beside stage, sees `15 mảnh · đã sẵn sàng`, chooses `Căn da` for art offsets or `Sửa tư thế` for actual joints; if failure, captures exact top status text. Checkpoint `docs/checkpoints/2026-11-30-00000059-skin-editor-onboarding-canvas-preview.md`.

## 2026-11-30 — Prevent validatePack() TDZ on owner-local 15-part source
- Owner screenshot UI: `Không mở được model da: Cannot access 'value' before initialization`; exact root cause was function param `value` shadowed by `for(const value of Object.values(value.restJoints))`. RHS resolves the inner lexical `value` in TDZ. This is a PUBLIC source bug, not invalid PRIVATE model JSON.
- Fix PUBLIC `skin-adjust.js` `80fee1e3`: inner loop variable `restPoint`; only refactor scope, preserves rig/art/game. User's uploaded PRIVATE pack inspected structurally: 15 source parts/15 rest joints/canvas [72,88], `USER_LOCAL_SKIN_PACK_STRUCTURE_PASS`. No private pixels, screenshots or credentials committed into PUBLIC.
- Regression `ci/skin_pack_validator_smoke.cjs` `552627aa`: extract real `validatePack` source, run Node against synthetic valid part, illegal joint + malicious image URL. Run from editor-only deploy workflow `3f8eb843`, logs `SKIN_PACK_VALIDATOR_REGRESSION_PASS`.
- Strict live verifier `a385043` checks corrected iterator and rejects stale shadowing; [#46402060543](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46402060543) terminal SUCCESS, Skin JS exact 20247 bytes and unchanged game receipt. Pages deploy [#46402033140](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46402033140) terminal SUCCESS with staging and publish jobs PASS; PCK remains 1061492 bytes.
- Next: owner reloads, selects SAME private JSON, expects 15 parts ready and visible; user decides visual/drag acceptance, source Idle cutouts remain ART FAIL for hidden body surfaces. Checkpoint `docs/checkpoints/2026-11-30-00000060-skin-pack-tdz-validation-fix.md`.

## 2026-11-30 — Visible Idle mask scraps cannot create RUN anatomy
- User screenshot `image(20261130-112724).png` showed loaded skin but grotesque RUN6 figure (oversized-looking head, detached arms/legs, torn shorts, large artifacts). PRIVATE original 15 PNG masks were decoded locally: left forearm 5 opaque pixels, left shin 4, right shin 5, right forearm 26 vs head 549. One screenshot Idle segmentation recovered only visible surfaces. No affine transform can invent hidden anatomy; blur from upscaling 72×88 source to 600px compounds the art defect. Source itself was `DRAFT_ART_FAIL_NOT_PRODUCTION`. Motion JSON and contacts were NOT faulty.
- SOURCE FIX: generic PUBLIC `static/skeleton-studio/skin-adjust.js` `9ec22d9b` checks critical two-joint limb mask alpha coverage (<32 pixels at alpha≥128) **after** decode and marks incomplete, does not auto-enable skin, shows named missing parts near canvas, requires explicit confirmation to view draft or export PNG with `DRAFT_INCOMPLETE` filename. Valid model art is NOT automatically certified by passing the check. PRIVATE PNGs remain PRIVATE.
- REGRESSION: `ci/skin_pack_validator_smoke.cjs` `c5e3407e` tests synthetic incomplete+complete mask coverage and source validator; stage log `SKIN_PART_COMPLETENESS_GUARD_PASS`. LIVE MARKER `c8b51a69` requires shipped check and draft guard; no stale cached JS.
- RELEASE: editor-only Pages [#46410007127](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46410007127) terminal SUCCESS, stage/publish PASS, unchanged approved Physics V2 PCK 1,061,492 bytes; strict new-source HTTP [#46410039648](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46410039648) terminal SUCCESS, hosted skin JS 23,517 bytes and game receipt preserved.
- **Next is actual art authoring, NOT more skeleton UI:** complete canonical vector limb/hip/shoulder/foot shapes from approved PRIVATE Idle master, fill hidden surfaces, establish anchors, review Idle parity, then retarget owner RUN6. No art PASS / game deploy from source CI; `autocheck:false`. Public cp00000061, private cp00000056.

## 2026-11-30 — Pose Studio Base Idle12 owner-preview-only deploy
OBSERVED: user approved initial standalone 3D editor UX and requested actual Base Idle built with it. PUBLIC `e659dbb5` changed only Pose Studio HTML and documentation; no new Private sprite or Web PCK. Safe editor-only Pages #46453938888 terminal SUCCESS, original PCK exact SHA256 `d2a34cf5c25a1ad369f20780902174042908db537a4d7af1a7b4b11743495626`. Initial generic hosted verification #46453938946 terminal SUCCESS did not assert the NEW idle code; fixed by adding explicit hosted checks for `idleBreath(t)`, `exportIdleSheet(tile)`, `selectPreset("idle")`, both idle export buttons in PUBLIC `91650c6f`. Subsequent hosted #46454086989 terminal SUCCESS; `PAGES_LIVE_POSE3D_PASS HTTP_200 bytes_checked=24872`, game/receipt HTTP200. Config #46454087040 terminal SUCCESS. Lesson: static HTTP 200 without an exact NEW feature marker can falsely accept a stale site because Pages propagation is eventual; pin checks per deployed feature. Geometry remains unapproved 3D draft, does not replace old approved Base art. Owner autocheck:false checks manually.

## 2026-11-30 — Pose Studio joint-limit hard stop, editor-only rollout
OBSERVED: owner asked for ON/OFF hard stopping of backwards elbows and twisted knees. PUBLIC commit `b6de3619` adds 15-joint clamp shared by TransformControls, sliders, presets, imports; leverages local hinge axes right/left elbow Z=0..155, knee X=0..135; avoids a new gameplay physics model. Stage/publish run [#46455884114](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46455884114) terminal SUCCESS; Pages restoration preserved approved immutable PCK gate. Strict hosted run [#46455884253](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46455884253) terminal SUCCESS after 4 transient stale-HTML retry markers `POSE_STUDIO_JOINT_SWITCH_NOT_LIVE`; new live HTML HTTP200 29090 bytes, old game and receipt HTTP200. NOTE: Static code markers prove deployed feature availability, not real mouse behavior or human anatomical correctness; owner `autocheck:false` must test. LESSON: clamp synchronous in each user input path, disabled gizmo axes for true editor hard stop, import must never relax a user-selected lock; avoid claiming full biomechanical solver.

## 2026-11-30 — Pose Studio local hinge drag: full-gesture hard stop
OBSERVED via pinned Three.js r180 TransformControls source: pointerMove rewrites quaternion from mouseDown start on every move; world-space default and bounded Euler re-clamp alone make continuous multi-revolution drags ambiguous. PUBLIC d0847e1 locks gizmo into local space, accumulates signed pointer angle with ±180 unwrap relative to mouseDown start, clamps selected local Euler axis to configured hinge range before the next render, clears session on mouseUp/joint change, pauses animation on limit toggle. PUBLIC editor-only Pages #46458306605 stage/publish SUCCESS; strict hosted #46458306535 SUCCESS after 4 expected stale-HTML retries; new Pose Studio HTTP200 31060 bytes, game/receipt HTTP200. No private art/pixels/game PCK changed. `autocheck:false`: source/hosted marker PASS does not certify actual human joint-drag experience; user verifies on device. No browser QA or artist approval claimed.

## 2026-11-30 — Pose Studio custom base motion, frame baking and overrides
Owner authorized keeping their edited pose while playing animations and then editing wrong frames individually. PUBLIC a923ead1 added a standalone pure-math JS module `static/pose-studio/motion-workshop.js` and UI frame editor, plus explicit allowlist copy to Pages. `poseFor()` previously reset full joints; new custom mode stores base pose separately and computes procedural preset displacement from t0. Bake generates 6/8/12 frames and sparse per-motion manual overrides, with save/reload JSON v2 and backward v1 import. Editor-only deploy #46462484886 terminal SUCCESS, PCK SHA256 d2a34cf5c25a1ad369f20780902174042908db537a4d7af1a7b4b11743495626 unchanged. Strict hosted #46462485689 terminal SUCCESS after three expected stale-HTML retries; Pose Studio HTTP200 40696B, new motion module HTTP200 3496B, game/receipt HTTP200. Source parse checked; no real visual/keyframe UX acceptance and no new game build (owner autocheck:false). LESSON: any additional JS module in PUBLIC static editor requires explicit Pages copy plus independent hosted URL check, not just HTML deployment.

## 2026-11-30 — Hand mesh presets and discrete per-frame persistence
Owner screenshot exposed old wrist placeholders: `for(let k=-1;k<=1;k++)ball(wrist...)` gave three protruding lumps rather than a readable fist. PUBLIC `4a14ee22` replaces with six original procedural hand mesh types per wrist (fist/palm/chop/claw/point/relax), independent right/left selectors, consistent wrist pivot, hidden meshes excluded from ray picking. Local pure-math module now preserves `hands` in pose snapshots, additive motion base, 6/8/12 baked frames, sparse frame overrides, safe JSON import and review-only sprite atlas. Older pose JSON lacking hands defaults to fist. Editor-only Pages [#46468362099](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46468362099) completed SUCCESS, game artifact SHA256 d2a34cf5c25a1ad369f20780902174042908db537a4d7af1a7b4b11743495626 preserved. Strict live [#46468362337](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46468362337) completed SUCCESS after four stale HTML retries, new HTML HTTP200 45356 bytes, hand-aware motion JS HTTP200 4209 bytes, game/receipt HTTP200. `autocheck:false`: code markers and delivery do NOT constitute actual thumb/fist silhouette or editable hand-frame aesthetic signoff.

## 2026-12-01 — Forearm axial roll for intuitive palm-up/-down buttons
OWNER screenshot: left wrist selected at X=50° max, palm remained face-down; source `JOINT_LIMITS.leftWrist.x=[-50,50]` restricted roll on a forearm modeled along local X. PUBLIC a37d4797 increased both wrist X axial limits to ±125 (other joint limits intact) and added anatomical left/right Ngửa/Giữa/Úp. Implementation projects world up/down onto plane perpendicular to current actual parent forearm X direction; solves local X roll for +Z palm face, warns if near vertical rather than silently twisting shoulders, retains Y/Z and calls markFrameDirty for existing frame/JSON persistence. Editor Pages #46470769725 terminal SUCCESS with unchanged PCK SHA256 d2a34cf5c25a1ad369f20780902174042908db537a4d7af1a7b4b11743495626. Exact hosted #46470769777 terminal SUCCESS after 3 stale-site retries, Pose Studio HTTP200 49171B and motion module HTTP200 4209B, game/receipt HTTP200. **No visual browser manipulation test or owner approval** (`autocheck:false`); data/math-driven palm-up may still require adjustment if user reports mismatch in 3D.

## 2026-12-01 — Verified hand-chirality fixes without changing approved game
Owner submitted screenshot of both palm meshes looking reversed after previous Ngửa/Úp update. Source inspection found six hand variants all put thumbs at local -Y even though finger axes were outward ±X. Original solver assumed universal +Z and ignored existing wrist Y/Z and whether desired palm-facing was actually achieved; blindly flipping one-side Z is not sufficient. PUBLIC source a08cf66a adds explicit side-specific anatomical local frames and +Y thumb placements, inner-palm crease visible only on actual +Z palm, and world-up/down wrist-roll solver based on resulting orientation with honest unreachable-angle messaging. Editor-only Pages #46474637791 COMPLETED SUCCESS with immutable approved PCK SHA256 d2a34cf5c25a1ad369f20780902174042908db537a4d7af1a7b4b11743495626. Strict hosted #46474637933 COMPLETED SUCCESS after two stale-site retries; Pose Studio HTTP200 52329 bytes, motion helper HTTP200 4209 bytes, old game/receipt HTTP200. Owner `autocheck:false`: static markers do not validate live appearance or usability; owner checks both hands in T-pose and guard angles.

## 2026-12-01 — Right wrist X +125 screenshot: semantic direction not a larger hard-stop
Owner saw LEFT hand acceptable but selected RIGHT wrist at X+125° with fist looking inverted, unable to rotate further. Source verified local X hard stop is ±125, but rotating more is not equivalent to orienting actual palm normal further toward world up. On default guard analytical quaternion math, best right-world-up occurs near X+87°; edited poses vary. Corrected UX in PUBLIC 20136096: selected wrist has immediate Ngửa/Giữa/Úp shortcuts (no scrolling below style library) and measured real palm world-up dot status, while preserving hard-stop and 15-joint art/JSON/clip states. Editor Pages #46476846919 terminal SUCCESS with immutable game PCK d2a34cf5c25a1ad369f20780902174042908db537a4d7af1a7b4b11743495626; exact hosted #46476846882 terminal SUCCESS after 4 expected stale-HTML retries; Pose Studio HTTP200/53944B, motion helper HTTP200/4209B, game and release receipt HTTP200. `autocheck:false`: technical source delivery not actual visual acceptance; owner to click Ngửa on right wrist and inspect actual view.

## 2026-12-01 — Root-cause right elbow sign, NOT hand mesh clone
Owner reported three side-view screenshots of right fist/palm that still appeared reversed after previous pronation fixes. PUBLIC source verified RIGHT forearm local -X and LEFT +X but both elbow hinges +Z 0..155. Opposite rest axial direction requires RIGHT Z=-155..0 to mirror LEFT Z=0..155. PUBLIC 33cc4326 corrects guard right 150→-150, walk/run 95→-95 and punch 150-141hit→-150+141hit, keeps accepted LEFT hand and mesh/palm normal. Owner JSON v1/v2 lacking new `rigProfile` migrates old positive rightElbow Z across current pose/base/baked frames/overrides, exports tagged corrected profile for no double-conversion. Editor-only Pages #46478691347 completed SUCCESS, game original PCK SHA256 d2a34cf5c25a1ad369f20780902174042908db537a4d7af1a7b4b11743495626; exact hosted #46478691326 SUCCESS after four stale-HTML retries, new Pose Studio HTTP200/55322B, motion helper HTTP200/4209B, game/receipt HTTP200. Owner `autocheck:false` must manually inspect right elbow and old JSON import. Never treat HTTP source-marker PASS as art or gameplay approval.

## 2026-12-01 — Owner screenshot REJECTS cp81 reversed elbow; expose semantic bend instead
Real owner image shows right elbow Z=-106° and entire arm extended behind torso, not just a palm orientation problem. Earlier cp81 switched right elbow from local +Z to -Z based only on forearm rest directions, **ignoring authored shoulder rotation and the resulting FK chain**. This hypothesis was wrong; do not conflate technical Pages PASS with biomechanical/visual approval. PUBLIC cp82 restores right elbow Z 0..155 with original +150 idle guard/+95 walk/run/+150-141hit punch, left side untouched. Added separate intuitive Gập tay phải/trái 0..155° sliders and Duỗi/Thủ shortcuts controlling elbow only, reflecting existing XYZ and persisting in custom base/clip frame overrides. cp81 JSON tagged `rig-elbows-mirrored-v1` is explicitly repaired from negative rightZ to positive across current/base/bake/overrides and retagged as positive-v2; original untagged files are not changed. Pages stage and hosted signature gates updated to reject obsolete sign. Preserve game PCK, do not run autonomous owner visual tests (`autocheck:false`). Owner review of right-hand mesh remains pending.

## 2026-12-01 — Terminal rollback of cp81 elbow inversion, semantic bend UI
PUBLIC `d6a29f3a` reverts rejected right elbow -Z to prior +Z on BOTH elbow hinges, restores original right guard/walk/punch values and adds direct independent 0..155° Gập tay phải/trái controls (Duỗi/Thủ shortcuts); changes propagate to current frame overrides and JSON via existing editor. Only JSON explicitly tagged as rejected cp81 rig is reverse-repaired from negative rightZ to positive on import across current/base/baked frames/overrides, older untagged files unchanged. Editor Pages #46483201231 terminal SUCCESS; immutable game PCK SHA256 d2a34cf5c25a1ad369f20780902174042908db537a4d7af1a7b4b11743495626. Strict hosted #46483200945 terminal SUCCESS after five stale cache retries: new 3D HTML HTTP200/58200 bytes, motion JS HTTP200/4209, old game/receipt HTTP200. `autocheck:false`: no automated visual or owner acceptance, original hand mesh issue separate. Lesson: joint sign cannot be judged solely by mirrored rest bones; consider entire world FK chain before changing hinge convention.

## 2026-12-01 — Owner replaces elbow-only sliders with whole-hand 3D IK targets
Owner's screenshot after cp00000082 still showed the newly added Gập tay phải/trái panel; user explicitly clarified intent as moving entire fist forward to the chest while shoulder and elbow follow, and approved IK hand-target workflow. Branch `pose-studio-hand-target-ik-cp83` removes the panel and adds independent cyan RIGHT/orange LEFT draggable wrist rings or direct visible-fist pickup, one-click per-side front-of-chest placement, camera-facing drag plane, and pointer capture. Code-only `static/pose-studio/hand-ik.js` solves the original authored 0.56+0.46 arm via law of cosines and outward pole candidates with RIGHT/LEFT identities and existing elbow local +Z 0..155; scores actual FK wrist residual after shoulder clamp, reports unreachable goals instead of extending bones. Current shoulder and elbow rotations are still saved into existing customBasePose/Bake/frame override/JSON. Target rings are review-only and hidden from PNG/atlas. The editor-only Pages file allowlist MUST include new hand-ik.js, and live HTTP verifier MUST visit it. No gameplay or approved art change; `autocheck:false`: only owner can sign off actual 3D mouse behavior or silhouette.

## 2026-12-01 — Hand-target IK Pages deployment gate failed once, recovered and verified live
Initial source preflight #46487019951 FAIL `POSE_STUDIO_2BONE_IK_MODULE_MISSING`: workflow asserted exact syntax `const max=L1+L2-.002`, module legitimately declared `const ray=...,max=L1+L2-.002`. Corrected both stage/live checks to invariant `max=L1+L2-.002`, no IK math/game art change. New editor-only #46487149783 terminal SUCCESS with original PCK SHA256 d2a34cf5c25a1ad369f20780902174042908db537a4d7af1a7b4b11743495626. Actual hosted #46487160640 terminal SUCCESS after 4 expected old-HTML propagation retries: Pose Studio 62394B HTTP200, hand-ik.js 3165B HTTP200, motion-workshop.js 4209B HTTP200, game and release receipt HTTP200. Lesson: make technical gates check stable semantic markers, not arbitrary JS declaration formatting. Owner `autocheck:false` still needs to inspect actual interactive drag and forward-chest pose; a successful static release is not a visual or ergonomic PASS.

## 2026-12-08 — Exact XYZ channel-axis editor deployment
- OBSERVED by source audit: for intrinsic XYZ rotation q=parent*Rx*Ry*Rz, the previous full-joint local proxy orientation did not generally match individual X/Y channel axes. Source mismatch verified; no new owner screenshot or browser pointer reproduction.
- FIX: explicit X/Y/Z axis choice; a single ring in the exact channel-prefix parent frame; permitted axes auto-selected for hinges. Direct axis selection exits IK. Existing canonical angles, rig geometry, limits, old JSON and gameplay unchanged. Add informational dragAxisProfile marker. This UI decision trades simultaneous three-ring display for unambiguous channel selection.
- NEXT: owner Ctrl+F5 canonical https://ngocnhanvo.github.io/beast-arena-actions/pose-studio/ and manually checks multi-axis shoulder/hip/wrist drags, elbow Z/knee X, reverse from limits, IK and saved poses. Do not do further speculative fixes/rebuilds merely to turn the review flag green. Only fix a reproducible remaining issue, recording exact pose/joint/axis and before/after angles. Technical deployment complete; owner visual review remains the only recorded open acceptance gate.

- PUBLIC implementation `b38d01d81468b8bb50b8b736d059f9cdb6ee9e6c` on main.
- Config workflow [#48006845242](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/48006845242): terminal SUCCESS.
- Editor Pages [#48006845274](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/48006845274): terminal SUCCESS. Stage job 147275048344 restored approved artifact from #48005696828; log `APPROVED_PHYSICS_V2_PCK_SHA256 a826d651d3a614837de926aedd2aa9fd43f1800f6e6d6607e04fd965e53314cc`, `POSE_STUDIO_3D_SAFE_PAGES_PAYLOAD_READY`. Game remains byte-identical, no rebuild.
- Strict hosted [#48006845308](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/48006845308): terminal SUCCESS. Job 147275047516 had four stale-version retries, then `PAGES_LIVE_POSE3D_PASS HTTP_200 bytes_checked=70429` at 07:00:50 UTC. Motion 4218B, IK 3975B, stability 3384B, game 12954B, receipt 372B all HTTP200. Final `SKELETON_STUDIO_LIVE_PASS_AND_GAME_PRESERVED`.
- All triggered workflow runs terminal. Game-related downstream runs #48006890497 and #48006890380 intentionally SKIPPED. No visual browser-pointer acceptance tests per owner autocheck:false.
