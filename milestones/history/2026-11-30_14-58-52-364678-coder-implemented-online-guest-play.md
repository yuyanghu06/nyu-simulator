# Implemented guest names and tag

- Local timestamp / acting role / milestone: 2026-11-30T14:58:52.364678-05:00 / coder / campus play and art
- Requested scope: Allow nearby guests to challenge and play tag, and show their saved look and name.
- Starting repository state: The game already shares guest poses over Supabase Realtime.
- Work performed / changed files: Added bounded names, shared wardrobe fields and an opt-in two-player tag match with invitations, countdown and contact handoffs.
- Decisions: Judge tag in the host player session. The existing service carries match messages.
- Checks and evidence: An isolated two-Chrome mock room passed wardrobe and title display, invite, decline, countdown, handoffs, rename and departure.
- Resulting state / acceptance: Online code ready for integrated browser checks.
- Remaining work and handoff: Verify the game toolbar and match feedback in the full app.
