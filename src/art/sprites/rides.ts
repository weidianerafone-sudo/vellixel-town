import { hash } from "../noise";
import { PAPER_LIT, R } from "../palette";
import type { Pen } from "../piece";
import { orb } from "./glade";
import { GILT } from "./heavens";
import type { Ramp } from "./homes";
import { chute, folk, gateway, kind, type Draw, type Family } from "./leisure";
import { block, board, canopy, drape, garland, GLOW, GOLD, house, hue, HUES, INK, light, MANA, oval, plant, pool, ROSE, tower, WHITE, WOOD, type World } from "./worlds";

/** Rides of an amusement park, for all four worlds. */

const { sin, cos, PI, hypot, abs, floor, round, max } = Math;
type Spot = [number, number, number];

const ART = {
  star: ["....y....", "....y....", "...yyy...", "yyyyyyyyy", ".yyywyyy.", "..yyyyy..", ".yyy.yyy.", ".y.....y."],
  ghost: ["..wwwww..", ".wwwwwww.", ".wkkwkkw.", ".wkkwkkw.", ".wwwwwww.", ".wwwkwww.", ".wwwwwww.", ".w.www.w."],
  floss: ["..pppp..", ".pwpppP.", "ppwppPPP", "pppppPPP", ".pppPPP.", "..PPPP..", "...ww...", "...tt...", "...tt..."],
  bear: [".nn...nn.", ".nnnnnnn.", ".nknnnkn.", ".nntttnn.", ".nntktnn.", "..nnnnn..", ".nnttnnn.", ".nnttnnn.", ".nn...nn."],
  horse: [".....ww..", "....wwkw.", "...wwwww.", "wwwwww...", "wwrrwww..", ".wrrwww..", ".ww..ww..", ".w....w.."],
  moon: ["...yyy.", ".yyy...", ".yy....", "yyy....", ".yy....", ".yyy...", "...yyy."],
};
/** Beams that carry a ride. */
const STEELS: Record<World, Ramp> = { 1: R.lacquer, 2: R.bark, 3: GILT, 4: R.stone };
const beam = (p: Pen, a: Spot, b: Spot, c: Ramp, s = 2) => { p.line(a, b, c[s]); p.line([a[0] + 1, a[1] - 1, a[2]], [b[0] + 1, b[1] - 1, b[2]], c[max(0, s - 1)]); };
/** Lights along a rim that run on from frame to frame. */
const bulb = (w: World, i: number, f: number) => ((i + f) % 4 < 2 ? GLOW[w] : hue(w, i)[3]);
const seat = (p: Pen, w: World, of: number, x: number, y: number, z: number) => {
  const i = abs(floor(of));
  orb(p, x, y, z, 2.2, hue(w, i), 2.4);
  orb(p, x, y, z + 3, 1.2, [R.sand[3], R.sand[4], R.sand[4]], 1);
  p.dot(x, y, z + 6, i % 3 ? R.bark[1] : hue(w, i + 1)[2]);
};

const wheel: Draw = (p, w, v, f, W, D, z) => {
  const [cx, cy, cz, r] = [W / 2, D / 2 - 2, z + 50, 38];
  const c = STEELS[w];
  // Legs behind, wheel, legs in front.
  for (const q of [-1, 1]) beam(p, [cx + q * 20, cy - 6, z], [cx, cy - 4, cz], c, 1);
  for (const [off, s] of [[-2, 1], [3, 2]]) {
    for (let g = 0; g < PI * 2; g += 0.018) for (const e of [r, r - 3]) p.dot(cx + cos(g) * e, cy + off, cz + sin(g) * e, e === r ? c[s + 1] ?? c[s] : c[s]);
    for (let i = 0; i < 8; i++) { const g = ((i + f / 4) / 8) * PI * 2; p.line([cx, cy + off, cz], [cx + cos(g) * r, cy + off, cz + sin(g) * r], off < 0 ? WOOD[w][1] : R.plaster[2]); }
  }
  for (let i = 0; i < 32; i++) { const g = (i / 32) * PI * 2; p.dot(cx + cos(g) * (r - 1), cy + 3, cz + sin(g) * (r - 1), bulb(w, i, f)); }
  for (let i = 0; i < 8; i++) {
    const g = ((i + f / 4) / 8) * PI * 2;
    const [x, h] = [cx + cos(g) * r, cz + sin(g) * r];
    p.box(round(x) - 3, cy, round(h) - 9, round(x) + 3, cy + 5, round(h) - 4, hue(w, i + v), 2);
    p.box(round(x) - 3, cy, round(h) - 4, round(x) + 3, cy + 5, round(h) - 1, PAPER_LIT, 1);
    p.box(round(x) - 4, cy - 1, round(h) - 1, round(x) + 4, cy + 6, round(h), hue(w, i + v), 3);
  }
  orb(p, cx, cy + 5, cz - 3, 4, GILT, 2.4);
  for (const q of [-1, 1]) beam(p, [cx + q * 22, cy + 9, z], [cx, cy + 6, cz], c, 2);
  p.box(round(cx) - 14, D - 9, z, round(cx) + 14, D - 3, z + 3, WOOD[w], 2);
  folk(p, w, v, cx - 20, D - 5, z, f);
  folk(p, w, v + 1, cx + 24, D - 5, z, f, true);
};

