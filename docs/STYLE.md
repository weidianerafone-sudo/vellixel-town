# Style guide

Reference: https://web-gl-playground.vercel.app/pixel-landscape (style only; no code or art is copied from it).
`src/art/palette.ts` is the source of truth for colours.

## Scale
- Tile: 32x16 art px (2:1). One terrace level: 14 art px.
- 1 texel = 1 art pixel, shown at an integer number of device pixels.

## Light
- One sun, top-left. Left faces are mid-light, right faces are darkest, tops are lightest.
- Shadows fall to the bottom-right and shift hue to navy/teal. They are a palette remap, never a black overlay.

## Ramps
- Shadows lean blue or purple, highlights lean yellow or peach.
- Neighbouring ramps share their darkest steps, so the scene stays near 50 colours.
- Contrast order: ground is low contrast, foliage medium, buildings high. The lacquer red is the accent.

- Fire and lit paper ignore the time of day. At night pale materials go to stone and roof blues, never to sea green.

## Clusters
- Ground: large flat patches with one shared edge. Dither lives only in a 2-4 px band along that edge.
- Foliage: built from leaf cells about 3x2 px. A cell has one colour, so there are no single-pixel leaves inside a clump.
- Each clump is lit by its own normal plus its place in the whole crown. That prevents pillow shading.
- Cleanup removes single pixels with no same-colour neighbour, except where a generator marks them (petals, glints).

## Outline (sel-out)
- Use the darkest step of the object's own ramp on the lower-right edge.
- On lit edges use a lighter step or no outline. Never black.

## Dither
- 4x4 Bayer, anchored to world pixels so it does not swim when the camera moves.
- Allowed: water depth bands, light patch edges, shadow edges, lantern halos, time-of-day blends.
- Not allowed: random speckle, dither on small sprites.

## Do / don't
| Do | Don't |
|---|---|
| Break the grass edge with a ragged 1-3 px lip and a dark line under it | Leave a straight diamond edge between tiles |
| Let the front clump's highlight sit on the dark underside of the clump behind | Darken every clump evenly toward its rim |
| Draw roof tiles as rolls: seam, highlight, body | Fill the roof with noise |
| Step 2:1 lines two pixels across, one down | Mix 1-, 2- and 3-px runs on one line |
| Move by swapping frames or whole pixels | Rotate, scale or blend sprites at runtime |

## Figures
- Adults are about 24px tall with a head of 8 by 6, animals 8 to 19px. Two facings, three-quarter view.
- Four walking frames, tied to the distance walked, so feet do not slide. Standing figures breathe by one pixel.
- Clothes use tile, lacquer, water, earth and lamp. Only the first kimono uses the cherry ramp, so it changes with the season.
