# Building and tree verification

Chrome loaded the local preview at `http://127.0.0.1:5177/`. The checks below use the same models, map, sidewalks and building walls that the simulator loads when a player starts.

## Street checks

| Location                                 | What worked                                                                                                                                                                                                                                                                            | Local screenshot                                                      |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| Washington Square Arch                   | The passage stayed clear. Street-facing buildings had windows and stone or brick walls, with blocky tree crowns beside the path. Walking north for 1.2 seconds moved 4.32 m.                                                                                                           | `artifacts/verified-arch.png`                                         |
| Silver Center and Washington Square East | Selecting Silver Center on the map put the player on the park-side sidewalk. Looking north showed the limestone and framed windows on Silver Center, varied masonry buildings beyond it, and the park tree at the curb.                                                                | `artifacts/verified-washington-square-east.png`                       |
| Bobst Library                            | The map placed the player outside the entrance. Walking back about 6 m showed the red stone joints, dark entrance glazing, door handles and unobstructed sidewalk together.                                                                                                            | `artifacts/verified-bobst-approach.png`                               |
| Stern and Gould Plaza                    | The map landed on the raised plaza at 3.32 m. The suited group appeared alongside the two nearest block-canopy planters.                                                                                                                                                               | `artifacts/verified-stern.png`                                        |
| Courant Institute and west-side chess    | Courant loaded at plaza level and showed window surrounds and nearby square crowns. The chess destination remained usable, with nearby buildings and the park edge visible at walking height.                                                                                          | `artifacts/verified-courant.png`, `artifacts/verified-west-chess.png` |
| Lipton Hall                              | Walking north on Washington Square West reached Lipton. The two stone-framed entrances, street-facing window frames and open sidewalk were visible. Fly raised the player from 0.16 m to 18 m. Walk returned the player to the same sidewalk and Camera switched back to third person. | `artifacts/verified-lipton.png`                                       |

The app reported 60 frames per second at the settled desktop views. The number of draw calls, which counts separate requests to draw parts of the scene, varied from roughly 60 at Silver to 772 at Stern with the nearby characters. Chrome captured no warning or error entries during these checks. These are observations from one Mac and browser.

After the door height fix, Chrome reloaded the map and repeated the Arch, Silver Center and Washington Square West routes. The Lipton approach still reached the sidewalk, at 0.16 m elevation and 60 frames per second, with no warning or error entries.

## Automated checks

`npm run ci` passed formatting, all 12 tests and the production build. Vite warned that the main JavaScript file is larger than 500 kB before compression. The four new tests checked the following.

- All 16 retained city tiles render façade detail close to their loaded walls, with sampled panes touching the mapped wall behind them. The loaded world reported 6,666 clad wall sections, including 4,156 with windows and 87,419 fitted openings.
- Each of the 45 rendered street doors had a mapped sidewalk or paving surface within 3.5 m of its front and 0.65 m of its sill height.
- Bobst and Lipton detail fit their source buildings and reached sidewalk height. All four campus plaques had walkable approaches.
- All 127 park, sidewalk, Courant garden and Gould Plaza canopies rendered with solid blocks above their mapped locations.

## Limits

The references support individual colors and styles for selected buildings. Other buildings use the source map's color for each wall, with windows and entrances fitted to the mapped shape. A sample walk can check placement, color variety and how walls read from the sidewalk. It cannot confirm the current paint, glass or exact opening count at every address. See [campus geometry and sources](assets.md).

The screenshots are local evidence under the ignored `artifacts/` directory. Browser testing covered the local desktop build. Mobile and production checks are outside this testing pass.