const coaster: Draw = (p, w, v, f, W, D, z) => {
  const c = hue(w, v);
  const [rx, ry] = [W / 2 - 9, D / 2 - 9];
  // A closed line: up the lift at the back, then hills on the way round.
  const way = (t: number): Spot => {
    const g = t * PI * 2 - PI * 0.75;
    const k = 1 + sin(g * 2) * 0.06;
    const hill = 44 * max(0, cos((t - 0.2) * PI * 2)) ** 1.4 + 13 * max(0, sin((t * 3 + 0.25) * PI * 2)) + 9;
    return [W / 2 + cos(g) * rx * k, D / 2 + sin(g) * ry * k, z + hill];
  };
  for (const [x, y] of [[W / 2 - 10, D / 2 - 12], [W / 2 + 14, D / 2 - 4], [W / 2 - 16, D / 2 + 10]]) plant(p, w, x, y, v + x, z, f);
  pool(p, w, v, floor(W / 2) - 14, floor(D / 2) - 2, floor(W / 2) + 18, floor(D / 2) + 18, z - 1, f, oval(W / 2 + 2, D / 2 + 8, 15, 9));
  const N = 420;
  const dots = Array.from({ length: N }, (_, i) => ({ i, at: way(i / N) })).sort((a, b) => a.at[0] + a.at[1] - b.at[0] - b.at[1]);
  const cars = new Map([0, 1, 2, 3].map((q) => [floor((((f / 4) + 0.02 * q + 0.12) % 1) * N), q] as const));
  for (const { i, at: [x, y, h] } of dots) {
    if (i % 14 === 0) {
      p.post(round(x), round(y), z, round(h), w === 1 ? R.plaster : WOOD[w], 2);
      if (h - z > 16) p.line([x, y, z + 2], [way((i + 14) / N)[0], way((i + 14) / N)[1], h - 4], WOOD[w][1]);
    }
    const next = way((i + 1) / N);
    const l = hypot(next[0] - x, next[1] - y) || 1;
    const [nx, ny] = [-(next[1] - y) / l, (next[0] - x) / l];
    for (let q = -2; q <= 2; q++) p.dot(x + nx * q, y + ny * q, h, abs(q) === 2 ? c[3] : i % 4 === 0 ? c[1] : c[2]);
    p.dot(x + nx * 2, y + ny * 2, h - 1, c[1]);
    const car = cars.get(i);
    if (car !== undefined) {
      orb(p, x, y, h + 1, 3.4, car ? HUES[w][(v + 1) % 4] : GILT, 2.4);
      for (const e of [-1.5, 1.5]) { orb(p, x + nx * e, y + ny * e, h + 5, 1.2, [R.sand[3], R.sand[4], R.sand[4]], 1); p.dot(x + nx * e, y + ny * e, h + 8, R.bark[1]); }
    }
  }
  p.box(6, D - 14, z, 30, D - 4, z + 4, WOOD[w], 2);
  canopy(p, w, v, 5, D - 15, 31, D - 4, z + 2, 20);
  folk(p, w, v, 38, D - 6, z, f);
};

