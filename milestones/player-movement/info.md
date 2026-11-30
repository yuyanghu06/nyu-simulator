# Player movement and animation

Goal: match Stanford Simulator’s movement feel while preserving the existing voxel character.
Scope: animated idle, smooth facing and walk/run transitions, separate airborne/landing motion, captured mouse with automatic view/facing control and safe release for menus/Escape. Existing keyboard/touch controls and campus collision remain.
Completion criteria: independent live-browser motion/capture/menu checks, meaningful behavior tests, production build and independent evaluation.
Status: COMPLETE — independent tester PASS and evaluator ACCEPT. Ten independent player tests and final32-test CI/build pass. Original character geometry/colors are unchanged.
Evidence: [browser and behavior report](../../docs/player-verification.md); [reference observations](../../docs/player-reference.md). Screenshots are in artifacts/player-movement/.
Limits: exact Stanford timing is approximate; physical touch hardware and other browsers untested. No reference code/artwork copied or new runtime dependencies added. This update remains local.
Next: play at http://127.0.0.1:4177/; Escape releases the cursor and opens settings. No required work remains for this milestone.

Reporting: show actual screenshots directly in chat because the user may be away from this computer. Motion previews should accompany animation work when useful.
