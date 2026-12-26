import { defOf, type Aged, type SpriteKey } from "../art/registry";
import type { City } from "./state";
import type { Town } from "./town";

/**
 * The Cloud Kingdom: the last country, reached by rocket. Its sun went dark because four courts broke it in anger, and each keeps a piece.
 * Stars fall on the island and can be gathered. Star dust pays for wishes of the courts, and for constellations that help every town of the player for ever.
 */

export type Court = 1 | 2 | 3 | 4;
export const COURT_IDS: Court[] = [1, 2, 3, 4];

type Want =
  | { kind: "pop" | "happy" | "dust" | "mon" | "fine"; n: number }
  | { kind: "have"; key: SpriteKey; n: number };
export interface Ask {
  /** What the envoy says. */
  text: string;
  want: Want;
  /** Star dust and money for it. */
  dust: number;
  gift: number;
}
export const COURTS: Record<Court, { name: string; envoy: string; role: string; face: SpriteKey; asks: Ask[]; thanks: string }> = {
  1: {
    name: "Court of Frost", envoy: "Yukiha", role: "Speaks softly, freezes tea", face: "people.frostling", thanks: "Yukiha smiles. A little snow falls indoors.",
    asks: [
      { text: "You came in a burning tube? How loud. Show me first that people can live up here at all.", want: { kind: "pop", n: 60 }, dust: 6, gift: 3000 },
      { text: "My people miss the glitter of home. Make them a garden of ice. Two would be polite.", want: { kind: "have", key: "decor.garden1", n: 2 }, dust: 10, gift: 5000 },
      { text: "Ice under starlight never melts. Bring me star dust, and I will finish my palace.", want: { kind: "dust", n: 15 }, dust: 0, gift: 12000 },
      { text: "I was angry because the sun melted my garden. That was 300 years ago. If your people are truly happy, I will give my piece back.", want: { kind: "happy", n: 65 }, dust: 20, gift: 15000 },
    ],
  },
  2: {
    name: "Court of Embers", envoy: "Hibari", role: "Laughs loudly, burns toast", face: "people.emberkin", thanks: "Hibari laughs so hard that sparks fly.",
    asks: [
      { text: "Ha! Finally guests! But no smoke, no kitchens, no noise. Build shops and workshops that somebody is proud of!", want: { kind: "fine", n: 3 }, dust: 6, gift: 3000 },
      { text: "It is dark here since the sun broke. Put up four ember bowls, then I can see whom I am shouting at.", want: { kind: "have", key: "light.beacon2", n: 4 }, dust: 10, gift: 5000 },
      { text: "I want to see a play! With a dragon! The dragon must win!", want: { kind: "have", key: "building.theatre", n: 1 }, dust: 14, gift: 12000 },
      { text: "Fine, I will say it: I pulled the sun first. Help me pay for the damage, and you can have my piece.", want: { kind: "mon", n: 40000 }, dust: 45, gift: 0 },
    ],
  },
  3: {
    name: "Court of Tides", envoy: "Minamo", role: "Sings answers, swims in rain", face: "people.mermaid", thanks: "Minamo sings one clear note. It rains upwards for a moment.",
    asks: [
      { text: "The sea of clouds has no salt. My sisters long for coral. Would you plant a garden of it?", want: { kind: "have", key: "decor.garden3", n: 1 }, dust: 6, gift: 3000 },
      { text: "Bathing keeps the peace. Two bathhouses, please, one for each of my moods.", want: { kind: "have", key: "building.bathhouse", n: 2 }, dust: 10, gift: 5000 },
      { text: "A song needs listeners. Fill the island with voices.", want: { kind: "pop", n: 400 }, dust: 16, gift: 12000 },
      { text: "I sank my piece of the sun, so that nobody would fight over it. Star dust will lift it up again.", want: { kind: "dust", n: 40 }, dust: 0, gift: 25000 },
    ],
  },
  4: {
    name: "Court of Winds", envoy: "Soranji", role: "Counts stars, loses count", face: "people.starkeeper", thanks: "Soranji writes your name between two stars.",
    asks: [
      { text: "Welcome above the clouds. Stars fall here every few days. Pick up a handful and you will see what they are good for.", want: { kind: "dust", n: 5 }, dust: 0, gift: 4000 },
      { text: "I count the stars every night, but my eyes are 900 years old. An observatory would be kind.", want: { kind: "have", key: "building.observatory", n: 1 }, dust: 16, gift: 9000 },
      { text: "Good houses are lights that stay awake for each other. Show me ten that have grown tall.", want: { kind: "fine", n: 10 }, dust: 16, gift: 12000 },
      { text: "When the other three quarrelled I looked away and counted stars. That was my mistake. Take my piece, once this is a real city.", want: { kind: "pop", n: 800 }, dust: 25, gift: 20000 },
    ],
  },
};
/** Wishes at which a court begins to build here in its own way, and at which it gives back its piece of the sun. */
export const DRESS = 2;
export const PIECE = 4;

