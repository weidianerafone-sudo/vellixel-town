# Plan

Vellixel Town builds on this engine. The rules of the town are in [TOWN.md](TOWN.md).

Status: island, depth order, items, building, saves, sky, sound, people and animals are built.

## Checks
Start `npm run dev` first. Set `BASE` to test another host. Run at most two at a time.

| Command | Checks |
|---|---|
| `node scripts/build.mjs webgl\|webgpu place\|clear` | placing, dragging, moving, ground tools, eraser, Delete all, undo |
| `node scripts/saves.mjs` | changes go into the open save only; copy, rename, delete, files, reload, start over |
| `node scripts/ui.mjs desktop\|phone` | layout, sky, zoom, sound, cards, keyboard, touch |
| `node scripts/village.mjs` | sort order after each of 48 pieces, pictures by day and night |
| `node scripts/check.mjs webgl\|webgpu pixels\|motion` | whole pixel blocks, frame times |
| `node scripts/overlay.mjs` | sort order on screen while panning |
| `node --experimental-strip-types scripts/depth.mjs` | the sorter alone |
| `node --no-warnings --experimental-transform-types --import ./scripts/hook.mjs scripts/patch.mjs` | an edited patch equals a full bake; save files |
| `node --no-warnings --experimental-transform-types --import ./scripts/hook.mjs scripts/walk.mjs` | five minutes of strolling: free tiles, sort order, way home |
| `node scripts/memory.mjs` | graphics memory while travelling and editing |
| `node scripts/loading.mjs` | loading screen and its transition |
| `node scripts/app.mjs` | installing, playing without internet, and coming back when the graphics stop |
| `node scripts/far.mjs phone 3` | the whole island at the widest zoom, on dense screens |
| `node scripts/contrast.mjs` | interface colours |
| `node scripts/load.mjs` | time to the first view |

`node scripts/look.mjs` and `shots.mjs` take pictures. Analyse screenshots in Node, not in a browser tab: doing it in the browser crashed Edge and Chrome.

## Rendering: indexed colour
Every generated texture stores data, not colours:

| Channel | Meaning |
|---|---|
| R | palette slot |
| G | shadow flag (cast shadows) |
| B | glow amount (lamp halos) |
| A | 1 for a solid pixel, 0 for shadow/glow-only pixels, which then add to the ground |

1. The world draws into a low-res render texture at whole-pixel positions.
2. One full-screen pass turns slots into colours with a lookup texture. It adds cloud shadows, night, halos and Bayer dithering, upscales by an integer and applies the camera's sub-pixel remainder.

Why: every pixel on screen is a palette colour by construction. Season, night, snow and water shimmer are table updates, so nothing re-bakes.

Differences from the brief:
- Cloud shadows are a dithered remap in the final pass, not a multiply sprite. Multiply would leave the palette.
- Foam frames are 6-bit masks in palette slots. All 6 lapping frames live in the one baked terrain texture.

## Files
- `src/art/` palette, pixel canvas, noise, iso surface painter, `catalog.ts` (every card in the inventory), `sprites/*`, registry
- `src/world/` `generate.ts` (island layout), `edit.ts` (edits and their inverse), `save.ts` (file format), `chunk.ts` (terrain baker), `bake.worker.ts`
- `src/engine/` game, controls, editor, sky, chunk pool, art store, final pass, camera, depth
- `src/state/` `store.ts` (interface state and commands), `saves.ts` (IndexedDB), `prefs.ts` (localStorage)
- `src/audio/` music, nature and effects, made with WebAudio
- `src/ui/` toolbar, panels, icons
- `src/app/` main page, `/dev/sprites`

## Interface
- A centred toolbar of pixel icons, one panel above it, zoom at the bottom right. Panel colours come from the shrine: roof tile, plaster, and see-through lacquer orange for the current choice only.
- Font: Jersey 10 at 20px. It is drawn on a 10px grid, so its pixels match the icons.
- React sends commands with `send({ do: ... })`. The engine reads them once per frame and writes its state back to the store.
- A panel closes with its cross, Escape, its own button, or a click on open ground. In the inventory a click on a thing picks it up instead.
- Motion has its own button (P). It starts paused when the system asks for reduced motion.

