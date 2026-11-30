# Map preparation

`pack-street-map.mjs` prepares the browser's street and park GLB from the
original Flock street export. It keeps the triangles selected by
`src/campus-extent.js` and stores identical position and normal records once.
It preserves triangle order, surface names, and materials. Run it from the
repository root with the original export as input and the shipped GLB as output.

```sh
node scripts/pack-street-map.mjs /path/to/original/streets-parks.glb public/campus/streets-parks.glb
```

The input must be the original unindexed export. See `docs/assets.md` for the
map sources and credits.
