# 2026-12-08 — PUBLIC cp00000086 — Transactional IK and bounded gestures/keyframes

Owner asked to continue and verify remaining anti-inversion work. Source audit confirmed residual defects: trial IK wrote canonical state, TransformControls proxy was resynchronized mid-gesture, excess drag accumulated beyond a hard stop, and keyframe interpolation treated bounded joint channels as circular headings. Invalid JSON also changed the active rig before validating.

- Freeze the proxy reference during active drag; resync on release. Incremental bounded angle delta discards hidden overshoot, so reversing the mouse responds immediately.
- Choose the continuous Euler branch before clipping, preserve x/z near XYZ singularity. Pure solver projection, current elbow plane pole with torso-relative fallback, immutable initial shoulder/elbow channels, transactional trial FK and one winning commit. IK drag limits each event to 18 degrees per channel, wrist included; direct chest buttons retain full target solve.
- Palm presets write canonical wrist channels directly. Release stale pointer capture and prevent secondary pointer takeover.
- Linear bounded keyframe interpolation; clamp generated pose channels before Bake and playback. Validate complete JSON before switching rest-frame mode. New stable-local-channels-v2 marker; old files still supported.
- Editor-only scope, no game or PRIVATE artwork changes. Approved PCK baseline a826d651... remains pinned. Owner autocheck:false: no autonomous visual acceptance or mouse torture test.

Next: verify final Pages and strict live workflow to terminal, record evidence; owner reviews repeated drags, IK and playback. Do not infer anatomical/visual PASS from static source deployment.

**Trạng thái: PARTIAL — deployment and owner visual acceptance pending.**