const carousel: Draw = (p, w, v, f, W, D, z) => {
  const [cx, cy] = [W / 2, D / 2];
  const c = hue(w, v);
  p.turn(cx, cy, z, z + 4, () => 20, WOOD[w], 2.4, (t, q) => (t > 0.6 ? 0 : floor((q + 1) * 9) % 2 ? c[2] : WHITE));
  p.turn(cx, cy, z + 4, z + 32, () => 5, R.plaster, 2.4, (t, q) => (floor((q + 1) * 4) % 2 ? c[3] : abs(t - 0.5) < 0.1 ? GOLD : 0));
  const ring = Array.from({ length: 8 }, (_, i) => { const g = ((i + f / 4) / 8) * PI * 2; return { i, x: cx + cos(g) * 14, y: cy + sin(g) * 14, up: 3 + sin(i * 2.1 + f * 1.57) * 2.4 }; }).sort((a, b) => a.x + a.y - b.x - b.y);
  for (const { i, x, y, up } of ring) {
    p.line([x, y, z + 4], [x, y, z + 32], GILT[2]);
    const face = x - y > cx - cy ? ART.horse : ART.horse.map((l) => [...l].reverse().join(""));
    board(p, face, { ...INK, r: hue(w, i)[2], w: [WHITE, R.sand[3], hue(w, i + 1)[3]][i % 3] }, x, y, z + 5 + up);
  }
  p.turn(cx, cy, z + 31, z + 35, () => 21, c, 2.4, (t, q) => (t < 0.5 ? bulb(w, floor((q + 1) * 12), f) : floor((q + 1) * 8) % 2 ? WHITE : c[2]));
  p.turn(cx, cy, z + 35, z + 50, (t) => 21 * (1 - t) ** 1.2 + 0.6, c, 2.4, (_t, q) => (floor((q + 1) * 5) % 2 ? WHITE : 0));
  orb(p, cx, cy, z + 49, 2.4, GILT, 3);
};

const ghosts: Draw = (p, w, v, f, W, D, z) => {
  const top = house(p, w, (v % 2) * 2 + (w === 1 ? 3 : 1), 6, 6, W - 12, D - 14, z, 26, f, "", 20);
  // Boards over the walls, a wide mouth to go in, and eyes that wander.
  const y = D - 13;
  p.cloth(y, 14, 34, z, z + 20, (u, q) => (hypot(u - 9.5, q - 8) < 11 ? (q > 15 ? (u % 4 < 2 ? WHITE : R.bark[0]) : q < 2 && u % 4 < 2 ? WHITE : R.bark[0]) : R.lacquer[1]));
  for (const [x, h] of [[21, 9], [26, 9]]) p.dot(x, y, z + h, (f + v) % 4 === 3 ? R.bark[0] : R.lacquer[3]);
  board(p, ART.ghost, INK, W / 2 + 8, D / 2, top + 8 + [0, 2, 3, 1][f % 4]);
  for (const [x, a] of [[4, 0], [W - 9, 1]]) {
    p.post(x, D - 6, z, z + 14, R.bark, 2);
    light(p, w, x, D - 6, z + 14, a + f);
  }
  p.box(W - 26, D - 9, z, W - 20, D - 7, z + 9, R.stone, 2);
  p.box(W - 16, D - 7, z, W - 11, D - 5, z + 7, R.stone, 2);
  folk(p, w, v, 42, D - 5, z, f, true);
};

const swings: Draw = (p, w, v, f, W, D, z) => {
  const [cx, cy] = [W / 2, D / 2];
  const c = hue(w, v);
  p.turn(cx, cy, z, z + 5, (t) => 9 - t * 3, STEELS[w], 2.4);
  const chairs = Array.from({ length: 10 }, (_, i) => { const g = ((i + f / 4) / 10) * PI * 2; return { i, g, k: cos(g) + sin(g) }; }).sort((a, b) => a.k - b.k);
  const draw = ({ i, g }: { i: number; g: number }) => {
    const e: Spot = [cx + cos(g) * 21, cy + sin(g) * 21, z + 25];
    p.line([cx + cos(g) * 14, cy + sin(g) * 14, z + 54], e, R.plaster[2]);
    seat(p, w, i + v, ...e);
  };
  chairs.filter((q) => q.k < 0).forEach(draw);
  p.turn(cx, cy, z + 5, z + 56, () => 3, R.plaster, 2.4, (t, q) => (floor(t * 9 + q * 2 + f / 2) % 2 ? c[2] : 0));
  p.turn(cx, cy, z + 53, z + 57, () => 16, c, 2.4, (t, q) => (t < 0.5 ? bulb(w, floor((q + 1) * 10), f) : floor((q + 1) * 7) % 2 ? WHITE : 0));
  p.turn(cx, cy, z + 57, z + 67, (t) => 16 * (1 - t) + 0.6, c, 2.6, (_t, q) => (floor((q + 1) * 5) % 2 ? WHITE : 0));
  orb(p, cx, cy, z + 66, 2, GILT, 3);
  chairs.filter((q) => q.k >= 0).forEach(draw);
};

