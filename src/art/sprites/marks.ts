import type { Sprite } from "../canvas";
import { FIRE, MARK, PAPER_LIT, R } from "../palette";
import type { Pen } from "../piece";
import { streetLamp } from "./ages";
import { draw, shrub, smoke, tree } from "./homes";

/** Landmarks that each age after Edo leaves behind. */

const MINT = MARK[3];
const ground = (p: Pen, w: number, d: number, lawn = false) =>
  p.box(0, 0, 0, w, d, 2, R.stone, 3, (f, a, z) => (f === "top" ? (lawn && a > 5 && a < w - 5 && z > 5 && z < d - 5 ? R.grass[(a * 7 + z * 3) % 11 ? 3 : 4] : a % 8 === 0 || z % 8 === 0 ? R.stone[2] : 0) : 0));

/** Palace of glass and iron for the great exhibition. */
export const expo = (v: number, mirror: boolean): Sprite =>
  draw("building.expo", [5, 4], 110, mirror, [[40, 60, 20, 60], [14, 60, 10, 30], [66, 60, 10, 30]], (p) => {
    ground(p, 80, 64, true);
    const iron = v ? R.lacquer : R.water;
    const pane = (every: number) => (f: string, a: number, z: number) => (f === "top" ? 0 : z % 9 < 1 || (a + 80) % every < 1 ? iron[2] : (a * 3 + z * 5) % 17 < 4 ? PAPER_LIT[2] : R.water[(a + z) % 13 < 5 ? 5 : 4]);
    const vault = (x0: number, x1: number, y0: number, y1: number, z0: number, h: number) => {
      const [cy, ry] = [(y0 + y1) / 2, (y1 - y0) / 2];
      p.box(x0, y0, 2, x1, y1, z0, R.water, 4, pane(6));
      p.field(x0, x1, y0, y1, (_x, y) => z0 + h * Math.sqrt(Math.max(0, 1 - ((y + 0.5 - cy) / ry) ** 2)), z0, (x, y, d) => (d ? ((x + 80) % 6 < 1 ? iron[2] : R.water[4]) : (x + 80) % 6 < 1 || Math.abs(y - cy) < 0.6 ? iron[3] : R.water[(x * 5 + y * 3) % 19 < 4 ? 5 : 4]));
    };
    vault(6, 74, 10, 40, 20, 14);
    // The dome in the middle, with a flag.
    p.turn(40, 34, 2, 34, () => 16, R.water, 4, (t, q) => (Math.abs((q * 8) % 1) < 0.14 || t % 0.26 < 0.03 ? iron[2] : 0));
    p.turn(40, 34, 34, 54, (t) => 16 * Math.sqrt(Math.max(0, 1 - t * t)) + 0.5, R.water, 4.6, (t, q) => (Math.abs((q * 8) % 1) < 0.14 || Math.abs(t - 0.5) < 0.03 ? iron[3] : 0));
    p.turn(40, 34, 54, 60, () => 2, R.plaster, 3);
    p.post(40, 34, 60, 76, R.wood, 2);
    p.cloth(34, 41, 53, 68, 76, (u, z) => ((u - 6) ** 2 + (z - 4) ** 2 < 7 ? R.lacquer[2] : R.plaster[3]));
    p.box(32, 48, 2, 48, 54, 18, R.plaster, 3, (f, a, z) => (f !== "top" && a > 35 && a < 45 && z < 14 ? R.bark[1] : 0));
    for (const x of [10, 22, 58, 70]) tree(p, x, 56, x);
    for (const x of [30, 50]) streetLamp(p, x, 60, 1);
  });

