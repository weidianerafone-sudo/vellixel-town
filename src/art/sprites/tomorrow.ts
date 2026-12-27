import { hash } from "../noise";
import { FIRE, MARK, PAPER_LIT, R } from "../palette";
import type { Pen } from "../piece";
import * as dp from "./depths";
import type { Ramp } from "./homes";
import { GLOW, GOLD, hue, plant, WHITE, type World } from "./worlds";

/**
 * Giants of the future: square skyscrapers of glass, each with its own façade, its own way to stack and its own roof.
 * Only what floats or grows is round. `grow` draws that from discs, `wall` draws everything with corners.
 */

const { sin, cos, PI, floor, round, max, min, abs, sqrt, hypot, ceil } = Math;
const [PINK, , , MINT] = MARK;
const pick = (ramp: Ramp, i: number) => ramp[max(0, min(ramp.length - 1, round(i)))];
/** Height of a floor. */
const F = 9;

type Dress = "glass" | "shell" | "leaf" | "light" | "rock" | "strut";
interface Disc { x: number; y: number; r: number; as: Dress; hole?: number }
interface Paint { shell: Ramp; glass: Ramp; light: number; second: number; v: number }

/** Panes that are nearly black, and panes that hold a sunset. */
const NIGHT: Ramp = [R.tile[0], R.tile[0], R.tile[1], R.tile[2], R.tile[3], R.water[4]];
const DUSK: Ramp = [R.tile[0], R.tile[1], R.sakura[1], R.sakura[2], R.sakura[3], R.lamp[2]];
const BRONZE: Ramp = [R.bark[0], R.bark[1], R.wood[1], R.wood[2], R.lamp[1], R.lamp[2]];
const paintOf = (w: World, v: number): Paint =>
  w === 1 ? { shell: v % 6 === 3 ? R.stone : R.plaster, glass: [R.water, R.tile, R.water, NIGHT, DUSK, BRONZE][v % 6], light: v % 4 === 2 ? PINK : MINT, second: v % 4 === 2 ? MINT : PINK, v }
  : w === 2 ? { shell: R.stone, glass: R.sakura, light: GLOW[2], second: GOLD, v }
  : w === 3 ? { shell: R.plaster, glass: hue(3, v), light: GOLD, second: GLOW[3], v }
  : { shell: dp.STEEL, glass: R.water, light: GLOW[4], second: hue(4, v)[2], v };

function grow(p: Pen, z0: number, z1: number, k: Paint, at: (q: number, z: number) => Disc[]): void {
  const n = round(z1 - z0);
  z0 = round(z0);
  let now = at(0, 0);
  for (let i = 0; i < n; i++) {
    const next = i < n - 1 ? at((i + 1) / max(1, n - 1), i + 1) : [];
    // The nearer disc hides the farther one.
    const order = now.map((_, j) => j).sort((a, b) => now[a].x + now[a].y - now[b].x - now[b].y);
    for (const j of order) {
      const d = now[j];
      const up = next[j];
      const q = d.r * Math.SQRT2;
      const above = up ? up.r * Math.SQRT2 : -1;
      const inner = (d.hole ?? 0) * Math.SQRT2;
      const [cx, cy] = p.at(d.x, d.y, z0 + i + 1);
      const row = i % F;
      const story = floor(i / F);
      for (let dy = -ceil(q / 2); dy <= q / 2; dy++)
        for (let dx = -ceil(q); dx <= q; dx++) {
          const e = hypot(dx, dy * 2);
          if (e > q || e < inner) continue;
          const f = q < 1 ? 0 : dx / q;
          const top = e > above + 0.8;
          p.c.set(cx + dx, cy + dy, dress(d, f, dx, dy, row, story, i, top, k, q));
        }
    }
    if (i % 26 === 0) for (const d of now) if (!d.hole) p.cast(d.x - d.r * 0.8, d.y - d.r * 0.8, z0 + i, d.x + d.r * 0.8, d.y + d.r * 0.8, z0 + min(n, i + 27));
    now = next;
  }
}

function dress(d: Disc, f: number, dx: number, dy: number, row: number, story: number, z: number, top: boolean, k: Paint, q: number): number {
  const dark = f > 0.35 ? 1 : 0;
  switch (d.as) {
    case "light":
      return top ? WHITE : abs(f) > 0.8 ? k.second : k.light;
    case "leaf": {
      const g = hash((dx + z) >> 1, (dy * 2 + z) >> 1, k.v + 3);
      return g > 0.93 ? [R.sakura[3], R.lamp[1], R.lacquer[2]][floor(hash(dx >> 2, z >> 2, k.v) * 3)] : R.foliage[max(0, (top ? 4 : 3) - dark - (g < 0.35 ? 1 : 0))];
    }
    case "rock":
      return R.stone[max(0, (hash((dx + 40) >> 2, z >> 1, k.v) > 0.6 ? 2 : 1) + (f < -0.3 ? 1 : 0) - dark)];
    case "strut":
      return pick(k.shell, top ? 4 : 3 - dark);
    case "shell":
      if (abs(f + 0.08) < 0.07) return k.light;
      return pick(k.shell, top ? 4 : (f < -0.5 ? 3 : 2.9) - dark);
    default: {
      if (top || row < 2) return top || row ? pick(k.shell, top ? 4 : 3 - dark) : row === 0 && f > -0.2 ? k.light : pick(k.shell, 3);
      // Bays grow narrower towards the edge, as they do on anything round.
      const lane = ((Math.asin(max(-1, min(1, f))) / PI + 0.5) * q * PI) / 7;
      if (lane % 1 < 0.13) return pick(k.shell, 2 - dark);
      if (hash(floor(lane), story, k.v) > 0.86) return PAPER_LIT[f > 0.3 ? 1 : 2];
      // A band of sky runs down the lit side.
      if (f > -0.62 && f < -0.46) return pick(k.glass, 5);
      return pick(k.glass, f < -0.2 ? 3 : f < 0.4 ? 2 : 1);
    }
  }
}

