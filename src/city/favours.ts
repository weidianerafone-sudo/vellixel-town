import type { SpriteKey } from "../art/registry";
import { isWet, Mat } from "../world/types";
import { realmOf } from "../joy/goods";
import { namesOf } from "./person";
import { ALL_FACES, facesOf, grants, itemFor, lacking, wishesFor, wishOf } from "./wishes";
import { SERVICES, Zone, type Need } from "./rules";
import { tally } from "./lessons";
import type { Town } from "./town";

/** Side quests: small favours that residents ask for, about what is really around their home. */

export type FavourKind = "need" | "trees" | "light" | "pretty" | "bin" | "pet" | "feast" | "rice" | "loan" | "stone" | "pals" | "tale" | "wish";

export interface Favour {
  id: number;
  kind: FavourKind;
  /** Who asks, and the building they live in. */
  name: string;
  face: SpriteKey;
  lot: number;
  /** Tile that it is about: the home, or where the pet hides. */
  at: number;
  need?: Need;
  /** Which everyday wish, for the kind "wish". */
  wish?: string;
  /** How much there was when they asked. */
  from: number;
  want: number;
  /** How many there were in the whole town when they asked. Whatever is new counts, wherever there was room for it. */
  all?: number;
  gift: number;
  /** Last day. */
  until: number;
  /** The player took it on. Pets hide only then, and things to give are given at once. */
  on: boolean;
  /** Found, given or done. */
  done?: boolean;
}

export interface Favours {
  list: Favour[];
  next: number;
  /** Day on which somebody may ask again. */
  rest: number;
  helped: number;
  /** Wishes that were asked for lately, so that they do not come again soon. */
  past: string[];
  /** Money lent, and the day on which it comes back. */
  owed: { sum: number; day: number; name: string }[];
}
export const newFavours = (): Favours => ({ list: [], next: 1, rest: 6, helped: 0, past: [], owed: [] });

/** How each kind is told. {name} asks; {n} is how much. */
export const ASKING: Record<FavourKind, { title: string; text: string; thanks: string; item?: string; act?: string }> = {
  need: { title: "{what} for the neighbours", text: "Our street has waited so long. Could you see to it that we get {what} nearby?", thanks: "You kept your word! The whole street thanks you." },
  trees: { title: "Shade in front of the house", text: "The summer is so hot here. Please plant {n} trees close to my home.", thanks: "The birds are back already! Thank you.", item: "tree.maple" },
  light: { title: "Afraid of the dark", text: "My little one is afraid of the dark. Would you put {n} lights near our house?", thanks: "Now we even go for a walk at night!", item: "light.post" },
  pretty: { title: "The dullest street in town", text: "Everything looks so dull here. Make our street prettier with a few decorations or flowers.", thanks: "Travellers stop to look at our street now!", item: "decor.banner" },
  bin: { title: "Rubbish everywhere", text: "I trip over rubbish each morning. Please put a trash bin near my house.", thanks: "So clean! I could eat off the street.", item: "decor.trashbin" },
  pet: { title: "Lost: a small friend", text: "My little friend has run away! Will you look for it on the island? Click it when you see it.", thanks: "You found it! It has not stopped purring since.", act: "I will look for it" },
  feast: { title: "A birthday wish", text: "I turn one hundred this year. Once more I want to see a festival!", thanks: "I danced all night. At my age!" },
  rice: { title: "Empty bowls", text: "My cousins have come from far away and are hungry. Can you give us {n} rice from the store?", thanks: "Everyone went to sleep with a full belly. Thank you!", act: "Give the rice" },
  loan: { title: "A bold plan", text: "I want to open a noodle stall. Lend me {n} mon, and in 14 days you get more back!", thanks: "The stall is open! The first bowl is for you.", act: "Lend the money" },
  stone: { title: "Muddy feet", text: "After each rain we walk through mud. Please pave {n} tiles of road near us with stone.", thanks: "My sandals are clean for the first time in years!", item: "ground.flag" },
  pals: { title: "A house full of life", text: "It is so quiet here. I wish {n} animals lived around our house.", thanks: "They follow me everywhere now!", item: "animal.cat" },
  // Told by the wish itself.
  wish: { title: "A wish", text: "", thanks: "" },
  tale: { title: "The old man's story", text: "Sit down with me for a while. Nobody listens to my stories any more.", thanks: "In return I tell you where my grandfather buried his savings.", act: "Listen to the story" },
};
export const NEEDS_ASKED: Partial<Record<Need, { what: string; item: string }>> = {
  water: { what: "water", item: "decor.well" }, faith: { what: "a place to pray", item: "decor.hokora" }, fire: { what: "a fire watch", item: "building.bell" }, fun: { what: "entertainment", item: "building.gazebo" },
  health: { what: "a doctor", item: "building.clinic" }, learn: { what: "a school", item: "building.school" }, safety: { what: "a night watch", item: "building.watchhouse" }, clean: { what: "cleanliness", item: "building.wasteyard" },
};

