# Release only the Bobst atrium changes

- Local timestamp / acting role / milestone: 2026-12-02T15:04:23.795465-05:00 / planner / Bobst Library atrium
- Requested scope: Push the completed Bobst update.
- Starting repository state: The local model was accepted on an older checkout that also contains earlier chess work. GitHub main already has the newer avatar, camera, map, and campus changes.
- Work performed / changed files: Reviewed the Bobst-only edits and created a clean release checkout from 7a91241.
- Decisions: Carry over the model and doorway. Connect the new view range through the current player camera and preserve the newer game controls.
- Checks and evidence: The Bobst shell, placements and footprints match between checkouts. The public Vercel game was serving 7a91241 when release work started.
- Resulting state / acceptance: Plan accepted.
- Remaining work and handoff: Integrate the camera and tests, walk through the combined build, and check the exact GitHub commit in Vercel.
