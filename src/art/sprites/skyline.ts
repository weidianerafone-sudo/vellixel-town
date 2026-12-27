import { hash } from "../noise";
import { FIRE, MARK, PAPER_LIT, R } from "../palette";
import type { Pen } from "../piece";
import { block, board, garden, helipad, mast, solar, type Age, type Skin } from "./ages";
import * as dp from "./depths";
import { orb } from "./glade";
import * as hv from "./heavens";
import { step, type Ramp } from "./homes";
import type { Family, Kind } from "./leisure";
import { cap, crystal, GEMS } from "./moon";
import { GIANTS, type Giant } from "./tomorrow";
import { GLOW, GOLD, hue, light, MANA, part, plant, WHITE, type World } from "./worlds";

/**
 * Towers for all four worlds. In Japan each belongs to an age, from the first brick lookout to the ring towers of the future.
 * A tower is a plan (how its masses stand), a number of floors and a crown.
 */

/** Light of a tower. The future of Japan glows green. */
const shine = (w: World, k: Tower) => (w === 1 && k.age === 5 ? MINT : GLOW[w]);

const { sin, cos, PI, floor, round, max, min, abs, sqrt } = Math;
const MINT = MARK[3];
type Shelf = "Homes" | "Shops" | "Work" | "Farms" | "Public" | "Leisure";
type Plan = "slab" | "steps" | "round" | "twin" | "trio" | "twist" | "pyramid" | "arch" | "needle" | "ring" | "terrace" | "stack" | Giant;
type Crown = "flat" | "garden" | "mast" | "dome" | "spire" | "pad" | "sun" | "cap" | "sign" | "hoop";
export interface Tower { name: string; size: [number, number]; plan: Plan; floors: number; crown: Crown; skin: Skin; age: Age; shelf: Shelf }
const t = (name: string, size: [number, number], plan: Plan, floors: number, crown: Crown, age: Age, skin: Skin, shelf: Shelf): Tower => ({ name, size, plan, floors, crown, age, skin, shelf });

