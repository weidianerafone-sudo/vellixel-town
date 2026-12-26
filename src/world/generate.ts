import { fbm, hash } from "../art/noise";
import { footprintOf, type SpriteKey } from "../art/registry";
import { claimed } from "./edit";
import { Mat, type Placed, type World } from "./types";

/** Highest terrace the generator builds. Players may go higher. */
const MAX_LEVEL = 4;

type Point = [number, number];

/** Tiles along each side of a new island. */
export const SIZE = 384;
/** The first islands were this large. They still open, and grow the same as ever. */
export const OLD_SIZE = 192;
/** Where the shrine, the pond and the hamlet lie: all of them were laid out on the small island, which now sits inside the large one. */
export const shiftOf = (size: number): Point => (size > OLD_SIZE ? [72, 52] : [0, 0]);

/** Nothing asks about a line further away than this many tiles. */
const REACH = 5;

/** Distance from a point to a polyline, or Infinity beyond REACH. */
function toLine(x: number, y: number, line: Point[]): number {
  let best = Infinity;
  for (let i = 0; i < line.length - 1; i++) {
    const [ax, ay] = line[i];
    const [bx, by] = line[i + 1];
    if (x < Math.min(ax, bx) - REACH || x > Math.max(ax, bx) + REACH || y < Math.min(ay, by) - REACH || y > Math.max(ay, by) + REACH) continue;
    const k = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
    const d = Math.hypot(x - ax - (bx - ax) * k, y - ay - (by - ay) * k);
    if (d < best) best = d;
  }
  return best > REACH ? Infinity : best;
}

/** Index of the polyline point nearest to a tile. */
function nearest(x: number, y: number, line: Point[]): number {
  let best = 0;
  for (let i = 1; i < line.length; i++)
    if (Math.hypot(x - line[i][0], y - line[i][1]) < Math.hypot(x - line[best][0], y - line[best][1])) best = i;
  return best;
}

/** Catmull-Rom through the control points, so streams and paths bend instead of kinking. */
function curve(points: Point[]): Point[] {
  const out: Point[] = [];
  const at = (i: number) => points[Math.max(0, Math.min(points.length - 1, i))];
  for (let i = 0; i < points.length - 1; i++)
    for (let s = 0; s < 8; s++) {
      const t = s / 8;
      const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
      const f = (k: 0 | 1) =>
        0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t ** 3);
      out.push([f(0), f(1)]);
    }
  out.push(points[points.length - 1]);
  return out;
}

const SHRINE: Point = [93, 75];
interface River {
  line: Point[];
  /** Half its width at the spring, on the way and at the sea. */
  wide: [number, number, number];
}
const VALLEY: Point[] = [[62, 48], [66, 60], [61, 74], [70, 88], [66, 102], [77, 116], [76, 132], [86, 146], [84, 160]];
const SMALL_RIVERS: River[] = [{ line: curve([...VALLEY, [92, 190]]), wide: [3.4, 1.45, 1.45] }];
const LARGE_RIVERS: River[] = [
  { line: curve([[54, 2], [58, 12], [51, 28], ...VALLEY, [70, 182], [82, 206], [70, 232], [84, 262], [78, 300], [84, 332]]), wide: [2.2, 1.7, 4.6] },
  { line: curve([[203, -14], [212, 6], [204, 34], [226, 66], [214, 98], [232, 128], [218, 160], [226, 192], [208, 224], [216, 262], [204, 300]]), wide: [2, 2.6, 4.8] },
];
const LAKES: [x: number, y: number, rx: number, ry: number][] = [[8, 182, 17, 11], [150, 236, 15, 10], [262, 96, 12, 9], [20, 62, 10, 7], [170, 36, 11, 7]];
const WALK: Point[] = [[91, 77], [91, 88], [97, 98], [97, 112], [101, 126], [99, 140], [106, 152], [108, 184]];
const PATH = curve(WALK);
/** The old highways, from coast to coast. */
const HIGHWAYS = [
  curve([[108, 184], [114, 214], [108, 246], [118, 276], [112, 318]]),
  curve([[100, 137], [84, 141], [62, 150], [36, 146], [4, 154], [-26, 148], [-56, 156]]),
  curve([[135, 142], [160, 147], [188, 142], [214, 148], [242, 144], [286, 150]]),
  curve([[132, 97], [156, 92], [182, 98], [206, 90], [236, 94], [256, 74]]),
];
const SIDE_PATH = curve([[97, 103], [108, 100], [120, 96], [132, 97]]);
const LANE = curve([[100, 135], [106, 142], [115, 144], [126, 144], [135, 142]]);
/** Level ground for the hamlet, and the strip before it where trees would hide the houses. */
const HAMLET = { x0: 107, y0: 133, x1: 137, y1: 148, level: 1 };
const PADDIES = { x0: 104, y0: 106, x1: 136, y1: 131, level: 1 };
const POND: [number, number, number, number] = [111, 82, 6.5, 4.6];