/** Lattice tower that sends the radio, painted red and white. */
export const radiotower = (v: number, mirror: boolean): Sprite =>
  draw("building.radiotower", [4, 4], 230, mirror, [[32, 32, 78, 60], [32, 32, 130, 40], [32, 60, 12, 40]], (p) => {
    ground(p, 64, 64);
    p.box(20, 18, 2, 46, 46, 14, R.plaster, 3, (f, a, z) => (f !== "top" && z > 4 && z < 11 && a % 6 > 1 ? PAPER_LIT[1] : 0));
    const paint = (z: number) => (Math.floor(z / 22) % 2 ? R.plaster[3] : (v ? R.lamp : R.lacquer)[v ? 1 : 3]);
    // The four legs bend in towards the top.
    const half = (z: number) => 2.4 + 24 * Math.pow(1 - Math.min(1, (z - 2) / 160), 2.2);
    const c = 32;
    const legs = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
    const at = (q: number[], z: number): [number, number, number] => [c + q[0] * half(z), c + q[1] * half(z), z];
    const floors = [2, 14, 27, 40, 52, 64, 75, 86, 97, 108, 119, 130, 142, 154];
    for (const [i, z] of floors.entries()) {
      const up = floors[i + 1] ?? 164;
      // Back faces first, then the two that are seen.
      for (const [a, b] of [[0, 1], [0, 2], [2, 3], [1, 3]]) {
        if (z > 14) p.line(at(legs[a], z), at(legs[b], up), paint(z));
        if (z > 14) p.line(at(legs[b], z), at(legs[a], up), paint(z));
        p.line(at(legs[a], up), at(legs[b], up), paint(z));
      }
      for (const q of legs) for (const o of [0, 1]) {
        const [x, y, h] = at(q, z);
        const [x1, y1, h1] = at(q, up);
        p.line([x + o, y, h], [x1 + o, y1, h1], paint(z));
      }
      if (z === 64 || z === 130) {
        const r = half(z) + (z === 64 ? 5 : 3);
        p.box(Math.round(c - r), Math.round(c - r), z + 4, Math.round(c + r), Math.round(c + r), z + 12, R.plaster, 3, (f, a, h) => (f !== "top" && h > z + 6 && h < z + 10 && a % 4 ? PAPER_LIT[2] : 0));
      }
    }
    p.turn(c, c, 164, 200, (t) => 2 - t * 1.4, R.lacquer, 2.6, (t) => (Math.floor(t * 5) % 2 ? R.plaster[3] : 0));
    p.dot(c, c, 201, FIRE[1]);
    for (const [x, y] of [[8, 56], [54, 56], [56, 10]]) shrub(p, x, y, 4);
    streetLamp(p, 14, 58, 2);
  }, { room: 6 });

/** Ferris wheel whose cabins glow in the evening. */
export const wheel = (v: number, mirror: boolean): Sprite =>
  draw("building.wheel", [5, 3], 150, mirror, [[40, 24, 62, 90], [40, 40, 12, 40]], (p, f) => {
    ground(p, 80, 48, true);
    p.box(28, 30, 2, 52, 40, 16, R.plaster, 3, (q, a, z) => (q !== "top" && z > 5 && z < 13 && a % 7 > 1 ? PAPER_LIT[1] : z === 15 ? R.lacquer[2] : 0));
    const [cx, cy, cz, r] = [40, 20, 64, 48];
    const leg = (y: number) => {
      for (const s of [-1, 1]) for (const o of [0, 1, 2]) p.line([cx + s * 24 + o, y, 2], [cx + o, y, cz], R.plaster[o ? 3 : 1]);
    };
    leg(cy - 5);
    const n = 16;
    const turn = (f / 8 / n) * Math.PI * 2;
    const rim = (y: number, rad: number, slot: number) => {
      for (let i = 0; i < 48; i++) {
        const [a, b] = [(i / 48) * Math.PI * 2, ((i + 1) / 48) * Math.PI * 2];
        p.line([cx + Math.cos(a) * rad, y, cz + Math.sin(a) * rad], [cx + Math.cos(b) * rad, y, cz + Math.sin(b) * rad], slot);
      }
    };
    rim(cy - 2, r, R.stone[3]);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + turn;
      p.line([cx, cy, cz], [cx + Math.cos(a) * r, cy, cz + Math.sin(a) * r], i % 2 ? R.stone[3] : MARK[(i / 2) % MARK.length]);
    }
    rim(cy + 2, r, R.plaster[3]);
    rim(cy + 2, r - 8, v ? MARK[0] : MINT);
    const hues = [R.lacquer, R.lamp, R.foliage, R.water, R.sakura];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + turn;
      const [x, z] = [Math.round(cx + Math.cos(a) * r), Math.round(cz + Math.sin(a) * r)];
      p.box(x - 3, cy, z - 7, x + 4, cy + 6, z, hues[(i + v) % 2 ? 0 : (i / 2) % 5 | 0], 2, (q, _u, h) => (q !== "top" && h > z - 5 && h < z - 1 ? PAPER_LIT[2] : 0));
    }
    p.turn(cx, cy + 4, cz - 4, cz + 4, () => 4, R.lacquer, 3);
    leg(cy + 9);
    for (const x of [8, 72]) tree(p, x, 40, x + v);
    streetLamp(p, 20, 44, 3);
    streetLamp(p, 60, 44, 3);
  }, { frames: 8, fps: 6, room: 14 });

