import { fbm, hash } from "../art/noise";
import { footprintOf, type SpriteKey } from "../art/registry";
import { claimed } from "./edit";
import { Mat, type Placed, type World } from "./types";

/** Highest terrace the generator builds. Players may go higher. */
const MAX_LEVEL = 4;

type Point = [number, number];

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
const STREAM = curve([[62, 48], [66, 60], [61, 74], [70, 88], [66, 102], [77, 116], [76, 132], [86, 146], [84, 160], [92, 190]]);
const PATH = curve([[91, 77], [91, 88], [97, 98], [97, 112], [101, 126], [99, 140], [106, 152], [108, 184]]);
const SIDE_PATH = curve([[97, 103], [108, 100], [120, 96], [132, 97]]);
const LANE = curve([[100, 135], [106, 142], [115, 144], [126, 144], [135, 142]]);
/** Level ground for the hamlet, and the strip before it where trees would hide the houses. */
const HAMLET = { x0: 107, y0: 133, x1: 137, y1: 148, level: 1 };
const PADDIES = { x0: 104, y0: 106, x1: 136, y1: 131, level: 1 };
const POND: [number, number, number, number] = [111, 82, 6.5, 4.6];

export function makeIsland(size = 192): World {
  const n = size * size;
  const mat = new Uint8Array(n);
  const level = new Uint8Array(n);
  const fixed = new Uint8Array(n);
  const taken = new Uint8Array(n);
  const id = (i: number, j: number) => j * size + i;
  const each = (fn: (k: number, x: number, y: number, i: number, j: number) => void) => {
    for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) fn(id(i, j), i + 0.5, j + 0.5, i, j);
  };

  const height = new Float32Array(n);
  each((k, x, y) => {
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
  });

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

  // The stream only ever runs downhill.
  let flow = MAX_LEVEL;
  const steps = 400;
  for (let s = 0; s <= steps; s++) {
    const f = (s / steps) * (STREAM.length - 1);
    const a = STREAM[Math.floor(f)];
    const b = STREAM[Math.min(STREAM.length - 1, Math.floor(f) + 1)];
    const x = a[0] + (b[0] - a[0]) * (f % 1);
    const y = a[1] + (b[1] - a[1]) * (f % 1);
    const c = id(Math.floor(x), Math.floor(y));
    if (mat[c] === Mat.Water) break;
    if (mat[c] !== Mat.Fresh) flow = Math.min(flow, level[c]);
    const w = s < 14 ? 3.4 - s * 0.11 : 1.45 + fbm(s * 0.05, 3, 41) * 0.7;
    for (let j = Math.floor(y - 5); j <= y + 5; j++)
      for (let i = Math.floor(x - 5); i <= x + 5; i++) {
        const k = id(i, j);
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
  each((k, x, y) => {
    const e = Math.hypot((x - POND[0]) / POND[2], (y - POND[1]) / POND[3]) + (fbm(x * 0.3, y * 0.3, 43) - 0.5) * 0.5;
    if (e < 1) mat[k] = Mat.Fresh;
    if (x > PADDIES.x0 && x < PADDIES.x1 && y > PADDIES.y0 && y < PADDIES.y1 && mat[k] === Mat.Grass) mat[k] = Mat.Paddy;
    if (mat[k] === Mat.Grass || mat[k] === Mat.Paddy)
      if (toLine(x, y, PATH) < 1.25 || toLine(x, y, SIDE_PATH) < 1.1 || toLine(x, y, LANE) < 1.05 || Math.hypot((x - 91) / 3.6, (y - 78) / 2.6) < 1) mat[k] = Mat.Path;
  });

  // A path keeps each level for a while and changes it straight across, so every flight of steps is whole.
  for (const line of [PATH, SIDE_PATH, LANE]) {
    const run = line.map(([x, y]) => level[id(Math.floor(x), Math.floor(y))]);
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

  const objects = plant(size, mat, level, taken);
  return { size, mat, level, taken: claimed(size, objects), objects };
}

function plant(size: number, mat: Uint8Array, level: Uint8Array, taken: Uint8Array): Placed[] {
  const out: Placed[] = [];
  const id = (i: number, j: number) => j * size + i;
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

  for (let j = 6; j < size - 6; j++)
    for (let i = 6; i < size - 6; i++) {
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
      const wood = open ? 0 : fbm(x * 0.055, y * 0.055, 71, 3);
      const v = Math.floor(h(4) * 4);
      const p = h(5);
      const shrineD = Math.hypot(x - 92, y - 76);
      const pathD = x > 82 && x < 118 ? toLine(x, y, PATH) : 99;
      const pondD = Math.hypot(x - POND[0], y - POND[1]);
      const grove = open || (x > 86 && x < 98 && y > 79 && y < 93) ? 0 : Math.max(shrineD > 5 && shrineD < 16 ? 0.035 : 0, pondD < 12 ? 0.05 : 0, pathD < 5 ? 0.02 : 0, fbm(x * 0.07, y * 0.07, 73) > 0.68 ? 0.08 : 0);
      if (p < grove && free(i, j, 1)) add("tree.sakura", v, x, y);
      else if (wood > 0.52 && shrineD > 9 && pathD > 2.4 && p < Math.min(0.46, (wood - 0.5) * 5) && free(i, j, 1)) add("tree.cedar", v, x, y);
      else if (wood > 0.44 && wood < 0.56 && pathD > 2.2 && shrineD > 9 && p > 0.92 && free(i, j, 1)) add("tree.maple", v, x, y);
      else if (h(6) < 0.03 + (wood > 0.47 && wood < 0.55 ? 0.07 : 0) && free(i, j, 0)) add("nature.bush", v, x, y);
      else if (h(7) < (fbm(x * 0.11, y * 0.11, 75) > 0.58 ? 0.16 : 0.008) && free(i, j, 0)) add("nature.flowers", Math.floor(fbm(x * 0.09, y * 0.09, 77) * 9) % 3, x, y);
      else if (h(8) < 0.008 && free(i, j, 0)) add("nature.rock", v, x, y);
    }
  settle(size, mat, level, out);
  return out;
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
  const id = (i: number, j: number) => j * size + i;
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
