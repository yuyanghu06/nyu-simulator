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

- **WASD** to walk, **Shift** to run, **Space** to jump, and **E** to talk.
- Move the mouse to look. **Escape** releases the mouse. Click the world to
  capture it again. Scroll to zoom, **F** to change the camera, **Q** to swap
  shoulders, and **V** to switch first-person view.
- Find a **Citi Bike** station on the campus map. Press **E** at a dock to
  borrow a bike, and press **E** again to get off. Pedestrians sometimes cross
  ahead as you ride. **B** calls a bike and **G** mounts or dismounts it.
- Jump over the fountain rim to swim, then jump toward the rim to climb out.
- **M** opens the map. Select a destination or place a pin and select **Go to
  pin**. **Y** switches the minimap between north-up and following your view.
- **H** starts the five-stop timed route. Reach the Arch to start the clock
  and follow the purple marker. Best times are saved in this browser.
- **O** opens settings. Rebind controls, change graphics, pick your clothes
  and name, or turn on swinging, wall running, double jumping, gliding, ledge
  climbing, and charge jumping. On a touchscreen, use the stick to move, drag
  the campus to look, and pinch to zoom.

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

Trees use layered leaf clusters, tapered branches and painted color at mapped
locations. The title screen flies over the same campus you can walk and ride
through. Park visitors have distinct faces, clothes and accessories. The surrounding
buildings have masonry, windows and doors fitted to their mapped walls. Selected
buildings use materials from architectural references, and Bobst and Lipton have
individually modeled trim and entrances. The remaining façades have approximate
colors and window layouts. Characters and props use original stylized geometry.

The browser remembers previously saved shirt colors and the new wardrobe and controls.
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
Realtime carries temporary session membership, movement, guest names and
wardrobes. Press **T** or select **Tag** to invite a nearby guest to a round.
The inviting player's game judges contact for that round.

## Checks and records

```sh
npm run ci
```

See [asset sources](docs/assets.md), [verification](docs/verification.md) and
[current milestone](milestones/milestone.md). The asset guide includes the model and map credits.
