# Beast Arena Skeleton Studio — Agent Workspace Protocol v1

## Purpose and authority
This protocol makes Skeleton Studio **data-driven for AI agents**. An authorized agent (ChatGPT GitHub connector, Codex, another GitHub-capable assistant, or a GitHub App) may create/edit/reorder frames, joints, stance contacts, 2D locations, camera near-side, and per-frame bone depth for any character/animation by updating versioned JSON in this PUBLIC repository. It is the same document format the human browser editor uses. No computer-use/brittle mouse clicks, image prompts, or editing the owner's device localStorage is required.

This is a **public skeleton-pose workspace only**; never upload private character sprites, reference photos, secrets, user credentials, undisclosed copyrighted assets, internal code, or nonpublic art. Read the repo root AGENTS.md, docs/START_HERE.md and latest checkpoint before changing source.

## Canonical discovery
- Repository: `ngocnhanvo/beast-arena-actions` branch `main`
- Manifest: `static/skeleton-studio/agent-workspaces/index.json`
- Live manifest: `https://ngocnhanvo.github.io/beast-arena-actions/skeleton-studio/agent-workspaces/index.json`
- Each entry: `{id, project, character, clip, path, review}`
- Paths relative to `static/skeleton-studio/`, under `agent-workspaces/`, no `..`, no external URLs. The ID represents the project/character/animation slot; do not infer it from display names after rename.
- Current first workspace: `agent-workspaces/beast-arena/base-character/run.json`
- Live rig: `https://ngocnhanvo.github.io/beast-arena-actions/skeleton-studio/agent-workspaces/beast-arena/base-character/run.json`
- Document schema: `beast-arena/skeleton-studio-v2`, `canvas: [80,80]`.
- Manifest schema: `beast-arena/skeleton-agent-workspaces-v1`, `visibility: "public-skeleton-only"`.
- `review: "POSES_NOT_YET_OWNER_APPROVED"` MUST remain unless owner explicitly approves.

## Agent read/edit/publish (no personal access token in chat)
1. Use the user's connected GitHub tool/App with repository contents **write** permissions. Read the manifest and exact workspace JSON, and retain GitHub blob SHA from the fetch response.
2. Modify only the intended project/character/clip document, preserving existing array/frame/joint IDs unless the user specifically requested replacement. Keep the anatomical `right`/orange and `left`/blue identity independent of z-order/camera.
3. For frames: each element has unique `id`, `name`, positive `durationMs`, finite `rootWorldX`, `positions` covering every joint ID, array `contacts` referencing existing IDs, `boneLayers` optional map with levels -2..2, and `locked: false` for unreviewed new/edited poses. Each [x,y] stays in 0..80. `groundY` is 72 in current run blueprint; stance toe Y matches the floor.
4. For joints: `{id,name,parent,side}` where side is `right`, `left`, or `center`. Parent must exist or be null, and the hierarchy must be acyclic. Add new joint positions to EVERY frame; remove corresponding frame positions, contacts and bone-layer overrides when removing a joint.
5. To add a workspace (project/character/animation): create new JSON in an approved child path and append an entry to `index.json`. To rename, update the entry display fields and optionally path in a coordinated commit (old path may be kept as an alias, but avoid broken links). To delete, remove from the index first and retain an archival backup if needed. Never delete an owner's unexported browser-local clip.
6. Commit with GitHub `update_file` using the EXACT previously observed blob SHA; on conflict refetch/reconcile rather than overwrite. To add use `create_file`. A human can publish from the Studio UI using an optional, short-lived fine-grained GitHub token with **Contents: Read and write** limited to this one repo; the browser holds it in memory only, never in localStorage, never send it to an AI chat.
7. The static editor Pages workflow automatically packages the public rig files with the current unchanged approved game. Verify that workflow and strict live HTTP run BOTH reach terminal success (not just source commit). CI structural validation is not artist approval.
8. The owner chooses **Mở bản AI** once to associate the browser's local library with this remote entry. After that, **Tự nhận thay đổi từ AI** checks for changes while tab is visible (~30 s). It auto-applies new agent revisions ONLY if the local document is unchanged since its last remote baseline; otherwise it reports a conflict and preserves local changes.
9. Browser edits do NOT automatically become GitHub commits. An owner may choose explicit **Ghi frame lên GitHub** (restricted fine-grained token, in memory, verified old blob SHA) or export JSON/ZIP for an authorized agent to commit. Never claim the AI saw unsynced device edits.
10. This implementation allows an agent to operate ALL document/asset-library metadata represented by the public JSON workspace (frames, joints, names, contacts and z-order). It does NOT remotely control the user's mouse, browser login, private original artwork, approved game assets, or protected Private repo by default. A true hosted real-time multiuser backend/OAuth would be a separate authorized scope.

## Example agent action
Owner: "Trong Beast Arena / Base Character / run, đưa chân phải ra trước 2px ở frame 3."
Agent:
- Read manifest, exact run.json and SHA.
- Identify `rightToe`, `rightAnkle` and stance-owner contract; modify the intended bone geometry with continuous motion, without swapping anatomical sides.
- Keep `review` unapproved, write run.json with the fetched SHA and clear commit summary.
- Wait for editor-only Pages deploy and strict HTTP (unchanged game), report SHA/run and ask owner to look at the *same Studio URL*. No manual JSON import is necessary if the owner previously enabled Follow.

## Safety / failure modes
- **Public repo:** never upload private data into these workspaces. A private workspace requires a secure, authenticated backend plus a publicly released sanitized preview (not available in this release).
- **Concurrent edits:** GitHub blob SHA precondition for writes, browser-side baseline comparison, no silent overwrite.
- **Static Pages:** server cannot read user's localStorage; connecting browser to workspace requires explicit owner import once.
- **Security:** never put PATs in source, query strings, CI logs, localStorage or LLM tool arguments. GitHub connector authorization is handled by the platform; the optional direct-browser push sends token only to https://api.github.com.
- **Art:** rig blueprint is provisional; owner `autocheck:false` must review visually before skinning or gameplay. No game deploy implied by a skeleton edit.
