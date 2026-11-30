# 2026-11-30 — PUBLIC checkpoint 00000072 — Owner pivots from 2D Skeleton Studio to 3D Pose Studio
## Explicit owner decision
Screenshot on 2026-11-30 proved Skeleton Studio shows only bones and requires loading a separate private skin JSON. Owner found UI unusable and directed retirement/replacement with a 3D character editor: rotate camera, pose joints in 3D, basic motions and full skin always visible. Do not keep patching old two-file 15-part importer. Historical 2D source and game assets remain immutable until actual owner acceptance of replacement.

## Reuse-first audit before new UI
- Ekza Studio (https://github.com/ekza-space/ekza-studio): MIT open-source, browser-based rig, skin weights, IK/FK, timeline/Graph Editor, animation library of Quaternius CC0 motions; alpha; comprehensive workflow, larger and more complex than an embedded simple pose editor.
- Poseify (https://github.com/iamtyroon/poseify): MIT source, browser IK/FK and pose/clip library; IMPORTANT its downloaded 33 FBX models are owned by PoseMy.Art, NOT MIT/CC0; do not redistribute these assets.
- Human Doll (https://github.com/sreerajmahesh/human_doll): MIT fully procedural web mannequin with CCD/FABRIK IK and direct drag; reference interaction, not imported code.
- Three.js 0.180.0 (MIT, https://threejs.org/) selected for a narrowly scoped local-only 3D preview; no third-party 3D model or animation bytes. Quaternius Universal Animation Library (https://quaternius.itch.io/universal-animation-library) CC0 reviewed for later separately verified reuse; NOT imported here.
- Blender (GPL) remains an optional professional external authoring environment. Avoid importing AGPL tool source into public app without license review.

## New 3D preview (not the game, not full skinning)
Added code-only static /pose-studio/ with a procedurally painted peach faceless bald mannequin, dark shorts and bare feet; T-pose appears by default with no JSON import. Camera orbit/zoom and front/side/back views, raycast part selection plus 3D rotation gizmo, XYZ sliders for 15 named joints, eight basic procedural pose/motion examples, scrub/play/speed, PNG reference export and local 15-joint pose JSON save/load. Preset animations are approximate demonstration only: NOT physically validated foot locking or finished 2D art. Skin is geometric segments, NOT continuous deforming skinned mesh; this is a UX proof-of-concept.
Deployment reuses approved Pages artifact and checks game PCK SHA without touching the immutable Physics V2 artifact. Old /skeleton-studio/ remains available during transition rather than destructively deleting files. Technical CI is independent from owner visual review (autocheck:false).

## Acceptance and next
1. New preview: https://ngocnhanvo.github.io/beast-arena-actions/pose-studio/
2. Wait for both editor-only Pages deployment and strict live HTTP workflow to finish; verify actual status/record run IDs. New 3D preview must be accessed directly; no public private-art bytes.
3. Owner manually tries mouse orbit, click joints, rotate gizmo and preset motion; then decide whether to adopt a full skinned GLB/VRM via Ekza/Blender and CC0 motion retargeting rather than shipping procedural geometry.
4. ONLY after owner acceptance retire/redirect legacy /skeleton-studio/. No Run6, game sprite, physics or PCK changes. No visual acceptance or production integration claimed.
**Trạng thái: PARTIAL — 3D preview integration pending actual hosted verification and owner review.**
