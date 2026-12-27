import { hash } from "../noise";
import { R } from "../palette";
import type { Pen } from "../piece";
import { orb } from "./glade";
import { BIRDS, folk, gateway, PAW, see, ZOO, type Draw, type Kind } from "./leisure";
import { hue, light, MANA, oval, plant, pool, rail, ROSE, WHITE, WOOD, type World } from "./worlds";

/** One great zoo behind a single fence: all enclosures side by side, with paths between them for the visitors. */

const { floor, round, sin, cos, PI, sqrt, max } = Math;

type Look = "wet" | "rock" | "meadow" | "sand";
const LOOKS: Record<World, Look[]> = {
  1: ["meadow", "rock", "rock", "meadow", "sand", "meadow", "wet", "wet"],
  2: ["rock", "rock", "wet", "meadow", "meadow", "sand", "wet", "meadow"],
  3: ["sand", "meadow", "meadow", "rock", "meadow", "rock", "meadow", "wet"],
  4: ["rock", "wet", "wet", "rock", "wet", "wet", "sand", "wet"],
};
const TURF: Record<Look, (w: World, n: number) => number> = {
  meadow: (_w, n) => (n > 0.9 ? R.grass[5] : n > 0.55 ? R.grass[4] : R.grass[3]),
  wet: (_w, n) => (n > 0.6 ? R.grass[4] : R.grass[3]),
  rock: (_w, n) => (n > 0.8 ? R.grass[4] : n > 0.4 ? R.stone[3] : R.stone[2]),
  sand: (_w, n) => (n > 0.7 ? R.sand[4] : n > 0.2 ? R.sand[3] : R.sand[2]),
};

/** A cage as round as a dome, with trees and birds in it. */
function dome(p: Pen, w: World, v: number, x: number, y: number, z: number, r: number, f: number): void {
  plant(p, w, x - 3, y - 6, v, z, f);
  plant(p, w, x + 7, y, v + 1, z, f);
  BIRDS[w].forEach((s, i) => see(p, s, v + i, x + [-10, 8, 0][i], y + [2, 6, 10][i], z + [14, 24, 1][i], f + i, i === 1));
  const h = r * 1.6;
  const at = (t: number) => r * sqrt(max(0, 1 - max(0, t - 0.3) ** 2 / 0.49));
  for (let i = 0; i < 12; i++) for (let t = 0; t < 1; t += 0.015) {
    const g = (i / 12) * PI * 2;
    p.dot(x + cos(g) * at(t), y + sin(g) * at(t), z + t * h, cos(g) + sin(g) > 0 ? WOOD[w][3] : WOOD[w][1]);
  }
  for (const t of [0.02, 0.3, 0.55, 0.78]) for (let g = 0; g < PI * 2; g += 0.025) p.dot(x + cos(g) * at(t), y + sin(g) * at(t), z + t * h, cos(g) + sin(g) > 0 ? hue(w, v)[3] : hue(w, v)[1]);
  orb(p, x, y, z + h, 2.4, hue(w, v), 3);
}

