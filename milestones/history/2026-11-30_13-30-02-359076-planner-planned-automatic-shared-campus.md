# Planned the automatic shared campus

- Local timestamp / acting role / milestone: 2026-11-30T13:30:02.359076-05:00 / planner / campus multiplayer
- Requested scope: Use the configured Supabase project to show other players automatically after Jump in.
- Starting repository state: The Stanford entry flow and Supabase options were researched. The live project accepted a temporary public Realtime join with the publishable key.
- Work performed / changed files: Planned transport, browser variables, avatar rendering, player motion snapshots, cleanup and real two-client testing. Split source ownership for parallel coding.
- Decisions: Use one shared campus in each local or built environment. Membership uses Presence and movement uses throttled Broadcast. The browser gets only the URL and a publishable-format key. The campus does not wait for the network to let someone play.
- Checks and evidence: Confirmed the hosted nyu-sim project accepts a public join. The env URL uses HTTPS and its publishable value has the expected prefix. No credentials were printed or hosted settings changed.
- Resulting state / acceptance: Plan accepted.
- Remaining work and handoff: Implement and test connection and avatar rendering.
