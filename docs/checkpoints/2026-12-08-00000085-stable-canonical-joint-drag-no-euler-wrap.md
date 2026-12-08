# 2026-12-08 — PUBLIC cp00000085 — Stable canonical joint drag, no Euler wrap

## Owner failure
After repeated manual dragging in 3D Pose Studio, arms and legs can suddenly appear reversed even though the owner did not intentionally cross an anatomical limit.

## Verified root causes in deployed source
1. Direct TransformControls was attached to the actual joint. Three.js updates quaternion/local orientation, while the editor repeatedly read back XYZ Euler.
2. The old clamp normalized each Euler channel into -180..180. A continuous authored gesture beyond +180 can therefore be represented as a negative angle (for example +190 -> -170), which is visually an unexplained reversal.
3. Drag sign was inferred from `gizmo.rotationAxis[axis]` after parent/local rotations. That is a render/control-space detail, not a stable anatomical channel.
4. Hand IK scored shoulder changes using Euler component differences, so equivalent Euler branches could look numerically far/near even when the actual orientation was continuous.

## Editor-only source fix
- Add `rig-stability.js`: canonical local XYZ degree state, bound without wrap, nearest equivalent XYZ branch for solver re-entry, signed gesture unwrap.
- TransformControls now attaches to a disposable world proxy. Pointer motion is measured as signed quaternion twist from the proxy's mouse-down orientation; the anatomical joint itself only receives canonical channels.
- Sliders, setBone, pose snapshots and JSON now use canonical channels. Existing v2 pose arrays remain the same degrees; new files are tagged `jointStateProfile=beast-arena/stable-local-channels-v1`.
- External IK/palm quaternion changes re-enter the nearest equivalent Euler branch relative to prior canonical channels. Hand IK continuity score uses quaternion angular distance and clamps final solver values through the same canonical path.
- No Private sprite, game physics, PCK or approved Base artwork is changed.

## Acceptance boundary
`autocheck:false`: deployment/static HTTP gates are allowed, but owner performs the actual repeated mouse-drag review. Technical PASS cannot mark the mannequin anatomy or art visually accepted.

## Next
Wait for editor-only Pages and strict hosted verification to terminal. Owner then Ctrl+F5 /pose-studio/ and deliberately repeats long alternating drags on shoulder/hip/elbow/knee/wrist/ankle. A limb may stop at its configured limit but must not wrap to the opposite sign or suddenly use an equivalent Euler branch.

**Trạng thái: PARTIAL — source fix prepared; terminal deploy and owner repeated-drag verification pending.**
