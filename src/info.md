# Simulator source

- main.js starts the scene and connects interface actions to game state.
- player.js handles walking, jumping, flying and first/third-person cameras.
- world.js imports only the bounded static campus; collision.js stops the player at buildings and samples ground heights.
- landmarks/ preserves the original map’s detailed building constructors.
- foliage.js keeps actual tree locations and replaces faceted crowns with locally generated cutout leaves.
- characters.js defines original people; street-scenes.js and scene-props.js provide fictional street encounters and props.
- atmosphere.js provides warm lighting without changing building material colors.
- map-ui.js draws the map and lists searchable destinations.
- style.css, hud.css, responsive.css and dialogs.css style the title, game and dialogs.

All content is local browser code. No Flock service, credential, contact or member data is imported.
