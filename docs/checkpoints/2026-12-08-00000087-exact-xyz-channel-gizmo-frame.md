# 2026-12-08 — PUBLIC cp00000087 — Exact XYZ channel gizmo frame

## Observed by source review
cp86 technical delivery succeeded. Remaining axis inconsistency: the proxy copied the fully rotated joint orientation while drag wrote a single canonical intrinsic XYZ channel. For q = parent * Rx * Ry * Rz, the physical axes of the editable X/Y/Z channels are parent*X, parent*Rx*Y, parent*Rx*Ry*Z respectively. The fully rotated object's local X/Y rings generally do not match those axes after combined rotations. This explains a possible mismatch between drag direction and slider direction; no new owner screenshot proving a residual flip was received.

## Fix
- Explicit X/Y/Z direct-drag selector, one visible ring using the exact channel-prefix orientation, including the parent rest frame (mirrored elbow mount). Hinges automatically expose only their permitted axis; no change to canonical pose angles, anatomical bounds or rig geometry.
- Choosing a drag axis exits hand IK, so the two interaction modes cannot fight. Existing sliders and world quaternion twist accumulation use the same canonical channel.
- Preserve JSON compatibility: stable-local-channels-v2 unchanged, add dragAxisProfile informational marker. Existing procedural poses, art and gameplay untouched.
- Static and hosted source-delivery gates require the new channel-frame markers; no autonomous pointer or art acceptance (owner autocheck:false).

Next: verify Pages workflow and strict hosted workflow to terminal, preserve current approved PCK hash a826d651..., then record results. Owner checks multi-axis shoulder/hip/wrist, one-axis elbows/knees, and hard stops on the canonical Pose Studio URL. Do not claim visual acceptance without actual owner feedback.

**Trạng thái: PARTIAL — deployment and owner visual review pending.**
