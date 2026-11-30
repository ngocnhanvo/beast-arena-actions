# 2026-11-30 — PUBLIC checkpoint 00000077 — Original 3D hand-style library and keyframe persistence

## Owner request
Screenshot of Base Idle12 showed three artificial knuckle spheres protruding from each fist. Owner requested a clearly recognizable closed fist and a reusable library of common martial-arts hand shapes: fist, open palm/push, knife-hand chop, claw, pointing, relaxed; the types must switch independently on left/right hands and survive the previous custom-base → bake → frame-override → JSON authoring workflow. Owner explicitly approved implementation.

## Implementation
- PUBLIC Pose Studio \`static/pose-studio/index.html\` replaces old 3 protruding spheres + round palms with six original procedural mesh styles for **each wrist**. Each style shares the exact same wrist bone/pivot (no forearm or rig change). The closed fist is one smoothly beveled rectangular mitten with one small tucked thumb, no loose knuckles. Palm shows four extended fingers, knife-hand has compact grouped flattened fingers, claw has bent tips, point extends one finger, relax has lowered fingers. Mesh source is code-only and safe for PUBLIC, no source art/PCK.
- Two independent selectors \`handRight\`/\`handLeft\` in right sidebar. Hidden style meshes are excluded from flat-list raycasting (even if Three.js raycast recurses into direct mesh list).
- Pure \`static/pose-studio/motion-workshop.js\`: new \`HAND_STYLES\`, strict \`normalizeHands()\` with default fist for older saved v1/v2 JSON, hand-style preservation in \`copyPose\` and \`cleanPose\`, discrete (non-morphing) hand-style channel when blending baked frames; base/preset motion offsets retain hand style.
- \`grabPose()\` captures both hand types. \`restorePose()\` activates them during Play, frame select, override save/clear, JSON load, and PNG atlas/export. Changing hand while a baked frame is paused marks frame dirty and is saved on explicit Save or next-frame/Play. Changing hand before capturing the base is retained by custom base for all derived motions.
- Editor-only Pages stage and real hosted HTTP feature gates check new selectors, mesh generation, pose snapshot/persistence, and absence of old \`for(let k...\` knuckle-bump code.
- Original Private game, approved Base Idle12 and immutable Physics V2 PCK remain unchanged.

## Boundaries / verification
This remains a segmented procedural 3D draft, not a deformation-quality continuous skinned GLB, actual detailed finger rig, or owner-approved sprite. Hand styles are stylized geometry concepts; owner must visually inspect the silhouette and frame switching (\`autocheck:false\`). Technical Pages/hosted PASS cannot replace visual approval. No gameplay deployment or raster source from PRIVATE.

**Next:** Observe PUBLIC editor-only Pages and hosted runs until terminal; record ids and logs. Owner opens /pose-studio/, checks two independent selectors at Idle, compares closed fist to screenshot, captures base pose with left palm/right fist, Bakes 12 frame walk, changes frame 03 right to chop, saves, plays, saves/loads JSON and verifies frame 03 stays chop. Adjust geometry if owner requests.

**Trạng thái: PARTIAL — source updated; deploy/live verification and owner visual feedback pending.**