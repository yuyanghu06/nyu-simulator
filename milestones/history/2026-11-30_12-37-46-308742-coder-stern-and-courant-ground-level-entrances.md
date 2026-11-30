# Polished the two Gould Plaza entrances

- Local timestamp / acting role / milestone: 2026-11-30T12:37:46.308742-05:00 / coder / ground floor polish
- Requested scope: Give Stern and Courant distinct grounded entry fronts readable from the existing plaza.
- Starting repository state: The old Stern rotunda was solid below its slanted upper glass. The main Courant bay read as blank brick.
- Work performed / changed files: Built the Stern glass vestibule, stone columns, narrow upper window band and lettering. Fitted Courant's brick-and-bronze entry, address lettering and trim on ten lower windows. Connected the walkable top of each threshold to the plaza. Added plaza-entrances.js and wired it through courant-stern.js.
- Decisions: Retain the source tower geometry and preexisting routes. Reduce Stern's recess after the initial independent test found the player stopped 0.642 m short of the door beyond normal body clearance.
- Checks and evidence: The revised Stern jamb sits 0.235 m past normal circular body clearance. The coder confirmed all 1,446 low column and plinth vertices sit within the existing collision. Focused tests passed.
- Resulting state / acceptance: Plaza implementation and fit correction complete.
- Remaining work and handoff: Retest the four final building approaches as one build.
