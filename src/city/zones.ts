import type { SpriteKey } from "../art/registry";
import type { Placed } from "../world/types";
import { isMana, MANA_LINK } from "./realm";
import { SERVICES, Zone, type Service } from "./rules";
import type { Town } from "./town";
import { lift } from "./circle";
import { BEST, gradeOf, grows, reachOf } from "./upgrades";

/** The ground that a service looks after, at each of its levels. */

export interface ZoneFacts {
  key: SpriteKey;
  grade: number;
  /** For each level: how far it reaches, and how many homes that takes in. One only for what cannot grow. */
  sizes: { reach: number; homes: number }[];
  /** Homes of the town, and those that no building of this kind of service looks after. */
  homes: number;
  left: number | null;
  /** Buildings of the same kind, in the order they were built. */
  peers: { id: number; at: number }[];
}

/** Colour of a kind of service, soft enough to look at for long. */
const TINT: Partial<Record<Service["need"], [r: number, g: number, b: number]>> = {
  water: [112, 176, 222], health: [232, 142, 158], learn: [238, 196, 112], fire: [236, 150, 98], safety: [146, 158, 226], ward: [176, 146, 232], clean: [128, 202, 190], trash: [128, 202, 190],
  faith: [214, 160, 214], fun: [240, 172, 128], ride: [150, 190, 206], post: [150, 190, 206], mana: [168, 150, 240],
};
export const tintOf = (key: SpriteKey) => TINT[SERVICES[key]?.need ?? "mana"] ?? [214, 196, 158];

export const zoneSize = (key: SpriteKey, grade: number) => reachOf(key, grade) || (isMana(key) ? MANA_LINK : 0);

export function peersOf(t: Town, key: SpriteKey): Placed[] {
  return t.world.objects.filter((o) => o.key === key && o.mine);
}

/** What the picture and the card say about the zone of one building, or null when it has none. */
export function zoneOfBuilding(t: Town, o: Placed): ZoneFacts | null {
  if (!zoneSize(o.key, 0)) return null;
  t.fresh();
  const at = t.tileOf(o);
  const homes: number[] = [];
  for (const l of t.city.lots.values()) if (l.zone === Zone.Home) homes.push(t.tileOfId(l.id)!);
  const n = t.world.size;
  const far = homes.map((k) => Math.hypot((k % n) - (at % n), Math.floor(k / n) - Math.floor(at / n)));
  const need = SERVICES[o.key]?.need;
  const cover = need && need in t.cover ? t.cover[need as keyof Town["cover"]] : null;
  const steps = grows(o.key) && SERVICES[o.key]?.range ? BEST + 1 : 1;
  return {
    key: o.key,
    grade: gradeOf(t.city, o.id),
    sizes: Array.from({ length: steps }, (_, g) => {
      const reach = Math.round(zoneSize(o.key, g) * lift(t.city, o.key));
      return { reach, homes: far.filter((d) => d <= reach + 0.5).length };
    }),
    homes: homes.length,
    left: cover ? homes.filter((k) => !cover[k]).length : null,
    peers: peersOf(t, o.key).map((p) => ({ id: p.id, at: t.tileOf(p) })),
  };
}