export function makeIsland(size = SIZE): World {
  const large = size > OLD_SIZE;
  const [sx, sy] = shiftOf(size);
  const n = size * size;
  const mat = new Uint8Array(n);
  const level = new Uint8Array(n);
  const fixed = new Uint8Array(n);
  const taken = new Uint8Array(n);
  const id = (i: number, j: number) => j * size + i;
  /** `x` and `y` are places in the layout, `i` and `j` tiles of the map. */
  const each = (fn: (k: number, x: number, y: number, i: number, j: number) => void) => {
    for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) fn(id(i, j), i + 0.5 - sx, j + 0.5 - sy, i, j);
  };
  const at = (x: number, y: number) => id(Math.floor(x) + sx, Math.floor(y) + sy);

  const height = new Float32Array(n);
  const shape = (k: number, x: number, y: number) => {
    const wx = x + (fbm(x * 0.026, y * 0.026, 11) - 0.5) * 46;
    const wy = y + (fbm(x * 0.026, y * 0.026, 13) - 0.5) * 46;
    const r = (Math.abs((wx - 96) / 80) ** 2.4 + Math.abs((wy - 95) / 78) ** 2.4) ** (1 / 2.4);
    const bay = Math.max(0, 1 - Math.hypot((x - 168) / 26, (y - 112) / 15)) * 0.5 + Math.max(0, 1 - Math.hypot((x - 34) / 13, (y - 138) / 24)) * 0.42;
    let d = r + bay + (fbm(x * 0.05, y * 0.05, 21) - 0.5) * 0.22;
    for (const [ix, iy, ir] of [[172, 146, 7], [28, 166, 6], [180, 60, 5]])
      d = Math.min(d, (Math.hypot(x - ix, y - iy) / ir) * 0.95 + (fbm(x * 0.2, y * 0.2, 23) - 0.5) * 0.5);
    const islet = d < r + bay - 0.12 && r > 0.98;
    const front = (x + y) / (2 * size);
    const beach = islet ? 0.36 : 0.035 + Math.max(0, fbm(x * 0.03, y * 0.03, 25) - 0.35) * 0.3 + Math.max(0, front - 0.5) * 0.08;
    mat[k] = d > 0.95 ? Mat.Water : d > 0.95 - beach ? Mat.Sand : Mat.Grass;
    // Terraces stretch across the screen and step down towards the viewer, so most cliffs show their face.
    height[k] = (0.88 - d) * 2.8 + (fbm((x - y) * 0.011 + 7, (x + y) * 0.026, 27, 2) - 0.5) * 4.6 + (0.55 - front) * 5;
  };
  /** Mountains at the back, wide plains to build on in front of them, and a hill here and there. */
  const shapeLarge = (k: number, x: number, y: number, i: number, j: number) => {
    const wx = i + (fbm(x * 0.017, y * 0.017, 11) - 0.5) * 58;
    const wy = j + (fbm(x * 0.017, y * 0.017, 13) - 0.5) * 58;
    let d = (Math.abs((wx - 192) / 184) ** 3.2 + Math.abs((wy - 192) / 184) ** 3.2) ** (1 / 3.2) + (fbm(x * 0.045, y * 0.045, 21) - 0.5) * 0.13;
    for (const [bx, by, rx, ry] of [[372, 262, 46, 24], [20, 300, 34, 40], [262, 376, 40, 26], [14, 120, 26, 34]]) d += Math.max(0, 1 - Math.hypot((i - bx) / rx, (j - by) / ry)) * 0.3;
    const main = d;
    for (const [ix, iy, ir] of [[364, 342, 9], [30, 352, 10], [370, 40, 8], [362, 262, 6], [16, 296, 6]]) d = Math.min(d, (Math.hypot(i - ix, j - iy) / ir) * 0.95 + (fbm(x * 0.2, y * 0.2, 23) - 0.5) * 0.5);
    const front = (i + j) / (2 * size);
    const beach = d < main - 0.05 && main > 0.98 ? 0.36 : 0.018 + Math.max(0, fbm(x * 0.03, y * 0.03, 25) - 0.35) * 0.14 + Math.max(0, front - 0.5) * 0.04;
    mat[k] = d > 0.95 ? Mat.Water : d > 0.95 - beach ? Mat.Sand : Mat.Grass;
    const home = Math.hypot(x - 122, y - 138);
    const ridge = Math.max(0, 0.37 - front + (fbm(x * 0.02, y * 0.02, 27) - 0.5) * 0.16) * 21;
    const hills = Math.max(0, fbm(x * 0.021, y * 0.021, 29) - 0.6) * 24 * Math.min(1, Math.max(0, home - 46) / 24);
    const shrine = Math.max(0, 1 - Math.hypot(x - 96, y - 78) / 36) * 4.4;
    height[k] = Math.min(1.3 + Math.max(ridge, shrine) + hills, (0.93 - d) * 30);
  };
  each(large ? shapeLarge : shape);

  // Drop specks: any connected patch smaller than a dozen tiles joins what surrounds it.
  const removeSpecks = (a: Uint8Array, min: number) => {
    const seen = new Uint8Array(n);
    for (let s = 0; s < n; s++) {
      if (seen[s]) continue;
      const patch = [s];
      seen[s] = 1;
      let edge = a[s];
      for (let q = 0; q < patch.length; q++) {
        const k = patch[q];
        const i = k % size;
        for (const m of [i > 0 ? k - 1 : -1, i < size - 1 ? k + 1 : -1, k - size, k + size]) {
          if (m < 0 || m >= n) continue;
          if (a[m] !== a[s]) edge = a[m];
          else if (!seen[m]) {
            seen[m] = 1;
            patch.push(m);
          }
        }
      }
      if (patch.length < min) for (const k of patch) a[k] = edge;
    }
  };
  removeSpecks(mat, 14);

  const near = (k: number, r: number, test: (m: number) => boolean) => {
    const i = k % size;
    const j = Math.floor(k / size);
    for (let b = -r; b <= r; b++)
      for (let a = -r; a <= r; a++) {
        const x = i + a;
        const y = j + b;
        if (x >= 0 && y >= 0 && x < size && y < size && test(id(x, y))) return true;
      }
    return false;
  };

  each((k) => {
    if (mat[k] !== Mat.Grass || near(k, 2, (m) => mat[m] !== Mat.Grass)) fixed[k] = 1;
    else level[k] = Math.max(0, Math.min(MAX_LEVEL, Math.floor(height[k])));
  });
  // A majority filter gives terraces long, deliberate edges.
  for (let pass = 0; pass < 4; pass++) {
    const src = level.slice();
    each((k, _x, _y, i, j) => {
      if (fixed[k] || i < 2 || j < 2 || i > size - 3 || j > size - 3) return;
      const votes = new Uint8Array(MAX_LEVEL + 1);
      for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) votes[src[id(i + a, j + b)]]++;
      level[k] = votes.indexOf(Math.max(...votes));
    });
  }

  // Flat ground for the places people built on.
  each((k, x, y) => {
    if (fixed[k] || x < 60 || x > 145 || y < 55 || y > 152) return;
    const pad = (l: number) => {
      level[k] = l;
      fixed[k] = 1;
    };
    if (Math.hypot(x - 93, (y - 75) * 1.05) < 13 || Math.hypot((x - POND[0]) / 11, (y - POND[1]) / 9) < 1) pad(3);
    else if (x > PADDIES.x0 - 3 && x < PADDIES.x1 + 3 && y > PADDIES.y0 - 3 && y < PADDIES.y1 + 3) pad(PADDIES.level);
    else if (x > HAMLET.x0 && x < HAMLET.x1 && y > HAMLET.y0 && y < HAMLET.y1) pad(HAMLET.level);
  });

  // Rivers only ever run downhill.
  for (const { line, wide } of large ? LARGE_RIVERS : SMALL_RIVERS) {
  let flow = MAX_LEVEL;
  const steps = large ? line.length * 7 : 400;
  for (let s = 0; s <= steps; s++) {
    const f = (s / steps) * (line.length - 1);
    const a = line[Math.floor(f)];
    const b = line[Math.min(line.length - 1, Math.floor(f) + 1)];
    const x = a[0] + (b[0] - a[0]) * (f % 1);
    const y = a[1] + (b[1] - a[1]) * (f % 1);
    const c = at(x, y);
    if (mat[c] === Mat.Water) break;
    if (mat[c] !== Mat.Fresh) flow = Math.min(flow, level[c]);
    const w = s < 14 ? wide[0] - s * 0.11 * (large ? 0 : 1) : wide[1] + (wide[2] - wide[1]) * (s / steps) ** 2 + fbm(s * 0.05, 3, 41) * 0.7;
    for (let j = Math.floor(y - 8); j <= y + 8; j++)
      for (let i = Math.floor(x - 8); i <= x + 8; i++) {
        const k = at(i, j);
        const d = Math.hypot(i + 0.5 - x, j + 0.5 - y);
        if (d < w + 1.6 && mat[k] !== Mat.Fresh && mat[k] === Mat.Grass) {
          level[k] = flow;
          fixed[k] = 1;
        }
        if (d < w && mat[k] !== Mat.Water && mat[k] !== Mat.Fresh) {
          mat[k] = Mat.Fresh;
          level[k] = Math.min(flow, level[k]);
        }
      }
  }
  }
  // Lakes lie flat: the ground around them is brought to one height first.
  if (large)
    for (const [lx, ly, rx, ry] of LAKES) {
      const l = level[at(lx, ly)];
      each((k, x, y) => {
        const e = Math.hypot((x - lx) / rx, (y - ly) / ry) + (fbm(x * 0.12, y * 0.12, 43) - 0.5) * 0.6;
        if (e > 1.3 || mat[k] !== Mat.Grass) return;
        level[k] = l;
        fixed[k] = 1;
        if (e < 1) mat[k] = Mat.Fresh;
      });
    }
  each((k, x, y) => {
    const e = Math.hypot((x - POND[0]) / POND[2], (y - POND[1]) / POND[3]) + (fbm(x * 0.3, y * 0.3, 43) - 0.5) * 0.5;
    if (e < 1) mat[k] = Mat.Fresh;
    if (x > PADDIES.x0 && x < PADDIES.x1 && y > PADDIES.y0 && y < PADDIES.y1 && mat[k] === Mat.Grass) mat[k] = Mat.Paddy;
    if (mat[k] === Mat.Grass || mat[k] === Mat.Paddy)
      if (toLine(x, y, PATH) < 1.25 || toLine(x, y, SIDE_PATH) < 1.1 || toLine(x, y, LANE) < 1.05 || Math.hypot((x - 91) / 3.6, (y - 78) / 2.6) < 1) mat[k] = Mat.Path;
    if (large && (mat[k] === Mat.Grass || mat[k] === Mat.Fresh) && HIGHWAYS.some((h) => toLine(x, y, h) < 1.1)) mat[k] = mat[k] === Mat.Fresh ? Mat.Board : Mat.Path;
  });

  // A path keeps each level for a while and changes it straight across, so every flight of steps is whole.
  for (const line of [PATH, SIDE_PATH, LANE]) {
    const run = line.map(([x, y]) => level[at(x, y)]);
    let held = run[0];
    let since = 0;
    for (let s = 0; s < run.length; s++) {
      const ahead = run[Math.min(run.length - 1, s + 3)];
      if (run[s] !== held && ahead !== held && since > 4) {
        held += Math.sign(run[s] - held);
        since = 0;
      } else since++;
      run[s] = held;
    }
    each((k, x, y) => {
      if (x < 80 || x > 142 || mat[k] === Mat.Fresh || mat[k] === Mat.Paddy || mat[k] === Mat.Water || mat[k] === Mat.Sand || toLine(x, y, line) > 3.2) return;
      level[k] = run[nearest(x, y, line)];
      fixed[k] = 1;
    });
  }

  // Neighbouring terraces differ by one step, so every cliff is a single readable band.
  for (let pass = 0; pass < 10; pass++)
    each((k, _x, _y, i, j) => {
      if (fixed[k] || i < 1 || j < 1 || i > size - 2 || j > size - 2) return;
      let lo = 0;
      let hi = MAX_LEVEL;
      for (const m of [k - 1, k + 1, k - size, k + size]) {
        lo = Math.max(lo, level[m] - 1);
        hi = Math.min(hi, level[m] + 1);
      }
      level[k] = lo > hi ? lo : Math.max(lo, Math.min(hi, level[k]));
    });
  removeSpecks(level, 16);

  const objects = plant(size, mat, level, taken).map((o) => ({ ...o, x: o.x + sx, y: o.y + sy }));
  return { size, mat, level, taken: claimed(size, objects), objects };
}

