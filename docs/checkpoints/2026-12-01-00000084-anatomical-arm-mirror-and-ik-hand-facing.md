# 2026-12-01 — PUBLIC cp00000084 — Anatomical elbow mirror and IK hand-facing

## User evidence and root cause
Owner screenshot at /pose-studio/ shows T-pose with anatomical RIGHT elbow Z=+72° folding downward while the opposite arm remains extended. Owner reports multiple inverted hands/forearms. Source inspection: right upper/forearm rest vectors point -X while left points +X; both editable elbow Z rotations were +0..155, giving *opposite physical bending* for equal angles. Previous cp81 direct negative-sign right elbow patch broke the whole authored right arm and was rejected; cp82 restored positive angles and cp83 introduced IK. IK initially inherited the wrist rotation when moving the arm and inferred upper bone length from elbow.position.x.

## Code-only editor changes
1. New mirrored right-elbow rest frame pair: fixed Rx(180) BEFORE and AFTER editable elbow +Z, converting its physical flex to -Z while retaining positive user-facing Z. Both 180° frames cancel when the elbow is zero, so straight-arm T-pose geometry and palmar +Z/fist shape remain. Left arm unchanged.
2. Explicit v3/legacy switch in the IK panel. Existing pre-v3 JSON without armFrameProfile loads legacy right-arm geometry (no silent re-interpretation of saved Euler channels). New JSON exports the selected armFrameProfile. Previous rejected cp81 migration retains its existing behavior.
3. Hand IK samples true world shoulder/elbow/wrist positions to obtain both link lengths. The right elbow basis is chosen per v3/legacy mode. Optional IK wrist stabilization captures the real world wrist quaternion at drag start or chest-preset entry, compensates wrist local rotation after shoulder/elbow move and respects wrist XYZ hard stops. Warning shown if target world-facing angle misses by over 20°.
4. New reset-both-arms button puts both shoulders/elbows/wrists at zero without changing body or legs; does not overwrite Base source/approved sprites.
5. PUBLIC static workflow and strict hosted HTTP source markers now reject a missing v3 UI, frame pair or IK solver update. Original game asset hash and release receipt preserved by existing staging gates.

## Scope and validation
Editor-only PUBLIC draft; **no PRIVATE Base Idle12/Walk4/Punch4/Kick4 source, no Physics V2 gameplay/PCK, no game art release**. Owner autocheck:false: static CI and hosted checks are technical delivery evidence only. Browser mouse dragging, mirror alignment, palm orientation and visual aesthetic remain pending owner manual review.

## Next
Wait for editor-only Pages workflow + strict real live HTTP verifier to terminal, record exact run IDs and game PCK SHA, then update checkpoint. Owner Ctrl+F5 /pose-studio/, use T-pose, reset both arms, bend both elbows +72° (compare front/side/back), use both chest buttons and drag blue RIGHT/orange LEFT, inspect palm-up/down and legacy saved JSON. Report screenshot if an arm visually fails; do not approve game sprite automatically.

**Trạng thái: PARTIAL — source prepared for Pages technical delivery; owner pose/IK visual review pending.**