/** What the courts wish for once the sun shines again. It never ends, and each time it is a little more. */
export const EVER: [kind: "pop" | "dust" | "mon" | "fine", text: string, from: number, more: number][] = [
  ["pop", "Our cousins want to move in. Make room for them.", 900, 150],
  ["dust", "We are knitting a new milky way. Could you spare some star dust?", 40, 8],
  ["mon", "The festival of the sun is coming. Would you pay for the lanterns?", 60000, 12000],
  ["fine", "Tall houses catch the morning first. We would love to see more of them.", 24, 5],
];

export type Sign = "crane" | "turtle" | "lantern" | "carp" | "phoenix" | "whale";
/** Constellations. Each step costs more dust than the one before, and all of them work in every town. */
export const SIGNS: Record<Sign, { name: string; about: string; stars: [x: number, y: number][] }> = {
  crane: { name: "The Crane", about: "Shops and workshops earn {n}% more", stars: [[1, 1], [4, 3], [7, 2], [10, 5], [6, 7]] },
  turtle: { name: "The Turtle", about: "Services cost {n}% less", stars: [[1, 5], [4, 2], [8, 2], [11, 5], [6, 8]] },
  lantern: { name: "The Lantern", about: "Everybody is {n} points happier", stars: [[6, 0], [3, 3], [9, 3], [4, 7], [8, 7]] },
  carp: { name: "The Carp", about: "Fields and farms give {n}% more", stars: [[0, 4], [3, 1], [7, 3], [10, 1], [11, 7]] },
  phoenix: { name: "The Phoenix", about: "People fall ill {n}% less often", stars: [[6, 1], [1, 3], [11, 3], [6, 5], [6, 9]] },
  whale: { name: "The Whale", about: "Homes have room for {n}% more people", stars: [[1, 3], [4, 6], [8, 6], [11, 3], [9, 1]] },
};
export const SIGN_IDS = Object.keys(SIGNS) as Sign[];
const STEP: Record<Sign, number> = { crane: 4, turtle: 5, lantern: 1, carp: 6, phoenix: 10, whale: 5 };
export const SIGN_MOST = 5;
const SIGN_PRICE = [8, 16, 30, 50, 80];

export interface Heaven {
  dust: number;
  /** Wishes that were granted to each court. */
  courts: Record<Court, number>;
  signs: Record<Sign, number>;
  /** Tiles where a star lies, and the day on which it fell. Only on the island on screen. */
  stars: [tile: number, day: number][];
  /** The sun shines again. */
  sun: boolean;
}
export const newHeaven = (): Heaven => ({
  dust: 0, courts: { 1: 0, 2: 0, 3: 0, 4: 0 }, signs: { crane: 0, turtle: 0, lantern: 0, carp: 0, phoenix: 0, whale: 0 }, stars: [], sun: false,
});

/** What a constellation gives, in percent or points. */
export const boon = (c: City, s: Sign) => c.heaven.signs[s] * STEP[s];
export const pieces = (h: Heaven) => COURT_IDS.filter((k) => h.courts[k] >= PIECE).length;
/** Courts whose people build here in their own way. The winds were always here. */
export const settled = (h: Heaven): Court[] => COURT_IDS.filter((k) => k === 4 || h.courts[k] >= DRESS);
export const ALTAR: SpriteKey = "building.sunaltar";
/** Why the altar cannot be built yet, or null. */
export const altarBarred = (c: City): string | null => (c.sandbox || pieces(c.heaven) === 4 ? null : "Needs all four pieces of the sun");

/** The style that a building in the clouds is built in. */
export function courtOf(h: Heaven, luck: number): Court {
  const all = settled(h);
  // The winds keep the larger part of the town.
  return luck < 0.34 ? 4 : all[Math.floor(((luck - 0.34) / 0.66) * all.length)];
}
export const inCloud = (c: Court, base: Aged): SpriteKey => `kingdom.${c}.${base}`;