function plant(size: number, mat: Uint8Array, level: Uint8Array, taken: Uint8Array): Placed[] {
  const out: Placed[] = [];
  const [sx, sy] = shiftOf(size);
  const large = size > OLD_SIZE;
  const id = (i: number, j: number) => (j + sy) * size + i + sx;
  const add = (key: SpriteKey, variant: number, x: number, y: number) => out.push({ id: out.length, key, variant, facing: 0, x, y });
  add("building.shrine", 0, SHRINE[0], SHRINE[1]);
  const clear = (x: number, y: number, w: number, d: number) => {
    for (let j = y - d - 1; j <= y; j++) for (let i = x - w - 1; i <= x; i++) taken[id(i, j)] = 1;
  };
  clear(SHRINE[0], SHRINE[1], 5, 4);
  const build = (key: SpriteKey, variant: number, facing: number, x: number, y: number, w: number, d: number) => {
    out.push({ id: out.length, key, variant, facing, x, y });
    clear(x, y, w, d);
  };
  build("building.farmhouse", 0, 0, 117, 141, 5, 4);
  build("building.cottage", 0, 0, 125, 142, 4, 3);
  build("building.storehouse", 0, 1, 131, 141, 3, 3);
  build("building.torii", 0, 0, 93, 86, 4, 1);
  for (const [x, y] of [[93.6, 82.5], [89.3, 89.5], [94.3, 89.5], [93.6, 97.5], [99.4, 96.5], [111.5, 141.5], [119.5, 141.6]]) {
    add("decor.lantern", 0, x, y);
    taken[id(Math.floor(x), Math.floor(y))] = 1;
  }

  // Flat and on grass. A terrace one step higher may rise in front and hide the foot.
  const free = (i: number, j: number, r: number) => {
    const l = level[id(i, j)];
    for (let b = -r; b <= r; b++)
      for (let a = -r; a <= r; a++) {
        const k = id(i + a, j + b);
        const rise = level[k] - l;
        const ahead = a >= 0 && b >= 0 && a + b > 0;
        if (mat[k] !== Mat.Grass || taken[k] || (rise !== 0 && !(rise === 1 && ahead))) return false;
      }
    for (let q = 1; q <= 2; q++) if (level[id(i + q, j + q)] > l + 1) return false;
    return true;
  };

  if (large) farms(build, mat, level, id);

  for (let j = 6 - sy; j < size - 6 - sy; j++)
    for (let i = 6 - sx; i < size - 6 - sx; i++) {
      const h = (s: number) => hash(i, j, s);
      const x = i + 0.25 + h(1) * 0.5;
      const y = j + 0.25 + h(2) * 0.5;
      const k = id(i, j);
      if (mat[k] === Mat.Sand && h(3) < 0.012 && level[k] === 0) add("nature.rock", Math.floor(h(4) * 4), x, y);
      if (mat[k] === Mat.Water && h(3) < 0.03) {
        let shore = false;
        for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) shore ||= mat[id(i + a, j + b)] === Mat.Sand;
        if (shore && h(5) < 0.7) add("nature.rock", Math.floor(h(4) * 4), x, y);
      }
      if (mat[k] !== Mat.Grass) continue;
      const open = x > HAMLET.x0 - 2 && x < HAMLET.x1 + 5 && y > HAMLET.y0 && y < HAMLET.y1 + 4;
      // The old land keeps its woods. Beyond it there are more meadows.
      const old = !large || (x > 50 && x < 150 && y > 40 && y < 170);
      const thin = old ? 1 : 0.42;
      const wood = open ? 0 : fbm(x * 0.055, y * 0.055, 71, 3) - (old ? 0 : 0.035);
      const v = Math.floor(h(4) * 4);
      const p = h(5);
      const shrineD = Math.hypot(x - 92, y - 76);
      const pathD = x > 82 && x < 118 ? toLine(x, y, PATH) : 99;
      const pondD = Math.hypot(x - POND[0], y - POND[1]);
      const grove = open || (x > 86 && x < 98 && y > 79 && y < 93) ? 0 : Math.max(shrineD > 5 && shrineD < 16 ? 0.035 : 0, pondD < 12 ? 0.05 : 0, pathD < 5 ? 0.02 : 0, fbm(x * 0.07, y * 0.07, 73) > (old ? 0.68 : 0.71) ? 0.08 : 0);
      if (p < grove && free(i, j, 1)) add("tree.sakura", v, x, y);
      else if (wood > 0.52 && shrineD > 9 && pathD > 2.4 && p < Math.min(0.46, (wood - 0.5) * 5) * thin && free(i, j, 1)) add("tree.cedar", v, x, y);
      else if (wood > 0.44 && wood < 0.56 && pathD > 2.2 && shrineD > 9 && p > 1 - 0.08 * thin && free(i, j, 1)) add("tree.maple", v, x, y);
      else if (h(6) < (0.03 + (wood > 0.47 && wood < 0.55 ? 0.07 : 0)) * thin && free(i, j, 0)) add("nature.bush", v, x, y);
      else if (h(7) < (fbm(x * 0.11, y * 0.11, 75) > 0.58 ? 0.16 : 0.008) * thin && free(i, j, 0)) add("nature.flowers", Math.floor(fbm(x * 0.09, y * 0.09, 77) * 9) % 3, x, y);
      else if (h(8) < 0.008 && free(i, j, 0)) add("nature.rock", v, x, y);
    }
  settle(size, mat, level, out);
  return out;
}

