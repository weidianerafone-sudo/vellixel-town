import type { SpriteKey } from "../art/registry";
import { DAYS, FIRST_MONTH, TROPHY } from "../city/rules";
import { placeOf, type World } from "../world/types";
import { goodOf, GOODS, MOST, MOUNT_STATS, mountRealm, RIDERS, REALM_IDS, realmOf, SOURCE_KEY, SOURCES, SPOILS, type Boost, type Good, type Realm, type Rider, type Source } from "./goods";
import { TASKS, type Plan } from "./plans";
import { LASTS, REVELS, revelOf, revelsOf, type Revel } from "./revels";

/** Collection, festivals and the yearly beast. It belongs to the player, works in towns and in free building, and comes along to every world. */
export interface Joy {
  goods: Record<string, number>;
  /** Everything that was ever found. */
  found: Set<string>;
  /** The meal or light that works now, one of each kind. */
  boosts: { good: string; until: number }[];
  mounts: Partial<Record<Rider, SpriteKey>>;
  /** A festival that the player called. */
  called: { id: string; until: number } | null;
  /** The festival that is prepared or held here, with the wishes of the people. */
  plan: Plan | null;
  /** How often each festival was held, and the most stars it ever got. */
  held: Record<string, number>;
  stars: Record<string, number>;
  /** Festivals that took place. */
  been: Set<string>;
  medals: Set<string>;
  /** Wins against the beast of each world, and the last year in which it came. */
  wins: Record<Realm, number>;
  came: Record<Realm, number>;
  hunt: Hunt | null;
  /** Shoals that were caught with a net. */
  caught: number;
  /** Gifts on the ground of the island on screen. */
  gifts: [tile: number, good: string][];
}
export interface Hunt { realm: Realm; until: number; great: boolean; level: number; tries: number }

export const newJoy = (): Joy => ({
  goods: {}, caught: 0, found: new Set(), boosts: [], mounts: {}, called: null, plan: null, held: {}, stars: {}, been: new Set(), medals: new Set(), wins: { 1: 0, 2: 0, 3: 0, 4: 0 }, came: { 1: 0, 2: 0, 3: 0, 4: 0 }, hunt: null, gifts: [],
});
export const joyOf = (w: World): Joy => (w.joy ??= newJoy());
export const worldRealm = (w: World): Realm => realmOf(placeOf(w));
/** The day that counts on this island, in a town or without one. */
export const dayOf = (w: World): number => w.city?.day ?? w.time?.day ?? 0;

export const monthsAt = (day: number) => Math.floor(day / DAYS) + FIRST_MONTH;
export const yearAt = (day: number) => 1 + Math.floor(monthsAt(day) / 12);

// Festivals

export function revelNow(joy: Joy | undefined, realm: Realm, day: number): { revel: Revel; left: number } | null {
  const called = joy?.called && joy.called.until > day ? revelOf(joy.called.id) : undefined;
  if (called?.realm === realm) return { revel: called, left: joy!.called!.until - day };
  // The first weeks of a new island are quiet.
  if (day < 20) return null;
  const today = dayInYear(day);
  for (const revel of revelsOf(realm)) {
    const at = (today - revel.month * DAYS + YEAR) % YEAR;
    if (at < LASTS) return { revel, left: LASTS - at };
  }
  return null;
}
const YEAR = 12 * DAYS;
const dayInYear = (day: number) => (monthsAt(day) % 12) * DAYS + (day % DAYS);
/** Days until each festival of a world begins, the next one first. */
export const comingUp = (realm: Realm, day: number): { revel: Revel; days: number }[] =>
  revelsOf(realm)
    .map((revel) => ({ revel, days: (revel.month * DAYS - dayInYear(day) + YEAR) % YEAR || YEAR }))
    .sort((a, b) => a.days - b.days);
export function callRevel(joy: Joy, realm: Realm, day: number, id: string): string | null {
  const revel = revelOf(id);
  if (revel?.realm !== realm) return "This festival belongs to another world";
  joy.called = { id, until: day + LASTS };
  return null;
}

// Goods