const ship: Draw = (p, w, v, f, W, D, z) => {
  const c = STEELS[w];
  const [cx, cy, top] = [W / 2, D / 2, z + 50];
  const a = [-0.34, 0, 0.34, 0][f % 4] * (v % 2 ? -1 : 1);
  for (const q of [-1, 1]) beam(p, [cx + q * 17, 4, z], [cx, 5, top], c, 1);
  const on = (u: number, h: number, y: number): Spot => [cx + sin(a) * (50 - h) + cos(a) * u, y, top - cos(a) * (50 - h) + sin(a) * u + 4];
  const hull = hue(w, v);
  // The hull, bent like a banana, one slice behind the other.
  for (let y = cy - 6; y <= cy + 6; y += 0.5) for (let u = -21; u <= 21; u += 0.5) {
    const low = (u / 21) ** 2 * 7 + abs(y - cy) * 0.35 + 2;
    const high = 11 + (u / 21) ** 2 * 8;
    for (let h = low; h < high; h += 0.8) p.dot(...on(u, h, y), h > high - 1.6 ? GOLD : abs(h - 7 - (u / 21) ** 2 * 7) < 1 ? WHITE : y > cy + 5 ? hull[2] : hull[1]);
  }
  for (const u of [-13, -5, 5, 13]) { const [x, y, h] = on(u, 13 + (u / 21) ** 2 * 7, cy); seat(p, w, u + 20, x, y, h - 2); }
  board(p, w === 1 ? ART.star : ART.moon, INK, ...on(21 * (v % 2 ? -1 : 1), 22, cy));
  p.line([cx - 6, cy, top], on(-12, 18, cy), c[2]);
  p.line([cx + 6, cy, top], on(12, 18, cy), c[2]);
  for (const q of [-1, 1]) beam(p, [cx + q * 19, D - 5, z], [cx, D - 6, top + 1], c, 2);
  orb(p, cx, D - 6, top - 2, 3.4, GILT, 2.6);
  folk(p, w, v, W - 9, D - 4, z, f, true);
};

const bumpers: Draw = (p, w, v, f, W, D, z) => {
  p.box(3, 3, z, W - 3, D - 5, z + 3, R.tile, 2, (q, a, b) => (q === "top" ? ((a >> 3) + (b >> 3)) % 2 ? R.tile[3] : R.tile[2] : (a >> 2) % 2 ? hue(w, v)[2] : WHITE));
  for (const [x, y] of [[4, 4], [W - 5, 4]]) p.post(x, y, z, z + 28, WOOD[w], 2);
  const cars = [0, 1, 2, 3, 4].map((i) => {
    const g = i * 1.26 + f * 0.35 * (i % 2 ? 1 : -1);
    return { i, x: W / 2 + cos(g) * (W / 2 - 13), y: D / 2 - 1 + sin(g) * (D / 2 - 12) };
  }).sort((a, b) => a.x + a.y - b.x - b.y);
  for (const { i, x, y } of cars) {
    p.turn(x, y, z + 3, z + 5, () => 5.4, R.bark, 2);
    p.turn(x, y, z + 5, z + 8, () => 4.6, HUES[w][i % 4], 2.6);
    seat(p, w, i + v + 1, x, y, z + 8);
    p.turn(x, y + 1, z + 5, z + 8, () => 3.6, HUES[w][i % 4], 2.6);
    p.line([x - 3, y - 3, z + 8], [x - 3, y - 3, z + 27], R.bark[2]);
    if ((i + f) % 4 === 0) for (const e of [-1, 0, 1]) p.dot(x - 3 + e, y - 3 - e, z + 27 - abs(e), GOLD);
  }
  p.post(4, D - 6, z, z + 28, WOOD[w], 2);
  p.post(W - 5, D - 6, z, z + 28, WOOD[w], 2);
  // Only a frame above, so that everybody can watch.
  const c = hue(w, v);
  for (const y of [3, D - 7]) p.box(2, y, z + 27, W - 2, y + 2, z + 31, c, 2, (q, a) => (q !== "top" && a % 5 === (f % 2) * 2 ? GLOW[w] : a % 10 < 5 ? WHITE : 0));
  p.box(W - 5, 3, z + 27, W - 3, D - 5, z + 31, c, 2, (q, a) => (q !== "top" && a % 5 === 0 ? GLOW[w] : a % 10 < 5 ? WHITE : 0));
  board(p, ART.star, INK, W / 2, D - 6, z + 31);
};