/** Lonely farms and a few landmarks far from the hamlet, each on the first level spot near its place. */
function farms(build: (key: SpriteKey, variant: number, facing: number, x: number, y: number, w: number, d: number) => void, mat: Uint8Array, level: Uint8Array, id: (i: number, j: number) => number): void {
  const far: [SpriteKey, facing: number, x: number, y: number][] = [
    ["building.farmhouse", 0, 40, 160], ["building.farmhouse", 1, 184, 154], ["building.farmhouse", 0, 122, 256], ["building.farmhouse", 1, 242, 160], ["building.farmhouse", 0, 0, 240],
    ["building.pagoda", 0, 150, 24], ["building.shrine", 0, 246, 60], ["building.shrine", 1, 30, 262], ["building.gazebo", 0, 160, 226], ["building.gazebo", 0, 28, 178], ["building.hotspring", 0, 20, 44],
  ];
  for (const [key, facing, px, py] of far) {
    const [w, d] = footprintOf(key, facing);
    let best: [i: number, j: number, far: number] | null = null;
    for (let j = py - 16; j <= py + 16; j++)
      for (let i = px - 16; i <= px + 16; i++) {
        const away = Math.hypot(i - px, j - py);
        if (best && away >= best[2]) continue;
        let fits = true;
        for (let b = -2; b < d + 2; b++) for (let a = -2; a < w + 2; a++) fits &&= mat[id(i + a, j + b)] === Mat.Grass && level[id(i + a, j + b)] === level[id(i, j)];
        if (fits) best = [i, j, away];
      }
    if (best) build(key, 0, facing, best[0] + w, best[1] + d, w, d);
  }
}