/** Every world has these. */
export const TOWERS: Record<string, Tower> = {
  lookout: t("lookout tower", [2, 2], "round", 9, "cap", 1, "brick", "Leisure"),
  clock: t("clock house", [3, 3], "steps", 7, "cap", 1, "brick", "Public"),
  grand: t("grand hotel", [4, 3], "slab", 6, "cap", 1, "cream", "Shops"),
  flats: t("high-rise flats", [4, 3], "twin", 11, "flat", 2, "mortar", "Homes"),
  office: t("office block", [3, 3], "slab", 12, "mast", 2, "tiled", "Work"),
  depart: t("department tower", [4, 3], "steps", 9, "sign", 2, "cream", "Shops"),
  news: t("news tower", [3, 3], "slab", 14, "sign", 2, "tiled", "Public"),
  glass: t("glass tower", [3, 3], "slab", 18, "mast", 3, "glass", "Work"),
  twins: t("twin towers", [5, 3], "twin", 20, "spire", 3, "panel", "Shops"),
  bank: t("bank tower", [3, 3], "steps", 18, "spire", 3, "dark", "Work"),
  harbour: t("harbour hotel", [4, 3], "terrace", 13, "garden", 3, "panel", "Shops"),
  dish: t("broadcast tower", [3, 3], "needle", 24, "mast", 3, "panel", "Leisure"),
  white: t("white skyscraper", [3, 3], "slab", 25, "pad", 4, "grid", "Homes"),
  brown: t("ribbed skyscraper", [3, 3], "slab", 28, "flat", 4, "ribs", "Work"),
  round: t("round tower", [3, 3], "round", 22, "pad", 4, "curtain", "Work"),
  forest: t("forest tower", [4, 4], "terrace", 19, "garden", 4, "band", "Homes"),
  steps: t("stepped skyscraper", [4, 4], "steps", 27, "spire", 4, "curtain", "Shops"),
  trio: t("triple towers", [5, 4], "trio", 23, "garden", 4, "grid", "Homes"),
  needle: t("space needle", [3, 3], "needle", 30, "hoop", 5, "shell", "Leisure"),
  rings: t("ring tower", [4, 4], "orbit", 44, "hoop", 5, "shell", "Leisure"),
  spiral: t("spiral tower", [4, 4], "helix", 42, "spire", 5, "neo", "Homes"),
  gateway: t("gate tower", [6, 3], "arch", 24, "garden", 5, "shell", "Shops"),
  pyramid: t("city pyramid", [6, 6], "pyramid", 22, "spire", 5, "neo", "Work"),
  farm: t("farm skyscraper", [4, 4], "stack", 18, "sun", 5, "green", "Farms"),
  sail: t("sail tower", [4, 4], "sail", 46, "spire", 5, "shell", "Homes"),
  eye: t("eye tower", [5, 4], "eye", 42, "spire", 5, "shell", "Work"),
  grove: t("hanging garden", [5, 5], "grove", 34, "garden", 5, "green", "Leisure"),
  lift: t("lift to the stars", [4, 4], "lift", 64, "hoop", 5, "shell", "Public"),
  isle: t("floating island", [5, 5], "isle", 38, "garden", 5, "shell", "Leisure"),
  neon: t("neon pagoda", [5, 5], "neon", 44, "sign", 5, "neo", "Shops"),
  wave: t("wave tower", [4, 4], "wave", 42, "garden", 5, "shell", "Homes"),
  pods: t("pod tower", [3, 3], "pods", 34, "spire", 5, "shell", "Homes"),
  mono: t("monolith tower", [4, 4], "mono", 58, "spire", 5, "shell", "Work"),
  tubes: t("bundled tower", [4, 4], "tubes", 54, "mast", 5, "shell", "Work"),
  cubes: t("cube tower", [4, 4], "cubes", 45, "garden", 5, "shell", "Homes"),
  bridge: t("roof park towers", [5, 4], "bridge", 40, "garden", 5, "shell", "Shops"),
  blade: t("blade tower", [4, 4], "blade", 52, "spire", 5, "neo", "Homes"),
};
/** Beyond Japan, where houses know no ages, there are more of them. */
export const FARTHER: Record<string, Tower> = {
  family: t("family tower", [3, 3], "slab", 9, "cap", 1, "cream", "Homes"),
  balcony: t("balcony tower", [4, 3], "terrace", 9, "cap", 1, "cream", "Homes"),
  lantern: t("lantern tower", [2, 2], "round", 13, "dome", 1, "cream", "Homes"),
  crowned: t("crowned tower", [4, 4], "trio", 15, "cap", 1, "cream", "Homes"),
  market: t("market tower", [4, 3], "slab", 7, "sign", 1, "cream", "Shops"),
  bazaar: t("bazaar tower", [4, 4], "pyramid", 11, "dome", 1, "cream", "Shops"),
  tea: t("tea tower", [2, 2], "stack", 7, "cap", 1, "cream", "Shops"),
  treasure: t("treasure tower", [3, 3], "round", 11, "spire", 1, "cream", "Shops"),
  craft: t("craft tower", [3, 3], "steps", 10, "flat", 1, "cream", "Work"),
  forge: t("forge tower", [3, 3], "round", 14, "mast", 1, "cream", "Work"),
  store: t("storehouse tower", [4, 3], "twin", 8, "cap", 1, "cream", "Work"),
  weave: t("weaving tower", [4, 4], "twist", 14, "cap", 1, "cream", "Work"),
  fruit: t("fruit tower", [3, 3], "stack", 10, "garden", 1, "cream", "Farms"),
  herb: t("herb tower", [3, 3], "terrace", 10, "garden", 1, "cream", "Farms"),
  flower: t("flower tower", [4, 4], "stack", 13, "dome", 1, "cream", "Farms"),
  seed: t("seed tower", [2, 2], "round", 8, "garden", 1, "cream", "Farms"),
  books: t("library tower", [4, 4], "steps", 15, "dome", 1, "cream", "Public"),
  heal: t("healing tower", [4, 3], "slab", 12, "garden", 1, "cream", "Public"),
  watch: t("watch tower", [2, 2], "needle", 14, "cap", 1, "cream", "Public"),
  music: t("music tower", [3, 3], "twist", 12, "dome", 1, "cream", "Leisure"),
  star: t("star tower", [3, 3], "ring", 17, "hoop", 1, "cream", "Leisure"),
  dance: t("dance tower", [5, 3], "arch", 13, "sign", 1, "cream", "Leisure"),
};
export const towersIn = (w: World) => (w === 1 ? TOWERS : { ...TOWERS, ...FARTHER });

