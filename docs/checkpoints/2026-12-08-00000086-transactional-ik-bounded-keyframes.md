# 2026-12-08 — PUBLIC cp00000086 — Transactional IK and bounded gestures/keyframes

Owner asked to continue and verify remaining anti-inversion work. Source audit confirmed residual defects: trial IK wrote canonical state, TransformControls proxy was resynchronized mid-gesture, excess drag accumulated beyond a hard stop, and keyframe interpolation treated bounded joint channels as circular headings. Invalid JSON also changed the active rig before validating.

- Freeze the proxy reference during active drag; resync on release. Incremental bounded angle delta discards hidden overshoot, so reversing the mouse responds immediately.
- Choose the continuous Euler branch before clipping, preserve x/z near XYZ singularity. Pure solver projection, current elbow plane pole with torso-relative fallback, immutable initial shoulder/elbow channels, transactional trial FK and one winning commit. IK drag limits each event to 18 degrees per channel, wrist included; direct chest buttons retain full target solve.
- Palm presets write canonical wrist channels directly. Release stale pointer capture and prevent secondary pointer takeover.
- Linear bounded keyframe interpolation; clamp generated pose channels before Bake and playback. Validate complete JSON before switching rest-frame mode. New stable-local-channels-v2 marker; old files still supported.
- Editor-only scope, no game or PRIVATE artwork changes. Approved PCK baseline a826d651... remains pinned. Owner autocheck:false: no autonomous visual acceptance or mouse torture test.

## Terminal deployment and verification
- PUBLIC implementation commit `7c586d302edfd7d09d361ac43b8505a29d0ce9dd`.
- Configuration workflow [#48005696774](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/48005696774): terminal SUCCESS.
- Editor-only Pages deployment [#48005696828](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/48005696828): terminal SUCCESS. Stage log confirms restore from run 48003519097 and identical approved game PCK SHA-256 `a826d651d3a614837de926aedd2aa9fd43f1800f6e6d6607e04fd965e53314cc`. No game rebuild.
- Strict hosted verifier [#48005696822](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/48005696822): terminal SUCCESS after four stale-version retries, then `PAGES_LIVE_POSE3D_PASS HTTP_200 bytes_checked=68419`, motion 4218 bytes, IK 3975 bytes, stability 3384 bytes, game 12954 bytes, receipt 372 bytes; final `SKELETON_STUDIO_LIVE_PASS_AND_GAME_PRESERVED`.
- These are source/technical delivery checks, not a browser pointer acceptance test. With `autocheck:false`, no independent visual or repeated mouse drag acceptance was run.

## Lessons and next owner review
- OBSERVED: cp85 still wrote canonical angles during IK candidate search, reset the proxy during drag, accumulated hidden overshoot beyond hard stops, and wrapped motion keyframes as circular headings. Invalid JSON could change the arm-frame mode before validation.
- FIX: immutable IK candidate references and transactional trial FK; commit only the winning channels. Prefer the previous elbow plane, fall back in torso space when singular. Select nearest continuous Euler branch before clamping; preserve near-singularity x/z relationship. Do not reset gizmo proxy mid-drag. Discard hard-stop overshoot. Write palm changes directly to canonical channels. Use bounded linear interpolation and clamp baked poses. Validate JSON before changing rig mode; handle pointer cancellation/loss.
- DECISION: continuous hand IK has a per-event 18-degree maximum channel delta, including wrist compensation; chest shortcuts retain a full solve. This protects against sudden jumps but may require further mouse movement after a very large pointer displacement. Existing arm-frame presets, bounds, and legacy JSON loading remain; no guarantee of natural anatomy at every angle.
- NEXT: owner Ctrl+F5 at canonical Pose Studio URL and checks long alternating shoulder/elbow/wrist/hip/knee/ankle drags, reverse from each hard stop, bent/extended IK and baked playback. If any flip remains, retain exact joint, axis, before/after angle, and pose/screenshot; do not blindly change signs. No sprite integration/game release or visual approval.

**Trạng thái: PARTIAL — source/deploy/live verification PASS; owner manipulation/visual acceptance pending.**
