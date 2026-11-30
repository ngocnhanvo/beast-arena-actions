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


## Actual terminal PUBLIC deployment (2026-12-01 Asia/Ho_Chi_Minh)
- Feature PR [#19](https://github.com/ngocnhanvo/beast-arena-actions/pull/19) squash-merged to main `53d268d6a17a432a21cc84846ca098cc9d707206`.
- Initial workflow YAML edits in the PR had NEW source assertions at column 0 rather than inside the 10/26-space YAML Python block. GitHub rejected editor/live workflows **before allocating jobs**: #46491512028 / #46491510213 FAILURE. Root cause verified from file contents. Corrected deploy workflow `6b6932ffe1e63ba9405b07e4644588315397a75d`, hosted verifier `708a1c6c18dbf7a77ba74de4eb1df85d17aff183`.
- Editor-only Pages [#46491580539](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46491580539) **TERMINAL SUCCESS**: original approved site restored, native stage and page deployment PASS, `POSE_STUDIO_3D_SAFE_PAGES_PAYLOAD_READY`, original `APPROVED_PHYSICS_V2_PCK_SHA256 d2a34cf5c25a1ad369f20780902174042908db537a4d7af1a7b4b11743495626`.
- Actual hosted [#46491585670](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46491585670) **TERMINAL SUCCESS**. Two stale-site retries, then `PAGES_LIVE_POSE3D_PASS HTTP_200 bytes_checked=66355`, `PAGES_LIVE_POSE_IK_PASS HTTP_200 bytes_checked=3741`, motion 4209B, game 12954B, release receipt 372B, final `SKELETON_STUDIO_LIVE_PASS_AND_GAME_PRESERVED`. Latest Public main `708a1c6c`; game PCK unchanged.
- Browser pointer gestures and biological/visual anatomy **NOT VERIFIED** by a test or the owner. `autocheck:false`. Do NOT call this VISUAL_ACCEPTED; the new mirror and world-hand facing logic is a draft for owner's manual trial. No private sprite/game release.

## Next owner trial and issue triage
Open the canonical review tool https://ngocnhanvo.github.io/beast-arena-actions/pose-studio/ with Ctrl+F5. Select T-pose, press **Đưa cả hai tay về T-pose**, set both elbow Z to +72° separately, compare front/side/back; try right/left chest buttons, cyan/orange wrist marker drags and palm up/down. If visuals wrong, keep code/editor-only scope; debug with owner screenshot and correct actual world orientation/rig. Legacy JSON must open with prior FK until user intentionally checks mirrored v3.

**Trạng thái: PARTIAL — Pages/source HTTP PASS, owner visual/manipulation acceptance pending.**