/** Who lives on a new island, and about where. */
const FOLK: [SpriteKey, variant: number, facing: number, x: number, y: number][] = [
  ["people.maiden", 0, 0, 95, 81], ["people.monk", 0, 1, 90, 82], ["people.samurai", 0, 0, 95, 90], ["people.lady", 0, 1, 97, 94], ["people.guard", 0, 0, 91, 88],
  ["people.rider", 0, 1, 107, 122], ["people.rickshaw", 1, 0, 113, 139], ["people.farmer", 0, 0, 122, 147], ["people.child", 0, 1, 119, 144], ["people.child", 1, 0, 121, 144],
  ["people.peddler", 0, 0, 111, 136], ["people.lady", 1, 0, 116, 143], ["animal.shiba", 0, 0, 120, 146], ["animal.cat", 0, 1, 127, 145], ["animal.cat", 1, 0, 98, 80],
  ["animal.chicken", 0, 0, 130, 144], ["animal.chicken", 1, 1, 131, 146], ["animal.chicken", 0, 1, 129, 146], ["animal.horse", 0, 0, 134, 145], ["animal.deer", 0, 0, 100, 88],
  ["animal.deer", 1, 1, 102, 90], ["animal.deer", 1, 0, 87, 92], ["animal.fox", 0, 1, 86, 84], ["animal.tanuki", 0, 0, 106, 130], ["animal.rabbit", 0, 0, 104, 100], ["animal.rabbit", 1, 1, 106, 102],
  ["people.fisher", 0, 0, POND[0] + 5, POND[1] + 3], ["animal.crane", 0, 1, POND[0] - 5, POND[1] - 2], ["animal.duck", 0, 0, POND[0] - 2, POND[1]], ["animal.duck", 1, 1, POND[0], POND[1] - 2],
  ["animal.koi", 0, 0, POND[0] + 2, POND[1]], ["animal.koi", 1, 1, POND[0], POND[1] + 2],
];

