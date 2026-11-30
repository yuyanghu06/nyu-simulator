# Compared memory in the same Chrome walkthrough

- Local timestamp / acting role / milestone: 2026-11-30T14:02:32.156532-05:00 / orchestrator / campus memory
- Requested scope: Measure the retained browser memory before and after the two changes with the same game route.
- Starting repository state: Original d4d4d84 served from a clean archive. Candidate was served from the isolated checkout.
- Work performed / changed files: Repeated fresh Chrome pages at 1200 by 800 and a fixed noon clock. Selected Jump in, walked, and traveled to Bobst, Courant, and the Arch before collecting garbage and reading memory.
- Decisions: Compare the JavaScript heap and backing storage separately, then add their savings. Record scene geometry bytes separately.
- Checks and evidence: Playing heap went from 35,151,204 to 24,435,024 bytes and backing storage from 179,229,895 to 172,060,972 bytes. The total measured reduction was 17,885,103 bytes. Scene geometry fell from 163,608,632 to 151,542,884 bytes. All three positions matched and there were no browser errors.
- Resulting state / acceptance: Chrome retained about 18 MB less across the two measured categories. The game walked and reached the same landmarks.
- Remaining work and handoff: Complete the independent verification, full project checks, and evaluation.