export const have = (joy: Joy, id: string) => joy.goods[id] ?? 0;
export function gain(joy: Joy, id: string, n = 1): void {
  if (!goodOf(id)) return;
  joy.goods[id] = Math.min(MOST, have(joy, id) + n);
  joy.found.add(id);
}
const spend = (joy: Joy, id: string, n: number) => {
  joy.goods[id] = have(joy, id) - n;
  if (joy.goods[id] <= 0) delete joy.goods[id];
};

const COUNTED = new WeakMap<World, { list: unknown; n: number; sources: Record<Source, number[]> }>();
/** Buildings that bring goods, as places in the list of objects. */
const HERDS: Record<string, number> = { zoo: 4, great: 6, safari: 9 };
export function sourcesOf(w: World): Record<Source, number[]> {
  const was = COUNTED.get(w);
  if (was && was.list === w.objects && was.n === w.objects.length) return was.sources;
  const sources: Record<Source, number[]> = { zoo: [], waterpark: [], ranch: [], fishing: [], dining: [], festival: [], foe: [] };
  w.objects.forEach((o, i) => {
    const m = SOURCE_KEY.exec(o.key);
    if (!m) return;
    // A great zoo has as many animals as a row of pens.
    const times = m[1] === "zoo" ? (HERDS[o.key.split(".")[2]] ?? 1) : 1;
    for (let q = 0; q < times; q++) sources[m[1] as Source].push(i);
  });
  COUNTED.set(w, { list: w.objects, n: w.objects.length, sources });
  return sources;
}

const boostOf = (joy: Joy, realm: Realm, day: number, kind: Boost["kind"]) =>
  joy.boosts.reduce((s, b) => {
    const g = goodOf(b.good);
    return b.until > day && g?.boost?.kind === kind && (g.realm === null || g.realm === realm) ? s + g.boost.power : s;
  }, 0);
export const luckOf = (joy: Joy, realm: Realm, day: number) => 1 + boostOf(joy, realm, day, "luck");

/** Picks a find of one source. Goods of a world only turn up there. */
export function pick(source: Source, realm: Realm, dice: number): Good | undefined {
  const list = GOODS.filter((g) => g.source === source && g.luck > 0 && (g.realm === null || g.realm === realm));
  let at = dice * list.reduce((s, g) => s + g.luck, 0);
  return list.find((g) => (at -= g.luck) < 0) ?? list[0];
}

export interface Find { good: Good; at: number }
/** One more day. Returns what was found, with the place of the building in the list of objects. */
export function yieldOf(w: World, day: number, dice: () => number): Find[] {
  const joy = joyOf(w);
  const realm = worldRealm(w);
  const sources = sourcesOf(w);
  const luck = luckOf(joy, realm, day);
  const out: Find[] = [];
  for (const { id } of SOURCES) {
    const list = sources[id];
    if (!list.length || id === "dining") continue;
    // Every further building helps a little less.
    const chance = Math.min(0.75, (1 - 0.95 ** list.length) * (0.75 + luck * 0.25));
    if (dice() > chance) continue;
    const good = pick(id, realm, dice());
    if (!good) continue;
    gain(joy, good.id);
    out.push({ good, at: list[Math.floor(dice() * list.length)] });
  }
  joy.boosts = joy.boosts.filter((b) => b.until > day);
  return out;
}

export function sell(joy: Joy, id: string, n: number): number {
  const g = goodOf(id);
  const k = Math.min(n, have(joy, id));
  if (!g || k <= 0) return 0;
  spend(joy, id, k);
  return k * g.value;
}
/** Why a meal cannot be cooked, or null. */
export function cookBarred(w: World, id: string): string | null {
  const g = goodOf(id);
  if (!g?.recipe) return "Nobody knows how to cook this";
  if (g.realm !== null && g.realm !== worldRealm(w)) return "Only cooked in its own world";
  if (!sourcesOf(w).dining.length) return "Build a restaurant first";
  return g.recipe.every(([q, n]) => have(joyOf(w), q) >= n) ? null : "Something is still missing";
}
export function cook(w: World, id: string): string | null {
  const why = cookBarred(w, id);
  if (why) return why;
  const joy = joyOf(w);
  for (const [q, n] of goodOf(id)!.recipe!) spend(joy, q, n);
  gain(joy, id);
  return null;
}
/** Serves a meal or lights a lantern for the whole island. */
export function use(w: World, id: string): string | null {
  const joy = joyOf(w);
  const g = goodOf(id);
  if (!g?.boost || !have(joy, id)) return "You have none of these";
  if (g.realm !== null && g.realm !== worldRealm(w)) return "It only works in its own world";
  spend(joy, id, 1);
  // The new one takes the place of another of the same kind.
  joy.boosts = joy.boosts.filter((b) => goodOf(b.good)?.boost?.kind !== g.boost!.kind);
  joy.boosts.push({ good: id, until: dayOf(w) + g.boost.days });
  return null;
}

