# Simulator source

- main.js starts the scene, connects controls, and places interaction
  instructions and spoken lines beside the speaker on screen.
- encounter-hud.js opens park chess from the campus interaction prompt and
  shows spoken lines for the other encounters.
- multiplayer.js connects to Supabase after Jump in. It tracks who is in the
  room and sends short updates when a player moves.
- remote-players.js draws and animates other players using the same faceted
  hoodie, backpack and sneakers as the local player. It uses the shared floating text for
  numbered titles above other players, keeps connected avatars eligible for
  drawing, and frees their title textures when they leave.
- player.js handles walking, jumping, cycling, swimming, sitting at the chess table and optional traversal.
  player-input.js handles remapped keyboard controls and touch input.
  player-camera.js draws five camera views and checks camera clearance.
- campus-bike.js draws the bicycles. bike-stations.js fits three docks to campus
  paving and supplies their map pins. bike-pedestrians.js animates people crossing
  clear paving ahead of moving riders. encounter-hud.js gives E to the rider or
  station when needed. campus-abilities.js handles the six optional ways to
  travel. player-water.js allows crossing the fountain rim.
- game-settings.js stores controls and appearance, including the selected
  avatar and clothing colors. settings-ui.js draws the settings and character
  preview. character-appearance.js reads the same choices for online players.
  play-hud.js updates the phone buttons and active route and tag readouts.
  It also handles the phone movement stick.
- character-face.js builds each face. character-hair.js shapes the longer
  Female cut around the shoulders and over the backpack. The character
  appearance setting recolors the crown, locks, back and highlights together.
- campus-run.js guides a timed route through five existing NYU landmarks.
  campus-tag.js runs invites and two-player rounds over the guest connection.
- world.js loads the campus and the distant Fifth Avenue scenery. campus-extent.js
  defines the walking area and the extra portion of the avenue visible to the
  north. collision.js stops the player at buildings and samples ground heights.
- ground-sampler.js stores ground triangles in a compact numeric array and looks up
  nearby triangles by grid cell to find the surface under a player or prop.
- south-sidewalk.js connects the sidewalk to the raised park paving on
  Washington Square South and fits the concrete face around the original ramp.
- fifth-avenue-sidewalk.js fills the gap between the existing sidewalk and
  building front on the east side of Fifth Avenue.
- landmarks/ preserves the original map’s detailed building constructors.
- architecture/ fits façades and entrances to the CityGML walls and named landmark models.
- foliage.js keeps each mapped tree location and trunk, with three layered,
  block-shaped crowns and a palette that lightens toward the tips.
- characters.js defines campus outfits and how their parts move. The two
  player avatars share their outfit and moving joints. character-face.js
  builds both hairstyles as well as the faces of park visitors.
  character-shapes.js makes the faceted pieces and supplies the shared shapes
  for the park crowd. street-scenes.js places the fictional
  encounters, supplies their labels and dialogue, and identifies the closest
  speaker in reach. scene-props.js builds the props and draws overhead text
  that faces the camera and has no walking obstacle.
  The Chess Regulars use the paved northwest junction by the paired park lamps.
- chess-board.js builds the playable table's board and pieces and translates
  mouse and touch positions to squares. chess-session.js connects the board to
  chess.js, the seated player, the overhead camera, and the turn display.
  chess-ai.js considers legal moves and one possible reply for the park opponent.
- park-crowd-layout.js places park visitors on clear paving. park-crowd.js
  animates the visitors and draws five groups of shared shapes with moving foot shadows. park-crowd-poses.js
  defines walking, social gestures, and motion for the park's performers and
  chess players.
- campus-sun.js calculates sunrise, sunset, and sun direction from the current
  time at Washington Square. atmosphere.js uses them to update the sky, sunlight,
  distance haze, and night fill. sky-shader.js draws the sun glow and two
  drifting cloud layers. Weather adjusts their coverage and darkens direct
  sunlight. The clock still controls sunset and the night lights.
- campus-weather.js reads the current weather for fixed Washington Square
  Park coordinates from Open-Meteo at the start of play and then every
  15 minutes. It turns the provider's codes into clear, cloudy, fog, rain, or
  snow. A failed request keeps the last usable weather. weather-effects.js
  draws rain or snow near the camera and hides the particles when reduced
  motion is enabled.
- night-lighting.js switches lit windows, lamp lenses and ground light, the
  arch uplights, colored entrance strips, and the glowing seats on Gould Plaza
  on at sunset and off at sunrise.
- map-ui.js draws the campus and violet-framed minimap, lists searchable
  destinations, and places temporary travel pins and activity markers.
- style.css, hud.css, responsive.css and dialogs.css style the title, game and dialogs.

The title gives NYU a bold weight and uses a white background with the supplied
torch image. `main.js` shows
loading progress until the campus is ready, then shows the purple Jump in button.
The button fades in over 350 ms when the player allows motion in their browser.
Selecting it fades the white title into the player’s campus view over 500 ms
and then shows the game. The borderless minimap opens the campus map. Map and
model credits appear during play.

All content is local browser code. No Flock service, credential, contact or member data is imported.

Street-level art lives in surface-detail.js (pavement, grass and bark),
street-dressing.js (park and curb furniture), and street-markings.js (crossings).
fountain-stone.js builds the basin, stepped rim and walkable apron.
fountain-water.js draws the moving water and spray, and fountain-detail.js
places and animates them. The pool uses the sky's colors and the sun's
direction for the reflection and glints. ground-sampler.js finds the surfaces under the player's
feet. player-shadow.js follows the avatar while the world uses cached sun shadows.

park-grass.js fits grass clumps and short verge tufts on the lawns. A small
breeze moves their tips unless reduced motion is enabled. grass-blade.js
supplies the bent shape also used by the existing planters.

park-fences.js finds visible path–lawn borders in the mapped paving and adds low metal fences, with matching walking obstacles. landmarks/washington-arch.js creates the detailed original arch at its saved map position.

Low lawn fences block walking while the following camera can see over them.

player-input.js clears held movement when Escape releases the mouse. The world
stays visible, and clicking it captures the mouse again.
collision.js checks solid objects at the character's current height and finds
clear ground for map arrivals. prop-obstacle.js fits collision shapes to the
modeled fixtures, and asset-collision.js adds shapes for imported trunks and
block canopies. The plaza supplies only actual walking surfaces to the ground
sampler so benches and planted beds do not lift a walking player.

- `sidewalk-layout.js` finds curbside locations on mapped paving and checks
  doorways, crossings, prop footprints and a walking strip. `sidewalk-models.js`
  builds the lamps, mailboxes, utility cabinets, notice boards and hydrants.
  `sidewalk-art.js` draws their posters and tags locally, and
  `sidewalk-details.js` combines them and returns walking obstacles and light pools.

Bobst's map stop faces the open park-side doors. The architecture modules
add the walkable atrium floor and solid room edges. The walking camera can
look farther up inside Bobst to show the galleries and skylight.
