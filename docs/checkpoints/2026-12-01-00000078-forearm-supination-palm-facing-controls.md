# 2026-12-01 — PUBLIC checkpoint 00000078 — Correct palm-up / palm-down forearm rotation

## Owner screenshot and source-based diagnosis
Owner posted a 3D Pose Studio screenshot with selected "Bàn tay trái" (anatomical left), sliders X=+50°, Y=+11°, Z=+1°. The screenshot shows a hand oriented palm-down/sideways when owner expected to flip it palm-up. Source confirms the wrist's X axis was hard-limited to -50..+50° by \`JOINT_LIMITS\` despite the model's forearm running along local X. In this procedural rig X is the relevant axial forearm roll, while rotating Y/Z bends wrist in other directions; the UI offered no intuitive palm-up/down control.

## Exact editor-only change
- Increase left and right wrist LOCAL X axial roll range to -125..125° when lock enabled; leave Y/Z bounds and all other joint limits intact. This is a stylized authoring range, not clinical biomechanics.
- For each independent anatomical hand add **Ngửa ↑ / Giữa / Úp ↓** controls in the hand-library sidebar. \`setPalmFacing(side,direction)\` computes world-up/world-down projected perpendicular to the active forearm's real world axis, converts to the parent frame, and solves the local X twist of the +Z palm surface. A nearly vertical forearm cannot achieve a globally up/down palm via pure axial twist, so report that case rather than rotating the whole arm or silently allowing impossible poses.
- Joint limit still applies before render. If desired angle exceeds -125..125°, clamp and explain; unchecking joint lock allows free rotation. Existing wrist Y/Z and shoulder/elbow pose remain unchanged. Controller pauses animation and marks the currently baked frame dirty, so Play/Save frame and JSON v2 preserve the rotation using the already existing wrist XYZ angle persistence. All hand types from PUBLIC checkpoint 00000077 remain selectable; when fist obscures palm orientation, UI recommends selecting "Chưởng" to inspect.
- Update PUBLIC stage and strict hosted checks to demand presence of controls, calculation and new limit. No additional private art or remote files, no game PCK modifications.

## User approval and QA boundary
Owner requested intuitive palm-up and called out the wrong current palm-facing direction, not a new combat action. Original approved PRIVATE Base Idle12, game PCK and legacy Skeleton Studio are untouched. \`autocheck:false\`: owner manually verifies left wrist from supplied pose and checks up/down for both hands in actual 3D view; CI/HTTP source markers do not prove visual wrist correctness or physiological motion.

## Next
Await editor-only Pages and strict hosted live workflow **terminal**, record run IDs, exact SHA, URL 200 and original approved PCK guard. Owner tries Left Hand = Chưởng, button Ngửa ↑, then Úp ↓ at same shoulder/elbow pose; confirm the palm flips rather than rotating shoulder. If up/down cannot be achieved within joint limit for a particular shoulder pose, report that UI warning and adjust arm orientation / constraint design only after observed feedback.

**Trạng thái: PARTIAL — source staged; deployment and owner gesture acceptance pending.**