/** How somebody puts it. */
export const tellOf = (f: Pick<Favour, "kind" | "wish">): { title: string; text: string; thanks: string; item?: string; act?: string } => wishOf(f.wish) ?? ASKING[f.kind];

const far = (t: Town, a: number, b: number) => Math.max(Math.abs((a % t.n) - (b % t.n)), Math.abs(Math.floor(a / t.n) - Math.floor(b / t.n)));
const around = (t: Town, at: number, reach: number, fits: (key: string) => boolean) => t.world.objects.reduce((c, o) => c + (fits(o.key) && far(t, t.tileOf(o), at) <= reach ? 1 : 0), 0);
const paved = (t: Town, at: number) => {
  let c = 0;
  t.within(at, 6, (k) => (c += [Mat.Flag, Mat.Grand, Mat.Board].includes(t.world.mat[k]) ? 1 : 0));
  return c;
};

/** What there is of the thing that a favour asks for. */
function there(t: Town, f: Pick<Favour, "kind" | "at" | "need" | "wish">): number {
  switch (f.kind) {
    case "need":
      return t.cover[f.need!][f.at] ? 1 : 0;
    case "trees":
      return around(t, f.at, 5, (k) => k.startsWith("tree."));
    case "light":
      return around(t, f.at, 5, (k) => k.startsWith("light."));
    case "pretty":
      return Math.round(t.nearby(t.charm, f.at, 4));
    case "wish": {
      const wish = wishOf(f.wish)!;
      if (wish.zone) return [...t.city.lots.values()].reduce((c, l) => c + (l.zone === wish.zone && t.objects.has(l.id) && far(t, t.tileOf(t.objects.get(l.id)!), f.at) <= 16 ? 1 : 0), 0);
      const item = itemFor(wish, realmOf(t.city.place));
      return around(t, f.at, /^(decor|tree|light|nature|animal)\./.test(item) ? 10 : 18, (k) => grants(f.wish!, k));
    }
    case "bin":
      return around(t, f.at, 7, (k) => k === "decor.trashbin");
    case "pals":
      return around(t, f.at, 6, (k) => k.startsWith("animal."));
    case "stone":
      return paved(t, f.at);
    case "feast":
      return t.hasEvent("festival") ? 1 : 0;
    default:
      return 0;
  }
}

