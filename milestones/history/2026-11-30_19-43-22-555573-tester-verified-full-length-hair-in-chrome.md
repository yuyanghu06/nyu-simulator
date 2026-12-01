# Verified hair color and shape in the normal game

- Local timestamp / acting role / milestone: 2026-11-30T19:43:22.555573-05:00 / tester / female avatar
- Requested scope: Verify the new model in Customize, the regular walking camera and the 390 px touch layout, and catch the former color bug.
- Starting repository state: Both revised source files were in place at the local preview.
- Work performed / changed files: Added tests/character-appearance.test.js and recorded matched desktop and phone Chrome runs in artifacts/female-avatar-styling/tester/.
- Decisions: Compare Soft black and Blond in all four angles, and use the same model through reload, play and in-game settings.
- Checks and evidence: All four rotations showed the tips changing color. In the same lower image regions 376 to 796 pixels changed in the new model, compared with zero in the old one. Female, Blond and Cream persisted through reload. The normal camera showed the rear drape while idle, walking and running. Touch walking and the 390 px preview passed. No browser failures were logged. The new regression failed on the previous model and passed on the candidate. All 74 tests, formatting and the production build passed.
- Resulting state / acceptance: Ready for independent review.
- Remaining work and handoff: Evaluate the patch and verify that the final screenshots represent the usual play path.