export function askOf(h: Heaven, k: Court): Ask | null {
  const at = h.courts[k];
  const { asks } = COURTS[k];
  if (at < asks.length) return asks[at];
  if (!h.sun) return null;
  const round = at - asks.length;
  const [kind, text, from, more] = EVER[(round + k) % EVER.length];
  const n = from + more * round;
  return { text, want: { kind, n }, dust: kind === "dust" ? 0 : 12 + round * 2, gift: kind === "dust" ? 15000 + 2500 * round : 5000 + 1000 * round };
}

function have(t: Town, w: Want): number {
  switch (w.kind) {
    case "pop": return Math.floor(t.pop);
    case "happy": return Math.floor(t.happy);
    case "dust": return t.city.heaven.dust;
    case "mon": return Math.max(0, Math.floor(t.city.money));
    case "fine": return [...t.city.lots.values()].filter((l) => l.tier >= 3).length;
    case "have": return t.world.objects.reduce((c, o) => c + (o.mine && o.key === w.key ? 1 : 0), 0);
  }
}
const goalText = (w: Want): { text: string; with: Record<string, string | number> } => {
  switch (w.kind) {
    case "pop": return { text: "{n} residents in the clouds", with: { n: w.n } };
    case "happy": return { text: "Happiness {n} in the clouds", with: { n: w.n } };
    case "dust": return { text: "Give {n} star dust", with: { n: w.n } };
    case "mon": return { text: "Give {n} mon", with: { n: w.n } };
    case "fine": return { text: "{n} buildings of level 3 or more", with: { n: w.n } };
    case "have": return { text: "{n} times: {what}", with: { n: w.n, what: defOf(w.key).label } };
  }
};

/** Grants the wish of a court. Returns why not. */
export function grant(t: Town, k: Court): string | null {
  const { city } = t;
  const { heaven } = city;
  const ask = askOf(heaven, k);
  if (city.place !== "sky") return "Fly to the Cloud Kingdom first";
  if (!ask || have(t, ask.want) < ask.want.n) return "Something is still missing";
  if (ask.want.kind === "dust") heaven.dust -= ask.want.n;
  if (ask.want.kind === "mon") t.pay(ask.want.n);
  heaven.dust += ask.dust;
  t.pay(-ask.gift);
  const at = ++heaven.courts[k];
  t.stale = true;
  t.news.push({ kind: "good", text: COURTS[k].thanks });
  if (at === DRESS && k !== 4) t.news.push({ kind: "good", text: "People of the {court} move in, and build in their own way.", with: { court: COURTS[k].name } });
  if (at === PIECE) t.news.push({ kind: "good", text: pieces(heaven) === 4 ? "All four pieces of the sun are here! Build the Altar of the sun." : "The {court} gives back its piece of the sun: {n} of 4.", with: { court: COURTS[k].name, n: pieces(heaven) } });
  return null;
}

export const signPrice = (h: Heaven, s: Sign): number | null => SIGN_PRICE[h.signs[s]] ?? null;
/** Lights the next star of a constellation. Returns why not. */
export function kindle(t: Town, s: Sign): string | null {
  const { heaven, sandbox } = t.city;
  const price = signPrice(heaven, s);
  if (price === null) return "This constellation shines already";
  if (!sandbox && heaven.dust < price) return "Not enough star dust";
  if (!sandbox) heaven.dust -= price;
  heaven.signs[s]++;
  t.stale = true;
  t.news.push({ kind: "good", text: "A new star shines in {sign}.", with: { sign: SIGNS[s].name } });
  return null;
}

/** Most stars that lie around at once, and days until one goes out. */
const LYING = 5;
const GLOWS = 90;
/** Days until the watchers of an observatory have found a star. */
const FOUND = 12;
const worth = (t: Town) => 1 + Math.floor(t.chance() * 2) + (t.city.heaven.sun ? 1 : 0);

/** Picks up the star nearest to a tile. Returns the dust that it gave. */
export function gather(t: Town, x: number, y: number): number {
  const { heaven } = t.city;
  if (t.city.place !== "sky") return 0;
  const near = heaven.stars.map(([k], i) => ({ i, d: Math.hypot((k % t.n) + 0.5 - x, Math.floor(k / t.n) + 0.5 - y) })).sort((a, b) => a.d - b.d)[0];
  if (!near || near.d > 2.2) return 0;
  heaven.stars.splice(near.i, 1);
  const got = worth(t);
  heaven.dust += got;
  return got;
}

