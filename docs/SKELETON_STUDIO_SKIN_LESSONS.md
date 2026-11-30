# Skeleton Studio skin lessons — 2026-11-30

## OBSERVED — bigger source images do not make a skin riggable
An HD (362×362) Idle extracted into 15 rectangular/ROI segments can recompose pixel-identical original Idle yet still be visually grotesque on RUN6. The original Aseprite had ONE flattened layer. Separate contours, hidden anatomy and joint correspondences were not actually authored. RUN02 shoulder x gap 2 units vs original Idle gap ~18.56 native; fixed-length bone rotation/scale can make the right shin width nearly 1.96× native. Passing source PNG decodes, mask counts and run IK tests is not sprite-art acceptance.

## DECISION — fail closed and use original only as STATIC comparison
Mark current packed source `skinCompatibility=SOURCE_REFERENCE_ONLY`, `productionRenderAllowed=false`; display original first Idle PNG below the editable skeleton for proportion calibration. No RUN PNG/atlas export. Never present the static original as a running character. Load all PRIVATE bytes from owner-local file, never in PUBLIC git. Later full authoring needs separately closed shapes, bend correctives and owner approval.

## OBSERVED — Pages stage depends on expiring artifacts
Hardcoded run `46272404964` no longer contains `github-pages`; it still contains unrelated browser proof. Changed editor pipeline to select newest nonexpired public Pages artifact, then verify original approved game PCK SHA256 `d2a34cf5c25a1ad369f20780902174042908db537a4d7af1a7b4b11743495626` and release receipt. If no valid artifact, BLOCKED; never silently rebuild/swap approved game.

## EVIDENCE
Pages #46417422350 terminal SUCCESS; live HTTP #46417611996 terminal SUCCESS; PRIVATE source never uploaded to PUBLIC. Owner must visually check actual reference and later fully authored RUN6 skin. Checkpoint 00000064.

## 2026-11-30 — Actual Skin Studio compatibility is the deliverable
- **Owner correction:** Rendering a separate PNG/GIF strip is not a solution when the user's active tool is Skeleton Studio's 15-part bone editor. Deliver a *local importable JSON* with each `part.bone` bound to the exact canonical frame joint IDs and verify the active Studio picks the correct per-frame imagery.
- **Old root cause:** One flattened Idle artwork cut into 15 ROI masks has broken surfaces and rest landmarks from a different pose; blindly scaling those 15 masks across six skeleton poses produces huge heads, severed shoulders, pants scraps, and ghost art. Increasing 72→362 source resolution does NOT repair anatomy.
- **New schema (additive, user-local):** `POSE_AWARE_RIG_PARTS_V2` under existing V1 format: six `frameRestJoints`, matching canonical `frameIds`, 15 parts with six full RGBA `frameImages` each. Studio paints and hit-tests the selected frame's own art and retargets only edits from that frame's rest. File ≈696KB, 90 PNG layers; never include pixels in PUBLIC.
- **Useful extra fix:** When the model is unset or switched off, clear the actual Canvas bitmap so prior corrupt art cannot misleadingly remain while the UI says `Chưa chọn model`.
- **Technical deployment evidence:** stage/Pages #46424374196 PASS. Initial hosted verifier #46424374168 FAIL on stale marker `ctx.drawImage(cache[id].img`. Fixed marker for new `asset.img` code at 6353e061 and reran fresh hosted #46424768387 PASS, with original game and receipt unchanged. Automated source/HTTP checks do not prove owner art acceptance or manual drag usability.
- **Pending art:** the torso, shorts and hands/feet drawn into new independent parts are drafts; owner tests in tool and refines shape/seam quality. See PUBLIC checkpoint 00000066 and PRIVATE 00000062.

## 2026-11-30 V5 technical lessons
(1) Do not scale both limb dimensions by bone-length ratio; use bone-axis transform: axial length=new/rest, perpendicular width=1/sourceScale, and exact inverse hit-test for both skin preview and PNG export. (2) Do not inherit frame.skinParts corrections across unrelated packs; namespace new pose-aware edits under frame.skinPartModels[modelId] without deleting old data. (3) Prefer explicitly chosen yellow joint pivot over overlapping front part during drag. (4) Explain the exported JSON includes motion+art offsets, NOT new source PNG layers. Actual Pages #46426771211 and live #46426771136 terminal success, but V5 body artist review remains pending (PUBLIC cp67 / PRIVATE cp63).