/** Height of a floor. */
const F = 9;
const STONE: Ramp[] = [R.plaster, R.stone, R.sand, R.tile];

/** A block of floors in the manner of its world. Returns the height of its top. */
function mass(p: Pen, w: World, k: Tower, x0: number, y0: number, x1: number, y1: number, z: number, n: number, v: number, foot = false): number {
  [x0, y0, x1, y1, z] = [x0, y0, x1, y1, z].map(round);
  if (w === 1) {
    const top = block(p, x0, y0, x1, y1, z, n, { skin: k.skin, floor: F, v, door: foot, shop: foot && k.shelf === "Shops" });
    p.box(x0, y0, top, x1, y1, top + 1, k.skin === "brick" ? R.plaster : R.stone, 3);
    return top;
  }
  const h = n * F;
  if (w === 3) return hv.walls(p, part(v), x0, y0, x1, y1, z, h, n), z + h;
  if (w === 4) return dp.hull(p, part(v), x0, y0, x1, y1, z, h, n), z + h;
  // Old stone with mana behind the windows, and vines that climb it.
  const c = STONE[v % 4];
  p.box(x0, y0, z, x1, y1, z + h, c, 3 - +(c.length < 4), (f, a, q) => {
    if (f === "top") return R.stone[3];
    const u = a - (f === (p.mirror ? "right" : "left") ? x0 : y0);
    const long = f === (p.mirror ? "right" : "left") ? x1 - x0 : y1 - y0;
    const [i, j] = [floor((q - z) / F), (q - z) % F];
    const s = u % 8;
    if (hash((a >> 2) + 9, 3, v) > 0.72 && q - z < h * hash(a >> 1, 7, v)) return step(R.foliage, hash(a, q, v) > 0.5 ? 4 : 3, f);
    if (j === 0) return step(R.bark, 2, f);
    if (u < 1 || u > long - 2) return step(R.stone, 3, f);
    if (s > 2 && s < 6 && j > 2 && j < (s === 4 ? 8 : 7)) return hash(u >> 3, i, v) > 0.35 ? [MANA, GOLD, PAPER_LIT[2]][floor(hash(i, u >> 3, v + 2) * 3)] : step(R.tile, 1, f);
    return hash(a >> 1, q >> 1, v) > 0.86 ? step(c, 1, f) : 0;
  });
  return z + h;
}

