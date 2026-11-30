# Verified the Stanford entry and Supabase options

- Local timestamp / acting role / milestone: 2026-11-30T13:28:40.595628-05:00 / researcher / campus multiplayer
- Requested scope: Establish the referenced player flow and choose a supported Realtime approach.
- Starting repository state: The configured nyu-sim project is active. The app currently has one local player.
- Work performed / changed files: Inspected Stanford Simulator’s public start page and served multiplayer module for behavior. Compared Supabase’s MIT browser Realtime example and Apache-2.0 Flutter game example, plus Broadcast and Presence documentation.
- Decisions: Match the automatic shared-campus entry experience and render NYU’s original avatars. Use the official standalone Realtime SDK with Presence for membership and Broadcast for throttled poses. Use only the publishable key in the browser.
- Checks and evidence: Stanford shows Play with no required name, room, or sign-in. Its served code enables multiplayer automatically and separates account-based chat. The Realtime SDK release is MIT and supports the current Node runtime. Sources include [Stanford Simulator](https://stanfordsimulator.com/), [Supabase Realtime JS](https://github.com/supabase/supabase-js/tree/master/packages/core/realtime-js), [Broadcast](https://supabase.com/docs/guides/realtime/broadcast) and [Presence](https://supabase.com/docs/guides/realtime/presence).
- Resulting state / acceptance: Research complete. The live target still needs a two-client channel check.
- Remaining work and handoff: Plan the minimum auto-join, movement, and disconnect flow.
