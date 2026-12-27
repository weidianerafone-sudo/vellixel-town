import { hash } from "../noise";
import { FIRE, MARK, PAPER_LIT, R } from "../palette";
import type { Pen } from "../piece";
import * as dp from "./depths";
import type { Ramp } from "./homes";
import { GLOW, GOLD, hue, plant, WHITE, type World } from "./worlds";

/**
 * Giants of the future. They are not built from boxes but grow like plants: at each height a tower is a handful of discs,
 * and every disc may wander, swell or split as it rises. All pixels are drawn from the ground up, so that what is higher lies on top.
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
const paintOf = (w: World, v: number): Paint =>
  w === 1 ? { shell: v % 5 === 3 ? R.stone : R.plaster, glass: [R.water, R.tile, R.water, NIGHT, DUSK][v % 5], light: v % 4 === 2 ? PINK : MINT, second: v % 4 === 2 ? MINT : PINK, v }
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

export type Giant = "sail" | "helix" | "eye" | "grove" | "orbit" | "lift" | "isle" | "neon" | "wave" | "pods";

export const GIANTS: Record<Giant, (p: Pen, w: World, floors: number, v: number, W: number, D: number, z: number) => void> = {
  /** Two sails lean on each other, with gardens where they part. */
  sail(p, w, floors, v, W, D, z) {
    const k = paintOf(w, v);
    const [cx, cy, R0, h] = [W / 2, D / 2 - 1, min(W, D) / 2 - 3, floors * F];
    grow(p, z, z + 8, k, () => [{ x: cx, y: cy, r: R0, as: "strut" }]);
    lawn(p, cx, cy, R0 - 2, z + 8, k);
    const lean = (q: number) => R0 * 0.34 * (1 - q) ** 0.7;
    grow(p, z + 9, z + h, k, (q) => [
      { x: cx - lean(q), y: cy - lean(q) * 0.4, r: max(0.8, R0 * 0.62 * sqrt(1 - q ** 2.4)), as: "glass" },
      { x: cx + lean(q), y: cy + lean(q) * 0.4, r: q > 0.82 ? 0.1 : max(0.1, R0 * 0.56 * sqrt(1 - (q / 0.82) ** 2.2)), as: q > 0.8 ? "strut" : "glass" },
    ]);
    grow(p, z + h, z + h + 30, k, (q) => [{ x: cx, y: cy, r: 1.6 * (1 - q) + 0.4, as: "light" }]);
  },
  /** Two strands around a core of light. */
  helix(p, w, floors, v, W, D, z) {
    const k = paintOf(w, v);
    const [cx, cy, R0, h] = [W / 2, D / 2 - 1, min(W, D) / 2 - 3, floors * F];
    grow(p, z, z + 10, k, (q) => [{ x: cx, y: cy, r: R0 * (1 - q * 0.15), as: q > 0.8 ? "strut" : "glass" }]);
    const rounds = h / 150;
    grow(p, z + 10, z + h, k, (q, i) => {
      const g = q * rounds * PI * 2 + v;
      const wide = R0 * 0.55 * (1 - q * 0.35);
      const r = R0 * 0.36 * (1 - q * 0.3);
      // Bridges join the strands every seven floors.
      const link = i % 63 > 54;
      return [
        { x: cx + cos(g) * wide, y: cy + sin(g) * wide, r, as: "glass" }, { x: cx - cos(g) * wide, y: cy - sin(g) * wide, r, as: "glass" },
        { x: cx, y: cy, r: link ? wide + 1 : 2.4, as: link ? (i % 63 === 58 ? "light" : "strut") : "light" },
      ];
    });
    halo(p, cx, cy, z + h + 5, R0 * 0.6, k);
    grow(p, z + h, z + h + 34, k, (q) => [{ x: cx, y: cy, r: q < 0.2 ? 5 - q * 18 : 1.4 - q, as: "light" }]);
  },
  /** A tower that opens like the eye of a needle, with a sun in the middle. */
  eye(p, w, floors, v, W, D, z) {
    const k = paintOf(w, v);
    const [cx, cy, h] = [W / 2, D / 2 - 1, floors * F];
    const [wide, thick] = [W * 0.33, min(W * 0.17, D * 0.32)];
    grow(p, z, z + 7, k, () => [{ x: cx, y: cy, r: min(W, D) / 2 - 3, as: "strut" }]);
    const gap = (q: number) => (q < 0.12 ? 0 : wide * sin(min(1, (q - 0.12) / 0.8) * PI) ** 0.75);
    const mid = round(h * 0.5);
    const legs = (from: number, to: number) => grow(p, z + 7 + from, z + 7 + to, k, (_q, i) => {
      const q = (from + i) / h;
      const g = gap(q);
      const r = max(0.8, thick * (q > 0.86 ? 1 - ((q - 0.86) / 0.14) ** 2 * 0.95 : 1 - q * 0.12));
      return [{ x: cx - g, y: cy, r, as: "glass" }, { x: cx + g, y: cy, r, as: "glass" }];
    });
    legs(0, mid);
    grow(p, z + mid - 2, z + mid + 26, k, (q) => [{ x: cx, y: cy, r: 12 * sqrt(max(0.02, 1 - (q * 2 - 1) ** 2)), as: "light" }]);
    halo(p, cx, cy, z + mid + 10, 17, k, 3);
    legs(mid, h);
    grow(p, z + h + 6, z + h + 34, k, (q) => [{ x: cx, y: cy, r: 1.8 - q * 1.4, as: "light" }]);
  },
  /** Steel trees as tall as towers carry gardens and homes in their crowns. */
  grove(p, w, floors, v, W, D, z) {
    const k = paintOf(w, v);
    const h = floors * F;
    grow(p, z, z + 4, k, () => [{ x: W / 2, y: D / 2 - 1, r: min(W, D) / 2 - 2, as: "leaf" }]);
    const tree = (x: number, y: number, tall: number, wide: number) => {
      grow(p, z + 3, z + tall, k, (q) => [{ x, y, r: 3.2 + 4 * (1 - q) ** 3 + max(0, q - 0.8) ** 1.5 * wide * 6, as: q > 0.4 && q < 0.75 ? "glass" : "shell" }]);
      grow(p, z + tall, z + tall + 5, k, () => [{ x, y, r: wide, as: "strut" }]);
      grow(p, z + tall + 5, z + tall + 6, k, () => [{ x, y, r: wide, as: "light" }]);
      grow(p, z + tall + 6, z + tall + 13, k, (q) => [{ x, y, r: wide * (1 - q * q * 0.5), as: "leaf" }]);
      for (let g = 0; g < 7; g++) {
        const [a, b] = [x + cos(g * 0.9 + v) * wide * 0.85, y + sin(g * 0.9 + v) * wide * 0.85];
        if (a + b > x + y - 4) for (let j = 0; j < 8 + hash(g, v, 2) * 14; j++) p.dot(a, b, z + tall - j, hash(g, j, v) > 0.8 ? R.sakura[3] : R.foliage[j % 3 ? 3 : 2]);
      }
    };
    const s = min(W, D);
    tree(W * 0.32, D * 0.3, h * 0.72, s * 0.26);
    tree(W * 0.7, D * 0.36, h * 0.5, s * 0.22);
    tree(W * 0.5, D * 0.5, h, s * 0.36);
    tree(W * 0.3, D * 0.74, h * 0.36, s * 0.2);
    tree(W * 0.74, D * 0.74, h * 0.26, s * 0.18);
    shuttle(p, W * 0.85, D * 0.5, z + h * 0.66, k);
  },
  /** Rings that hover around a slim tower. */
  orbit(p, w, floors, v, W, D, z) {
    const k = paintOf(w, v);
    const [cx, cy, R0, h] = [W / 2, D / 2 - 1, min(W, D) / 2 - 3, floors * F];
    grow(p, z, z + 16, k, (q) => [{ x: cx, y: cy, r: R0 * (1 - q * q * 0.5), as: "glass" }]);
    const marks = [0.26, 0.48, 0.68, 0.86];
    let from = 16;
    marks.forEach((m, i) => {
      const to = round(h * m);
      grow(p, z + from, z + to, k, (_q, j) => [{ x: cx, y: cy, r: R0 * 0.3 * (1.15 - ((from + j) / h) * 0.5), as: "glass" }]);
      const r = R0 * (1 - i * 0.13);
      grow(p, z + to, z + to + 12, k, (_q, j) => [{ x: cx, y: cy, r: r - abs(j - 6) * 0.5, hole: r - 9, as: j === 0 || j === 11 ? "light" : j > 9 ? "leaf" : j > 2 && j < 9 ? "glass" : "strut" }, { x: cx, y: cy, r: R0 * 0.3, as: "glass" }]);
      from = to + 12;
    });
    grow(p, z + from, z + h, k, (q) => [{ x: cx, y: cy, r: R0 * 0.22 * (1 - q * 0.8), as: "glass" }]);
    halo(p, cx, cy, z + h - 4, R0 * 0.42, k);
    grow(p, z + h, z + h + 40, k, (q) => [{ x: cx, y: cy, r: 2 - q * 1.6, as: "light" }]);
    shuttle(p, W - 4, D * 0.4, z + h * 0.38, k);
    shuttle(p, 6, D * 0.9, z + h * 0.6, k, -1);
  },
  /** The lift to the stars: cabins climb a cable that leaves the picture of everything else far below. */
  lift(p, w, floors, v, W, D, z) {
    const k = paintOf(w, v);
    const [cx, cy, R0, h] = [W / 2, D / 2, min(W, D) / 2 - 3, floors * F];
    grow(p, z, z + 12, k, (q) => [{ x: cx, y: cy, r: R0 * (1 - q * 0.12), as: q > 0.85 ? "light" : "glass" }]);
    const legs = [0, 1, 2, 3].map((i) => (i * PI) / 2 + PI / 4);
    grow(p, z + 12, z + h * 0.4, k, (q) => [...legs.map((g): Disc => ({ x: cx + cos(g) * R0 * 0.8 * (1 - q) ** 1.8, y: cy + sin(g) * R0 * 0.8 * (1 - q) ** 1.8, r: 4 - q * 1.2, as: "shell" })), { x: cx, y: cy, r: 5, as: "glass" }]);
    const deck = (m: number, r: number) => {
      grow(p, z + h * m, z + h * m + 7, k, (q) => [{ x: cx, y: cy, r: 5 + (r - 5) * sqrt(q), as: "strut" }]);
      grow(p, z + h * m + 7, z + h * m + 17, k, (_q, i) => [{ x: cx, y: cy, r, as: i > 8 ? "strut" : "glass" }]);
      lawn(p, cx, cy, r - 2, z + h * m + 17, k);
    };
    deck(0.4, R0 * 0.72);
    grow(p, z + h * 0.4 + 20, z + h * 0.74, k, (q) => [{ x: cx, y: cy, r: 5.5 - q * 2, as: "shell" }]);
    for (const m of [0.52, 0.64]) grow(p, z + h * m, z + h * m + 14, k, (q) => [{ x: cx, y: cy, r: 7.5 * sqrt(max(0.1, 1 - (q * 2 - 1) ** 4)), as: abs(q - 0.5) < 0.18 ? "light" : "strut" }]);
    deck(0.74, R0 * 0.5);
    halo(p, cx, cy, z + h * 0.84, R0 * 0.62, k);
    grow(p, z + h * 0.74 + 20, z + h, k, (q) => [{ x: cx, y: cy, r: 3 - q, as: "light" }]);
    grow(p, z + h, z + h + 22, k, (q) => [{ x: cx, y: cy, r: 8 * sqrt(max(0.05, 1 - (q * 2 - 1) ** 2)), as: abs(q - 0.5) < 0.12 ? "light" : "glass" }]);
    halo(p, cx, cy, z + h + 9, 15, k, 3);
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
  /** Floors that swell and shrink like water. */
  wave(p, w, floors, v, W, D, z) {
    const k = paintOf(w, v);
    const [cx, cy, R0, h] = [W / 2, D / 2 - 1, min(W, D) / 2 - 5, floors * F];
    grow(p, z, z + h, k, (q, i) => {
      const g = q * PI * 3 + v;
      const s = R0 * (0.82 + 0.16 * sin(g * 1.3)) * (1 - q * 0.38);
      return [{ x: cx + sin(g) * 2.5, y: cy + cos(g) * 2.5, r: s + (i % F < 2 ? 2 : 0), as: i % (F * 6) > F * 6 - 8 ? "leaf" : "glass" }];
    });
    const r = R0 * 0.5;
    lawn(p, cx, cy, r, z + h, k);
    grow(p, z + h + 4, z + h + 20, k, (q) => [{ x: cx, y: cy, r: r * 0.6 * sqrt(max(0.02, 1 - q * q)), as: "glass" }]);
    grow(p, z + h + 20, z + h + 40, k, (q) => [{ x: cx, y: cy, r: 1.5 - q, as: "light" }]);
  },
  /** Cabins that were hung on a mast, each with its own round window. */
  pods(p, w, floors, v, W, D, z) {
    const k = paintOf(w, v);
    const [cx, cy, h] = [W / 2, D / 2 - 1, floors * F];
    const s = round(min(W, D) * 0.17);
    grow(p, z, z + 8, k, () => [{ x: cx, y: cy, r: min(W, D) / 2 - 3, as: "strut" }]);
    lawn(p, cx, cy, min(W, D) / 2 - 5, z + 8, k);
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
      if (i % 5 === 4) grow(p, q + 12, q + 15, k, () => [{ x: cx, y: cy, r: s * 2 * taper, as: "leaf" }]);
    }
    grow(p, z + h + 8, z + h + 36, k, (q) => [{ x: cx, y: cy, r: 2 - q * 1.6, as: "light" }]);
    p.dot(cx, cy, z + h + 37, FIRE[0]);
  },
};