/** The same around a circle. */
function shaft(p: Pen, w: World, k: Tower, x: number, y: number, r: number, z: number, n: number, v: number): number {
  const h = n * F;
  if (w === 3) return hv.drum(p, part(v), x, y, z, r, h, n), z + h;
  if (w === 4) return dp.drum(p, part(v), x, y, z, r, h, n), z + h;
  const old = k.skin === "brick" || k.skin === "cream";
  const wall: Ramp = w === 2 ? STONE[v % 3] : k.skin === "brick" ? R.earth : k.skin === "curtain" || k.skin === "glass" ? R.water : R.plaster;
  p.turn(x, y, z, z + h, (q) => (w === 2 ? r * (1.06 - q * 0.12) : r), wall, 2.7, (q, f) => {
    const at = q * h;
    const [i, j] = [floor(at / F), at % F];
    // Bays grow narrower towards the edge, as they do on anything round.
    const lane = ((Math.asin(max(-1, min(1, f))) / PI + 0.5) * r * PI) / 6;
    const s = lane % 1;
    if (j < 1) return w === 2 ? R.bark[2] : k.skin === "shell" ? MINT : old ? R.plaster[2] : R.tile[3];
    if (old || w === 2) return s > 0.3 && s < 0.72 && j > 2.5 && j < 7 ? (hash(floor(lane), i, v) > 0.4 ? (w === 2 ? [MANA, GOLD][i % 2] : PAPER_LIT[2]) : R.tile[1]) : old && w === 1 && floor(at) % 3 === 0 ? R.earth[1] : 0;
    if (s < 0.14) return k.skin === "shell" ? R.plaster[3] : R.tile[1];
    if (k.skin === "shell" && j < 3) return 0;
    return hash(floor(lane), i, v) > 0.76 ? PAPER_LIT[1] : f < -0.3 && f > -0.55 ? R.water[5] : R.water[at > h * 0.55 ? 3 : 2];
  });
  p.turn(x, y, z + h, z + h + 2, () => r + 1, w === 2 ? R.bark : R.stone, 3);
  return z + h;
}

/** Trees and shrubs on a roof. */
function green(p: Pen, w: World, x0: number, y0: number, x1: number, y1: number, z: number, v: number) {
  if (w === 1) return garden(p, x0, y0, x1, y1, z, v);
  for (let i = 0; i < 3; i++) plant(p, w, x0 + 5 + ((x1 - x0 - 10) * i) / 2, y0 + 4 + hash(i, v, 5) * max(1, y1 - y0 - 8), v + i, z, 0);
}

/** What stands on the roof. */
function crown(p: Pen, w: World, k: Tower, x0: number, y0: number, x1: number, y1: number, z: number, v: number): void {
  const [cx, cy, r] = [(x0 + x1) / 2, (y0 + y1) / 2, min(x1 - x0, y1 - y0) / 2];
  const c = hue(w, v);
  const metal: Ramp = w === 3 ? hv.GILT : w === 2 ? R.bark : R.tile;
  switch (k.crown) {
    case "cap":
      if (w === 2 && v % 2 === 0) return cap(p, cx, cy, z - 1, r * 1.35, r * 1.3, c, v);
      if (w === 3) return hv.crown(p, part(v), cx, cy, z, r * 0.8, r * 2, v, 0);
      if (w === 4) return dp.crown(p, part(v), cx, cy, z, r * 0.9, r * 1.8, v, 0);
      p.hip(cx, cy, (x1 - x0) / 2 + 2, (y1 - y0) / 2 + 2, z, round(r * 1.1), w === 2 ? "ink" : v % 2 ? "copper" : "slate");
      p.post(round(cx), round(cy), round(z + r), round(z + r + 12), GILT_, 2);
      return;
    case "dome":
      p.turn(cx, cy, z, z + r * 1.1, (q) => r * sqrt(max(0.004, 1 - q * q)), w === 1 ? R.water : c, 3, (q, f) => (abs((f * 3 + 9) % 1) < 0.12 ? metal[2] : q < 0.1 ? shine(w, k) : 0));
      return light(p, w === 1 ? 3 : w, cx, cy, z + r * 1.1, v);
    case "spire":
      p.turn(cx, cy, z, z + 34, (q) => (q < 0.3 ? r * 0.6 * (1 - q * 2.6) + 1 : 1.6 * (1 - q) + 0.4), w === 1 && k.age < 5 ? R.tile : c, 3, (q) => (k.age === 5 && abs(q - 0.3) < 0.05 ? MINT : 0));
      if (w === 2) crystal(p, cx, cy, z + 28, 12, 3, GEMS[v % GEMS.length]);
      else p.dot(cx, cy, z + 35, w === 1 ? FIRE[0] : shine(w, k));
      return;
    case "mast":
      if (w === 1) return mast(p, round(cx), round(cy), z, 24), mast(p, round(x0 + 5), round(cy), z, 12);
      p.post(round(cx), round(cy), z, z + 20, metal, 2);
      return light(p, w, cx, cy, z + 20, v);
    case "sign":
      if (w === 1) return board(p, x0 + 2, x1 - 2, y1 - 3, z + 3, z + 14, v), mast(p, round(cx), round(y0 + 6), z, 16);
      for (const x of [x0 + 3, x1 - 4]) p.post(x, y1 - 4, z, z + 14, metal, 2);
      p.cloth(round(y1 - 3), round(x0 + 2), round(x1 - 2), z + 4, z + 14, (u, q) => (q === 0 || q === 9 ? metal[2] : (u >> 1) % 3 && q > 2 && q < 7 && hash(u >> 1, q >> 1, v) > 0.3 ? WHITE : c[2]));
      return light(p, w, cx, y1 - 3, z + 15, v);
    case "pad":
      p.box(round(cx - r * 0.4), y0 + 3, z, round(cx + r * 0.5), round(y0 + r * 0.7), z + 7, R.stone, 3);
      return w === 1 ? helipad(p, cx, cy + 3, z) : p.turn(cx, cy + 3, z, z + 3, () => r * 0.8, c, 2.4, (q, f) => (q < 0.7 && floor((f + 1) * 6) % 2 ? shine(w, k) : 0));
    case "sun":
      return w === 1 ? solar(p, x0 + 3, x1 - 3, y0 + 3, y1 - 3, z) : orb(p, cx, cy, z, r * 0.6, hv.GILT, 2.8);
    case "hoop":
      // A ring that stands upright and glows.
      p.post(round(cx), round(cy), z, z + 6, metal, 2);
      for (let g = 0; g < PI * 2; g += 0.02) for (const e of [0, 1, 2]) p.dot(cx + cos(g) * (r * 0.8 + e), cy, z + 6 + r * 0.8 + sin(g) * (r * 0.8 + e), e === 1 ? shine(w, k) : metal[2] ?? metal[1]);
      return orb(p, cx, cy, z + 5 + r * 0.8 - 3, 3, [c[2], c[3] ?? c[2], WHITE], 2);
    case "garden":
      return green(p, w, x0 + 2, y0 + 2, x1 - 2, y1 - 2, z, v);
    default:
      p.box(round(cx - r * 0.5), y0 + 4, z, round(cx + r * 0.4), round(y0 + r), z + 6, R.stone, 2);
      p.box(round(x1 - 10), round(y1 - 9), z, round(x1 - 4), round(y1 - 4), z + 4, R.plaster, 2);
  }
}
const GILT_: Ramp = hv.GILT;