// Mounts

export const stabled = (w: World) => w.objects.some((o) => /^ranch\.\d\.(stable|paddock|barn)$/.test(o.key));
export function mount(w: World, rider: Rider, key: SpriteKey | null): string | null {
  const joy = joyOf(w);
  if (!key) {
    delete joy.mounts[rider];
    return null;
  }
  const own = mountRealm(key);
  if (!MOUNT_STATS[key]) return "Nobody can ride this";
  if (!stabled(w)) return "Build a barn or a riding stable first";
  if (own !== null && own !== worldRealm(w)) return "It only lives in its own world";
  joy.mounts[rider] = key;
  return null;
}
/** Mounts that are out today: those of other worlds wait at home. */
export const riding = (joy: Joy, realm: Realm): [Rider, SpriteKey][] =>
  RIDERS.flatMap(({ id }) => {
    const key = joy.mounts[id];
    const own = key && mountRealm(key);
    return key && (own === null || own === realm) ? [[id, key] as [Rider, SpriteKey]] : [];
  });

/** Points of mood for all homes. */
export function moodOf(w: World, day: number): number {
  const { joy } = w;
  if (!joy) return 0;
  const realm = worldRealm(w);
  const mayor = riding(joy, realm).find(([r]) => r === "mayor");
  return (revelNow(joy, realm, day)?.revel.mood ?? 0) + boostOf(joy, realm, day, "mood") + (mayor ? MOUNT_STATS[mayor[1]][1] * 0.6 : 0);
}
/** Percent more guests. */
export function guestsOf(w: World, day: number): number {
  const { joy } = w;
  if (!joy) return 0;
  const realm = worldRealm(w);
  const rides = riding(joy, realm).reduce((s, [r, key]) => s + (r === "courier" ? MOUNT_STATS[key][0] * 3 : r === "guest" ? MOUNT_STATS[key][1] * 4 : 0), 0);
  return (revelNow(joy, realm, day)?.revel.guests ?? 0) + boostOf(joy, realm, day, "guests") + rides;
}

// The yearly beast

/** Month and days in which it comes: October. */
const HUNT_MONTH = 9;
const HUNT_FROM = 4;
export const HUNT_DAYS = 80;
export const TRIES = 3;
/** Points that a good and a perfect hit take, by how strong the beast is. */
export const challenge = (level: number, great: boolean) => ({
  strength: Math.min(8, 3 + Math.floor(level * 0.4)) + (great ? 1 : 0),
  hearts: 5,
  /** Width of the green part, and of the golden part in its middle, in degrees of an arc of 180. */
  zone: Math.max(38, 66 - level * 2 - (great ? 4 : 0)),
  gold: Math.max(12, 20 - level * 0.6),
  /** Degrees in a second. */
  pace: Math.min(105, 52 + level * 4 + (great ? 6 : 0)),
});
export type Challenge = ReturnType<typeof challenge>;

