# NYU Simulator

Walk around Washington Square Park and NYU’s surrounding campus buildings.
A browser game inspired by [Stanford Simulator](https://stanfordsimulator.com/)
and [Berkeley Simulator](https://berkeley-simulator.pages.dev/), with NYU geometry
from the existing Flock map. This is an original implementation, not a copy of
those sites’ shipped code.

[Play NYU Simulator](https://nyu-simulator.vercel.app/)

## Run

Requires Node.js 22.22 or newer.

```sh
npm install
npm run dev
```

Open **http://127.0.0.1:5177/**. For a production build, run `npm run build` and
`npm run preview` (http://127.0.0.1:4177/).

## Explore

- **WASD:** walk; **drag:** look around; **arrow keys:** move and turn.
- **Shift:** run; **Space:** jump.
- **E:** talk or interact when a prompt appears.
- **M:** open the campus map, search for a place, and travel there.
- **V:** switch first/third-person camera; **scroll:** camera distance.
- **1:** walk; **2:** fly. While flying, Space rises and Shift descends.
- **T:** change daylight; **H / Escape:** controls and settings.
- Touch devices have movement buttons and drag-to-look controls.

Meet fictional neighborhood regulars: two expensive matcha carts, Stern’s finance
circle, park musicians, unhoused chess players, a corner regular, and Pigeon Man.
Talking to Pigeon Man calls a flock that circles and lands. No account or payment.

## Map and appearance

The world covers the park and its immediate campus neighborhood, including Bobst,
Kimmel, Global Center, Silver, Stern, Courant, Leslie eLab and Washington Square
Arch. It does not include the wider Manhattan campus. The existing model’s
positions, shapes, landmark materials and city vertex colors are retained; warm
lighting changes the atmosphere rather than painting all buildings one color.

Trees have stepped block-style canopies at mapped locations. The surrounding
buildings have masonry, windows and doors fitted to their mapped walls. Selected
buildings use materials from architectural references, and Bobst and Lipton have
individually modeled trim and entrances. The remaining façades have approximate
colors and window layouts. Characters and props use original stylized geometry.

Everything runs in the browser. The only saved preference is a shirt color in
browser storage. No Flock backend, member data, credentials or live services are
used. There is no multiplayer. Fonts load from Google Fonts.

## Checks and records

```sh
npm run ci
```

See [asset sources](docs/assets.md), [verification](docs/verification.md) and
[current milestone](milestones/milestone.md). The asset guide includes the model and map credits.
