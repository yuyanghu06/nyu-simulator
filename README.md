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

- **WASD:** walk; **mouse:** automatically look and turn; **arrow keys:** move and turn.
- Playing captures the mouse in the center. Press **Escape** to release it,
  then click the world to capture it again.
- **Shift:** run; **Space:** jump once per press.
- The voxel player breathes and shifts weight at idle, blends into walking/running,
  and uses separate airborne and landing poses. Character shapes and colors stay the same.
- **E:** talk or interact when a prompt appears.
- **M** or click the minimap to search for a place and travel there.
- **Scroll** to adjust the walking camera’s distance.
- Touch devices have movement buttons and drag-to-look controls.

Meet fictional neighborhood regulars: two expensive matcha carts, Stern’s finance
circle, park musicians, unhoused chess players, a corner regular, and Pigeon Man.
Talking to Pigeon Man calls a flock that circles and lands. No account or payment.

At **The Chess Regulars**, press **E** or tap **Interact** to take the empty
stool. Click or tap a white piece and a highlighted square to move. The park
regular plays Black. Press **Escape** or choose **Stand up** to return to walking.

## Map and appearance

The world covers the park and its immediate campus neighborhood, including Bobst,
Kimmel, Global Center, Silver, Stern, Courant, Leslie eLab and Washington Square
Arch. It does not include the wider Manhattan campus. The existing model’s
positions, shapes, landmark materials and city vertex colors are retained.
The sky follows New York time. Selected windows, streetlights and colored LED
accents turn on at sunset and switch off at sunrise.

Trees have stepped block-style canopies at mapped locations. The surrounding
buildings have masonry, windows and doors fitted to their mapped walls. Selected
buildings use materials from architectural references, and Bobst and Lipton have
individually modeled trim and entrances. The remaining façades have approximate
colors and window layouts. Characters and props use original stylized geometry.

Everything runs in the browser. Previously saved shirt colors still apply.
The simulator uses its own Supabase project for live multiplayer.
Fonts load from Google Fonts.

## Multiplayer

**Jump in** automatically connects you to the shared campus when Supabase is
configured. Other players appear in the park as they move. The game opens
right away and remains playable if the connection drops.

For local setup, set `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` in the ignored
`.env` file using the names in `.env.example`. Only those two values enter the
browser build. Keep `SUPABASE_SECRET_KEY` server-side.

The dev server uses a separate room from built copies. Open two dev sessions
or two built sessions with the same Supabase project to meet in the game.
Realtime carries temporary session membership and live movement.

## Checks and records

```sh
npm run ci
```

See [asset sources](docs/assets.md), [verification](docs/verification.md) and
[current milestone](milestones/milestone.md). The asset guide includes the model and map credits.
