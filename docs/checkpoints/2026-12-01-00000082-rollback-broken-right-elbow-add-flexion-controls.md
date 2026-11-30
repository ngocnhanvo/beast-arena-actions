# 2026-12-01 — PUBLIC checkpoint 00000082 — Roll back damaging right-arm change and expose elbow flexion

## Owner evidence and intent
Owner provided a new 3D screenshot with anatomical right elbow selected at Z=-106° and the entire right forearm projecting backward/horizontally. Owner explicitly requests: “bỏ cái trên đi nha, cói giúp tui hình như thiếu chức năng gập cánh tay”. Prior PUBLIC cp00000081 force-flipped the right elbow sign without adapting the entire authored shoulder/upper-arm chain. The new real image **FAILS owner visual acceptance**. Revert that *whole-arm* regression; do not use the user's hand-orientation complaint to rewrite the whole elbow rig again.

## Code change (PUBLIC editor only)
- Restore both right/left elbow local Z allowable hinge 0°..155°; prior right shoulder/forearm model was authored and previewed with +Z bend. Revert right guard +150°, walk/run +95° and right punch 150-141*hit. Shoulder, hand mesh, palm side, wrist range, baked clip motion code, game PCK and PRIVATE art unchanged.
- The existing transform editor exposed elbow as opaque 'Xoay Z' only. Add a clearly labeled **Gập / duỗi cánh tay** section next to selected joint XYZ controls with independent **Gập tay phải / Gập tay trái** sliders 0°..155° and explicit **Duỗi / Thủ** shortcuts for each side. A slider changes only the selected elbow's local Z and explicitly zeros its locked X/Y, without shoulder rotation; pauses playback, selects the elbow for gizmo editing, marks current baked frame dirty and updates both slider labels. This works with owner custom base/frame override/JSON save from previous checkpoints.
- Stop old cp81 reversed-rig JSON contagion. New exports use `rigProfile:beast-arena/rig-elbow-flexion-positive-v2`. Import of files explicitly tagged `beast-arena/rig-elbows-mirrored-v1` from the broken release converts negative rightElbow Z back to positive across current pose, captured base, baked frames and overrides; does NOT rewrite unmarked older positive-angle or user-custom files. Report number restored to the owner. New files are idempotently tagged.
- Stage/actual hosted HTTP contract updated to require restored guard and both explicit flexion controls, reject stale cp81 source; editor-only publish retains exact approved Physics V2 PCK gate.

## Scope & evidence boundaries
This fixes the demonstrated *whole-arm regression* and provides the semantic elbow bend control that was missing from the UI. The separate original **right-hand palm/mesh** issue is NOT claimed solved. Owner `autocheck:false` will evaluate actual arm posture and hand silhouette; do not run additional autonomous aesthetic/game tests or release unapproved sprites.

## Next
Observe both editor-only Pages and exact hosted live verifier to TERMINAL, record run ids, source sha, original game SHA and hosted status. Owner opens Base Idle, adjusts right and left elbow bend independently with new controls, inspects before and after wrist/hand style switching; if still distorted, isolate wrist/hand geometry separately.

**Trạng thái: PARTIAL — source prepared, deployment and owner art review pending.**
