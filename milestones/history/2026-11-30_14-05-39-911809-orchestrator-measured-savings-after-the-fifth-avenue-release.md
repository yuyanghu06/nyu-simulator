# Measured the savings after the Fifth Avenue release

- Local timestamp / acting role / milestone: 2026-11-30T14:05:39.911809-05:00 / orchestrator / campus memory
- Requested scope: Find the additional savings after the separate street asset pack went live.
- Starting repository state: GitHub main advanced to 08b17a3 during this task. Neither production file from this task changed in the street release.
- Work performed / changed files: Archived 08b17a3 into two isolated local copies and overlaid only the sampler and arch kit in one. Ran the same fresh-page Chrome setup and walking and travel route.
- Decisions: Report the latest savings separately from the original d4d4d84 comparison and from the street download reduction.
- Checks and evidence: At the final stop, Chrome heap fell from 32,832,080 to 26,357,124 bytes and backing storage from 168,651,015 to 161,578,458 bytes. Geometry fell from 152,989,674 to 140,923,926 bytes. All three destinations matched and the browser reported no errors.
- Resulting state / acceptance: The two changes saved an additional 13.55 MB of JavaScript heap and backing storage on the Fifth Avenue release.
- Remaining work and handoff: Complete the final full checks and independent review, then keep the accepted work on a local branch.
