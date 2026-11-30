# 2026-11-30 — PUBLIC checkpoint 00000074 — Switchable hard stop for anatomically impossible joint rotations

## Request
Owner asks for ON/OFF to prevent bending an elbow backwards or twisting a knee too far. While ON, dragging must **stop at the limit**, not pass through; OFF must allow free 3D posing. This is a Pose Studio editor change only, not a game physics or PCK change.

## Implementation
Static source `static/pose-studio/index.html`: checkbox `jointLimits` default ON, configurable `JOINT_LIMITS` for 15 named rig joints in local XYZ degrees, elbows hinge ONLY +Z 0–155°, knees hinge ONLY +X 0–135°; conservatively bounded shoulder/hip/neck/head/ankle/wrist/spine. Constraint applies synchronously in `TransformControls.objectChange` and range-slider handlers, through every `setBone` call (presets and playback) and on imported JSON. Disabled axes disappear from 3D gizmo and sliders. Toggle ON corrects all unlocked out-of-range rotations immediately, OFF restores 3-axis ±180° rotation without changing the pose. JSON saves lock metadata, but import never disables an active lock. Older walking/right-punch backward elbow angles changed to positive hinge values. Preserves Base Idle12, other motion presets, and both image exports.

**Scope/limitation:** Local Euler-axis joint-angle authoring guardrail. No true biomechanics, self-collision, fully skinned continuous mesh or production animation. With combined multi-axis allowed shoulder/hip angles still possible to achieve unnatural total pose. This source is DRAFT, owner `autocheck:false` checks real joint dragging.

## Verification/next
Both repositories AGENTS/START_HERE and most recent checkpoints (PRIVATE 00000069/PUBLIC 00000073) inspected, approved game PCK SHA256 d2a34cf5c25a1ad369f20780902174042908db537a4d7af1a7b4b11743495626 must not change. PUBLIC editor-only Pages and strict hosted checks enforce source markers and preserved game. Record terminal runs after deployment; owner reviews joint stop with X/Y/Z gizmo and sliders; no game release.

**Trạng thái: PARTIAL — source prepared, technical deploy and owner verification pending.**
## Actual terminal verification (2026-11-30)
PUBLIC implementation commit `b6de361911d9dd8ed3b7dc9468e797104145fe77`; editor-only Pages [#46455884114](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46455884114) **COMPLETED SUCCESS**, both stage/publish. Strict actual hosted [#46455884253](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46455884253) **COMPLETED SUCCESS**. Initial 4 propagation retries returned `POSE_STUDIO_JOINT_SWITCH_NOT_LIVE` for stale Pages; after deploy, real `PAGES_LIVE_POSE3D_PASS HTTP_200 bytes_checked=29090`, game HTTP200, receipt HTTP200, `SKELETON_STUDIO_LIVE_PASS_AND_GAME_PRESERVED`. Source validation confirms toggle, 15 joint contract, gizmo and slider clamp marker. This is NOT user-verified runtime dragging nor anatomical pose acceptance (autocheck:false). **Trạng thái: PARTIAL — technically published, owner manual hard-stop inspection pending.**