- Logo: a V in shrine red that holds a cherry blossom, in `Icon.tsx` and `src/app/icon.svg`. Change both together.
- `Scroller.tsx` scrolls the cards, with a bamboo stalk as the scrollbar.

## Zoom
- The zoom rests only on 0.5 or whole device pixels. Between two steps the scale glides, so pixels are uneven for about 0.4 s while it moves.
- One notch of the wheel, or three quick ones, make one step. `NOTCH` and `REST_MS` in `camera.ts` set how much scrolling a step takes.

## People and animals
- Drawn as rows of letters in `sprites/people.ts` and `animals.ts`. `figure.ts` lights them from the top left after mirroring, and reads the shadow off the outline.
- `walkers.ts` lets them stroll up to 6 tiles from home, on level free ground of their kind. Saves keep only the home tile.
- They hurry home while the inventory or the eraser is open, so what is picked up is where the map says it is.
- Rickshaws and fishers stay put.
- New islands start with 32 residents (`FOLK` in `generate.ts`). Islands saved earlier do not get them.

## Editing
- An edit is `{ tiles, add, remove }` and has an inverse, so undo and redo use the same path. The history holds 200 steps.
- Every worker keeps a copy of the island and receives each edit. Only the changed rectangle of a chunk is baked again.
- To add an item: write its sprite, then add one line to `catalog.ts`.

## Saves
- One save is open at a time, and every change goes into it a quarter of a second later, or at once when the page closes. The island on screen and the open save are written in one transaction.
- "Save as new" makes a new save and goes on in that one. "Copy" makes one without opening it. A name already in use gets a number.
- An island in no save (new, or opened from a file) is kept across reloads too. If it was changed, it becomes "Unsaved island" before another opens.
- All storage work runs in turn (`inTurn`), so a late write cannot bring back a deleted save.
- Saves live in the browser. Clearing site data removes them; "Save to a file" is the backup.

## Buildings
`house.ts` builds farmhouses and storehouses from one style object, `gate.ts` the torii and stone lantern. The generator places the hamlet beside the paddies and the torii on the shrine path.

## Terrain
- Materials and levels live per tile. The baker blends them per pixel with B-spline weights and a warped domain, which gives marching-squares transitions without a tile set.
- Chunks are 512x512 px, the same area as a 32x32-tile diamond. Workers bake the ones near the camera; 16 spare chunks stay in memory and their textures are reused.
- Every mark comes from a hash of its world position, so chunks agree at their borders.

- Cliffs have a 6 px sloping foot, so edges that run up the screen still show a face. Paths keep one level for a stretch and change it straight across, which gives whole flights of steps.

## Depth order
- `engine/depth.ts` sorts standing objects topologically by footprint. An object waits for everything behind it that its sprite touches. Where the ground does not decide (side by side), the one further back goes first. One sort key cannot do this for long footprints.
- `zIndex` in the objects container is the rank. Moving things call `DepthOrder.slot` and get a value between two ranks. Petals and the ghost preview do this; birds should too.
- An edit builds a new `DepthOrder` and copies the ranks again.
- `world/covers.ts` finds terrace pixels that rise in front of an object. The engine draws those pieces of the chunk texture again right after the object, at rank + 0.25.
- `world/place.ts` is the one place that says where an object stands. The engine and the baker both use it.
- Overlay: open `/?debug=depth`, or tick "sort order" in the dev panel. Numbers run back to front, orange marks terrain covers, white squares mark petals, red marks a wrong pair. Point at something to list its stack.
- Cast shadows stay flat on the ground and do not climb a terrace.

## Hand-drawn replacements
The registry resolves a sprite by key, and `overrideSprite` swaps in another source under the same key. The PNG + JSON loader that calls it is not written yet. It will match image colours to palette slots.

## Phases
0. Vertical slice (done)
1. Terrain, camera, 192x192 island, chunk baking in workers (done)
2. Depth sorting and debug overlay (done)
3. Living world
4. Items (done, except the PNG + JSON loader)
5. Inventory and editing (done)
6. Day/night, weather, seasons (done)
7. Audio (done)
8. Polish and performance
