# NYU Simulator

Walk around Washington Square Park and NYU’s surrounding campus buildings.
A standalone local project inspired by [Stanford Simulator](https://stanfordsimulator.com/)
and [Berkeley Simulator](https://berkeley-simulator.pages.dev/), with NYU geometry
from the existing Flock map. This is an original implementation, not a copy of
those sites’ shipped code.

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

The source models include photo-informed architectural approximations. They are
not a surveyed or photorealistic reconstruction. Trees retain mapped positions
and use newly generated leafy canopies with cutout leaves and shadows. Characters
and props are original stylized geometry. Building interiors are not modeled.

Everything runs in the browser. The only saved preference is a shirt color in
browser storage. No Flock backend, member data, credentials or live services are
used. There is no multiplayer. Fonts load from Google Fonts.

## Checks and records

```sh
npm run ci
```

See [asset sources](docs/assets.md), [verification](docs/verification.md) and
[current milestone](milestones/milestone.md). Imported models retain their metadata
and attribution. Original model licensing should be checked before public reuse.