/** What a favour is about, as a test for the key of a thing. Null where the place decides, or no thing helps. */
function helps(f: Pick<Favour, "kind" | "need" | "wish">): ((key: string) => boolean) | null {
  switch (f.kind) {
    case "trees": return (k) => k.startsWith("tree.");
    case "light": return (k) => k.startsWith("light.");
    case "pals": return (k) => k.startsWith("animal.");
    case "bin": return (k) => k === "decor.trashbin";
    case "pretty": return (k) => /^(decor|light|tree|nature|garden|street|festival)\./.test(k);
    case "need": return (k) => SERVICES[k as SpriteKey]?.need === f.need;
    case "wish": return wishOf(f.wish)?.zone ? null : (k) => grants(f.wish!, k);
    default: return null;
  }
}
function everywhere(t: Town, f: Pick<Favour, "kind" | "need" | "wish">): number {
  const test = helps(f);
  let c = 0;
  if (test) for (const [k, n] of tally(t)) if (test(k)) c += n;
  return c;
}
export const progress = (t: Town, f: Favour): number => (f.done ? f.want : Math.max(near(t, f), f.all === undefined ? 0 : Math.min(f.want, Math.max(0, everywhere(t, f) - f.all))));
const near = (t: Town, f: Favour): number => ( Math.max(0, Math.min(f.want, f.kind === "need" || f.kind === "feast" || f.kind === "bin" ? there(t, f) : there(t, f) - f.from)));

const pick = <T,>(t: Town, list: readonly T[]): T => list[Math.floor(t.chance() * list.length)];

/** A larger town has more people at the door. */
export const MOST_ASK = 6;
const seats = (t: Town) => Math.min(MOST_ASK, 3 + Math.floor(t.pop / 150));

/** Somebody comes with a wish. */
function ask(t: Town): void {
  const { city } = t;
  const { favours } = city;
  const homes = [...city.lots.values()].filter((l) => l.zone === Zone.Home && l.pop >= 1 && t.objects.has(l.id) && !favours.list.some((f) => f.lot === l.id));
  if (!homes.length) return;
  const l = pick(t, homes);
  const at = t.tileOf(t.objects.get(l.id)!);
  const kinds: FavourKind[] = ["trees", "light", "pretty", "pet", "pet", "rice", "loan", "tale"];
  if (city.rank >= 1) kinds.push("bin", "pals", "stone", "feast");
  const missing = t.asks(Zone.Home, l.tier).filter((q) => !t.cover[q][at] && NEEDS_ASKED[q]);
  if (missing.length) kinds.push("need", "need", "need");
  const open = kinds.filter((k) => !favours.list.some((f) => f.kind === k) && !(k === "bin" && there(t, { kind: "bin", at })) && !(k === "feast" && (t.hasEvent("festival") || t.month - city.feast < 12)) && !(k === "rice" && city.rice < 60) && !(k === "loan" && city.money < 600));
  // Most people miss something of everyday life, and first of all what the town has none of.
  const poor = new Set(lacking(t).map((q) => q.id));
  const fits = wishesFor(t).filter((q) => !favours.past.includes(q.id) && !favours.list.some((f) => f.wish === q.id) && (q.zone || !there(t, { kind: "wish", at, wish: q.id })));
  const first = fits.filter((q) => q.zone || poor.has(q.id));
  const wish = t.pop >= 20 && t.chance() < 0.74 ? pick(t, first.length ? first : fits) : undefined;
  if (!open.length && !wish) return;
  const kind = wish ? "wish" : pick(t, open);
  if (wish) favours.past = [...favours.past, wish.id].slice(-40);
  const step = city.rank + 1;
  const want: Partial<Record<FavourKind, number>> = { trees: 3 + Math.floor(t.chance() * 3), light: 2, pretty: 5, pals: 2, stone: 6, rice: 30 + step * 10, loan: 100 * step + 100 };
  const realm = realmOf(city.place);
  favours.list.push({
    id: favours.next++, kind, name: pick(t, namesOf(realm)), face: pick(t, facesOf(realm, wish?.who)), lot: l.id, at, ...(wish ? { wish: wish.id } : {}), ...(kind === "need" ? { need: pick(t, missing) } : {}),
    from: 0, want: wish?.want ?? want[kind] ?? 1, gift: Math.round((90 + step * 80 + t.chance() * 60) / 10) * 10 * (kind === "feast" ? 2 : 1), until: city.day + 40, on: false,
  });
  const f = favours.list[favours.list.length - 1];
  f.all = everywhere(t, f);
  f.from = (f.kind === "wish" && !wish?.zone) || f.kind === "need" || f.kind === "feast" || f.kind === "bin" ? 0 : there(t, f);
  t.news.push({ kind: "info", text: "{name} has a request for you.", with: { name: f.name }, at });
}