const drop: Draw = (p, w, v, f, W, D, z) => {
  const [cx, cy] = [W / 2, D / 2];
  const c = hue(w, v);
  p.box(4, 4, z, W - 4, D - 4, z + 4, WOOD[w], 2, (q, a) => (q !== "top" && a % 6 < 3 ? c[2] : 0));
  p.box(cx - 3, cy - 3, z + 4, cx + 3, cy + 3, z + 100, STEELS[w], 2, (q, a, h) => (q !== "top" && (h + a) % 8 < 2 ? R.plaster[2] : q !== "top" && h % 16 === 0 ? GLOW[w] : 0));
  const up = z + [84, 60, 14, 40][f % 4];
  for (const [x, y] of [[cx - 8, cy], [cx, cy - 8]]) seat(p, w, x + v, x, y, up);
  p.turn(cx, cy, up - 2, up + 1, () => 10, c, 2.6, (t) => (t > 0.6 ? 0 : GOLD));
  for (const [x, y] of [[cx + 8, cy], [cx, cy + 8], [cx + 6, cy + 6]]) seat(p, w, x * 3 + y + v, x, y, up);
  p.turn(cx, cy, z + 100, z + 103, () => 8, c, 2.6);
  orb(p, cx, cy, z + 103, 4, [GLOW[w], GLOW[w], WHITE], 1.4);
};

const cups: Draw = (p, w, v, f, W, D, z) => {
  const [cx, cy] = [W / 2, D / 2];
  p.turn(cx, cy, z, z + 3, () => 21, hue(w, v), 2.4, (t, q) => (t > 0.5 ? 0 : floor((q + 1) * 9) % 2 ? WHITE : 0));
  const all = Array.from({ length: 6 }, (_, i) => { const r = i === 5 ? 0 : 14; const h = i === 5 ? 0 : ((i + f / 4) / 5) * PI * 2; return { i, x: cx + cos(h) * r, y: cy + sin(h) * r }; }).sort((a, b) => a.x + a.y - b.x - b.y);
  for (const { i, x, y } of all) {
    const c = HUES[w][(i + v) % 4];
    if (i === 5) {
      // The pot in the middle.
      p.turn(x, y, z + 3, z + 14, (t) => 3 + sin(t * PI) * 3, R.plaster, 2.6, (t, q) => (abs(t - 0.5) < 0.1 ? GOLD : hash(floor(q * 4), floor(t * 5), v) > 0.8 ? c[2] : 0));
      orb(p, x, y, z + 13, 2, GILT, 3);
      continue;
    }
    p.turn(x, y, z + 3, z + 4, () => 5.6, R.plaster, 3);
    seat(p, w, i + v, x, y, z + 5);
    p.turn(x, y, z + 4, z + 9, (t) => 3 + t * 1.8, c, 2.6, (t, q) => (t > 0.85 ? WHITE : floor((q + 1) * 3 + f) % 3 === 0 ? c[3] : 0));
    p.dot(x + 5, y - 5, z + 7, c[2]);
  }
};

const train: Draw = (p, w, v, f, W, D, z) => {
  const [rx, ry] = [W / 2 - 9, D / 2 - 9];
  const at = (t: number): Spot => { const g = t * PI * 2; const s = (q: number) => Math.sign(q) * abs(q) ** 0.62; return [W / 2 + s(cos(g)) * rx, D / 2 + s(sin(g)) * ry, z + 1]; };
  for (let i = 0; i < 520; i++) {
    const [x, y] = at(i / 520);
    const [a, b] = at((i + 1) / 520);
    const l = hypot(a - x, b - y) || 1;
    const [nx, ny] = [-(b - y) / l, (a - x) / l];
    for (let q = -3; q <= 3; q++) p.dot(x + nx * q, y + ny * q, z, abs(q) === 2 ? R.stone[4] : i % 9 < 3 ? R.wood[1] : R.earth[2]);
  }
  for (const [x, y] of [[24, 18], [W - 26, 20], [W / 2, D / 2 - 6]]) plant(p, w, x, y, v + x, z, f);
  // A hill with a tunnel, and a small station.
  p.box(W / 2 - 14, D / 2 + 2, z, W / 2 + 12, D / 2 + 9, z + 4, WOOD[w], 2);
  canopy(p, w, v, floor(W / 2) - 15, floor(D / 2), floor(W / 2) + 13, floor(D / 2) + 10, z + 2, 20);
  folk(p, w, v, W / 2 - 4, D / 2 + 13, z, f);
  const cars = [0, 1, 2, 3].map((i) => ({ i, at: at((f / 4 + 0.1 + (3 - i) * 0.062) % 1) })).sort((a, b) => a.at[0] + a.at[1] - b.at[0] - b.at[1]);
  for (const { i, at: [x, y, h] } of cars) {
    const c = HUES[w][(i + v) % 4];
    const [a, b] = [round(x), round(y)];
    p.box(a - 5, b - 5, h + 1, a + 5, b + 5, h + 7, c, 2, (q, e) => (q !== "top" && e % 10 === 0 ? GOLD : 0));
    if (i === 0) {
      p.turn(a, b, h + 7, h + 12, () => 3.4, c, 2.4);
      p.turn(a, b, h + 12, h + 17, (t) => 1.6 + t, R.bark, 2.4);
      for (let q = 0; q < 3; q++) orb(p, a - q * 3 - f, b - q * 3, h + 19 + q * 4, 2 + q * 0.6, [R.plaster[1], R.plaster[2], WHITE], 1.6);
    } else for (const e of [-2.5, 2.5]) seat(p, w, i * 3 + e, a + e, b - e, h + 6);
  }
};

