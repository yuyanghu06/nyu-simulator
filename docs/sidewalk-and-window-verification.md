# Sidewalk and window verification

Status: PASS. The new geometry, fixture placement, artwork and lighting checks pass. Chrome confirms the repaired red building and representative finished streets. Independent evaluation is handled separately by the evaluator.

## Reported floating building: before and after

The unchanged before photo is `artifacts/sidewalk-window-qa/floating-building-before.png`, copied from `artifacts/neighborhood-south-east-street.png`. The red building at the far right visibly floats above the street.

The repeat route used map travel to Courant, a left turn of about 900 ms, then a forward walk of about 4.5 seconds. It reached `(146.52, 0.02, 197.09)`, close to the old `(146.63, 0.02, 197.05)` position. The new single shoulder camera was inside nearby geometry there. Advancing the player to `(150.69, 0.02, 195.11)` placed the following camera near the earlier first-person viewpoint and cleared the obstruction.

`artifacts/sidewalk-window-qa/floating-building-after-early.png` shows the red facade reaching the street and new beveled windows on the nearby buildings. Actual geometry checks also verify the exact source wall near `(208.95, 212.82)`: its former 4.55 m gap is filled down to the verified paving height around 0.18 m. The fill joins the original wall and its original ground footprint. Upper wall positions and roof tiers remain in place.

The old photo used first person and warm lighting; the after photo uses the pulled shoulder camera and actual daytime lighting. These are matched street-angle views, not pixel-identical captures.

## Browser evidence

The early architecture-only snapshot ran on port 4189 from `artifacts/sidewalk-window-qa/architecture-build/`, JavaScript `index-CqmFaLV1.js`. Final fixture checks used a separate copy of the passing production build on port 4190: `artifacts/sidewalk-window-qa/final-build-Bc2E2jA7/`. This prevented other source edits and builds from reloading the test page.

| View | Observed result | Local image |
| --- | --- | --- |
| Western park edge, map travel to Chess | Notice board stands on the curb with four distinct flyers. New window frames, glass and blinds are visible on the buildings across the street; a broad paved route remains beside the board. | `west-posters-and-windows.jpg`, `west-readable-posters.jpg` |
| Notice-board close-up | Live Jazz, Chess Club, Zine Fair and Lost in NYC flyers have readable headings and different colors, with a smaller overlaid flyer and painted LOWER tag. | `poster-art-closeup.jpg` |
| Western mailbox, walked from Chess along and across the street | Rounded blue hood, open mail slot, framed U.S. MAIL/collection label, side notice, sticker and separate grounded feet are visible. Walked around its side without entering its solid body. | `mailbox-street-view.jpg`, `mailbox-label-closeup.jpg` |
| Western utility cabinet near Judson | A flyer and large WSQ paint tag appear on the cabinet face; the base touches the sidewalk. Walked around from the plain vented back to check the decorated front. | `utility-poster-graffiti.jpg`, `utility-art-closeup.jpg` |
| Eastern park edge, map travel to Silver Center | Curved lamp arms, cream lamp heads, poster wraps, wide paved sidewalk and varied adjacent buildings are visible. A second view includes the red hydrant across the street. | `east-curved-lamps-and-windows.jpg`, `east-lamp-hydrant-and-campus.jpg` |

All image names in the table are under `artifacts/sidewalk-window-qa/`. The detail crops are from the same actual browser scene; full street-context views are retained beside them.

Map travel, ordinary walking, turning and walking around the fixtures worked on these routes. The new body collision stopped a direct shortcut at a tree and a northern shop corner; those were avoided by using the mapped route and another destination. The north-side attempt did not yield a final close-up, so no complete four-quadrant visual sweep is claimed. The automated placement checks inspect every generated fixture.

The captured browser warning/error log was empty in both snapshots. After active views settled, the checked routes reported 60 fps on this Mac. This is an observation under the current shared machine load, not a guarantee for other computers. No viewport override was applied. The camera's normal wheel zoom was used for close-ups.

## Actual geometry and lighting checks

`tests/sidewalk-window.test.js` adds five checks using the real saved map and rendered Three.js geometry:

- Every completed base strip joins a real source ground edge, rather than an upper roof tier. Rays hit both its original wall above and its actual new fill below. Street sides meet sampled paving; unmapped lot sides meet the shared visible scene floor. The exact reported red facade must be included.
- Sampled beveled windows have measurable depth and a real source or completed wall behind them on all 16 tiles. Every restored lower-story pane is checked against the actual masonry behind it.
- All new fixture centers and footprint corners sit on mapped sidewalks at the correct height. Actual mesh vertices touch the paving. Their solid bodies block walking, while a continuously sampled full-body-width strip beside each fixture stays open after all furniture is registered.
- More than 100 printed faces are ray-checked for outward visibility and attachment to actual solid objects. Different flyer, postal-label and paint-tag designs remain in a three-mesh group rather than separate objects for every surface.
- The compact window texture preserves the same daytime glass artwork for occupied and unoccupied variants. Only occupied glass emits warm light; frame corners stay dark. The real night-lighting controller turns both the new window and lamp materials on and off. The test uses explicit scene state and does not change the computer clock.

The earlier neighborhood door test now decodes the compact texture grid correctly. The strict original-wall bounds check excludes only the four explicitly named new mesh types; the new base and window geometry have their own actual-support checks. The existing furniture check accepts both old polygon arrays and the current height-aware records while preserving its collision assertions.

## Final command result

`npm run ci` passed formatting, all **51 tests**, and the production build. The resulting JavaScript was `index-Bc2E2jA7.js`, 894.77 kB before compression, with 76 transformed modules. Vite retained its normal warning that the main JavaScript chunk exceeds 500 kB.

Four failures reported immediately after the shared pull were known before this pass. The final shared checkout resolves them; they are not being hidden or marked as expected failures. This tester changed only the assigned tests and verification files.

## Limits

The screenshots show the actual daytime phase from New York's clock. Night emission and switching were verified directly through the scene controller, but no actual night browser capture is claimed. Visual samples cover representative western and eastern fixtures and the southern red building, rather than every object or every street face. Building details are architectural approximations. Physical mobile devices, other browsers and public publication were outside this pass.
