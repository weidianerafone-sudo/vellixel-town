import { Zone } from "./rules";
import type { Town } from "./town";

/** Trouble with a place on the map, so that the view can jump there. */
export type WoeKind = "fire" | "water" | "trash";
export interface Woe {
  kind: WoeKind;
  /** How many buildings. */
  n: number;
  /** Tiles of the worst ones. */
  at: number[];
}
/** Rubbish at the door that people start to talk about. */
const HEAP = 45;
const SHOWN = 12;

/** Burning houses first, then homes without water, then heaps of rubbish. */
export function woesOf(t: Town): Woe[] {
  t.fresh();
  const found: Record<WoeKind, [at: number, weight: number][]> = { fire: [], water: [], trash: [] };
  for (const l of t.city.lots.values()) {
    const o = t.objects.get(l.id);
    if (!o) continue;
    const at = t.tileOf(o);
    if (l.burn) found.fire.push([at, l.burn]);
    if (l.zone === Zone.Home && l.pop >= 0.5 && !t.cover.water[at]) found.water.push([at, l.pop]);
    const heap = t.city.life.trash.get(l.id) ?? 0;
    if (heap > HEAP) found.trash.push([at, heap]);
  }
  return (["fire", "water", "trash"] as const).filter((k) => found[k].length).map((kind) => ({ kind, n: found[kind].length, at: found[kind].sort((a, b) => b[1] - a[1]).slice(0, SHOWN).map(([at]) => at) }));
}
