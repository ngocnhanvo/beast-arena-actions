# 2026-12-08 — PUBLIC cp00000087 — Exact XYZ channel gizmo frame

## Observed by source review
cp86 technical delivery succeeded. Remaining axis inconsistency: the proxy copied the fully rotated joint orientation while drag wrote a single canonical intrinsic XYZ channel. For q = parent * Rx * Ry * Rz, the physical axes of the editable X/Y/Z channels are parent*X, parent*Rx*Y, parent*Rx*Ry*Z respectively. The fully rotated object's local X/Y rings generally do not match those axes after combined rotations. This explains a possible mismatch between drag direction and slider direction; no new owner screenshot proving a residual flip was received.

## Fix
- Explicit X/Y/Z direct-drag selector, one visible ring using the exact channel-prefix orientation, including the parent rest frame (mirrored elbow mount). Hinges automatically expose only their permitted axis; no change to canonical pose angles, anatomical bounds or rig geometry.
- Choosing a drag axis exits hand IK, so the two interaction modes cannot fight. Existing sliders and world quaternion twist accumulation use the same canonical channel.
- Preserve JSON compatibility: stable-local-channels-v2 unchanged, add dragAxisProfile informational marker. Existing procedural poses, art and gameplay untouched.
- Static and hosted source-delivery gates require the new channel-frame markers; no autonomous pointer or art acceptance (owner autocheck:false).

## Terminal technical delivery
- PUBLIC implementation `b38d01d81468b8bb50b8b736d059f9cdb6ee9e6c` on main.
- Config workflow [#48006845242](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/48006845242): terminal SUCCESS.
- Editor Pages [#48006845274](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/48006845274): terminal SUCCESS. Stage job 147275048344 restored approved artifact from #48005696828; log `APPROVED_PHYSICS_V2_PCK_SHA256 a826d651d3a614837de926aedd2aa9fd43f1800f6e6d6607e04fd965e53314cc`, `POSE_STUDIO_3D_SAFE_PAGES_PAYLOAD_READY`. Game remains byte-identical, no rebuild.
- Strict hosted [#48006845308](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/48006845308): terminal SUCCESS. Job 147275047516 had four stale-version retries, then `PAGES_LIVE_POSE3D_PASS HTTP_200 bytes_checked=70429` at 07:00:50 UTC. Motion 4218B, IK 3975B, stability 3384B, game 12954B, receipt 372B all HTTP200. Final `SKELETON_STUDIO_LIVE_PASS_AND_GAME_PRESERVED`.
- All triggered workflow runs terminal. Game-related downstream runs #48006890497 and #48006890380 intentionally SKIPPED. No visual browser-pointer acceptance tests per owner autocheck:false.

## Lessons and review boundary
- OBSERVED by source audit: for intrinsic XYZ rotation q=parent*Rx*Ry*Rz, the previous full-joint local proxy orientation did not generally match individual X/Y channel axes. Source mismatch verified; no new owner screenshot or browser pointer reproduction.
- FIX: explicit X/Y/Z axis choice; a single ring in the exact channel-prefix parent frame; permitted axes auto-selected for hinges. Direct axis selection exits IK. Existing canonical angles, rig geometry, limits, old JSON and gameplay unchanged. Add informational dragAxisProfile marker. This UI decision trades simultaneous three-ring display for unambiguous channel selection.
- NEXT: owner Ctrl+F5 canonical https://ngocnhanvo.github.io/beast-arena-actions/pose-studio/ and manually checks multi-axis shoulder/hip/wrist drags, elbow Z/knee X, reverse from limits, IK and saved poses. Do not do further speculative fixes/rebuilds merely to turn the review flag green. Only fix a reproducible remaining issue, recording exact pose/joint/axis and before/after angles. Technical deployment complete; owner visual review remains the only recorded open acceptance gate.

**Trạng thái: PARTIAL — technical deployment and live verification complete; owner manual acceptance pending.**