/** A place on open ground for a pet to hide, not too far from home. */
function hideout(t: Town, at: number): number {
  const { mat, level } = t.world;
  for (let q = 0; q < 200; q++) {
    const k = at + Math.floor(t.chance() * 41 - 20) + Math.floor(t.chance() * 41 - 20) * t.n;
    if (k < 0 || k >= mat.length || far(t, k, at) > 20 || far(t, k, at) < 7 || isWet(mat[k]) || !t.canWalk(k)) continue;
    // Nothing higher in front, or nobody would ever see it.
    if ([1, t.n, t.n + 1, 2 * t.n + 2].every((d) => level[k + d] <= level[k] && !t.full[k + d])) return k;
  }
  return at;
}

/** Every day: old wishes go, new ones come, and borrowed money returns. */
export function tendFavours(t: Town): void {
  const { city } = t;
  const { favours } = city;
  // Requests of older saves learn what there was.
  for (const f of favours.list) f.all ??= everywhere(t, f);
  favours.list = favours.list.filter((f) => {
    if (city.lots.has(f.lot) || f.done) {
      if (f.until > city.day) return true;
      if (f.on && !f.done) t.news.push({ kind: "info", text: "{name} did not want to wait any longer.", with: { name: f.name } });
      return false;
    }
    // The house was replaced by a larger one. Whoever lives there now still remembers.
    const now = t.lotAt(f.at);
    if (!now) return false;
    f.lot = now.id;
    return true;
  });
  for (const o of favours.owed.filter((q) => q.day <= city.day)) {
    t.pay(-o.sum);
    t.news.push({ kind: "good", text: "{name} has paid back {n} mon. The noodle stall is a success!", with: { name: o.name, n: o.sum } });
  }
  favours.owed = favours.owed.filter((q) => q.day > city.day);
  if (city.guide < 0 && t.pop >= 8 && favours.list.length < seats(t) && city.day >= favours.rest) {
    ask(t);
    favours.rest = city.day + 2 + Math.floor(t.chance() * 3);
  }
}

/** The player says yes, or gives what was asked for. */
export function accept(t: Town, id: number): string | null {
  const { city } = t;
  const f = city.favours.list.find((q) => q.id === id);
  if (!f || f.on) return null;
  if (f.kind === "rice") {
    if (city.rice < f.want) return "There is not enough rice in the store";
    city.rice -= f.want;
    f.done = true;
  } else if (f.kind === "loan") {
    if (!t.affords(f.want)) return "Not enough money";
    t.pay(f.want);
    city.favours.owed.push({ sum: Math.round(f.want * 1.6), day: city.day + 14, name: f.name });
    f.done = true;
    f.gift = 0;
  } else if (f.kind === "tale") f.done = true;
  else if (f.kind === "pet") f.at = hideout(t, f.at);
  f.on = true;
  f.until = city.day + 60;
  return null;
}

/** The reward: money from the family, and a street that is happier. */
export function thank(t: Town, id: number): string | null {
  const { city } = t;
  const { favours } = city;
  const f = favours.list.find((q) => q.id === id);
  if (!f || progress(t, f) < f.want) return "Not done yet";
  favours.list = favours.list.filter((q) => q !== f);
  favours.helped++;
  if (f.gift) t.pay(-f.gift);
  const home = t.objects.get(f.lot);
  if (home)
    for (const l of city.lots.values()) {
      const o = t.objects.get(l.id);
      if (o && l.zone === Zone.Home && far(t, t.tileOf(o), t.tileOf(home)) < 7) l.happy = Math.min(100, l.happy + 12);
    }
  t.news.push({ kind: "good", text: tellOf(f).thanks });
  const title = TITLES.find(([n]) => n === favours.helped);
  if (title) {
    const gift = favours.helped * 60;
    t.pay(-gift);
    t.news.push({ kind: "good", text: "People now call you \"{title}\". They collected {n} mon for you.", with: { title: title[1], n: gift } });
  }
  return null;
}