/** A beast that comes or goes today. */
export function prowl(w: World, day: number, allowed: boolean): "comes" | "leaves" | null {
  const joy = joyOf(w);
  const realm = worldRealm(w);
  if (joy.hunt) {
    if (day < joy.hunt.until && joy.hunt.realm === realm) return null;
    const over = joy.hunt.realm === realm;
    joy.hunt = null;
    return over ? "leaves" : null;
  }
  const year = yearAt(day);
  if (!allowed || year < 2 || joy.came[realm] >= year || monthsAt(day) % 12 !== HUNT_MONTH || day % DAYS < HUNT_FROM) return null;
  wake(w, day);
  return "comes";
}
/** The beast shows itself, whether it is its time or not. */
export function wake(w: World, day: number): Hunt {
  const joy = joyOf(w);
  const realm = worldRealm(w);
  const year = yearAt(day);
  const great = year % 5 === 0;
  joy.came[realm] = Math.max(joy.came[realm], year);
  return (joy.hunt = { realm, until: day + HUNT_DAYS, great, level: Math.min(20, joy.wins[realm] + Math.floor(year / 2)), tries: TRIES });
}
/** The game against it ended. Returns the goods that were won. */
export function settleHunt(w: World, won: boolean, clean: boolean): [string, number][] {
  const joy = joyOf(w);
  const { hunt } = joy;
  if (!hunt) return [];
  if (!won) {
    if (--hunt.tries <= 0) joy.hunt = null;
    return [];
  }
  const [prize, core] = SPOILS[hunt.realm];
  const got: [string, number][] = [[prize, clean ? 2 : 1], ["ticket", 3 + hunt.level]];
  if (hunt.great || joy.wins[hunt.realm] === 0) got.push([core, 1]);
  joy.wins[hunt.realm]++;
  for (const [id, n] of got) gain(joy, id, n);
  if (clean) joy.medals.add("flawless");
  if (hunt.great) joy.medals.add("great");
  joy.hunt = null;
  return got;
}
// Medals

export interface Medal { id: string; name: string; about: string; /** How far it has come. */ at: (j: Joy, w: World) => [have: number, need: number] }
const count = (list: Iterable<string>, test: (id: string) => boolean) => [...list].filter(test).length;
const allWins = (j: Joy) => REALM_IDS.reduce((s, r) => s + j.wins[r], 0);
export const MEDALS: Medal[] = [
  { id: "firstfind", name: "First find", about: "Find something for your collection", at: (j) => [j.found.size, 1] },
  { id: "collector", name: "Collector", about: "Find 20 kinds of goods", at: (j) => [j.found.size, 20] },
  { id: "curator", name: "Curator of all worlds", about: "Find 45 kinds of goods", at: (j) => [j.found.size, 45] },
  { id: "cook", name: "Head cook", about: "Cook 6 different meals", at: (j) => [count(j.found, (id) => !!goodOf(id)?.recipe), 6] },
  { id: "reveller", name: "Festival friend", about: "Celebrate 3 different festivals", at: (j) => [j.been.size, 3] },
  { id: "yearround", name: "A year of festivals", about: "Celebrate all five festivals of one world", at: (j) => [Math.max(...REALM_IDS.map((r) => count(j.been, (id) => revelOf(id)?.realm === r))), 5] },
  { id: "worldparty", name: "Party in every world", about: "Celebrate in all four worlds", at: (j) => [new Set([...j.been].map((id) => revelOf(id)?.realm)).size, 4] },
  { id: "threestars", name: "Perfect host", about: "Hold a festival with all three wishes granted", at: (j) => [Math.max(0, ...Object.values(j.stars)), 3] },
  { id: "rider", name: "In the saddle", about: "Give out all three mounts", at: (j) => [Object.keys(j.mounts).length, 3] },
  { id: "tamer", name: "Beast tamer", about: "Win against a yearly beast", at: (j) => [allWins(j), 1] },
  { id: "tamer4", name: "Champion of the seasons", about: "Win 5 times against yearly beasts", at: (j) => [allWins(j), 5] },
  { id: "fourbeasts", name: "Master of four worlds", about: "Win against the beast of every world", at: (j) => [REALM_IDS.filter((r) => j.wins[r] > 0).length, 4] },
  { id: "great", name: "Giant slayer", about: "Win against a great beast, which comes every fifth year", at: (j) => [+j.medals.has("great"), 1] },
  { id: "flawless", name: "Steady hand", about: "Win without losing a heart", at: (j) => [+j.medals.has("flawless"), 1] },
];
/** Medals that were earned just now. */
export function award(w: World): Medal[] {
  const joy = joyOf(w);
  const out = MEDALS.filter((m) => {
    if (joy.medals.has(`${m.id}!`)) return false;
    const [a, b] = m.at(joy, w);
    return a >= b;
  });
  for (const m of out) joy.medals.add(`${m.id}!`);
  return out;
}
export const hasMedal = (j: Joy, id: string) => j.medals.has(`${id}!`);

