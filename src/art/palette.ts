export type Rgb = readonly [number, number, number];
export const SEASONS = ["spring", "summer", "autumn", "winter"] as const;
/** Named hours for the time buttons. */
export const TIMES = { dawn: 6, noon: 12.5, dusk: 18.2, night: 22 } as const;
export type Season = (typeof SEASONS)[number];

const HEX = {
  grass: ["#223a47", "#2b5548", "#447040", "#6b8c3c", "#98a640", "#c4c058"],
  foliage: ["#1b2a3e", "#1f4447", "#2f6449", "#4f8148", "#8aa34a"],
  sakura: ["#552750", "#8f3f6c", "#cb5b81", "#ee8499", "#fcb0ac", "#ffd9c6"],
  lacquer: ["#551a3a", "#95243b", "#cf4035", "#ee7440"],
  bark: ["#2c1c35", "#4c2a3a", "#744040", "#9d6246"],
  wood: ["#4c2a3a", "#844438", "#b8713f", "#dea35c"],
  plaster: ["#80758a", "#bda5a2", "#e5d2bc", "#fbf0d8"],
  tile: ["#232241", "#373b60", "#545b7e", "#7b86a2", "#aab5be"],
  stone: ["#372f4c", "#574f6b", "#80758a", "#ab9c9e", "#d4c5b2"],
  sand: ["#9d5b46", "#c98459", "#e6a872", "#f6c78f", "#fde2b0"],
  water: ["#1a3357", "#1f4b6a", "#24677a", "#3a8689", "#67a993", "#a6d4b2"],
  earth: ["#3e2036", "#6c3138", "#924a37", "#b86b42"],
  lamp: ["#e0703a", "#fdb04e", "#ffe193"],
  // Aliases: same colours as other ramps, but the seasons move them on their own.
  maple: ["#1b2a3e", "#1f4447", "#2f6449", "#4f8148", "#8aa34a"],
  crop: ["#447040", "#6b8c3c", "#c4c058"],
} as const;

type SlotRamp = keyof typeof HEX;
const RAMPS = Object.keys(HEX) as SlotRamp[];

/** Colours of the magic world, of the land above the clouds and of the sea floor. Nothing is painted in them: there, the ramps above turn into these. */
const MOON = {
  moon: ["#1f1f4a", "#29375f", "#2f566f", "#437f84", "#65a78d", "#a9cf9f"],
  violet: ["#241a45", "#472a74", "#7444a6", "#b06fd4", "#e0a6ec"],
  sea: ["#171c4f", "#222f74", "#2f5198", "#4283ba", "#6cbbd0", "#bdf0e0"],
  dust: ["#5a4a78", "#83709f", "#a893be", "#cbb9d8", "#ebdff0"],
  // Above the clouds: mint meadows, pink leaves, and a sea of white.
  mint: ["#2f5870", "#41767f", "#5a948a", "#7bb092", "#a0c99b", "#d0e4ad"],
  blush: ["#5b4583", "#8c5a9c", "#c47db0", "#eba8bd", "#fbd3d0"],
  billow: ["#7fa3d4", "#94b8e0", "#abcdea", "#c8e0f3", "#e2f0f9", "#f8fcff"],
  mist: ["#8f93bd", "#b0b4d4", "#cfd3e8", "#e6e9f4", "#f8fafd"],
  // On the floor of the sea: meadows of seagrass, corals, black trenches and pale silt.
  weed: ["#173450", "#1f4a66", "#2b6577", "#3f8486", "#68a795", "#b0d6ae"],
  coral: ["#4a2350", "#8a3560", "#c9566a", "#f08a7c", "#fcc7a6"],
  trench: ["#0b1030", "#101a45", "#172a5e", "#21417c", "#3a6a9e", "#8fc6d8"],
  silt: ["#46527a", "#667699", "#8b9bba", "#b4c2cf", "#dfe8e4"],
} as const;
const ALL = { ...HEX, ...MOON };
export type RampName = keyof typeof ALL;