const helter: Draw = (p, w, v, f, W, D, z) => {
  const [cx, cy] = [W / 2, D / 2 - 1];
  const c = hue(w, v);
  const way = (t: number): Spot => { const g = t * PI * 5 + 0.6; const r = 9 + t * 3; return [cx + cos(g) * r, cy + sin(g) * r, z + 48 * (1 - t) + 1]; };
  chute(p, way, 460, 2.2, hue(w, v + 1), f);
  // The tower hides the far side of the slide, and the near side runs in front of it.
  p.turn(cx, cy, z, z + 56, (t) => 8.4 - t * 2, R.plaster, 2.4, (t, q) => (floor(t * 7) % 2 ? c[2] : abs(q) < 0.22 && floor(t * 21) % 6 === 1 ? R.bark[1] : 0));
  for (let i = 0; i <= 460; i++) { const [x, y, h] = way(i / 460); if (x + y > cx + cy) for (let q = -2; q <= 2; q++) for (const e of [0, 1]) p.dot(x + q * 0.7, y + q * 0.7, h + e, abs(q) === 2 ? hue(w, v + 1)[3] : hue(w, v + 1)[(i + f * 6) % 24 < 3 ? 3 : 1]); }
  p.turn(cx, cy, z + 55, z + 58, () => 9, WOOD[w], 2.6);
  p.turn(cx, cy, z + 58, z + 70, (t) => 9 * (1 - t) + 0.5, c, 2.6, (_t, q) => (floor((q + 1) * 4) % 2 ? WHITE : 0));
  const [sx, sy, sh] = way(((f / 4) * 0.7 + 0.18) % 1);
  if (sx + sy > cx + cy) folk(p, w, v, sx, sy, sh, f);
  p.cloth(D - 5, W - 9, W - 5, z + 14, z + 20, () => c[3]);
};

const flume: Draw = (p, w, v, f, W, D, z) => {
  pool(p, w, v, 4, D - 34, W - 4, D - 4, z, f, block(4, D - 34, W - 4, D - 4));
  // A hill of rock, with the slope down into the water.
  const rock = w === 2 ? R.tile : w === 4 ? R.tile : R.stone;
  const hill = (x: number, y: number) => max(0, 42 * (1 - (abs(x - 24) / (W - 48)) ** 1.5) * (1 - (y / (D - 26)) ** 3) - hash(x >> 2, y >> 2, v) * 3);
  p.field(5, W - 22, 4, D - 30, (x, y) => (hill(x, y) < 1 ? NaN : z + hill(x, y)), 44, (x, y, d) => (d >= hill(x, y) ? 0 : hash(x >> 1, (y >> 1) + d, v) > 0.8 ? [R.foliage[3], MANA, WHITE, ROSE][w - 1] : rock[d > 18 ? 1 : d > 5 ? 2 : 3]));
  p.cast(6, 5, z, W - 30, D - 32, z + 28);
  plant(p, w, W - 14, 12, v, z, f);
  const way = (t: number): Spot => [22 + sin(t * 2) * 5, 8 + t * (D - 30), z + 41 * (1 - t) ** 1.25 + 3];
  chute(p, way, 150, 5, hue(w, v), f);
  for (let i = 0; i < 60; i++) p.dot(26 + (hash(i, f, 1) - 0.5) * 24, D - 24 + hash(i, f, 2) * 8, z + 3 + hash(i, f, 3) * 12, i % 3 ? WHITE : R.water[5]);
  const logs: Spot[] = [way([0.1, 0.45, 0.8, 0.98][f % 4]), [W - 28 - f * 5, D - 15, z + 1]];
  logs.forEach(([x, y, h], i) => {
    p.box(round(x) - 4, round(y) - 6, h, round(x) + 4, round(y) + 6, h + 4, R.wood, 2, (q, a) => (q !== "top" && a % 5 === 0 ? R.wood[1] : 0));
    for (const e of [-3, 3]) seat(p, w, i * 2 + e + v, x, y + e, h + 3);
  });
  p.box(W - 20, D - 36, z, W - 5, D - 28, z + 3, WOOD[w], 2);
  folk(p, w, v + 1, W - 12, D - 32, z + 3, f);
};