/** A ring of light that hovers without touching anything. */
const halo = (p: Pen, x: number, y: number, z: number, r: number, k: Paint, thick = 4) =>
  grow(p, z, z + thick, k, (_q, i) => [{ x, y, r: r - (i === 0 ? 1 : 0), hole: r - 4, as: i === floor(thick / 2) ? "light" : "strut" }]);

/** Shuttles and little lights around a giant. */
function shuttle(p: Pen, x: number, y: number, z: number, k: Paint, flip = 1): void {
  const [sx, sy] = p.at(x, y, z);
  const art = ["  wwww   ", " wccwwww ", "wccwwwwwl", " sssssss ", "  l   l  "];
  const ink: Record<string, number> = { w: k.shell[3] ?? WHITE, c: R.water[4], s: k.shell[1], l: k.light };
  art.forEach((l, j) => [...l].forEach((c, i) => ink[c] && p.c.set(sx + flip * (i - 4), sy + j, ink[c])));
}

/** A picture of light over a roof: a carp, the sign of luck, or a fox. */
const KOI = ["      ll        ", "    llllll   l  ", "  lllwlllll ll  ", " lwllllllllll   ", " lllllwlllllll  ", "  lllllllll  ll ", "    llll      l ", "      ll        "];
const FOX = [" l       l ", " ll     ll ", " lll   lll ", " lllllllll ", " lwwlllwwl ", " lllllllll ", "  lllwlll  ", "   lllll   "];
function hologram(p: Pen, x: number, y: number, z: number, k: Paint, scale = 2): void {
  const art = k.v % 2 ? FOX : KOI;
  const [sx, sy] = p.at(x, y, z + 6);
  const wide = art[0].length * scale;
  // The beam that carries it.
  for (let j = 0; j < 8; j++) for (let i = -j * 2; i <= j * 2; i++) if ((i + j) % 3 === 0) p.c.set(sx + i, sy + 5 - j, k.light);
  art.forEach((l, j) => [...l].forEach((c, i) => {
    if (c === " ") return;
    for (let b = 0; b < scale; b++) for (let a = 0; a < scale; a++) {
      // Every third line stays empty, as a projection has it.
      const row = j * scale + b;
      if (row % 4 === 3) continue;
      p.c.set(sx - (wide >> 1) + i * scale + a, sy - art.length * scale - 4 + row, c === "w" ? WHITE : row % 4 === 1 ? k.second : k.light);
    }
  }));
}

/** Leaves, flowers and a lawn on a round terrace. */
const lawn = (p: Pen, x: number, y: number, r: number, z: number, k: Paint) => grow(p, z, z + 5, k, (q) => [{ x, y, r: r * (1 - q * 0.12), as: "leaf" }]);

type Style = "curtain" | "ribs" | "bands" | "grid" | "edge" | "lattice" | "panels";
const STYLES: Style[] = ["curtain", "ribs", "edge", "grid", "bands", "lattice", "panels"];
type Top = "pad" | "garden" | "frame" | "cap" | "sign" | "mast" | "none";

/** One pixel of a façade: `c` runs along the wall of length `n`, `up` from its foot. */
function pane(k: Paint, as: Style, s: 0 | 1, c: number, n: number, up: number, tall: number): number {
  const [row, story] = [up % F, floor(up / F)];
  const shell = (i: number) => pick(k.shell, i - s);
  // Clouds and neighbours lie on the glass as wide slanted bands.
  const sheen = (c * 1.5 + up + s * 40) % 118;
  const glass = (i: number) => pick(k.glass, i - s * 1.2 + (sheen < 20 || (sheen > 26 && sheen < 31) ? 1 : 0) + (up > tall * 0.72 ? 0.5 : 0));
  const lit = (lane: number) => { const g = hash(lane + s * 50, story, k.v + 7); return g > 0.9 ? PAPER_LIT[g > 0.96 ? 2 : 1] : 0; };
  if (c === 0 || c === n - 1) return as === "edge" ? k.light : shell(4);
  // Every sixteen floors the machines have a floor for themselves.
  if (story % 16 === 15 && as !== "edge") return row === 4 ? k.light : row % 2 ? shell(1) : shell(2);
  switch (as) {
    case "ribs":
      if (c % 4 === 1) return shell(4);
      if (c % 4 === 2) return shell(1);
      return row === 0 ? shell(1) : lit(c >> 2) || glass(2);
    case "bands":
      if (row < 3) return row === 2 ? shell(4) : shell(3);
      return c % 12 === 0 ? glass(1) : lit(floor(c / 6)) || glass(row === 3 ? 1 : 2.6);
    case "grid":
      if (c % 7 < 2 || row < 2) return c % 7 === 1 && row > 1 ? shell(2) : shell(3.6);
      return row === 8 ? glass(1) : lit(floor(c / 7)) || glass(2.4);
    case "edge":
      // Black glass, and light that runs down its seams.
      if (c === 1 || c === n - 2) return k.light;
      if (story % 12 === 11 && row === 0) return k.second;
      if (row === 0 || c % 10 === 0) return R.tile[0];
      return lit(floor(c / 5)) || pick(NIGHT, (sheen < 24 ? 3 : 2) - s);
    case "lattice": {
      const [a, b] = [(c + up) % 26, (c - up + 2600) % 26];
      if (a < 2 || b < 2) return shell(4);
      if (a === 2 || b === 2) return glass(1);
      return row === 0 ? glass(1) : lit(floor(c / 5)) || glass(2.6);
    }
    case "panels": {
      // Balconies stand in and out from floor to floor.
      const lane = floor(c / 9);
      const open = (lane + story) % 3 === 0;
      if (row < 2) return shell(4);
      if (open) return row < 5 ? (hash(c >> 1, story, k.v) > 0.45 ? R.foliage[3 - s] : R.foliage[2 - s]) : glass(1);
      return c % 9 === 0 ? shell(2) : lit(lane) || glass(2.4);
    }
    default:
      if (row === 0) return glass(1);
      if (c % 6 === 0) return shell(2.6);
      return lit(floor(c / 6)) || glass(2.6);
  }
}