const parse = (h: string): Rgb => [
  parseInt(h.slice(1, 3), 16),
  parseInt(h.slice(3, 5), 16),
  parseInt(h.slice(5, 7), 16),
];

/** Slot index of each ramp step. Slot 0 is empty. */
export const R = {} as Record<SlotRamp, number[]>;
const slotRamp: { ramp: SlotRamp; step: number }[] = [];
let next = 1;
for (const name of RAMPS) {
  R[name] = HEX[name].map((_, step) => {
    slotRamp[next] = { ramp: name, step };
    return next++;
  });
}

/** Paper that is cream by day and lit from inside after sunset. */
export const PAPER_LIT = [next++, next++, next++] as const;

/** Flames, which keep their colour at any hour. */
export const FIRE = [next++, next++, next++] as const;
const FIRE_REF: Ref[] = [["lacquer", 3], ["lamp", 1], ["lamp", 2]];

export const GLINT_PHASES = 8;
const GLINT0 = next;
next += R.water.length * GLINT_PHASES;
export const glint = (band: number, phase: number) => GLINT0 + band * GLINT_PHASES + phase;

export const FOAM_FRAMES = 6;
const FOAM0 = next;
next += 128;
/** Slot that shows foam in the lapping frames set in `mask`, and wet sand or shallows otherwise. */
export const foam = (onSand: boolean, mask: number) => FOAM0 + (onSand ? 64 : 0) + mask;
/** Marks on the ground, which keep their colour at any hour: homes, shops, workshops, and what is well. */
export const MARK = [next++, next++, next++, next++] as const;
const MARK_REF: Ref[] = [["sakura", 3], ["lamp", 1], ["tile", 1], ["water", 5]];
export const SLOT_COUNT = next;

export const PALETTE: Rgb[] = [...new Set(Object.values(ALL).flatMap((r) => [...r]))].map(parse);

type Ref = [RampName, number];
const same = (ramp: RampName): Ref[] => ALL[ramp].map((_, i): Ref => [ramp, i]);
/** The magic world has no seasons, only this look. */
/** Worlds that have one look all year. */
export type Realmscape = "moon" | "sky" | "deep";
const SEASON_RAMPS: Record<Season | Realmscape, Partial<Record<RampName, Ref[]>>> = {
  moon: { grass: same("moon"), foliage: same("violet"), maple: same("violet"), water: same("sea"), sand: same("dust"), crop: [["moon", 2], ["violet", 3], ["moon", 5]] },
  sky: { grass: same("mint"), foliage: same("blush"), maple: same("blush"), water: same("billow"), sand: same("mist"), crop: [["mint", 2], ["mint", 4], ["blush", 4]] },
  deep: { grass: same("weed"), foliage: same("coral"), maple: same("coral"), water: same("trench"), sand: same("silt"), crop: [["weed", 2], ["weed", 4], ["weed", 5]] },
  spring: {},
  summer: {
    sakura: [["foliage", 0], ["foliage", 1], ["foliage", 2], ["foliage", 3], ["foliage", 4], ["grass", 5]],
  },
  autumn: {
    sakura: [["lacquer", 0], ["lacquer", 1], ["lacquer", 2], ["lacquer", 3], ["lamp", 1], ["lamp", 2]],
    grass: [["grass", 0], ["grass", 1], ["grass", 3], ["grass", 4], ["grass", 5], ["wood", 3]],
    maple: [["lacquer", 0], ["lacquer", 1], ["lacquer", 2], ["lacquer", 3], ["lamp", 1]],
    crop: [["wood", 2], ["lamp", 1], ["lamp", 2]],
  },
  winter: {
    grass: [["tile", 1], ["tile", 2], ["tile", 3], ["tile", 4], ["plaster", 3], ["plaster", 3]],
    crop: [["water", 1], ["wood", 1], ["wood", 2]],
    // The tree is bare, so this ramp only colours petals on the ground: they vanish into the frost.
    sakura: [["tile", 2], ["tile", 2], ["tile", 3], ["tile", 3], ["tile", 4], ["tile", 4]],
  },
};

