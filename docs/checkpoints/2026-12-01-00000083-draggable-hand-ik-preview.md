# 2026-12-01 — PUBLIC checkpoint 00000083 — Draggable hand target 2-bone IK in 3D Pose Studio

## Owner-approved task
Owner rejected the redundant elbow-only Gập tay sliders added in cp00000082. They explicitly want to *move the whole fist in front of the chest* and have shoulder and elbow automatically follow, while preventing backwards elbow deformation. Approved this hand-target IK route. No request to modify game, gameplay physics or approved Base Idle12.

## Baseline
Read both repo AGENTS.md, docs/START_HERE.md and latest PRIVATE cp00000078 / PUBLIC cp00000082; compared current PUBLIC Pose Studio source, motion-workshop, deploy/workflow contracts and recent terminal GitHub Actions. 3D rig measures 0.56 units shoulder→elbow and 0.46 elbow→wrist, local elbow +Z hinged 0..155 for both sides. The previous forced -Z right elbow was rejected by owner; do not repeat it.

## Change
- Remove ONLY the newly added cp82 Gập/duỗi panel, its independent sliders and shortcuts. Keep original generic joint XYZ editor and hard limits.
- Add an IK toggle, a cyan wrist target for the anatomical right, orange for the anatomical left, direct clenched-hand pickup, drag across camera-facing plane, and two buttons to bring right/left hands forward in front of the chest.
- New code-only same-origin `static/pose-studio/hand-ik.js` solves actual 2-segment FK/IK with fixed lengths and law-of-cosines positive elbow flexion. Choose elbow outward/forward pole planes, transform shoulder to its local frame, then score real resulting FK wrist position after applying shoulder limits. Clamp unreachable targets without stretching the rig or inverting elbow. Existing wrist mesh and 6 hand styles untouched.
- During IK drag, suspend orbit and bone gizmo, resume on release. Cursor may drag the colored marker or visible hand. Selected target has real body spatial coordinates, **not** a decorative UI ring.
- IK edits standard shoulder/elbow Euler angles: old custom base, 6/8/12 Bake and frame overrides, JSON v2 and PNG atlases remain compatible. Review markers are not included in exported images.
- PUBLIC editor-only Pages copies new hand-ik.js explicitly and strict hosted live contract demands its real HTTP delivery, newly installed controls and removed old panel, while preserving original game PCK.

## Verification boundary
Only technical CI/HTTP delivery is automated. `autocheck:false`: owner visually assesses clicking, dragging and limb geometry. This is a procedural 3D draft, not continuous skinned anatomical collision/IK or a gameplay animation. Do not mark actual interactive/visual UX PASS from static code markers.

## Next
Complete PUBLIC deployment and strict hosted workflow to terminal, record run IDs and source SHA/PCK proof here. Owner opens /pose-studio/, selects Base Idle then pauses, enables IK, clicks right/left front-chest buttons and drags cyan/orange marker. Owner captures custom base, Bake 12 and corrects frame, saves/reloads JSON. If inaccurate pose or hand flipping, investigate world transform and actual screenshot, not sign-flipping the elbow again.

**Trạng thái: PARTIAL — implementation in preview branch, terminal deploy and owner acceptance pending.**

## Terminal deploy and failure history (2026-12-01)
- Final PUBLIC main HEAD for actual Pages deployment: `1ee823ab58e7300c11e1b6f0ffafff2a15089569`. The preliminary feature revision was `d92b2a1b2d57194ed0b5adf0f38dd48dd642167e`.
- First deploy [#46487019951](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46487019951) **FAIL**, during source preflight; `AssertionError: POSE_STUDIO_2BONE_IK_MODULE_MISSING`. Root cause was a brittle source-marker check demanding literal `const max=L1+L2-.002` while the valid module used `const ray=...,max=L1+L2-.002`. No game or Pages publish occurred from this run. Corrected stage and live marker to `max=L1+L2-.002` in `a3b5bff4` / `1ee823ab`.
- Corrected editor-only Pages [#46487149783](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46487149783) **COMPLETED SUCCESS** including `PUBLIC_POSE_STUDIO_PROCEDURAL_ONLY_PASS` and `APPROVED_PHYSICS_V2_PCK_SHA256 d2a34cf5c25a1ad369f20780902174042908db537a4d7af1a7b4b11743495626` before publish. Restored game PCK remains immutable.
- Strict hosted [#46487160640](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46487160640) **COMPLETED SUCCESS**: 4 stale-HTML retries `POSE_STUDIO_HAND_IK_CONTROLS_NOT_LIVE` then `PAGES_LIVE_POSE3D_PASS HTTP_200 bytes_checked=62394`, `PAGES_LIVE_POSE_MOTION_PASS HTTP_200 bytes_checked=4209`, `PAGES_LIVE_POSE_IK_PASS HTTP_200 bytes_checked=3165`; game HTTP200/12954B, receipt HTTP200/372B, `SKELETON_STUDIO_LIVE_PASS_AND_GAME_PRESERVED`.
- These prove technical delivery of the code and preservation of original game, **not** that IK dragging works ergonomically or yields natural poses in the owner's browser; `autocheck:false` leaves interactive/visual acceptance to owner.

**Trạng thái: PARTIAL — deployed and exact hosted PASS; owner manual IK pointer and hand pose approval pending.**

## Superseded concurrent workflow terminal
The old strict hosted run [#46487020033](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46487020033), triggered by the first source revision before the corrected CI markers, has also reached TERMINAL **FAILURE**. It progressed through stale-site retries and ultimately `PAGES_LIVE_POSE_IK_FAIL: POSE_STUDIO_HAND_IK_MODULE_NOT_LIVE` because it insisted on the obsolete `const max=L1+L2-.002` declaration. Its code-contract predicate was corrected in `1ee823ab`; authoritative subsequent hosted [#46487160640](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46487160640) is terminal SUCCESS and verifies actual new HTML, IK module and unchanged game. Do not rerun old predicate. No live workflows remain pending from this handoff.