/** Gives everyone the nearest free tile to the place they would like. */
function settle(size: number, mat: Uint8Array, level: Uint8Array, out: Placed[]): void {
  const full = new Uint8Array(size * size);
  const [sx, sy] = shiftOf(size);
  const id = (i: number, j: number) => (j + sy) * size + i + sx;
  for (const o of out) {
    const [w, d] = footprintOf(o.key, o.facing);
    const large = w > 1 || d > 1;
    const [x1, y1] = large ? [o.x, o.y] : [Math.floor(o.x) + 1, Math.floor(o.y) + 1];
    for (let j = y1 - d; j < y1; j++) for (let i = x1 - w; i < x1; i++) full[id(i, j)] = 1;
  }
  for (const [key, variant, facing, x, y] of FOLK) {
    const [w, d] = footprintOf(key, facing);
    const swims = key === "animal.duck" || key === "animal.koi";
    let best: [i: number, j: number, far: number] | null = null;
    for (let j = y - 9; j <= y + 9; j++)
      for (let i = x - 9; i <= x + 9; i++) {
        const far = Math.hypot(i - x, j - y);
        if (best && far >= best[2]) continue;
        let fits = true;
        for (let b = 0; b < d; b++)
          for (let a = 0; a < w; a++) {
            const k = id(i + a, j + b);
            fits &&= !full[k] && (mat[k] === Mat.Water || mat[k] === Mat.Fresh) === swims && level[k] === level[id(i, j)] && [[1, 0], [0, 1], [1, 1], [2, 2]].every(([p, q]) => level[id(i + a + p, j + b + q)] <= level[k]);
          }
        if (fits) best = [i, j, far];
      }
    if (!best) continue;
    const [i, j] = best;
    for (let b = 0; b < d; b++) for (let a = 0; a < w; a++) full[id(i + a, j + b)] = 1;
    out.push({ id: out.length, key, variant, facing, ...(w > 1 || d > 1 ? { x: i + w, y: j + d } : { x: i + 0.5, y: j + 0.5 }) });
  }
}
