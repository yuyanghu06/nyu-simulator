# NYU Simulator

A standalone, browser-based, playable 3D NYU Washington Square campus simulator.
The user requested this separate repository on November 30, 2026, using Flock’s
map as a reference and Stanford Simulator / Berkeley Simulator as gameplay references.

Follow the shared team workflow at /Users/yuyang/.codex/AGENT_WORKFLOW.md.
Use planner → implement → independent test → independent evaluation; specialists
must not spawn agents. The orchestrator owns milestone journal writes.

Work only in this repository. The Flock checkout is a read-only asset reference.
Never copy its environment, credentials, avatars, contacts, backend or private data.
Keep the app local unless the user requests publication. Use npm scripts for local
preview/build/testing. Document imported asset sources and licenses. Keep JavaScript
under 500 physical lines per file and CSS under 400; format source with Prettier.

At startup read notes.md, milestones/milestone.md, milestones/to-do.md and the
latest linked history. After each meaningful pass update the milestone snapshot,
checklist and append-only timestamped history; maintain source-folder info.md guides.
