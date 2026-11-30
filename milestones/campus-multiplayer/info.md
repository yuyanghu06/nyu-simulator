# Campus multiplayer

Let players who enter the simulator meet and see one another moving through
the same campus. Use the configured nyu-sim Supabase project. Keep the
browser key separate from the privileged server key.

Completion requires actual peer movement and cleanup across two browser
sessions, a safe browser build, project checks, and independent review.

Complete locally. Jump in automatically joins the shared campus. Two Chrome sessions verified seeing, moving, traveling, reconnecting and leaving. Solo play and the server-key boundary passed. The configured preview runs on port 5187. See the [latest pass](../history/2026-11-30_13-42-48-187401-orchestrator-completed-local-campus-multiplayer.md).

## Player titles and continuous rendering

The follow-up adds plain white `play #x` titles above other online players and
keeps their meshes in the draw list regardless of distance or camera direction.
The check needs to cover the label placement, motion, distant players and
departure. Implemented locally. [Implementation](../history/2026-11-30_13-58-22-777982-coder-added-multiplayer-titles.md). [Follow-up plan](../history/2026-11-30_13-57-18-115355-planner-multiplayer-titles.md).

Two Chrome sessions verified the player title on a local test room through
movement, distance, camera turns and departure. The live service was outside
this check. [Browser evidence](../history/2026-11-30_14-02-23-748943-tester-verified-multiplayer-titles-in-chrome.md).
Independent review accepted the changes. [Review](../history/2026-11-30_14-03-13-586265-evaluator-accepted-multiplayer-titles.md).
Both Chrome sessions and all 58 tests passed again after pulling the street update. [Final checks](../history/2026-11-30_14-04-37-274002-orchestrator-rechecked-multiplayer-after-street-pull.md).
GitHub main release. [Release checks](../history/2026-11-30_14-09-39-177128-orchestrator-prepared-multiplayer-titles-for-main.md).
