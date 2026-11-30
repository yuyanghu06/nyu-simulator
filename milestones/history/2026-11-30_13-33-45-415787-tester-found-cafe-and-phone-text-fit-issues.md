# Found café and phone text fit issues

- Local timestamp / acting role / milestone: 2026-11-30T13:33:45.415787-05:00 / tester / floating encounter text
- Requested scope: Check the floating text, camera facing, actions, and Escape in the local Chrome build.
- Starting repository state: The first implementation passed formatting, all 55 tests, and the production build.
- Work performed / changed files: Visited encounter locations in Chrome and saved screenshots under artifacts/encounter-text. Stepped sideways and turned at the Pigeon Man. Also used Chrome phone emulation.
- Decisions: Keep the text in the world and move both café anchors up to clear their canopies. Reduce the touch text size so a narrow phone has room at both edges.
- Checks and evidence: Esc opened no settings popup. The pigeon text stayed facing the camera as the compass changed from northwest to west. E called the flock and opened the chess conversation. The touch Interact button also called the flock. The café image showed the canopy clipping the prompt, and the 420 px image left only about 6 px at each edge of the pigeon instruction.
- Resulting state / acceptance: Interaction behavior passed. Text placement needs a correction before acceptance.
- Remaining work and handoff: Raise café labels, fit the mobile text, and repeat the affected browser checks.
