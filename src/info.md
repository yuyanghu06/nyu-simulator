# Simulator source

- main.js starts the scene and connects interface actions to game state.
- player.js handles walking, jumping, flying and first/third-person cameras.
- world.js imports only the bounded static campus; collision.js stops the player at buildings and samples ground heights.
- landmarks/ preserves the original map’s detailed building constructors.
- architecture/ fits façades and entrances to the CityGML walls and named landmark models.
- foliage.js keeps actual tree locations and replaces faceted crowns with stepped block-style canopies.
- characters.js defines original people; street-scenes.js and scene-props.js provide fictional street encounters and props.
- atmosphere.js provides warm lighting without changing building material colors.
- map-ui.js draws the map and lists searchable destinations.
- style.css, hud.css, responsive.css and dialogs.css style the title, game and dialogs.

All content is local browser code. No Flock service, credential, contact or member data is imported.

Street-level art lives in surface-detail.js (pavement, grass and bark), street-dressing.js (park and curb furniture), street-markings.js (crossings), and fountain-detail.js (ripples and spray). ground-sampler.js finds actual surface heights using the campus ground model. player-shadow.js follows the avatar while the world uses its cached sun shadows.