/** A straight piece of tower. Returns the height of its roof. */
function wall(p: Pen, k: Paint, as: Style, x0: number, y0: number, x1: number, y1: number, z: number, tall: number): number {
  [x0, y0, x1, y1, z, tall] = [x0, y0, x1, y1, z, tall].map(round);
  if (x1 - x0 < 3 || y1 - y0 < 3 || tall < 1) return z;
  const front = p.mirror ? "right" : "left";
  p.box(x0, y0, z, x1, y1, z + tall, k.shell, 3, (f, a, q) => {
    if (f === "top") return a === x0 || a === x1 - 1 || q === y0 || q === y1 - 1 ? pick(k.shell, 4) : (a + q) % 8 === 0 ? R.stone[2] : R.stone[3];
    const near = f === front;
    return pane(k, as, f === "left" ? 0 : 1, a - (near ? x0 : y0), near ? x1 - x0 : y1 - y0, q - z, tall);
  });
  // The parapet.
  p.box(x0, y0, z + tall, x1, y0 + 1, z + tall + 3, k.shell, 3);
  p.box(x0, y0, z + tall, x0 + 1, y1, z + tall + 3, k.shell, 3);
  return z + tall;
}
/** A foot as wide as the plot, with shop windows, a canopy of light and trees in front. */
function podium(p: Pen, w: World, k: Paint, W: number, D: number, z: number, floors = 2): number {
  const q = wall(p, k, "curtain", 4, 4, W - 4, D - 6, z, floors * F + 3);
  p.box(3, 3, q - 2, W - 3, D - 5, q, k.shell, 3, (f, _a, e) => (f !== "top" && e === q - 2 ? k.light : 0));
  green(p, w, 6, 6, W - 6, D - 8, q, k.v);
  return q;
}
/** A roof garden behind a low wall. */
function green(p: Pen, w: World, x0: number, y0: number, x1: number, y1: number, z: number, v: number): void {
  [x0, y0, x1, y1] = [x0, y0, x1, y1].map(round);
  if (x1 - x0 < 4 || y1 - y0 < 4) return;
  p.box(x0, y0, z, x1, y1, z + 2, R.foliage, 3, (f, a, b) => (f === "top" ? (hash(a >> 1, b >> 1, v) > 0.86 ? [R.sakura[3], R.lamp[2], R.plaster[4]][(a + b) % 3] : hash(a, b, v) > 0.6 ? R.foliage[4] : R.foliage[3]) : 0));
  if (x1 - x0 > 16 && y1 - y0 > 10) for (const [a, b] of [[x0 + 5, y1 - 4], [x1 - 6, y0 + 5]]) plant(p, w, a, b, v + a, z + 1, 0);
}
function roof(p: Pen, w: World, k: Paint, as: Top, x0: number, y0: number, x1: number, y1: number, z: number): void {
  [x0, y0, x1, y1, z] = [x0, y0, x1, y1, z].map(round);
  const [cx, cy, a, b] = [round((x0 + x1) / 2), round((y0 + y1) / 2), x1 - x0, y1 - y0];
  const aerial = (x: number, y: number, q: number, tall: number) => {
    p.post(x, y, q, q + tall, k.shell, 3);
    p.box(x, y, q + tall, x + 1, y + 1, q + tall + 9, k.shell, 4);
    p.dot(x, y, q + tall + 10, FIRE[0]);
  };
  switch (as) {
    case "pad":
      p.box(x0 + 2, y0 + 2, z, x0 + round(a * 0.4), y0 + round(b * 0.4), z + 8, k.shell, 3, (f, _a, e) => (f !== "top" && e === z + 5 ? k.light : 0));
      p.box(cx - 8, cy - 6, z, cx + 9, cy + 10, z + 3, R.tile, 2, (f, u, e) => (f !== "top" ? k.light : u === cx - 8 || u === cx + 8 || e === cy - 6 || e === cy + 9 ? WHITE : (abs(u - cx) === 3 && abs(e - cy - 2) < 4) || (e === cy + 2 && abs(u - cx) < 3) ? WHITE : 0));
      return;
    case "garden":
      p.box(x0 + 3, y0 + 3, z, x0 + round(a * 0.5), y0 + round(b * 0.5), z + 9, k.shell, 3, (f, u) => (f !== "top" && u % 4 ? R.water[4] : 0));
      green(p, w, x0 + 2, y0 + round(b * 0.5), x1 - 2, y1 - 2, z, k.v);
      return;
    case "frame": {
      // Corner posts carry a square of light over the roof.
      p.box(x0 + round(a * 0.25), y0 + round(b * 0.25), z, x1 - round(a * 0.25), y1 - round(b * 0.25), z + 10, k.shell, 2);
      const h = 20;
      p.box(x0, y0, z, x0 + 2, y0 + 2, z + h, k.shell, 3);
      p.box(x0, y0, z + h, x1, y0 + 2, z + h + 3, k.shell, 3, (f, _a, e) => (f !== "top" && e === z + h ? k.light : 0));
      p.box(x0, y0, z + h, x0 + 2, y1, z + h + 3, k.shell, 3, (f, _a, e) => (f !== "top" && e === z + h ? k.light : 0));
      for (const [x, y] of [[x1 - 2, y0], [x0, y1 - 2], [x1 - 2, y1 - 2]]) p.box(x, y, z, x + 2, y + 2, z + h, k.shell, 3);
      p.box(x1 - 2, y0, z + h, x1, y1, z + h + 3, k.shell, 3, (f, _a, e) => (f !== "top" && e === z + h ? k.light : 0));
      p.box(x0, y1 - 2, z + h, x1, y1, z + h + 3, k.shell, 3, (f, _a, e) => (f !== "top" && e === z + h ? k.light : 0));
      return;
    }
    case "cap": {
      let q = z;
      for (const o of [0.16, 0.3]) {
        const [i, j] = [round(a * o), round(b * o)];
        q = wall(p, k, "curtain", x0 + i, y0 + j, x1 - i, y1 - j, q, F + 3);
      }
      return aerial(cx, cy, q, 24);
    }
    case "sign":
      p.box(x0 + 3, y0 + 3, z, x1 - 3, y1 - 3, z + 18, R.tile, 1, (f, u, e) => {
        if (f === "top") return 0;
        const r = e - z;
        if (r < 2 || r > 15) return k.light;
        return hash(u >> 1, r >> 2, k.v) > 0.45 && r % 4 > 1 ? (hash(u >> 2, 3, k.v) > 0.5 ? k.second : WHITE) : 0;
      });
      return aerial(cx, cy, z + 18, 14);
    case "mast":
      p.box(x0 + round(a * 0.3), y0 + round(b * 0.3), z, x1 - round(a * 0.3), y1 - round(b * 0.3), z + 7, k.shell, 3);
      aerial(cx - 3, cy, z + 7, 30);
      return aerial(cx + 4, cy, z + 7, 18);
    default:
  }
}
const TOPS: Top[] = ["frame", "pad", "cap", "garden", "mast", "sign"];
/** A body whose roof falls towards the front, like a blade. */
function wedge(p: Pen, k: Paint, as: Style, x0: number, y0: number, x1: number, y1: number, z: number, rise: number, back = false): void {
  [x0, y0, x1, y1, z, rise] = [x0, y0, x1, y1, z, rise].map(round);
  const deep = y1 - y0;
  const at = (y: number) => z + rise * (back ? (y - y0 + 1) / deep : 1 - (y - y0) / deep);
  p.field(x0, x1, y0, y1, (_x, y) => at(y), rise + 2, (x, y, d) => {
    const up = floor(at(y)) - d - z;
    if (up < 0) return 0;
    const [near, side] = [y === y1 - 1, x === x1 - 1];
    if (d < 2) return near || side || x === x0 || y === y0 ? k.light : (x - x0) % 6 === 0 || (y - y0) % 5 === 0 ? pick(k.shell, 3) : pick(k.glass, 4);
    if (near) return pane(k, as, p.mirror ? 1 : 0, x - x0, x1 - x0, up, rise);
    if (side) return pane(k, as, p.mirror ? 0 : 1, y - y0, deep, up, rise);
    return pick(k.glass, 1);
  });
  for (let i = 0; i < 4; i++) p.cast(x0, back ? y0 + (deep * i) / 4 : y0, z, x1, back ? y1 : y1 - (deep * i) / 4, z + (rise * (i + 1)) / 4);
}

