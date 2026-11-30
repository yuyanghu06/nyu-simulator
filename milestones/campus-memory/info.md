# Campus memory

The simulator keeps a lookup of nearby ground triangles so each step can find the
right height. That lookup now stores numbers in a packed array. The Washington
Square Arch also reuses identical vertices within each stone piece. Both
changes preserve the same triangles, materials, and ground heights.

The first inspection at `d4d4d84` found about 164 MB held in geometry arrays
in Chrome. The largest groups included the generated building façades, the
arch, and the mapped streets. The separate Fifth Avenue update already packs
the streets. The final comparison isolates these two memory changes on top of
that update, GitHub commit `08b17a3`.

## Chrome measurements

Fresh pages in desktop Chrome 158 loaded the same campus at 1200 × 800 with
the same local lighting time. The walkthrough selected Jump in, walked from the
park start, and used the map to travel to Bobst, Courant, and the Arch. Memory
was measured after collecting garbage at the last stop. Values are decimal
megabytes.

| Retained data on top of the Fifth Avenue update | Before | After | Less |
| --- | ---: | ---: | ---: |
| JavaScript heap | 32.83 MB | 26.36 MB | 6.47 MB |
| Array backing storage and external strings | 168.65 MB | 161.58 MB | 7.07 MB |
| Both measured categories | 201.48 MB | 187.94 MB | 13.55 MB |

The scene's distinct geometry buffers fell from 152.99 MB to 140.92 MB. That
geometry is already part of the backing storage above. These figures measure
the page's JavaScript isolate. See the [Chrome DevTools Protocol field
definitions](https://chromedevtools.github.io/devtools-protocol/v8/Runtime/#method-getHeapUsage).

## Verification

Walking worked and all three map arrivals were identical on both bases.
Matched Chrome screenshots showed the same arch and park surfaces. The
production bundle loaded and let the player walk and travel to the raised
Courant arrival on both bases.

The independent comparison checked 809,824 ground points across 24 meshes on
the Fifth Avenue base, including edges and the areas around map arrivals.
Heights and surface names matched at every point. All 209,338 stone triangles
kept the same order, positions, normals, and colors. All 58 project tests,
formatting, and the production build passed.

Status: published in GitHub main at `5667b16` as part of the full active
worktree. Vercel marked that production deployment Ready and assigned it to
the public simulator. The title page, JavaScript bundle, and campus tile
manifest all loaded from the public domain. The merged build passed all
58 tests and the independent local Chrome check.
