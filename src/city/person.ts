import { defOf, type SpriteKey } from "../art/registry";
import { realmOf, type Realm } from "../joy/goods";
import { MAGIC_NAMES, NAMES } from "./life";
import { cityItem, Zone } from "./rules";
import type { Town } from "./town";
import { feelingsOf, IDLE, ON_DUTY, VOICES } from "./voices";

/** Who somebody on the street is: a name, a trade, a home, and what is on their mind. */

export interface Person {
  key: SpriteKey;
  variant: number;
  name: string;
  job: string;
  /** Where they live, and the tile to look at. */
  home?: { name: string; given?: string; at: number };
  /** 0 to 100, where there is a town to have a mood about. */
  mood?: number;
  /** Picture of the feeling, and below 0 when something is wrong. */
  sign: number;
  feels: number;
  line: string;
  /** What they miss, and the card that helps. */
  wish?: string;
  item?: string;
}

const SKY_NAMES = ["Aurel", "Nimbra", "Cirra", "Solan", "Halia", "Zephra", "Lumen", "Althea", "Skye", "Orio", "Celest", "Vesper"];
const SEA_NAMES = ["Coralie", "Nerio", "Marin", "Pearla", "Tidus", "Undine", "Kelpo", "Azura", "Finn", "Sirena", "Drift", "Nautia"];
export const namesOf = (realm: Realm): string[] => [NAMES, MAGIC_NAMES, SKY_NAMES, SEA_NAMES][realm - 1];

/** Trades of those whose picture does not tell one. Everybody else goes by what their picture is called. */
export const TRADES: [who: RegExp, trades: string[]][] = [
  [/^people\.planter$/, ["Rice farmer"]],
  [/^people\.(lady|dame)$/, ["Weaver", "Tea seller", "Shopkeeper", "Cook at an inn"]],
  [/^people\.(child|temari|cloudchild|finchild)$/, ["Plays all day", "Helps at home a little"]],
  [/^people\.samurai$/, ["Samurai in the service of the lord", "Teacher of the sword"]],
  [/^people\.(gent|clerk|office)$/, ["Works in an office", "Bank clerk", "Newspaper writer"]],
  [/^people\.youth$/, ["Student"]],
  [/^people\.nova$/, ["Builder of robots", "Designer of dreams", "Pilot of drones"]],
  [/^people\.night\d$/, ["Night watchman", "On the way home from work", "Seller of late noodles"]],
  [/^people\.elf$/, ["Gardener of the great trees", "Harpist", "Healer"]],
  [/^people\.dwarf$/, ["Smith", "Miner"]],
  [/^people\.mage$/, ["Teacher of magic", "Enchanter"]],
  [/^people\.beast$/, ["Hunter", "Messenger"]],
  [/^people\.(angel|moonrabbit|frostling|emberkin|puppet)$/, ["Cloud gardener", "Star baker", "Messenger"]],
  [/^people\.mermaid$/, ["Coral gardener", "Singer"]],
  [/^people\.(ride\d|rail|fleet|craft|skycoach|seacoach|skyship|skywing|seasled)/, ["Driver"]],
];
export function tradeOf(key: SpriteKey, seed: number): string {
  const [, list] = TRADES.find(([who]) => who.test(key)) ?? [];
  return list ? list[seed % list.length] : defOf(key).label;
}

const homeNear = (t: Town, k: number) => {
  let best = t.nearestLot(k);
  if (best && best.zone === Zone.Home) return best;
  // Somebody who works here lives not far away.
  let far = 40;
  for (const l of t.city.lots.values()) {
    const o = l.zone === Zone.Home && l.pop >= 0.5 ? t.objects.get(l.id) : undefined;
    const d = o ? Math.abs(o.x - (k % t.n)) + Math.abs(o.y - Math.floor(k / t.n)) : 99;
    if (d < far) [best, far] = [l, d];
  }
  return best;
};

/** A resident of a town. `seed` belongs to them for good, `k` is where they were met. */
export function residentOf(t: Town, key: SpriteKey, variant: number, k: number, seed: number, homeId?: number, onDuty = false): Person & { homeId?: number } {
  const realm = realmOf(t.city.place);
  const names = /^people\.(elf|dwarf|mage|beast)$/.test(key) ? MAGIC_NAMES : namesOf(realm);
  const base = { key, variant, name: names[seed % names.length], job: tradeOf(key, seed) };
  const lot = (homeId !== undefined && t.city.lots.get(homeId)) || homeNear(t, k);
  const o = lot && t.objects.get(lot.id);
  const busy = onDuty ? ON_DUTY[key] : undefined;
  if (!lot || !o) {
    const idle = IDLE[realm === 1 ? "people" : realm === 4 ? "deep" : "magic"];
    const { sign, lines } = idle[seed % idle.length];
    return { ...base, sign: busy?.[0] ?? sign, feels: 1, line: busy?.[1] ?? lines[seed % lines.length] };
  }
  const all = feelingsOf(t, lot);
  const bad = all.filter((f) => VOICES[f].mood < 0);
  // What hurts most comes first, but neighbours do not all say the same.
  const id = bad.length ? bad[seed % Math.min(bad.length, 2)] : all[seed % Math.max(1, all.length)] ?? "calm";
  const v = VOICES[id];
  return {
    ...base, homeId: lot.id, home: { name: defOf(o.key).label, given: t.city.names.get(lot.id), at: t.tileOf(o) }, mood: Math.round(lot.zone === Zone.Home ? lot.happy : t.happy),
    sign: busy?.[0] ?? v.sign, feels: v.mood, line: busy?.[1] ?? v.lines[seed % v.lines.length], wish: v.mood < 0 ? v.title : undefined, item: v.mood < 0 && v.item && cityItem(v.item) ? v.item : undefined,
  };
}

/** Somebody on an island without a town. */
export function strangerOf(realm: Realm, key: SpriteKey, variant: number, seed: number, line?: string): Person {
  const names = namesOf(realm);
  const list = IDLE[realm === 1 ? "people" : realm === 4 ? "deep" : "magic"];
  const { sign, lines } = list[seed % list.length];
  return { key, variant, name: names[(seed >> 2) % names.length], job: tradeOf(key, seed), sign: line ? 14 : sign, feels: sign === 15 && !line ? -1 : 1, line: line ?? lines[seed % lines.length] };
}