/** Lying snow. Leaves only catch it on their brightest tips. */
const SNOW: Partial<Record<RampName, Ref[]>> = {
  grass: SEASON_RAMPS.winter.grass,
  crop: SEASON_RAMPS.winter.crop,
  foliage: [["foliage", 0], ["foliage", 1], ["foliage", 2], ["tile", 3], ["plaster", 3]],
};

const SHADE: Partial<Record<RampName, number[]>> = {
  grass: [0, 0, 0, 1, 2, 3],
  foliage: [0, 0, 1, 2, 2],
  maple: [0, 0, 1, 2, 2],
  sakura: [0, 0, 1, 2, 3, 3],
  plaster: [0, 0, 1, 1],
  sand: [0, 0, 1, 1, 2],
  stone: [0, 0, 1, 2, 2],
  water: [0, 0, 1, 2, 3, 4],
};

export interface LookState {
  /** 0 to 24. */
  hour: number;
  season: Season | Realmscape;
  /** Water animation clock in steps. */
  tick: number;
  snow: boolean;
  /** 0 for open sky, 1 under rain clouds. */
  gloom: number;
}

const FOAM_COLOUR: Ref = ["plaster", 3];
const step = (r: Ref, shaded: boolean): Ref =>
  shaded ? [r[0], (SHADE[r[0]] ?? [])[r[1]] ?? Math.max(0, r[1] - 1)] : r;

/** Water and shores have a colour of their own in the magic world. */
const abroad = (r: Ref, look: LookState): Ref => (look.season === "moon" || look.season === "sky" || look.season === "deep" ? (SEASON_RAMPS[look.season][r[0]]?.[r[1]] ?? r) : r);

function resolve(slot: number, look: LookState, shaded: boolean, glowing: boolean): Ref {
  const base = slotRamp[slot];
  if (base) {
    const shadedRef = step([base.ramp, base.step], shaded);
    const white = look.snow || look.season === "winter" ? SNOW[shadedRef[0]]?.[shadedRef[1]] : undefined;
    return white ?? SEASON_RAMPS[look.season][shadedRef[0]]?.[shadedRef[1]] ?? shadedRef;
  }
  const paper = PAPER_LIT.indexOf(slot as never);
  if (paper >= 0) {
    if (lampsOn(look.hour) || glowing) return ["lamp", paper];
    return step(["plaster", paper + 1], shaded);
  }
  if (slot >= FIRE[0] && slot <= FIRE[2]) return FIRE_REF[slot - FIRE[0]];
  if (slot >= MARK[0] && slot <= MARK[3]) return MARK_REF[slot - MARK[0]];
  if (slot >= GLINT0 && slot < FOAM0) {
    const band = Math.floor((slot - GLINT0) / GLINT_PHASES);
    const age = (look.tick + slot - GLINT0) % GLINT_PHASES;
    const lift = age === 1 ? 2 : age === 0 || age === 2 ? 1 : 0;
    return abroad(step(["water", Math.min(5, band + lift)], shaded), look);
  }
  if (slot >= FOAM0 && slot < SLOT_COUNT) {
    const v = slot - FOAM0;
    const on = ((v & 63) >> (look.tick % FOAM_FRAMES)) & 1;
    return abroad(step(on ? FOAM_COLOUR : v >= 64 ? ["sand", 1] : ["water", 4], shaded), look);
  }
  return ["water", 0];
}

const colour = ([ramp, i]: Ref): Rgb => parse(ALL[ramp][i]);

/** Light at one moment: multiply per channel, then add. `dark` is 1 in deep night. */
interface Grade {
  mul: Rgb;
  add: Rgb;
  dark: number;
  key: string;
}