export type Giant = "sail" | "helix" | "eye" | "grove" | "orbit" | "lift" | "isle" | "neon" | "wave" | "pods" | "mono" | "tubes" | "cubes" | "bridge" | "blade";

export const GIANTS: Record<Giant, (p: Pen, w: World, floors: number, v: number, W: number, D: number, z: number) => void> = {
  /** One tall body and nothing else. */
  mono(p, w, floors, v, W, D, z) {
    const k = paintOf(w, v);
    const h = floors * F;
    const q = podium(p, w, k, W, D, z);
    const [a, b] = [round(W * 0.17), round(D * 0.17)];
    const as = STYLES[v % STYLES.length];
    const m = wall(p, k, as, a, b - 1, W - a, D - b - 3, q, h * 0.78 - (q - z));
    p.box(a - 1, b - 2, m, W - a + 1, D - b - 2, m + 3, k.shell, 3, (f, _a, e) => (f !== "top" && e === m + 1 ? k.light : 0));
    const o = 3;
    const t = wall(p, k, as, a + o, b - 1 + o, W - a - o, D - b - 3 - o, m + 3, h * 0.22);
    roof(p, w, k, TOPS[(v >> 1) % TOPS.length], a + o, b - 1 + o, W - a - o, D - b - 3 - o, t);
  },
  /** A bundle of nine shafts that end one after the other. */
  tubes(p, w, floors, v, W, D, z) {
    const k = paintOf(w, v);
    const h = floors * F;
    const q = podium(p, w, k, W, D, z, 1);
    const [x, y, a, b] = [W * 0.14, D * 0.12, (W * 0.72) / 3, (D * 0.7) / 3];
    const part = [[0.72, 0.9, 0.6], [0.84, 1, 0.78], [0.5, 0.66, 0.34]];
    const as = STYLES[(v + 1) % 5];
    // From the back to the front.
    for (let s = 0; s < 5; s++)
      for (let j = 0; j < 3; j++) {
        const i = s - j;
        if (i < 0 || i > 2) continue;
        const [x0, y0] = [round(x + i * a), round(y + j * b)];
        const [x1, y1] = [round(x + (i + 1) * a), round(y + (j + 1) * b)];
        const t = wall(p, k, as, x0, y0, x1, y1, q, h * part[j][(i + (v % 2 ? 0 : 0)) % 3] - (q - z));
        if (part[j][i] === 1) roof(p, w, k, "mast", x0, y0, x1, y1, t);
        else if (part[j][i] < 0.7) green(p, w, x0 + 2, y0 + 2, x1 - 1, y1 - 1, t, v + i + j);
        else p.box(x0 + 3, y0 + 3, t, x1 - 3, y1 - 3, t + 5, k.shell, 2);
      }
  },
  /** Large cubes on top of each other, with light in the joints. */
  cubes(p, w, floors, v, W, D, z) {
    const k = paintOf(w, v);
    const h = floors * F;
    const n = max(3, round(floors / 9));
    const [cx, cy] = [W / 2, D / 2 - 1];
    const each = h / n;
    let q = z;
    for (let i = 0; i < n; i++) {
      const big = i % 2 ? 0.31 : 0.42;
      const [a, b] = [W * big * (1 - i * 0.012), (D - 4) * big * (1 - i * 0.012)];
      const s = STYLES[(v + (i % 2) * 3) % 5];
      const t = wall(p, k, s, cx - a, cy - b, cx + a, cy + b, q, each - 5);
      if (i % 2 === 0) green(p, w, cx - a + 2, cy - b + 2, cx + a - 2, cy + b - 2, t, v + i);
      if (i < n - 1) p.box(round(cx - W * 0.22), round(cy - D * 0.2), t, round(cx + W * 0.22), round(cy + D * 0.2), t + 5, R.tile, 2, (f) => (f !== "top" ? k.light : 0));
      q = t + 5;
      if (i === n - 1) roof(p, w, k, TOPS[v % TOPS.length], cx - a, cy - b, cx + a, cy + b, t);
    }
  },
  /** Two towers, bridges between them, and a park that lies across both roofs. */
  bridge(p, w, floors, v, W, D, z) {
    const k = paintOf(w, v);
    const h = floors * F;
    const q = podium(p, w, k, W, D, z);
    const [a, y0, y1] = [round(W * 0.3), round(D * 0.18), round(D * 0.76)];
    const as = STYLES[(v + 2) % STYLES.length];
    const tall = round(h * 0.93 - (q - z));
    wall(p, k, as, 7, y0, 7 + a, y1, q, tall);
    for (const m of [0.3, 0.55, 0.78]) {
      const t = q + round(tall * m);
      p.box(7 + a, round(D * 0.34), t, W - 7 - a, round(D * 0.6), t + 11, k.shell, 3, (f, u, e) => (f === "top" ? 0 : e - t < 2 ? k.light : e - t < 9 ? (u % 5 ? PAPER_LIT[1] : R.tile[1]) : 0));
    }
    wall(p, k, as, W - 7 - a, y0, W - 7, y1, q, tall);
    const t = q + tall;
    p.box(3, y0 - 4, t, W - 3, y1 + 4, t + 8, k.shell, 3, (f, u, e) => (f === "top" ? 0 : e - t < 2 ? k.light : e - t > 6 ? 0 : u % 5 ? R.water[4] : 0));
    green(p, w, 5, y0 - 2, W - 5, y1 + 2, t + 8, v);
    // A pool on the edge of the roof.
    p.box(round(W * 0.4), y1 - 5, t + 10, round(W * 0.76), y1 + 1, t + 11, R.water, 4, (f, x) => (f === "top" && x % 5 === 0 ? WHITE : 0));
  },
  /** Very thin and very tall, black with seams of light. */
  blade(p, w, floors, v, W, D, z) {
    const k = paintOf(w, v);
    const h = round(floors * F * 1.12);
    const q = podium(p, w, k, W, D, z);
    const [y0, y1, m] = [round(D * 0.24), round(D * 0.62), W / 2];
    const as: Style = v % 2 ? "edge" : "ribs";
    // Three slabs stand close together, the middle one is the highest.
    wall(p, k, as, 8, y0 - 3, m - 7, y1 - 5, q, h * 0.74);
    const t = wall(p, k, v % 2 ? "ribs" : "edge", m - 9, y0, m + 9, y1 + 2, q, h * 0.86 - (q - z));
    wedge(p, k, "edge", m - 9, y0, m + 9, y1 + 2, t, h * 0.14);
    const s = wall(p, k, as, m + 7, y0 + 4, W - 8, y1 + 6, q, h * 0.56);
    roof(p, w, k, "garden", m + 7, y0 + 4, W - 8, y1 + 6, s);
  },
  /** Two sails of glass: square below, cut off at a slant above. */
  sail(p, w, floors, v, W, D, z) {
    const k = paintOf(w, v);
    const h = floors * F;
    const q = podium(p, w, k, W, D, z, 1);
    const as: Style = STYLES[[0, 5, 1, 3][v % 4]];
    const m = round(W * 0.5);
    const t = wall(p, k, as, 7, 7, m, D - 11, q, h * 0.68 - (q - z));
    wedge(p, k, as, 7, 7, m, D - 11, t, h * 0.32);
    const s = wall(p, k, as, m + 2, 7, W - 7, D - 11, q, h * 0.46 - (q - z));
    wedge(p, k, as, m + 2, 7, W - 7, D - 11, s, h * 0.26);
  },
  /** Blocks climb around a square core like a staircase, and leave a garden behind on every turn. */
  helix(p, w, floors, v, W, D, z) {
    const k = paintOf(w, v);
    const h = floors * F;
    const q0 = podium(p, w, k, W, D, z, 1);
    const n = max(4, round(floors / 6));
    const each = (h - (q0 - z)) / n;
    const [cx, cy, a, b] = [W / 2, D / 2 - 1, W * 0.37, (D - 4) * 0.37];
    const around = [[0, 0], [1, 0], [1, 1], [0, 1]];
    const as: Style = STYLES[[0, 4, 3, 5][v % 4]];
    let q = q0;
    for (let i = 0; i < n; i++) {
      const gone = around[(i + v) % 4];
      const s = 1 - (i / n) * 0.22;
      for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
        const [x0, y0] = [cx + (x - 1) * a * s, cy + (y - 1) * b * s];
        if (x === gone[0] && y === gone[1]) {
          green(p, w, x0 + 1, y0 + 1, x0 + a * s - 1, y0 + b * s - 1, round(q), v + i);
          continue;
        }
        wall(p, k, as, x0, y0, x0 + a * s, y0 + b * s, q, each);
      }
      q += each;
      q = round(q);
    }
    roof(p, w, k, v % 2 ? "frame" : "cap", cx - a * 0.78, cy - b * 0.78, cx + a * 0.78, cy + b * 0.78, q);
  },
  /** A gate to the sky: a square frame with a cube of light that floats in its window. */
  eye(p, w, floors, v, W, D, z) {
    const k = paintOf(w, v);
    const h = floors * F;
    const q = podium(p, w, k, W, D, z);
    const [leg, y0, y1] = [round(W * 0.24), round(D * 0.18), round(D * 0.78)];
    const as = STYLES[(v + 3) % STYLES.length];
    const [low, high] = [round(h * 0.34 - (q - z)), round(h * 0.74 - (q - z))];
    wall(p, k, as, 7, y0, W - 7, y1, q, low);
    green(p, w, 7 + leg, y0 + 2, W - 7 - leg, y1 - 2, q + low, v);
    wall(p, k, as, 7, y0, 7 + leg, y1, q + low, high - low);
    const [cx, cy, m, r] = [round(W / 2), round((y0 + y1) / 2), q + round((low + high) / 2), round(min(W * 0.1, 8))];
    p.box(cx - r, cy - r, m - r, cx + r, cy + r, m + r, [k.second, k.light, k.light, WHITE], 2, (f, u, e) => (f !== "top" && (u + e) % 6 === 0 ? WHITE : 0));
    wall(p, k, as, W - 7 - leg, y0, W - 7, y1, q + low, high - low);
    p.box(7 + leg, y0, q + high - 2, W - 7 - leg, y1, q + high, k.shell, 3, () => k.light);
    const t = wall(p, k, as, 7, y0, W - 7, y1, q + high, h * 0.26);
    roof(p, w, k, v % 2 ? "pad" : "frame", 7, y0, W - 7, y1, t);
  },
  /** Terraces up to the clouds, and a forest on each of them. */
  grove(p, w, floors, v, W, D, z) {
    const k = paintOf(w, v);
    const h = floors * F;
    const as: Style = "panels";
    const [a, b] = [(W - 10) / 3, (D - 10) / 3];
    const part = [[1, 0.8, 0.52], [0.86, 0.62, 0.34], [0.58, 0.36, 0.14]];
    for (let s = 0; s < 5; s++)
      for (let j = 0; j < 3; j++) {
        const i = s - j;
        if (i < 0 || i > 2) continue;
        const [x0, y0, x1, y1] = [5 + i * a, 4 + j * b, 5 + (i + 1) * a, 4 + (j + 1) * b];
        const t = wall(p, k, as, x0, y0, x1, y1, z, h * part[j][i]);
        green(p, w, x0 + 1, y0 + 1, x1 - 1, y1 - 1, t, v + i * 3 + j);
        if (i + j > 0) {
          // Creepers hang over the edge.
          for (let q = 0; q < 26; q++) {
            const c = round(x0 + 2 + hash(q, i, v + j) * (x1 - x0 - 4));
            for (let e = 0; e < 5 + hash(q, j, 4) * 22; e++) if (hash(q, e, 5) > 0.25) p.dot(c, round(y1) - 1, t - e, R.foliage[hash(q, e, 6) > 0.6 ? 4 : 3]);
          }
        }
      }
  },
  /** Plates as wide as the plot stick out of a slim tower. */
  orbit(p, w, floors, v, W, D, z) {
    const k = paintOf(w, v);
    const h = floors * F;
    const q0 = podium(p, w, k, W, D, z);
    const [cx, cy] = [W / 2, D / 2 - 1];
    const core = (from: number, to: number) => wall(p, k, "ribs", cx - W * 0.2, cy - D * 0.19, cx + W * 0.2, cy + D * 0.19, from, to - from);
    let q = q0;
    [0.24, 0.42, 0.6, 0.78, 0.95].forEach((m, i) => {
      const to = z + round(h * m);
      core(q, to);
      const [a, b] = [W * (0.44 - i * 0.028), (D - 4) * (0.44 - i * 0.028)];
      const t = wall(p, k, "bands", cx - a, cy - b, cx + a, cy + b, to, F * 2);
      p.box(round(cx - a - 1), round(cy - b - 1), t - 1, round(cx + a + 1), round(cy + b + 1), t + 1, k.shell, 3, (f) => (f !== "top" ? k.light : 0));
      green(p, w, cx - a + 1, cy - b + 1, cx + a - 1, cy + b - 1, t + 1, v + i);
      q = t + 1;
    });
    core(q, q + F * 2);
    roof(p, w, k, "mast", cx - W * 0.2, cy - D * 0.19, cx + W * 0.2, cy + D * 0.19, q + F * 2);
    shuttle(p, W - 2, D * 0.4, z + h * 0.52, k);
  },
  /** The lift to the stars: cabins climb a square mast that leaves the picture of everything else far below. */
  lift(p, w, floors, v, W, D, z) {
    const k = paintOf(w, v);
    const h = floors * F;
    const q = podium(p, w, k, W, D, z);
    const [cx, cy] = [round(W / 2), round(D / 2 - 1)];
    // Steps of buttresses, then the bare mast.
    let t = q;
    for (const [s, m] of [[0.32, 0.12], [0.24, 0.12], [0.17, 0.14]]) t = wall(p, k, "edge", cx - W * s, cy - D * s, cx + W * s, cy + D * s, t, h * m);
    const mast = (from: number, to: number, r: number) => p.box(cx - r, cy - r, from, cx + r, cy + r, to, k.shell, 3, (f, u, e) => (f === "top" ? 0 : abs(u - (f === (p.mirror ? "right" : "left") ? cx : cy)) < 1.5 ? k.light : (e + 90) % 12 === 0 ? pick(k.shell, 1) : 0));
    const deck = (at: number, r: number) => {
      p.box(cx - r + 3, cy - r + 3, at - 4, cx + r - 3, cy + r - 3, at, k.shell, 2);
      const u = wall(p, k, "bands", cx - r, cy - r, cx + r, cy + r, at, F * 2);
      green(p, w, cx - r + 1, cy - r + 1, cx + r - 1, cy + r - 1, u, v);
      return u + 2;
    };
    const top = round(z + h * 0.66);
    mast(t, top, 6);
    const r = round(min(W, D) * 0.3);
    t = deck(top, r);
    const second = round(z + h * 0.84);
    mast(t, second, 5);
    p.box(cx - 8, cy - 8, t + 14, cx + 8, cy + 8, t + 26, k.shell, 3, (f, _u, e) => (f !== "top" && e > t + 17 && e < t + 23 ? k.light : 0));
    t = deck(second, round(r * 0.62));
    mast(t, z + h, 3);
    p.box(cx - 7, cy - 7, z + h, cx + 7, cy + 7, z + h + 14, k.shell, 3, (f, _u, e) => (f !== "top" && e > z + h + 3 && e < z + h + 10 ? k.light : 0));
    p.post(cx, cy, z + h + 14, z + h + 36, [k.light, k.light, WHITE], 1);
  },
  /** An island that hovers, with an old pagoda, cherry trees and a waterfall. */
  isle(p, w, floors, v, W, D, z) {
    const k = paintOf(w, v);
    const [cx, cy, R0, h] = [W / 2, D / 2 - 1, min(W, D) / 2 - 3, floors * F];
    // The basin below catches the water, and pillars of light hold the rock.
    grow(p, z, z + 6, k, () => [{ x: cx, y: cy, r: R0, as: "strut" }]);
    p.turn(cx, cy, z + 6, z + 8, () => R0 - 4, R.water, 4, (_t, f) => (hash(round(f * 14), v, 3) > 0.7 ? WHITE : 0));
    const low = h * 0.52;
    grow(p, z + 7, z + low, k, (q) => [
      ...[0.8, 2.9, 5].map((g): Disc => ({ x: cx + cos(g) * R0 * 0.5, y: cy + sin(g) * R0 * 0.5, r: 3.4 - 1.2 * sin(q * PI), as: "glass" })), { x: cx, y: cy, r: 1.6, as: "light" },
    ]);
    const base = round(z + low);
    const deep = round(h * 0.2);
    grow(p, base, base + deep, k, (q) => [{ x: cx, y: cy, r: R0 * (0.12 + 0.86 * sqrt(q)) + hash(floor(q * 9), v, 5) * 2, as: "rock" }]);
    grow(p, base + deep, base + deep + 4, k, () => [{ x: cx, y: cy, r: R0 + 1, as: "leaf" }]);
    const t = base + deep + 4;
    // Waterfall over the front edge.
    for (let a = -4; a < 5; a++) {
      const [sx, sy] = p.at(cx + R0 * 0.6 + a, cy + R0 * 0.6 - a, t);
      for (let j = 0; j < h * 0.52; j++) if (hash(a, (j + a * 3) >> 2, v) > (j / (h * 0.52)) * 0.75) p.c.set(sx, sy + j, j % 5 === (a & 3) || abs(a) > 3 ? WHITE : R.water[hash(a, j >> 2, 3) > 0.5 ? 5 : 4]);
    }
    // The pagoda keeps the shape of old, in the colours of its world.
    let q = t;
    for (let i = 0; i < 4; i++) {
      const s = R0 * (0.46 - i * 0.07);
      p.box(round(cx - s), round(cy - s), q, round(cx + s), round(cy + s), q + 9, w === 1 ? R.plaster : k.shell, 3, (f, a) => (f !== "top" && (a & 3) ? PAPER_LIT[(a >> 2) & 1 ? 2 : 1] : 0));
      p.hipped(round(cx - s - 5), round(cx + s + 5), round(cy - s - 5), round(cy + s + 5), q + 9, 8, w === 2 ? "ink" : w === 3 ? "copper" : w === 4 ? "copper" : "red", i < 3 ? 0.6 : 1, 3);
      q += 14;
    }
    grow(p, q + 3, q + 26, k, (e) => [{ x: cx, y: cy, r: 1.6 - e, as: "light" }]);
    for (const g of [0.4, 1.5, 2.5, 5.6]) plant(p, w, cx + cos(g) * R0 * 0.76, cy + sin(g) * R0 * 0.76, v + round(g), t, 0);
    halo(p, cx, cy, base + 4, R0 * 0.72, k, 3);
  },
  /** A pagoda of glass, forty floors high, with light along its eaves and a sign that floats above it. */
  neon(p, w, floors, v, W, D, z) {
    const k = paintOf(w, v);
    const [cx, cy, h] = [W / 2, D / 2 - 1, floors * F];
    const n = max(4, round(floors / 7));
    let q = z;
    for (let i = 0; i < n; i++) {
      const s = 1 - (i / n) * 0.5;
      const [a, b] = [(W / 2 - 9) * s, (D / 2 - 9) * s];
      const tall = round((h / n) * (1 - i * 0.04)) - 9;
      const [x0, y0] = [round(cx - a), round(cy - b)];
      p.box(x0, y0, q, round(cx + a), round(cy + b), q + tall, k.shell, 3, (f, u, e) => {
        if (f === "top") return 0;
        const c = u - (f === (p.mirror ? "right" : "left") ? x0 : y0);
        const [lane, row] = [c >> 3, floor((e - q) / F)];
        if ((e - q) % F === 0) return pick(k.shell, f === "left" ? 3 : 2);
        if (c % 8 === 0) return row % 3 ? pick(k.glass, 1) : k.light;
        const lit = hash(lane + (f === "left" ? 0 : 40), row, v + i);
        return lit > 0.8 ? PAPER_LIT[lit > 0.9 ? 2 : 1] : pick(k.glass, (c + e) % 21 < 4 ? 4 : f === "left" ? 3 : 2);
      });
      q += tall;
      const out = 8;
      p.box(round(cx - a - out + 2), round(cy - b - out + 2), q - 1, round(cx + a + out - 2), round(cy + b + out - 2), q, k.shell, 3, (f) => (f !== "top" ? (i % 2 ? k.second : k.light) : 0));
      p.hipped(round(cx - a - out), round(cx + a + out), round(cy - b - out), round(cy + b + out), q, 9, w === 2 ? "ink" : w === 1 ? (v % 2 ? "ink" : "copper") : "slate", i < n - 1 ? 0.5 : 1, 4);
      q += 7;
    }
    grow(p, q + 2, q + 30, k, (e) => [{ x: cx, y: cy, r: e < 0.3 ? 3 - e * 5 : 1.4 - e, as: "light" }]);
    hologram(p, cx, cy, q + 34, k, W > 56 ? 3 : 2);
  },
  /** Drawers that were pulled out to different sides. */
  wave(p, w, floors, v, W, D, z) {
    const k = paintOf(w, v);
    const h = floors * F;
    const q0 = podium(p, w, k, W, D, z, 1);
    const n = max(4, round(floors / 5));
    const each = round((h - (q0 - z)) / n);
    const [cx, cy, a, b] = [W / 2, D / 2 - 1, W * 0.31, (D - 4) * 0.31];
    const as: Style = STYLES[[4, 3, 6, 0][v % 4]];
    let q = q0;
    for (let i = 0; i < n; i++) {
      const [dx, dy] = [[-1, 0], [0.9, 0.6], [0, -1], [1, 0], [-0.8, 0.9], [0.4, -0.6]][(i + v) % 6].map((e) => e * min(W, D) * 0.085);
      const s = 1 - (i / n) * 0.16;
      const [x0, y0, x1, y1] = [cx + dx - a * s, cy + dy - b * s, cx + dx + a * s, cy + dy + b * s];
      const t = wall(p, k, as, x0, y0, x1, y1, q, each - 1);
      green(p, w, x0 + 1, y0 + 1, x1 - 1, y1 - 1, t, v + i);
      q = t + 1;
      if (i === n - 1) roof(p, w, k, v % 2 ? "pad" : "mast", x0, y0, x1, y1, t);
    }
  },
  /** Cabins that were hung on a mast, each with its own round window. */
  pods(p, w, floors, v, W, D, z) {
    const k = paintOf(w, v);
    const [cx, cy, h] = [W / 2, D / 2 - 1, floors * F];
    const s = round(min(W, D) * 0.17);
    p.box(4, 4, z, W - 4, D - 5, z + 8, k.shell, 3, (f, _a, e) => (f !== "top" && e === z + 6 ? k.light : 0));
    green(p, w, 6, 6, W - 6, D - 7, z + 8, v);
    for (let i = 0, q = z + 10; q < z + h; i++, q += 13) {
      p.box(round(cx - s * 0.6), round(cy - s * 0.6), q, round(cx + s * 0.6), round(cy + s * 0.6), q + 13, R.tile, 2, (f, a, e) => (f !== "top" && e % 13 === 6 ? k.light : 0));
      const taper = 1 - ((q - z) / h) * 0.3;
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
        if (hash(i, a * 2 + b + 5, v) < 0.16) continue;
        const o = (s * 0.95 + hash(i, a + b * 3 + 9, v) * 4) * taper;
        const [x, y] = [round(cx + a * o), round(cy + b * o)];
        const c: Ramp = hash(i, a + b * 2 + 7, v + 1) > 0.8 ? (w === 1 ? R.lamp : hue(w, v)) : k.shell;
        const half = round(s * 0.8 * taper);
        p.box(x - half, y - half, q + 1, x + half, y + half, q + 12, c, min(3, c.length - 1), (f, u, e) => {
          if (f === "top") return 0;
          const m = u - (f === (p.mirror ? "right" : "left") ? x : y);
          const d = hypot(m + 0.5, e - q - 6.5);
          return d < 3.2 ? (hash(i, a + b, v) > 0.35 ? PAPER_LIT[2] : R.water[4]) : d < 4.4 ? R.tile[1] : e === q + 1 ? k.light : 0;
        });
      }
      if (i % 5 === 4) p.box(round(cx - s * 1.7 * taper), round(cy - s * 1.7 * taper), q + 12, round(cx + s * 1.7 * taper), round(cy + s * 1.7 * taper), q + 15, R.foliage, 3);
    }
    grow(p, z + h + 8, z + h + 36, k, (q) => [{ x: cx, y: cy, r: 2 - q * 1.6, as: "light" }]);
    p.dot(cx, cy, z + h + 37, FIRE[0]);
  },
};

