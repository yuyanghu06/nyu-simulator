# Delivered floating encounter labels and speech

- Local timestamp / acting role / milestone: 2026-11-30T13:42:21.468736-05:00 / orchestrator / floating encounter text
- Requested scope: Finish the local encounter text change and answer whether Escape still brings up settings.
- Starting repository state: Existing local fence and settings work plus separate campus multiplayer changes.
- Work performed / changed files: Integrated the shared white title and subtitle sprites, right-side interaction text, streamed speech, and removed conversation popup. Updated source and test folder guides.
- Decisions: Keep the prompt beside the face, hold completed speech five seconds, show it immediately under reduced motion, and leave the source change local.
- Checks and evidence: Formatting, all 57 project tests, solo production build, local Chrome desktop and 390 px touch, independent evaluation, and git diff --check passed. Screenshots and motion preview are under artifacts/encounter-text.
- Resulting state / acceptance: Complete locally. Escape releases the mouse without opening settings. Interaction still summons pigeons and the player can keep looking and walking while dialogue appears.
- Remaining work and handoff: No work remains for this request. The separate multiplayer milestone continues on its own checklist.
