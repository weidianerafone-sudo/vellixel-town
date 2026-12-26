# The town

The rules live in `src/city` and know nothing of pictures, so `npm test` and `npm run sim` play them in Node.

- `rules.ts` every number: prices, upkeep, ranges, ranks, tiers, taxes.
- `state.ts` what a save holds. `World.city` is only there in a town; an island without it is free building, which is how old saves open.
- `town.ts` one `step()` is a day. Thirty days make a month, which closes with a report. The season follows the month.
- `start.ts` makes the hamlet on a fresh island.

## How the player changes things

Every action is first an `Offer` (what it would do and cost, or why not) and then a `Deal` that `buy` carries out. `undo` flips the deal, leaves out whatever has grown on it since, keeps a road that a building still needs, and gives back the money for what was really undone.

## The drawing side

- `engine/mayor.ts` runs the calendar and hands the interface a `TownView`.
- `engine/builder.ts` is the hand in a town; `engine/editor.ts` is the one of free building. Both are a `Hand`.
- `engine/groundMarks.ts` draws zones, service ranges and map layers. `engine/crowd.ts` walks people along the trips that the rules worked out.

## Balance

`scripts/sim.mjs` is an ordinary player who follows the advice line. Over eight seeds the ranks come at about 0.3, 1.2, 2 and 7 to 8.6 years, with no month in debt and 10 to 16 thousand mon in hand after ten years. A tax of 14 is a little faster, 16 is slow at the start, and 18 empties the town. When numbers change, run it again.