/** What people call the player after so many favours. */
export const TITLES: [number, string][] = [[3, "Good neighbour"], [8, "Helping hand"], [15, "Friend of the people"], [30, "Heart of the town"], [50, "Living legend"]];
export const titleOf = (n: number) => TITLES.filter(([q]) => q <= n).at(-1)?.[1];

/** A click on the island: was that the lost pet? */
export function findPet(t: Town, k: number): boolean {
  const f = t.city.favours.list.find((q) => q.kind === "pet" && q.on && !q.done && far(t, q.at, k) <= 1);
  if (!f) return false;
  f.done = true;
  t.news.push({ kind: "good", text: "There it is! {name} will be so happy.", with: { name: f.name } });
  return true;
}

const KINDS = Object.keys(ASKING);
export function unpackFavours(d: unknown, places: (number | undefined)[], num: (v: unknown, lo: number, hi: number, whole?: boolean) => number, tiles: number): Favours {
  const out = newFavours();
  const v = d as Partial<Favours> | undefined;
  if (!v || typeof v !== "object") return out;
  out.next = num(v.next ?? 1, 0, 1e7, true);
  out.rest = num(v.rest ?? 0, 0, 1e7, true);
  out.helped = num(v.helped ?? 0, 0, 1e6, true);
  out.past = (Array.isArray(v.past) ? v.past : []).filter((q) => wishOf(q)).slice(-40);
  for (const o of (Array.isArray(v.owed) ? v.owed : []).slice(0, 20)) out.owed.push({ sum: num(o?.sum, 0, 1e6), day: num(o?.day, 0, 1e7), name: String(o?.name).slice(0, 24) });
  for (const f of (Array.isArray(v.list) ? v.list : []).slice(0, MOST_ASK)) {
    if (!f || !KINDS.includes(f.kind) || (f.kind === "need" && !NEEDS_ASKED[f.need!]) || (f.kind === "wish" && !wishOf(f.wish))) continue;
    const lot = places[num(f.lot, 0, places.length, true)];
    if (lot === undefined) continue;
    out.list.push({ id: num(f.id, 0, 1e7, true), kind: f.kind, name: String(f.name).slice(0, 24), face: ALL_FACES.has(f.face) ? f.face : "people.lady", lot, at: num(f.at, 0, tiles - 1, true), ...(f.need ? { need: f.need } : {}), ...(f.all === undefined ? {} : { all: num(f.all, 0, 1e6, true) }), ...(f.kind === "wish" ? { wish: f.wish } : {}), from: num(f.from, 0, 1e5), want: num(f.want, 1, 1e5), gift: num(f.gift, 0, 1e6), until: num(f.until, 0, 1e7), on: f.on === true, ...(f.done === true ? { done: true } : {}) });
  }
  return out;
}

export interface FavourView extends Favour {
  have: number;
  what?: string;
  item?: string;
}
export const favourView = (t: Town): { list: FavourView[]; helped: number; title?: string } => ({
  helped: t.city.favours.helped, title: titleOf(t.city.favours.helped),
  list: t.city.favours.list.map((f) => ({ ...f, have: progress(t, f), what: f.need && NEEDS_ASKED[f.need]!.what, item: f.need ? NEEDS_ASKED[f.need]!.item : f.wish ? itemFor(wishOf(f.wish)!, realmOf(t.city.place)) : ASKING[f.kind].item })),
});
