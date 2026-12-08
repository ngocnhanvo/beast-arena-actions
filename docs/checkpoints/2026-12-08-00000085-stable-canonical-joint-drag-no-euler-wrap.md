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


## Terminal deployment evidence and artifact-expiry recovery
- Source fix main `d6c37f21fd63ade31f60165183f0948444748ca3`: canonical local joint channels, TransformControls proxy, quaternion-twist gesture, nearest equivalent Euler branch for solver re-entry, IK quaternion continuity score.
- First editor publish [#48002871327](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/48002871327) **FAIL** after source preflight PASS because no unexpired `github-pages` artifact remained. This was a deployment-storage blocker, not a rig/source failure.
- Recovery workflow `786ce47231f6c51c78d25dca67a1202cb6ac8202` dispatches ONLY the already-approved immutable Private source `fe2d0d12b8c372d016090137d96c2c330cedcfb9` when the Pages archive has expired, waits for that build to finish, then restores the fresh archive. Approved-source refresh [#48003062063](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/48003062063) **TERMINAL SUCCESS**, including the existing canonical browser proof.
- Rebuilding the same source changes Web PCK bytes because `version_web_export.py` embeds the new run revision. New regenerated same-source PCK SHA256 is `a826d651d3a614837de926aedd2aa9fd43f1800f6e6d6607e04fd965e53314cc`; old byte hash `d2a34cf5...` cannot be reconstructed because the prior Pages artifact expired and no matching Private Release asset exists. Guard was NOT disabled: baseline was changed only after exact source receipt + successful canonical browser proof. Baseline commit `9d3cc8e17ee5f8833a1f6f82134e1e20568e8035`.
- Final editor Pages [#48003519097](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/48003519097) **TERMINAL SUCCESS**: restore, safe merge and publish all PASS.
- Strict hosted verifier [#48002871220 attempt 2](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/48002871220) **TERMINAL SUCCESS**: `PAGES_LIVE_POSE3D_PASS HTTP_200 bytes_checked=67642`, `PAGES_LIVE_POSE_IK_PASS HTTP_200 bytes_checked=3772`, `PAGES_LIVE_POSE_STABILITY_PASS HTTP_200 bytes_checked=2237`, game and receipt HTTP200, final `SKELETON_STUDIO_LIVE_PASS_AND_GAME_PRESERVED`.

## Deployment lesson
Do not make a long-lived static-editor deployment depend forever on one expiring Pages artifact. If regeneration is necessary, pin the exact previously approved Private source and wait for its real build/browser gates. Also do not equate “same source SHA” with “same PCK SHA”: revision stamping changes binary bytes. Record both source identity and binary provenance explicitly.

## Owner acceptance boundary
The new anti-wrap rig is now live and source-delivery verified. `autocheck:false`: no automated mouse torture test or visual anatomy acceptance was run. Owner must repeat long alternating drags in the actual browser. A joint may hit its limit, but an arm/leg must no longer suddenly jump to the equivalent opposite Euler branch.

**Trạng thái: PARTIAL — technical deploy/live PASS; owner repeated-drag visual/manipulation acceptance pending.**