const maze: Draw = (p, w, v, f, W, D, z) => {
  const n = 7;
  const cell = floor((W - 6) / n);
  // Walls of a small maze, row by row.
  const open = ["1111111", "1010001", "1011101", "1000101", "1110101", "1000001", "1101111"];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const [x, y] = [3 + i * cell, 3 + j * cell];
    if (open[v % 2 ? n - 1 - i : j][v % 2 ? j : i] === "1") p.box(x, y, z, x + cell, y + cell, z + 9, R.foliage, 2, (q, a, b) => (hash(a, b, v + (q === "top" ? 1 : 5)) > 0.84 ? (w === 2 ? MANA : w === 3 ? WHITE : w === 4 ? ROSE : R.foliage[4]) : 0));
    else if (hash(i, j, v) > 0.6) folk(p, w, i + j, x + cell / 2, y + cell / 2, z, f, i % 2 === 0);
  }
  tower(p, w, v, round(W / 2), round(D / 2), z, 4, 20, f);
};

const planes: Draw = (p, w, v, f, W, D, z) => {
  const [cx, cy] = [W / 2, D / 2];
  p.turn(cx, cy, z, z + 6, (t) => 10 - t * 4, hue(w, v), 2.4, (_t, q) => (floor((q + 1) * 5) % 2 ? WHITE : 0));
  const all = Array.from({ length: 6 }, (_, i) => { const g = ((i + f / 4) / 6) * PI * 2; return { i, g, x: cx + cos(g) * 18, y: cy + sin(g) * 18, h: z + 20 + sin(i * 2 + f * 1.57) * 5 }; }).sort((a, b) => a.x + a.y - b.x - b.y);
  const draw = ({ i, g, x, y, h }: (typeof all)[number]) => {
    p.line([cx, cy, z + 24], [x, y, h], R.stone[3]);
    const c = HUES[w][(i + v) % 4];
    const [tx, ty] = [-sin(g), cos(g)];
    // Wings across, a body along the way it flies.
    for (let q = -6; q <= 6; q += 0.5) p.dot(x + cos(g) * q, y + sin(g) * q, h + 1, abs(q) > 5 ? WHITE : c[3]);
    for (let q = -5; q <= 5; q += 0.5) orb(p, x + tx * q, y + ty * q, h - 1, 2 - max(0, -q) * 0.25, c, 2.4);
    orb(p, x + tx * 5, y + ty * 5, h, 1.2, GILT, 3);
    orb(p, x, y, h + 2, 1.3, [R.sand[3], R.sand[4], R.sand[4]], 1);
  };
  all.filter((q) => q.x + q.y < cx + cy).forEach(draw);
  p.turn(cx, cy, z + 6, z + 26, () => 2.6, STEELS[w], 2.4);
  orb(p, cx, cy, z + 25, 4, GILT, 2.6);
  all.filter((q) => q.x + q.y >= cx + cy).forEach(draw);
};

const circus: Draw = (p, w, v, f, W, D, z) => {
  const [cx, cy] = [W / 2, D / 2 - 2];
  const c = hue(w, v);
  const stripe = (q: number) => floor((q + 1) * 6) % 2 === 0;
  p.turn(cx, cy, z, z + 20, () => 24, c, 2.4, (_t, q) => (stripe(q) ? R.plaster[q > 0.3 ? 1 : 2] : 0));
  p.turn(cx, cy, z + 20, z + 48, (t) => 27 * (1 - t) ** 1.35 + 1, c, 2.6, (t, q) => (t < 0.05 ? GOLD : stripe(q) ? R.plaster[q > 0.4 ? 1 : 3] : 0));
  p.post(round(cx), round(cy), z + 46, z + 62, WOOD[w], 2);
  p.cloth(cy, cx + 1, cx + 12, z + 54, z + 61, (u, q) => (abs(q - 3) < 4 - u * 0.3 + (u + f) % 2 ? c[2] : 0));
  // The way in, held open.
  const y = cy + 24;
  p.cloth(y, cx - 9, cx + 9, z, z + 19, (u, q) => (abs(u - 8.5) < 7 - q * 0.32 ? (q < 13 && hash(u, q, f) > 0.97 ? GOLD : R.bark[0]) : 0));
  garland(p, [cx - 26, cy + 14, z + 20], [cx + 26, cy + 26, z + 20], 6, w, v, true);
  folk(p, w, v, cx - 14, D - 5, z, f);
  folk(p, w, v + 1, cx + 16, D - 4, z, f, true);
};