const DAY = [1, 1, 1, 0, 0, 0, 0];
const DAWN = [0.95, 0.84, 0.86, 16, 6, 20, 0];
const DUSK = [0.94, 0.74, 0.76, 10, 0, 16, 0];
const NIGHT = [0.3, 0.42, 0.56, 6, 14, 34, 1];
const SKY: [hour: number, light: number[]][] = [[0, NIGHT], [4.6, NIGHT], [6, DAWN], [8, DAY], [16, DAY], [18, DUSK], [20.2, NIGHT], [24, NIGHT]];

/** Steps of a quarter of an hour, so the colours of a moment can be kept. */
function gradeAt(hour: number, gloom: number): Grade {
  const h = (Math.round((((hour % 24) + 24) % 24) * 4) / 4) % 24;
  const g = Math.round(gloom * 4) / 4;
  const i = SKY.findIndex(([at], k) => at <= h && h < SKY[k + 1][0]);
  const [[t0, a], [t1, b]] = [SKY[i], SKY[i + 1]];
  const t = (h - t0) / (t1 - t0);
  const v = a.map((p, k) => p + (b[k] - p) * t);
  const [r, gr, bl] = [1 - 0.24 * g, 1 - 0.18 * g, 1 - 0.1 * g];
  return { mul: [v[0] * r, v[1] * gr, v[2] * bl], add: [v[3], v[4] + 2 * g, v[5] + 6 * g], dark: v[6], key: `${h}/${g}` };
}

const dist = (a: Rgb, b: Rgb) => {
  const dr = a[0] - b[0];
  const dg = a[1] - b[1];
  const db = a[2] - b[2];
  return 3 * dr * dr + 5 * dg * dg + 2.5 * db * db;
};

/** Ramps a material may borrow from when graded, so grass stays green at dusk and sand never turns pink. */
const KIN: Partial<Record<RampName, RampName[]>> = {
  grass: ["grass", "foliage"],
  foliage: ["grass", "foliage"],
  sand: ["sand", "earth", "wood"],
  plaster: ["plaster", "stone", "tile"],
  stone: ["stone", "tile"],
  tile: ["tile"],
  water: ["water", "tile"],
  sakura: ["sakura"],
  maple: ["grass", "foliage"],
  crop: ["grass", "foliage"],
  moon: ["moon"],
  violet: ["violet"],
  sea: ["sea"],
  dust: ["dust"],
  mint: ["mint"],
  blush: ["blush"],
  billow: ["billow"],
  mist: ["mist"],
  weed: ["weed"],
  coral: ["coral"],
  trench: ["trench"],
  silt: ["silt"],
};
/** Colours that only their own ramp may use, so the first world looks as it always did. */
const FOREIGN = new Set(Object.values(MOON).flatMap((r) => [...r]).map((h) => parse(h).join()));
const kinColours = (ramp: RampName) => new Set((KIN[ramp] ?? [ramp]).flatMap((r): string[] => [...ALL[r]]).map((h) => parse(h).join()));
/** For each ramp, which palette colours are kin: 1 kin, 2 to be shunned, 3 never, 0 the rest. */
const kinOf = new Map<RampName, number[]>();
function kinFlags(ramp: RampName): number[] {
  let f = kinOf.get(ramp);
  if (!f) {
    const kin = kinColours(ramp);
    // Pale things would blush at dusk, and turn sea green at night.
    const pale = ramp === "plaster" || ramp === "stone" || ramp === "sand";
    const shun = new Set([...HEX.sakura, ...(pale ? HEX.water : [])].map((h) => parse(h).join()));
    f = PALETTE.map((p) => (kin.has(p.join()) ? 1 : FOREIGN.has(p.join()) ? 3 : shun.has(p.join()) ? 2 : 0));
    kinOf.set(ramp, f);
  }
  return f;
}

/** Blossom keeps its pink under the moon. Matching by distance alone would turn it grey. */
const NIGHT_SAKURA: [Ref, Ref, number][] = [
  [["tile", 0], ["tile", 0], 0],
  [["sakura", 0], ["sakura", 0], 0],
  [["sakura", 0], ["sakura", 1], 0.5],
  [["sakura", 1], ["sakura", 1], 0],
  [["sakura", 1], ["stone", 2], 0.5],
  [["stone", 2], ["stone", 3], 0.5],
];