/** One enclosure of the great zoo, from corner to corner. */
function home(p: Pen, w: World, v: number, of: number, x0: number, y0: number, x1: number, y1: number, z: number, f: number): void {
  const look = LOOKS[w][of];
  const [cx, cy, W, D] = [(x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0];
  p.field(x0, x1, y0, y1, () => z + 1, 1, (x, y) => TURF[look](w, hash(x >> 1, y >> 1, of * 7 + v)));
  rail(p, w, of, "x", y0 + 1, x0, x1, z, 8);
  rail(p, w, of, "y", x0 + 1, y0, y1, z, 8);
  if (look === "wet") pool(p, w, v, x0 + 5, y0 + 4, x1 - 5, y1 - 7, z, f, oval(cx, cy - 1, W / 2 - 6, D / 2 - 6));
  else {
    pool(p, w, v, x1 - 24, y0 + 5, x1 - 5, y0 + 21, z - 1, f, oval(x1 - 14, y0 + 13, 9, 7));
    if (look === "rock") for (const [a, b, r] of [[14, 12, 9], [25, 10, 6], [12, 23, 5]]) orb(p, x0 + a, y0 + b, z, r, w === 2 ? R.bark : w === 4 ? R.tile : R.stone, 2.2, (t, q) => (hash(round(q * 7), round(t * 7), of) > 0.86 ? [R.foliage[3], MANA, WHITE, ROSE][w - 1] : 0));
    else for (const [a, b] of [[10, 9], [22, 7]]) plant(p, w, x0 + a, y0 + b, v + of + a, z, f);
  }
  const s = ZOO[w][of];
  const spots = look === "wet" ? [[0.3, 0.32], [0.68, 0.38], [0.42, 0.62], [0.74, 0.7]] : [[0.62, 0.42], [0.28, 0.55], [0.8, 0.62], [0.48, 0.76]];
  spots.forEach(([a, b], q) => see(p, s, v + q, x0 + W * a, y0 + D * b, look === "wet" && q < 3 ? z - 2 : z + 1, f + q, q % 2 === 1));
  rail(p, w, of, "x", y1 - 2, x0, x1, z, 8);
  rail(p, w, of, "y", x1 - 2, y0, y1, z, 8);
  // A sign tells who lives here.
  p.box(round(cx) - 5, y1 - 2, z, round(cx) + 5, y1, z + 9, WOOD[w], 2, (q, i, j) => (q !== "top" && j > z + 2 && j < z + 8 && i > cx - 4 && i < cx + 4 ? hue(w, of)[3] : 0));
}

/** All enclosures of a zoo in even columns and rows. With nine places the one in the middle is the dome of the birds. */
const great = (cols: number, rows: number): Draw => (p, w, v, f, W, D, z) => {
  const [walk, front] = [11, 24];
  const [cw, ch] = [floor((W - 8 - walk * (cols - 1)) / cols), floor((D - front - 4 - walk * (rows - 1)) / rows)];
  rail(p, w, v, "x", 1, 1, W - 1, z, 13);
  rail(p, w, v, "y", 1, 1, D - 1, z, 13);
  let of = v * 2;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const [x, y] = [4 + i * (cw + walk), 4 + j * (ch + walk)];
    if (cols * rows === 9 && i === 1 && j === 1) {
      dome(p, w, v, x + cw / 2, y + ch / 2, z, Math.min(cw, ch) / 2 - 2, f);
    } else home(p, w, v, of++ % 8, x, y, x + cw, y + ch, z, f);
    if (i < cols - 1) {
      folk(p, w, v + i + j * 2, x + cw + 5, y + ch * 0.45, z, f, true);
      light(p, w, x + cw + 5, y + ch - 3, z + 9, i + j);
      p.post(x + cw + 5, y + ch - 3, z, z + 9, WOOD[w], 2);
    }
    if (j < rows - 1) folk(p, w, v + i * 2 + j + 1, x + cw * (0.25 + 0.2 * i), y + ch + 6, z, f, i % 2 === 0);
  }
  const y = D - 15;
  for (const [a, k] of [[0.12, 0], [0.26, 1], [0.76, 2], [0.9, 3]]) folk(p, w, v + k, W * a, y, z, f + k, k % 2 === 0);
  for (const a of [0.04, 0.34, 0.66]) plant(p, w, W * a + 3, D - 11, v + round(a * 9), z, f);
  rail(p, w, v, "y", W - 3, 1, D - 1, z, 9);
  // The near fence leaves the way in open.
  const mid = floor(W / 2) - 32;
  rail(p, w, v, "x", D - 3, 1, mid, z, 9);
  rail(p, w, v, "x", D - 3, mid + 64, W - 1, z, 9);
  gateway(PAW, () => R.foliage)(p.moved(mid, D - 16), w, v, f, 64, 16, z);
};

export const GREAT_ZOOS: Record<string, Kind> = {
  zoo: { name: "zoo", size: [8, 7], high: 78, draw: great(2, 2) },
  great: { name: "large zoo", size: [11, 9], high: 80, draw: great(3, 2) },
  safari: { name: "safari park", size: [14, 12], high: 96, draw: great(3, 3) },
};