const giant = (id: Giant) => (p: Pen, w: World, k: Tower, v: number, W: number, D: number, z: number) => GIANTS[id](p, w, k.floors, v, W, D, z);
const PLANS: Record<Plan, (p: Pen, w: World, k: Tower, v: number, W: number, D: number, z: number) => void> = {
  slab(p, w, k, v, W, D, z) {
    let q = mass(p, w, k, 4, 4, W - 4, D - 7, z, 1 + +(k.floors > 14), v, true);
    const [a, b, c, e] = [8, 7, W - 8, D - 13];
    q = mass(p, w, k, a, b, c, e, q, k.floors, v);
    crown(p, w, k, a, b, c, e, q, v);
  },
  steps(p, w, k, v, W, D, z) {
    let [q, i] = [mass(p, w, k, 4, 4, W - 4, D - 7, z, 2, v, true), 0];
    let left = k.floors;
    const each = [0.42, 0.28, 0.18, 0.12];
    for (const part of each) {
      const n = max(1, round(k.floors * part));
      const o = 6 + i * min(W, D) * 0.075;
      if (left <= 0 || min(W, D) - 2 * o < 14) break;
      q = mass(p, w, k, o, o - 1, W - o, D - o - 4, q, n, v);
      left -= n;
      i++;
    }
    const o = 6 + (i - 1) * min(W, D) * 0.075;
    crown(p, w, k, o, o - 1, W - o, D - o - 4, q, v);
  },
  round(p, w, k, v, W, D, z) {
    const r = min(W, D) / 2 - 5;
    const [cx, cy] = [W / 2, D / 2 - 1];
    p.turn(cx, cy, z, z + 5, () => r + 3, w === 2 ? R.stone : R.plaster, 2.6, (q, f) => (abs(f + 0.1) < 0.14 ? R.bark[1] : q > 0.8 ? R.stone[2] : 0));
    const q = shaft(p, w, k, cx, cy, r - 1, z + 5, k.floors, v);
    if (k.age === 1) p.turn(cx, cy, q - 11, q - 9, () => r + 2, w === 1 ? R.wood : hue(w, v), 2.6);
    crown(p, w, k, cx - r + 2, cy - r + 2, cx + r - 2, cy + r - 2, q + 1, v);
  },
  twin(p, w, k, v, W, D, z) {
    const foot = mass(p, w, k, 4, 4, W - 4, D - 6, z, 1, v, true);
    const m = W / 2;
    const [n, hi] = [k.floors, foot + round(k.floors * 0.6) * F];
    const a = mass(p, w, k, 6, 7, m - 6, D - 11, foot, n, v);
    crown(p, w, k, 6, 7, m - 6, D - 11, a, v);
    // A bridge high above the street.
    p.box(round(m - 6), round(D / 2 - 7), hi, round(m + 6), round(D / 2 + 3), hi + 8, w === 1 ? R.stone : hue(w, v), 2, (f, u, q) => (f !== "top" && q > hi + 2 && q < hi + 6 ? (u % 4 ? PAPER_LIT[1] : 0) : 0));
    const b = mass(p, w, k, m + 6, 7, W - 6, D - 11, foot, n - (v % 2 ? 0 : 2), v + (w === 1 ? 1 : 0));
    crown(p, w, k, m + 6, 7, W - 6, D - 11, b, v);
  },
  trio(p, w, k, v, W, D, z) {
    const foot = mass(p, w, k, 4, 4, W - 4, D - 6, z, 1, v, true);
    const [a, b] = [W * 0.44, D * 0.5];
    const one = (x: number, y: number, n: number, s: number) => crown(p, w, k, x, y, x + a - 6, y + b - 6, mass(p, w, k, x, y, x + a - 6, y + b - 6, foot, n, v + s), v + s);
    one(8, 6, k.floors, 0);
    one(W - a - 2, 8, round(k.floors * 0.74), w === 1 ? 1 : 0);
    green(p, w, W - a, D - 24, W - 8, D - 9, foot, v);
    one(8, D - b - 1, round(k.floors * 0.5), w === 1 ? 2 : 0);
  },
  twist(p, w, k, v, W, D, z) {
    let q = mass(p, w, k, 4, 4, W - 4, D - 6, z, 1, v, true);
    const r = min(W, D) * 0.27;
    const turns = floor(k.floors / 2);
    let at = [0, 0];
    for (let i = 0; i < turns; i++) {
      const g = (i / 9) * PI * 2 + v;
      at = [W / 2 + cos(g) * 5, D / 2 - 1 + sin(g) * 5];
      const s = r * (1 - (i / turns) * 0.22);
      q = mass(p, w, k, at[0] - s, at[1] - s, at[0] + s, at[1] + s, q, 2, v);
      p.box(round(at[0] - s - 1), round(at[1] - s - 1), q, round(at[0] + s + 1), round(at[1] + s + 1), q + 2, w === 1 ? R.plaster : hue(w, v), 3, (f) => (f !== "top" && w === 1 ? MINT : 0));
      q += 1;
    }
    crown(p, w, k, at[0] - r * 0.7, at[1] - r * 0.7, at[0] + r * 0.7, at[1] + r * 0.7, q + 1, v);
  },
  pyramid(p, w, k, v, W, D, z) {
    const n = 9;
    let q = z;
    for (let i = 0; i < n; i++) {
      const o = 4 + (i * (min(W, D) / 2 - 11)) / (n - 1);
      q = mass(p, w, k, o, o, W - o, D - o - 1, q, max(1, round(k.floors / n)), v, i === 0);
      if (i < n - 1 && i % 2 === v % 2) for (const x of [W * 0.3, W * 0.6]) if (x > o + 6 && x < W - o - 6) plant(p, w === 1 ? 1 : w, x, D - o - 3, v + i, q, 0);
    }
    const o = min(W, D) / 2 - 8;
    crown(p, w, k, o, o, W - o, D - o, q, v);
  },
  arch(p, w, k, v, W, D, z) {
    const leg = W * 0.26;
    const n = round(k.floors * 0.72);
    mass(p, w, k, 4, 6, leg, D - 8, z, n, v, true);
    for (const x of [W * 0.42, W * 0.58]) plant(p, w, x, D * 0.6, v, z, 0);
    mass(p, w, k, W - leg, 6, W - 4, D - 8, z, n, v, true);
    const q = mass(p, w, k, 4, 6, W - 4, D - 8, z + n * F + 2, k.floors - n, v);
    p.box(3, 5, z + n * F + 1, W - 3, D - 7, z + n * F + 3, w === 1 ? R.plaster : hue(w, v), 3, (f) => (f !== "top" ? shine(w, k) : 0));
    crown(p, w, k, 5, 7, W - 5, D - 9, q, v);
  },
  needle(p, w, k, v, W, D, z) {
    const [cx, cy, h] = [W / 2, D / 2, k.floors * F];
    const c: Ramp = w === 1 ? R.plaster : w === 2 ? R.stone : w === 3 ? R.plaster : dp.STEEL;
    p.turn(cx, cy, z, z + 12, () => min(W, D) / 2 - 6, c, 2.4, (q, f) => (q > 0.25 && q < 0.7 && floor((f + 1) * 9) % 3 ? PAPER_LIT[1] : 0));
    p.turn(cx, cy, z + 12, z + h, (q) => 3 + 7 * (1 - q) ** 2.4, c, 2.8, (q, f) => (abs(f) < 0.14 ? (k.age === 3 && floor(q * 14) % 2 ? R.lacquer[2] : shine(w, k)) : 0));
    // Rooms with a view, in two dishes.
    for (const [at, r] of [[0.62, 12], [0.86, 17]]) {
      const y = z + h * at;
      p.turn(cx, cy, y, y + 6, (q) => 4 + (r - 4) * sqrt(q), hue(w, v), 2.6);
      p.turn(cx, cy, y + 6, y + 13, () => r, R.water, 3, (_q, f) => (floor((f + 1) * r * 0.6) % 3 ? PAPER_LIT[1] : c[2]));
      p.turn(cx, cy, y + 13, y + 18, (q) => r * (1 - q * q * 0.75), c, 3.2);
    }
    crown(p, w, k, cx - 9, cy - 9, cx + 9, cy + 9, z + h, v);
  },
  ring(p, w, k, v, W, D, z) {
    const [cx, cy, h] = [W / 2, D / 2, k.floors * F];
    const r = min(W, D) / 2 - 3;
    p.turn(cx, cy, z, z + 9, () => r - 3, w === 1 ? R.plaster : hue(w, v), 2.6, (q, f) => (q > 0.3 && q < 0.8 && floor((f + 1) * 10) % 3 ? PAPER_LIT[1] : 0));
    const n = 4;
    let q = z + 9;
    for (let i = 0; i < n; i++) {
      q = shaft(p, w, k, cx, cy, 11 - i, q, floor(k.floors / n), v);
      if (i === n - 1) break;
      const s = r - i * 4;
      p.turn(cx, cy, q, q + 9, (e) => s - 3 * abs(e - 0.5) * 2, w === 1 ? R.plaster : hue(w, v), 3, (e, f) => (abs(e - 0.5) < 0.22 ? (floor((f + 1) * s * 0.5) % 4 ? R.water[4] : PAPER_LIT[2]) : e > 0.93 ? shine(w, k) : 0));
      q += 9;
    }
    crown(p, w, k, cx - 9, cy - 9, cx + 9, cy + 9, max(q, z + h * 0.9), v);
  },
  terrace(p, w, k, v, W, D, z) {
    // Steps of gardens towards the front, and a tall back.
    const n = 4;
    const deep = (D - 10) / n;
    let last = 0;
    for (let i = 0; i < n; i++) {
      const y = 4 + i * deep;
      const fl = max(1, round(k.floors * (1 - i * 0.24)));
      last = mass(p, w, k, 5, y, W - 5, y + deep, z, fl, v, i === n - 1);
      if (i) green(p, w, 7, y + 1, W - 7, y + deep - 1, last, v + i);
      else crown(p, w, k, 6, y, W - 6, y + deep, last, v);
    }
  },
  stack(p, w, k, v, W, D, z) {
    // Beds of green, one above the other, around a slim house.
    const n = max(3, round(k.floors / 2.6));
    const crops: Ramp[] = [R.foliage, R.crop, R.lacquer, R.lamp, R.sakura];
    let q = z;
    for (let i = 0; i < n; i++) {
      const o = 4 + (i % 2) * 3;
      q = mass(p, w, k.skin === "green" ? { ...k, skin: "shell" } : k, 9, 9, W - 9, D - 11, q, 1, v, i === 0);
      p.box(o, o, q, W - o, D - o - 2, q + 3, w === 1 ? R.plaster : hue(w, v), w === 1 ? 3 : 2, (f, _a, b) => (f !== "top" && b === q + 1 ? shine(w, k) : 0));
      p.box(o + 2, o + 2, q + 3, W - o - 2, D - o - 4, q + 7, R.foliage, 3, (f, a, b) => (hash(a >> 1, b >> 1, i + v) > 0.72 ? crops[(i + v) % 5][2] : hash(a, b, i) > 0.6 ? R.foliage[f === "top" ? 4 : 2] : 0));
      q += 6;
      for (const [x, y] of [[o + 3, D - o - 5], [W - o - 4, D - o - 5], [W - o - 4, o + 4]]) if (i < n - 1) p.post(x, y, q, q + 9, w === 1 ? R.plaster : R.bark, 2);
    }
    crown(p, w, k, 9, 9, W - 9, D - 11, q, v);
  },
  sail: giant("sail"), helix: giant("helix"), eye: giant("eye"), grove: giant("grove"), orbit: giant("orbit"), lift: giant("lift"), isle: giant("isle"), neon: giant("neon"), wave: giant("wave"), pods: giant("pods"), mono: giant("mono"), tubes: giant("tubes"), cubes: giant("cubes"), bridge: giant("bridge"), blade: giant("blade"),
};