type Pair = { a: Rgb; b: Rgb; mix: number };
const pairCache = new Map<string, Pair>();

function mapToPalette(c: Rgb, ramp: RampName, g: Grade): Pair {
  if (g.key === "12/0") return { a: c, b: c, mix: 0 };
  const key = g.key + ramp + c.join();
  const hit = pairCache.get(key);
  if (hit) return hit;
  const t: Rgb = [c[0] * g.mul[0] + g.add[0], c[1] * g.mul[1] + g.add[1], c[2] * g.mul[2] + g.add[2]];
  const flags = kinFlags(ramp);
  const weight = (i: number) => (flags[i] === 1 ? 0.3 + 0.3 * g.dark : flags[i] === 2 ? 6 : flags[i] === 3 ? Infinity : 1);
  let at = 0;
  let bestCost = Infinity;
  PALETTE.forEach((p, i) => {
    const cost = dist(p, t) * weight(i);
    if (cost < bestCost) [bestCost, at] = [cost, i];
  });
  const a = PALETTE[at];
  let best: Pair = { a, b: a, mix: 0 };
  PALETTE.forEach((b, i) => {
    // A 1:1 checker only pays off when both colours are close; otherwise it reads as noise.
    const mid: Rgb = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
    const cost = (dist(mid, t) + dist(a, b) * 0.5) * Math.max(weight(at), weight(i));
    if (cost < bestCost) {
      bestCost = cost;
      best = { a, b, mix: 0.5 };
    }
  });
  if (pairCache.size > 30000) pairCache.clear();
  pairCache.set(key, best);
  return best;
}

export const LUT_W = 256;
export const LUT_H = 6;

/** Rows come in pairs (colour A with mix in alpha, colour B) for lit, shaded and lamp-lit pixels. */
export function buildLut(look: LookState, out = new Uint8Array(LUT_W * LUT_H * 4)): Uint8Array {
  const day = gradeAt(12, 0);
  // Broad daylight without rain keeps every colour as painted.
  const open = look.hour >= 8 && look.hour <= 16 && look.gloom < 0.125;
  const sky = open ? day : gradeAt(look.hour, look.gloom);
  const lamplight = sky.dark > 0.3 ? gradeAt(18, 0) : sky;
  for (let slot = 0; slot < SLOT_COUNT; slot++) {
    const emissive = (slot >= MARK[0] && slot <= MARK[3]) || (slot >= FIRE[0] && slot <= FIRE[2]) || ((PAPER_LIT as readonly number[]).includes(slot) && lampsOn(look.hour));
    for (let row = 0; row < 3; row++) {
      const ref = resolve(slot, look, row === 1, row === 2);
      const base = colour(ref);
      const g = emissive ? day : row === 2 ? lamplight : sky;
      const moonlit = g.dark > 0.8 && ref[0] === "sakura" ? NIGHT_SAKURA[ref[1]] : null;
      const { a, b, mix } = moonlit ? { a: colour(moonlit[0]), b: colour(moonlit[1]), mix: moonlit[2] } : mapToPalette(base, ref[0], g);
      const i = (row * 2 * LUT_W + slot) * 4;
      const j = i + LUT_W * 4;
      out.set([a[0], a[1], a[2], Math.round(mix * 255)], i);
      out.set([b[0], b[1], b[2], 255], j);
    }
  }
  return out;
}

export const lampsOn = (hour: number) => hour < 5.6 || hour >= 17.6;

/** Brightness of a slot by day, 0 to 1. */
export function slotLight(slot: number): number {
  const [r, g, b] = colour(resolve(slot, { hour: 12, season: "spring", tick: 0, snow: false, gloom: 0 }, false, false));
  return (r * 0.3 + g * 0.59 + b * 0.11) / 255;
}
