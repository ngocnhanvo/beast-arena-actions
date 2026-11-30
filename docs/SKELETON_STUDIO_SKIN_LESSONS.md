# Skeleton Studio skin lessons — 2026-11-30

## OBSERVED — bigger source images do not make a skin riggable
An HD (362×362) Idle extracted into 15 rectangular/ROI segments can recompose pixel-identical original Idle yet still be visually grotesque on RUN6. The original Aseprite had ONE flattened layer. Separate contours, hidden anatomy and joint correspondences were not actually authored. RUN02 shoulder x gap 2 units vs original Idle gap ~18.56 native; fixed-length bone rotation/scale can make the right shin width nearly 1.96× native. Passing source PNG decodes, mask counts and run IK tests is not sprite-art acceptance.

## DECISION — fail closed and use original only as STATIC comparison
Mark current packed source `skinCompatibility=SOURCE_REFERENCE_ONLY`, `productionRenderAllowed=false`; display original first Idle PNG below the editable skeleton for proportion calibration. No RUN PNG/atlas export. Never present the static original as a running character. Load all PRIVATE bytes from owner-local file, never in PUBLIC git. Later full authoring needs separately closed shapes, bend correctives and owner approval.

## OBSERVED — Pages stage depends on expiring artifacts
Hardcoded run `46272404964` no longer contains `github-pages`; it still contains unrelated browser proof. Changed editor pipeline to select newest nonexpired public Pages artifact, then verify original approved game PCK SHA256 `d2a34cf5c25a1ad369f20780902174042908db537a4d7af1a7b4b11743495626` and release receipt. If no valid artifact, BLOCKED; never silently rebuild/swap approved game.

## EVIDENCE
Pages #46417422350 terminal SUCCESS; live HTTP #46417611996 terminal SUCCESS; PRIVATE source never uploaded to PUBLIC. Owner must visually check actual reference and later fully authored RUN6 skin. Checkpoint 00000064.