/** Every day in the clouds. */
export function shine(t: Town): void {
  const { city } = t;
  const { heaven } = city;
  if (city.place !== "sky") return;
  heaven.stars = heaven.stars.filter(([, day]) => city.day - day < GLOWS);
  if (heaven.stars.length < LYING && t.chance() < (heaven.stars.length ? 0.07 : 0.16)) {
    // It falls where somebody can find it: not far from the houses.
    const lots = [...city.lots.keys()];
    const from = lots.length ? t.tileOfId(lots[Math.floor(t.chance() * lots.length)]) : undefined;
    for (let q = 0; q < 12 && from !== undefined; q++) {
      const [x, y] = [(from % t.n) + Math.floor(t.chance() * 23) - 11, Math.floor(from / t.n) + Math.floor(t.chance() * 23) - 11];
      const k = y * t.n + x;
      if (x < 2 || y < 2 || x > t.n - 3 || y > t.n - 3 || !t.canWalk(k)) continue;
      heaven.stars.push([k, city.day]);
      break;
    }
  }
  if (t.open("building.observatory")) {
    const i = heaven.stars.findIndex(([, day]) => city.day - day >= FOUND);
    if (i >= 0) {
      heaven.stars.splice(i, 1);
      heaven.dust += 1;
    }
  }
  if (!heaven.sun && t.count(ALTAR)) {
    heaven.sun = true;
    heaven.dust += 60;
    t.stale = true;
    t.news.push({ kind: "good", sun: true, text: "The sun shines above the clouds again!" });
  }
}

export interface HeavenView {
  known: boolean;
  here: boolean;
  /** Why the rocket cannot fly now. */
  why: string | null;
  dust: number;
  pieces: number;
  sun: boolean;
  altar: boolean;
  lying: number;
  courts: { id: Court; level: number; ask: { text: string; goal: string; with: Record<string, string | number>; have: number; need: number; dust: number; gift: number; item?: string } | null }[];
  signs: { id: Sign; level: number; price: number | null; now: number; then: number }[];
}
export function heavenView(t: Town, why: string | null): HeavenView {
  const { city } = t;
  const { heaven } = city;
  const here = city.place === "sky";
  return {
    here, why, known: here || city.sisters.some((s) => s.id === "sky"), dust: heaven.dust, pieces: pieces(heaven), sun: heaven.sun, altar: here && t.count(ALTAR) > 0, lying: here ? heaven.stars.length : 0,
    courts: COURT_IDS.map((id) => {
      const ask = askOf(heaven, id);
      if (!ask) return { id, level: heaven.courts[id], ask: null };
      const goal = goalText(ask.want);
      const { want } = ask;
      return {
        id, level: heaven.courts[id],
        ask: { text: ask.text, goal: goal.text, with: goal.with, have: here || want.kind === "dust" || want.kind === "mon" ? Math.min(want.n, have(t, want)) : 0, need: want.n, dust: ask.dust, gift: ask.gift, ...(want.kind === "have" ? { item: want.key } : {}) },
      };
    }),
    signs: SIGN_IDS.map((id) => ({ id, level: heaven.signs[id], price: signPrice(heaven, id), now: heaven.signs[id] * STEP[id], then: (heaven.signs[id] + 1) * STEP[id] })),
  };
}

/** What a save says about it. */
export function unpackHeaven(d: Partial<Heaven> | undefined, num: (v: unknown, lo: number, hi: number, whole?: boolean) => number, tiles: number): Heaven {
  const h = newHeaven();
  if (!d || typeof d !== "object") return h;
  h.dust = num(d.dust ?? 0, 0, 1e7, true);
  for (const k of COURT_IDS) h.courts[k] = num(d.courts?.[k] ?? 0, 0, 1e4, true);
  for (const s of SIGN_IDS) h.signs[s] = num(d.signs?.[s] ?? 0, 0, SIGN_MOST, true);
  if (Array.isArray(d.stars)) for (const s of d.stars.slice(0, LYING)) h.stars.push([num(s?.[0], 0, tiles - 1, true), num(s?.[1], 0, 1e7, true)]);
  h.sun = d.sun === true;
  return h;
}