/** Rocket on its pad, with the tower that fills it. */
export const rocket = (v: number, mirror: boolean): Sprite =>
  draw("building.rocket", [5, 5], 190, mirror, [[40, 46, 20, 80], [16, 66, 8, 26], [64, 66, 8, 26]], (p, f) => {
    ground(p, 80, 80);
    p.turn(42, 42, 2, 8, () => 28, R.tile, 2, (t, q) => (t > 0.9 ? 0 : Math.floor((q + 1) * 12) % 2 ? FIRE[1] : R.bark[0]));
    // Tower of the crew.
    for (let z = 8; z < 122; z += 12) {
      for (const [a, b] of [[[10, 20], [22, 20]], [[10, 20], [10, 32]], [[10, 32], [22, 32]], [[22, 20], [22, 32]]]) {
        p.line([a[0], a[1], z], [b[0], b[1], z + 12], R.stone[2]);
        p.line([a[0], a[1], z + 12], [b[0], b[1], z + 12], R.stone[3]);
      }
      for (const [x, y] of [[10, 20], [22, 20], [10, 32], [22, 32]]) p.line([x, y, z], [x, y, z + 12], R.stone[1]);
    }
    p.box(8, 18, 120, 25, 34, 124, R.stone, 3);
    p.box(22, 26, 92, 36, 31, 97, R.plaster, 2);
    const hull = v ? R.lamp : R.plaster;
    // Fins, hull and nose.
    for (const [x, y] of [[-15, 0], [0, -15]]) p.line([42 + x, 42 + y, 8], [42 + x / 2, 42 + y / 2, 40], R.lacquer[2]);
    p.turn(42, 42, 8, 16, (t) => 5 + t * 3, R.tile, 2);
    p.turn(42, 42, 16, 112, (t) => 11 + Math.sin(t * Math.PI) * 2.4, hull, 3, (t, q) => (Math.abs(t - 0.08) < 0.03 || Math.abs(t - 0.86) < 0.02 ? R.lacquer[2] : Math.hypot((t - 0.7) * 9, (q + 0.2) * 5) < 0.55 ? R.water[3] : Math.hypot((t - 0.7) * 9, (q + 0.2) * 5) < 0.8 ? R.tile[2] : Math.abs(t - 0.4) < 0.1 && Math.abs(q + 0.2) < 0.1 ? R.lacquer[2] : 0));
    p.turn(42, 42, 112, 142, (t) => 11 * Math.sqrt(Math.max(0, 1 - t ** 1.7)) + 0.4, R.lacquer, 2.8);
    for (const [x, y] of [[14, 6], [6, 14]]) for (let i = 0; i < 9; i++) p.line([42 + x * (1 + i / 14), 42 + y * (1 + i / 14), 8], [42 + x * 0.72, 42 + y * 0.72, 44 - i * 3], R.lacquer[x > y ? 1 : 3]);
    p.dot(42, 42, 143, f % 2 ? FIRE[1] : FIRE[2]);
    smoke(p, 60, 50, 10, f);
    smoke(p, 24, 58, 10, f + 2);
    p.box(56, 60, 2, 76, 74, 16, R.plaster, 3, (q, a, z) => (q !== "top" && z > 7 && z < 13 && a % 6 > 1 ? R.water[4] : 0));
    p.turn(66, 66, 16, 22, (t) => 3 + t * 4, R.plaster, 3.4);
    for (const [x, y] of [[8, 72], [44, 75], [74, 50]]) streetLamp(p, x, y, 4);
  }, { frames: 4, fps: 3, room: 6 });