export const PEAKS = [1, 0.7, 1.3, 0.85, 1.12, 1.4, 0.75, 1.05, 1.2, 0.62];
/** What grows on the plots of a town in the future: every design another skyscraper, as tall as the building asks for. */
export function future(p: Pen, W: number, D: number, floors: number, v: number, shelf: Shelf): void {
  const wide = W >= 64 && D >= 56;
  const plans: Giant[] = shelf === "Shops" ? ["neon", "cubes", "mono", "bridge", "sail", "blade", "wave", "tubes", "eye", "orbit"] : ["mono", "wave", "blade", "tubes", "helix", "mono", "cubes", "sail", "bridge", "grove"];
  const plan = plans[v % plans.length];
  // A skyline needs peaks and valleys.
  floors = Math.round(floors * PEAKS[v % PEAKS.length]);
  GIANTS[(plan === "eye" || plan === "bridge" || plan === "grove" || plan === "tubes") && !wide ? "mono" : plan](p, 1, floors, v, W, D, 2);
}

export const skylineOf = (w: World): Family =>
  Object.fromEntries(Object.entries(towersIn(w)).map(([id, k]): [string, Kind] => [id, {
    name: k.name, size: k.size, high: k.floors * F + (k.plan === "neon" ? 190 : 130), still: true,
    draw: (p, _w, v, _f, W, D, z) => PLANS[k.plan](p, w, k, v, W, D, z),
  }]));
