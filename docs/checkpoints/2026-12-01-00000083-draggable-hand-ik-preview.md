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