// Saves

export interface JoyData {
  goods: Record<string, number>; caught?: number; found: string[]; boosts: Joy["boosts"]; mounts: Record<string, string>; called: Joy["called"]; plan?: Plan | null; held?: Record<string, number>; stars?: Record<string, number>; been: string[]; medals: string[]; wins: number[]; came: number[]; hunt: Hunt | null; gifts: [number, string][];
}
export const packJoy = (j: Joy): JoyData => ({ goods: { ...j.goods }, caught: j.caught, found: [...j.found], boosts: j.boosts.map((b) => ({ ...b })), mounts: { ...j.mounts } as Record<string, string>, called: j.called && { ...j.called }, plan: j.plan && structuredClone(j.plan), held: { ...j.held }, stars: { ...j.stars }, been: [...j.been], medals: [...j.medals], wins: REALM_IDS.map((r) => j.wins[r]), came: REALM_IDS.map((r) => j.came[r]), hunt: j.hunt && { ...j.hunt }, gifts: j.gifts.map((g) => [...g]) });

/** Reads it with care: whatever is not known is left out, and nothing here can make a save unreadable. */
export function unpackJoy(data: unknown, tiles: number): Joy {
  const j = newJoy();
  const d = data as Partial<JoyData> | null | undefined;
  if (!d || typeof d !== "object") return j;
  const int = (v: unknown, most: number, least = 0) => (typeof v === "number" && Number.isFinite(v) ? Math.max(least, Math.min(most, Math.floor(v))) : least);
  const list = <T,>(v: unknown, most: number): T[] => (Array.isArray(v) ? v.slice(0, most) : []);
  for (const { id } of GOODS) {
    const n = int(d.goods?.[id], MOST);
    if (n) j.goods[id] = n;
  }
  j.caught = int(d.caught, 99999);
  for (const id of list<string>(d.found, 200)) if (goodOf(id)) j.found.add(id);
  for (const b of list<Joy["boosts"][number]>(d.boosts, 6)) if (goodOf(b?.good)?.boost) j.boosts.push({ good: b.good, until: int(b.until, 1e7) });
  for (const { id } of RIDERS) if (typeof d.mounts?.[id] === "string" && MOUNT_STATS[d.mounts[id]]) j.mounts[id] = d.mounts[id] as SpriteKey;
  if (d.called && revelOf(d.called.id)) j.called = { id: d.called.id, until: int(d.called.until, 1e7) };
  const { plan } = d;
  if (plan && typeof plan === "object" && TASKS[plan.id]) j.plan = { id: plan.id, at: int(plan.at, tiles - 1), done: list<number>(plan.done, 3).map((q) => int(q, 2)), told: plan.told === true };
  for (const { id } of REVELS) {
    const [held, stars] = [int(d.held?.[id], 999), int(d.stars?.[id], 3)];
    if (held) j.held[id] = held;
    if (stars) j.stars[id] = stars;
  }
  for (const id of list<string>(d.been, 100)) if (revelOf(id)) j.been.add(id);
  for (const id of list<string>(d.medals, 100)) if (typeof id === "string" && MEDALS.some((m) => m.id === id.replace("!", ""))) j.medals.add(id);
  for (const r of REALM_IDS) [j.wins[r], j.came[r]] = [int(d.wins?.[r - 1], 1e4), int(d.came?.[r - 1], 1e5)];
  if (d.hunt && REALM_IDS.includes(d.hunt.realm)) j.hunt = { realm: d.hunt.realm, until: int(d.hunt.until, 1e7), great: d.hunt.great === true, level: int(d.hunt.level, 20), tries: int(d.hunt.tries, TRIES, 1) };
  for (const g of list<[number, string]>(d.gifts, 12)) if (Array.isArray(g) && goodOf(g[1])) j.gifts.push([int(g[0], tiles - 1), g[1]]);
  return j;
}
/** The same collection in another world: what lies on the ground stays behind. */
export const carry = (j: Joy | undefined): Joy | undefined => j && { ...j, gifts: [], hunt: null, plan: null };