const balloons: Draw = (p, w, v, f) => {
  p.box(-5, -4, 0, 5, 4, 8, WOOD[w], 2, (q, a) => (q !== "top" && a % 4 === 0 ? hue(w, v)[2] : 0));
  for (let i = 0; i < 8; i++) {
    const [x, y, h] = [cos(i * 2.4) * 5 + sin(f * 1.57 + i) * 0.8, sin(i * 2.4) * 3, 22 + ((i * 5) % 13)];
    p.line([0, 0, 8], [x, y, h], R.stone[4]);
    orb(p, x, y, h, 3, HUES[w][(i + v) % 4], 2.8, (t, q) => (t > 0.6 && q < -0.2 && q > -0.6 ? WHITE : 0));
  }
};
const stand = (art: readonly string[]): Draw => (p, w, v, f) => {
  p.box(-7, -5, 0, 7, 5, 9, WOOD[w], 2, (q, a) => (q !== "top" && abs(a) % 4 < 2 ? hue(w, v)[2] : 0));
  folk(p, w, v, 0, -3, 1, f);
  for (const x of [-6, 5]) p.post(x, 4, 9, 22, WOOD[w], 2);
  drape(p, hue(w, v), -8, -6, 8, 6, 26, w);
  board(p, art, INK, 0, 0, 27 + (f % 4 === 0 ? 1 : 0));
};
const arcade: Draw = (p, w, v, f, W, D, z) => {
  const top = house(p, w, v, 4, 4, W - 5, D - 9, z, 20, f, "gd", 9);
  // A machine full of toys beside the door.
  p.box(W - 14, D - 9, z, W - 4, D - 3, z + 5, hue(w, v), 2);
  p.box(W - 14, D - 9, z + 5, W - 4, D - 3, z + 14, R.water, 3, (q, a, b) => (q === "top" ? hue(w, v)[3] : b < z + 9 ? [hue(w, 0)[3], GOLD, R.sakura[4], WHITE][(a * 3 + (b >> 1)) % 4] : R.water[5]));
  for (let i = 0; i < 9; i++) p.dot(5 + i * 2.6, D - 8, z + 19, bulb(w, i, f));
  board(p, ART.bear, INK, W / 2 - 3, D / 2, top + 3);
  folk(p, w, v, 6, D - 3, z, f);
};

export const ridesOf = (_w: World): Family => ({
  gate: kind("funfair gate", [4, 1], 74, gateway(ART.star)),
  wheel: kind("Ferris wheel", [5, 2], 102, wheel),
  coaster: kind("roller coaster", [7, 5], 88, coaster),
  carousel: kind("carousel", [3, 3], 66, carousel),
  ghosts: kind("haunted house", [4, 3], 88, ghosts),
  swings: kind("flying chairs", [3, 3], 82, swings),
  ship: kind("swinging ship", [4, 2], 82, ship),
  bumpers: kind("bumper cars", [4, 3], 60, bumpers),
  drop: kind("drop tower", [2, 2], 118, drop),
  cups: kind("spinning teacups", [3, 3], 40, cups),
  train: kind("little train", [5, 4], 60, train),
  helter: kind("lighthouse slide", [2, 2], 84, helter),
  flume: kind("log ride", [5, 4], 72, flume),
  maze: kind("garden maze", [4, 4], 56, maze),
  planes: kind("flying carts", [3, 3], 52, planes),
  circus: kind("circus tent", [4, 4], 78, circus),
  arcade: kind("claw machine hall", [2, 2], 66, arcade),
  floss: kind("candy floss stand", [1, 1], 48, stand(ART.floss)),
  balloons: kind("balloon stand", [1, 1], 48, balloons),
  prizes: kind("prize stand", [1, 1], 48, stand(ART.bear)),
});
