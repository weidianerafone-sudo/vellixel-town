import { SHADOW_DIR } from "../art/canvas";
import { LEVEL_H, UNIT } from "../art/iso";
import { bayer, fbm, hash, rng, vnoise } from "../art/noise";
import { foam, FOAM_FRAMES, glint, GLINT_PHASES, MARK, R } from "../art/palette";
import { findCovers } from "./covers";
import { distance } from "./distance";
import { levelUnder, toScreen } from "./place";
import { enchanted } from "./enchanted";
import { isTurf, isWay, isWet, ON_GRID, Mat, MAT_COUNT, MAX_LEVEL, seenAs, type World } from "./types";

/** A chunk covers 512x512 px, the same area as a 32x32-tile diamond. */
export const CHUNK = 512;
const LIFT = MAX_LEVEL * LEVEL_H;
const SHADOW_X = Array.from({ length: LIFT + 1 }, (_, z) => Math.round(z * SHADOW_DIR[0]));
const SHADOW_Y = Array.from({ length: LIFT + 1 }, (_, z) => Math.round(z * SHADOW_DIR[1]));
/** Wider than the reach of the depth bands, so neighbours agree along their seam. Distances down the screen count 1.7. */
const PAD = 100;
const PAD_Y = 62;

export const worldSize = (size: number) => ({ w: size * 2 * UNIT, h: size * UNIT + LIFT, ox: size * UNIT, oy: LIFT });

export interface BakeResult {
  /** RGBA: slot, shadow flag, 0, 255. */
  data: Uint8Array;
  /** x, y, variant triples in world pixels, back to front. */
  tufts: Int16Array;
  /** object id, x, y, w, h: ground that rises in front of an object and hides part of it. In world pixels. */
  covers: Int32Array;
}

// Foam lines run in, break up and slide back over six frames.
const LAP = [10, 7.5, 5, 2.5, 1, 3.5];

const BLADES = [
  [[0, 0], [1, -1], [3, 0], [4, -1]],
  [[0, 0], [0, -1], [2, 0], [2, -1], [4, 0]],
  [[0, -1], [1, 0], [2, -1]],
  [[0, 0], [2, -1], [2, 0], [4, 0], [5, -1]],
];

const STEPS = [[0.28, 0.32], [0.7, 0.72]] as const;

/** Width of the sloping foot below a terrace edge. It keeps a cliff visible where its edge runs up the screen. */
const FOOT = 6;
const TREAD = 4;
const TREADS = 3;
const enum Part { Ground, Bank, Tread }

/** Quadratic B-spline weights: rounds tile corners the way marching squares does, without a tile set. */
function weights(f: number, out: Float32Array): void {
  const t = f - 0.5;
  out[0] = 0.5 * (0.5 - t) * (0.5 - t);
  out[1] = 0.75 - t * t;
  out[2] = 0.5 * (0.5 + t) * (0.5 + t);
}

/** Tiles from a corner to a corner, both included. */
export interface TileRect {
  i0: number;
  j0: number;
  i1: number;
  j1: number;
}

/** `same`: the 3x3 around a tile is one material on one level. `calm`: so is the 5x5, and warping cannot matter. */
interface Uniform {
  same: Uint8Array;
  calm: Uint8Array;
  shade: Uint8Array;
}

const uniformCache = new WeakMap<World, Uniform>();

function uniform(world: World): Uniform {
  let known = uniformCache.get(world);
  if (!known) {
    const size = world.size * world.size;
    known = { same: new Uint8Array(size), calm: new Uint8Array(size), shade: new Uint8Array(size) };
    uniformCache.set(world, known);
    fillUniform(world, known, { i0: 0, j0: 0, i1: world.size, j1: world.size });
  }
  return known;
}

/** Call after tiles change, so the next bake sees them. */
export function tilesChanged(world: World, r: TileRect): void {
  const known = uniformCache.get(world);
  if (known) fillUniform(world, known, { i0: r.i0 - 3, j0: r.j0 - 3, i1: r.i1 + 4, j1: r.j1 + 4 });
}

function fillUniform(world: World, { same: u, calm, shade }: Uniform, r: TileRect): void {
  const n = world.size;
  const span = (margin: number) => [Math.max(margin, r.i0), Math.min(n - margin, r.i1), Math.max(margin, r.j0), Math.min(n - margin, r.j1)];
  const [a0, a1, b0, b1] = span(1);
  for (let j = b0; j < b1; j++)
    for (let i = a0; i < a1; i++) {
      const k = j * n + i;
      let same = 1;
      for (const d of [-n - 1, -n, -n + 1, -1, 1, n - 1, n, n + 1])
        if (world.mat[k + d] !== world.mat[k] || world.level[k + d] !== world.level[k]) same = 0;
      u[k] = same;
    }
  for (let j = b0; j < b1; j++)
    for (let i = a0; i < a1; i++) {
      const k = j * n + i;
      let all = u[k];
      for (const d of [-n - 1, -n, -n + 1, -1, 1, n - 1, n, n + 1]) all &= u[k + d];
      calm[k] = all;
    }
  // How many levels the highest terrace within shadow reach stands above each tile.
  const [c0, c1, d0, d1] = span(3);
  for (let j = d0; j < d1; j++)
    for (let i = c0; i < c1; i++) {
      const k = j * n + i;
      let top = world.level[k];
      for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) top = Math.max(top, world.level[k + b * n + a]);
      shade[k] = top - world.level[k];
    }
}

export const bakeChunk = (world: World, cx: number, cy: number) => bakeRegion(world, cx * CHUNK, cy * CHUNK, CHUNK, CHUNK);

/** Bakes the ground of any rectangle in world pixels. Two bakes that overlap agree on every shared pixel. */
export function bakeRegion(world: World, left: number, top: number, wide: number, high: number): BakeResult {
  let [lastI, lastJ, last] = [-1, -1, [] as number[]];
  const dykesAt = (i: number, j: number) => {
    if (i !== lastI || j !== lastJ) [lastI, lastJ, last] = [i, j, dykes(world, i, j)];
    return last;
  };
  const n = world.size;
  const full = worldSize(n);
  const X0 = left - PAD;
  const Y0 = top - PAD_Y;
  const w = wide + PAD * 2;
  const h = high + PAD_Y * 2 + LIFT;
  const { same, calm, shade } = uniform(world);
  const mat = new Uint8Array(w * h);
  const lvl = new Uint8Array(w * h);
  const U = new Float32Array(w * h);
  const V = new Float32Array(w * h);
  const look = Uint8Array.from({ length: MAT_COUNT }, (_, m) => seenAs(m, world.age));
  const tileMat = (i: number, j: number) => (i < 0 || j < 0 || i >= n || j >= n ? Mat.Water : look[world.mat[j * n + i]]);
  const tileLvl = (i: number, j: number) => (i < 0 || j < 0 || i >= n || j >= n ? 0 : world.level[j * n + i]);

  let anyLand = false;
  const share = new Float32Array(MAT_COUNT);
  const over = new Float32Array(MAX_LEVEL + 1);
  const px = new Float32Array(3);
  const py = new Float32Array(3);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const k = y * w + x;
      const a = (x + X0 - full.ox + 0.5) / (2 * UNIT);
      const b = (y + Y0 - full.oy + 0.5) / UNIT;
      const u = b + a;
      const v = b - a;
      U[k] = u;
      V[k] = v;
      const ti = Math.floor(u);
      const tj = Math.floor(v);
      if (ti < -1 || tj < -1 || ti > n || tj > n) continue;
      if (ti > 0 && tj > 0 && ti < n && tj < n && calm[tj * n + ti]) {
        mat[k] = look[world.mat[tj * n + ti]];
        lvl[k] = world.level[tj * n + ti];
        if (mat[k]) anyLand = true;
        continue;
      }
      const wu = u + (vnoise(u * 0.9, v * 0.9, 31) - 0.5) * 0.9 + (vnoise(u * 3.1, v * 3.1, 33) - 0.5) * 0.22;
      const wv = v + (vnoise(u * 0.9, v * 0.9, 35) - 0.5) * 0.9 + (vnoise(u * 3.1, v * 3.1, 37) - 0.5) * 0.22;
      const i = Math.floor(wu);
      const j = Math.floor(wv);
      if (i > 0 && j > 0 && i < n && j < n && same[j * n + i]) {
        mat[k] = look[world.mat[j * n + i]];
        lvl[k] = world.level[j * n + i];
      } else {
        share.fill(0);
        over.fill(0);
        weights(wu - i, px);
        weights(wv - j, py);
        const inside = i > 0 && j > 0 && i < n - 1 && j < n - 1;
        for (let q = 0; q < 3; q++)
          for (let p = 0; p < 3; p++) {
            const s = px[p] * py[q];
            const t = (j + q - 1) * n + i + p - 1;
            share[inside ? look[world.mat[t]] : tileMat(i + p - 1, j + q - 1)] += s;
            for (let l = inside ? world.level[t] : tileLvl(i + p - 1, j + q - 1); l > 0; l--) over[l] += s;
          }
        // The water goes on under a platform.
        share[share[Mat.Fresh] > share[Mat.Water] ? Mat.Fresh : Mat.Water] += share[Mat.Deck];
        const wet = share[Mat.Water] + share[Mat.Fresh];
        if (wet > 0.5) mat[k] = share[Mat.Fresh] > share[Mat.Water] ? Mat.Fresh : Mat.Water;
        else {
          const turf = 1 - wet - share[Mat.Sand];
          const most = (1 - wet) * 0.44;
          mat[k] = share[Mat.Sand] > turf ? Mat.Sand : share[Mat.Path] > most ? Mat.Path : share[Mat.Moss] > most ? Mat.Moss : Mat.Grass;
        }
        for (let l = 1; l <= MAX_LEVEL; l++) if (over[l] > 0.5) lvl[k] = l;
      }
      // Paddies and paving are built by hand, so their edges stay on the grid.
      const here = tileMat(ti, tj);
      if (ON_GRID[here]) mat[k] = here;
      else if (ON_GRID[mat[k]]) mat[k] = isTurf(here) ? Mat.Grass : here;
      if (mat[k]) anyLand = true;
    }

  // Turf hangs over sand and paths by a ragged 0-3 px.
  if (anyLand)
    for (let x = 0; x < w; x++) {
      const wx = x + X0;
      const rag = Math.floor(vnoise(wx * 0.23, 3, 9) * 3 + hash(wx >> 1, 3, 9) * 1.6);
      if (!rag) continue;
      for (let y = h - 1; y > 3; y--) {
        const k = y * w + x;
        const up = k - rag * w;
        if ((mat[k] === Mat.Sand || mat[k] === Mat.Path) && mat[up] === Mat.Grass && lvl[up] === lvl[k]) mat[k] = Mat.Grass;
      }
    }

  const field = (test: (m: number) => boolean) => {
    const lut = Uint8Array.from({ length: MAT_COUNT }, (_, m) => (test(m) ? 1 : 0));
    const mask = new Uint8Array(w * h);
    for (let k = 0; k < mask.length; k++) mask[k] = lut[mat[k]];
    return distance(mask, w, h);
  };
  const toLand = field((m) => !isWet(m) && m !== Mat.Deck && m !== Mat.Board);
  const toWater = field(isWet);
  const toGrass = field(isTurf);

  const height = new Uint8Array(w * h);
  const part = new Uint8Array(w * h);
  /** Foot of a cliff that is more than one terrace high: turf only hangs from the top. */
  const bare = new Uint8Array(w * h);
  for (let k = 0; k < height.length; k++) height[k] = lvl[k] * LEVEL_H;
  for (let l = 1; l <= MAX_LEVEL; l++) {
    const high = new Uint8Array(w * h);
    const highPath = new Uint8Array(w * h);
    let edge = false;
    let anyPath = false;
    let below = false;
    for (let k = 0; k < high.length; k++) {
      if (lvl[k] < l) below = true;
      else if (!isWet(mat[k])) {
        high[k] = 1;
        edge = true;
        if (isWay(mat[k])) highPath[k] = 1;
      }
      if (highPath[k]) anyPath = true;
    }
    if (!edge || !below) continue;
    const toHigh = distance(high, w, h);
    const toPath = anyPath ? distance(highPath, w, h) : null;
    for (let k = 0; k < high.length; k++) {
      if (lvl[k] < l - 1 && toHigh[k] < FOOT + 3) bare[k] = 1;
      if (lvl[k] !== l - 1 || isWet(mat[k]) || mat[k] === Mat.Paddy) continue;
      const step = toPath && isWay(mat[k]) ? Math.floor((toPath[k] - 0.5) / TREAD) : TREADS;
      if (step < TREADS) {
        height[k] += Math.round((LEVEL_H * (TREADS - step)) / (TREADS + 1));
        part[k] = Part.Tread;
      } else if (toHigh[k] < FOOT) {
        height[k] += Math.round(LEVEL_H * (1 - toHigh[k] / FOOT));
        part[k] = Part.Bank;
      }
    }
  }

  const slot = new Uint8Array(w * h);
  const shadow = new Uint8Array(w * h);
  const quant = (v: number, steps: number) => Math.max(0, Math.min(steps - 1, Math.floor(v)));

  const turf = (u: number, v: number, th: number): number => {
    const wx = u + (vnoise(u * 0.7, v * 0.7, 61) - 0.5) * 2;
    const wy = v + (vnoise(u * 0.7, v * 0.7, 63) - 0.5) * 2;
    const t = fbm(wx * 0.3, wy * 0.3, 51, 3) * 0.8 + fbm(u * 0.06, v * 0.06, 53, 2) * 0.2;
    return R.grass[1 + quant((t - 0.25) * 6.6 + th * 0.2, 4)];
  };

  /** How far a pixel is from the nearest side of its tile where the road ends. */
  const rimOf = (i: number, j: number, fu: number, fv: number): number => {
    const open = (a: number, b: number) => isWay(tileMat(i + a, j + b));
    return Math.min(open(-1, 0) ? 1 : fu, open(1, 0) ? 1 : 1 - fu, open(0, -1) ? 1 : fv, open(0, 1) ? 1 : 1 - fv);
  };

  const paint = (k: number, x: number, y: number): number => {
    const u = U[k];
    const v = V[k];
    const th = bayer(x, y) - 0.5;
    const m = mat[k];
    switch (m) {
      case Mat.Grass:
        return turf(u, v, th);
      case Mat.Moss: {
        const t = fbm(u * 1.1, v * 1.1, 58, 3) + th * 0.08;
        return R.foliage[t > 0.6 ? 4 : t > 0.45 ? 3 : t > 0.33 ? 2 : 1];
      }
      case Mat.Step: {
        // Two flat stones a tile, laid as a walking pace.
        for (const [a, b] of STEPS) {
          const du = u - Math.floor(u) - a - (hash(Math.floor(u), Math.floor(v), 161) - 0.5) * 0.1;
          const dv = v - Math.floor(v) - b;
          const r = Math.hypot(du, dv);
          if (r < 0.2) return du + dv < -0.16 ? R.stone[4] : hash(x >> 1, y, 162) > 0.85 ? R.stone[2] : R.stone[3];
          if (r < 0.25 && du + dv > 0.05) return R.grass[0];
        }
        return turf(u, v, th);
      }
      case Mat.Flag: {
        // Irregular paving: the joint runs where two stones are equally near.
        const [cu, cv] = [u * 2.2, v * 2.2];
        let near = 9;
        let next = 9;
        let id = 0;
        for (let b = -1; b <= 1; b++)
          for (let a = -1; a <= 1; a++) {
            const [p, q] = [Math.floor(cu) + a, Math.floor(cv) + b];
            const d = Math.hypot(p + 0.2 + hash(p, q, 163) * 0.6 - cu, q + 0.2 + hash(p, q, 164) * 0.6 - cv);
            if (d < near) [next, near, id] = [near, d, hash(p, q, 165)];
            else if (d < next) next = d;
          }
        if (next - near < 0.12) return id > 0.8 ? R.grass[1] : R.stone[1];
        return R.stone[id > 0.72 ? 4 : id > 0.2 || (x + y) % 7 === 0 ? 3 : 2];
      }
      case Mat.Gravel: {
        const line = u * 4 + (vnoise(u * 0.8, v * 0.8, 166) - 0.5) * 1.2;
        const f = line - Math.floor(line);
        return f < 0.24 ? R.stone[3] : f < 0.5 ? R.plaster[2] : hash(x, y, 167) > 0.94 ? R.stone[4] : R.plaster[3];
      }
      case Mat.Board: {
        // Over the water it is a bridge: red rails with posts and golden caps on both sides.
        const [ti, tj] = [Math.floor(u), Math.floor(v)];
        const [fu, fv] = [u - ti, v - tj];
        const sea = (a: number, b: number) => isWet(tileMat(ti + a, tj + b));
        const edge: [number, number][] = [];
        if (sea(-1, 0)) edge.push([fu, fv]);
        if (sea(1, 0)) edge.push([1 - fu, fv]);
        if (sea(0, -1)) edge.push([fv, fu]);
        if (sea(0, 1)) edge.push([1 - fv, fu]);
        for (const [q, l] of edge) if (q < 0.17) {
          const post = Math.abs(((l * 2) % 1) - 0.5) < 0.13;
          return post ? (q < 0.09 ? R.lamp[1] : R.lacquer[1]) : q < 0.05 ? R.lacquer[1] : q < 0.12 ? R.lacquer[3] : R.wood[0];
        }
        const row = Math.floor(v * 4);
        const f = v * 4 - row;
        const along = u + hash(row, 3, 168) * 2;
        if (f < 0.16) return R.wood[0];
        if (along - Math.floor(along / 2) * 2 < 0.06) return R.bark[1];
        return vnoise(along * 1.4, row * 3.7, 169) > 0.62 ? R.wood[1] : f > 0.8 ? R.wood[3] : R.wood[2];
      }
      case Mat.Deck: {
        // A landing stage: long planks, a beam round the edge, and a post at every half tile where water begins.
        const [ti, tj] = [Math.floor(u), Math.floor(v)];
        const [fu, fv] = [u - ti, v - tj];
        const sea = (a: number, b: number) => isWet(tileMat(ti + a, tj + b));
        const edge: [number, number, boolean][] = [];
        if (sea(-1, 0)) edge.push([fu, fv, false]);
        if (sea(0, -1)) edge.push([fv, fu, false]);
        if (sea(1, 0)) edge.push([1 - fu, fv, true]);
        if (sea(0, 1)) edge.push([1 - fv, fu, true]);
        for (const [q, l, front] of edge) if (q < (front ? 0.24 : 0.12)) {
          const post = Math.abs(((l * 2) % 1) - 0.5) < 0.14;
          // In front one sees the posts go down into the shade of the water.
          if (front) return q < 0.12 ? (post ? R.wood[1] : R.water[0]) : post ? R.wood[3] : R.bark[0];
          return post ? R.wood[3] : R.wood[1];
        }
        const row = Math.floor(u * 4);
        const f = u * 4 - row;
        const along = v + hash(row, 7, 171) * 3;
        const plank = Math.floor(along / 3);
        if (f < 0.14) return R.wood[0];
        if (along - plank * 3 < 0.07) return R.wood[0];
        return hash(row, plank, 172) > 0.75 ? R.wood[1] : f > 0.82 && hash(x, y, 173) > 0.5 ? R.wood[3] : R.wood[2];
      }
      case Mat.Rail: {
        const [i, j] = [Math.floor(u), Math.floor(v)];
        const [fu, fv] = [u - i, v - j];
        const on = (a: number, b: number) => tileMat(i + a, j + b) === Mat.Rail;
        const [e, west, s, n] = [on(1, 0), on(-1, 0), on(0, 1), on(0, -1)];
        // How far a pixel is across the track and along it. A bend turns around the corner between its two arms.
        const tracks: [number, number][] = [];
        if (e !== west && s !== n) {
          const [du, dv] = [fu - (e ? 1 : 0), fv - (s ? 1 : 0)];
          tracks.push([Math.hypot(du, dv), Math.atan2(Math.abs(dv), Math.abs(du)) * 0.64]);
        } else {
          if (e || west || !(s || n)) tracks.push([fv, fu]);
          if (s || n) tracks.push([fu, fv]);
        }
        if (tracks.some(([a]) => Math.abs(a - 0.3) < 0.045 || Math.abs(a - 0.7) < 0.045)) return R.stone[4];
        if (tracks.some(([a]) => Math.abs(a - 0.24) < 0.03 || Math.abs(a - 0.64) < 0.03)) return R.bark[0];
        if (tracks.some(([a, b]) => a > 0.13 && a < 0.87 && (b * 4) % 1 < 0.42)) return (fu + fv) % 0.5 < 0.25 ? R.wood[1] : R.wood[0];
        const grit = hash(x >> 1, y, 171);
        return grit > 0.82 ? R.stone[3] : grit < 0.2 ? R.earth[1] : R.earth[2];
      }
      case Mat.Lane: {
        const [i, j] = [Math.floor(u), Math.floor(v)];
        const [fu, fv] = [u - i, v - j];
        // Ropes on short posts wherever the lane ends.
        const open = (a: number, b: number) => isWay(tileMat(i + a, j + b));
        const rim = Math.min(open(-1, 0) ? 1 : fu, open(1, 0) ? 1 : 1 - fu, open(0, -1) ? 1 : fv, open(0, 1) ? 1 : 1 - fv);
        if (rim < 0.13) return (Math.floor((fu + fv) * 8) & 3) === 0 ? R.wood[0] : R.lacquer[2];
        if (rim < 0.2) return R.earth[1];
        // Prints of hooves in soft ground.
        const [p, q] = [Math.floor(u * 3), Math.floor(v * 3)];
        if (hash(p, q, 172) > 0.55 && Math.hypot(u * 3 - p - 0.5, v * 3 - q - 0.5) < 0.24) return R.earth[1];
        return R.earth[fbm(u * 0.9, v * 0.9, 173, 2) + th * 0.1 > 0.5 ? 3 : 2];
      }
      case Mat.Grand: {
        const [i, j] = [Math.floor(u), Math.floor(v)];
        const [fu, fv] = [u - i, v - j];
        const open = (a: number, b: number) => isWay(tileMat(i + a, j + b));
        const rim = Math.min(open(-1, 0) ? 1 : fu, open(1, 0) ? 1 : 1 - fu, open(0, -1) ? 1 : fv, open(0, 1) ? 1 : 1 - fv);
        // A pale curb with a gutter, then wide slabs that are laid like bricks.
        if (rim < 0.12) return R.stone[4];
        if (rim < 0.18) return R.stone[1];
        const row = Math.floor(v * 2);
        const along = u + (row & 1) * 0.5;
        const [a, b] = [along - Math.floor(along), v * 2 - row];
        if (a < 0.05 || b < 0.09) return R.stone[2];
        return hash(Math.floor(along), row, 174) > 0.7 ? R.plaster[2] : (x + y * 3) % 11 === 0 ? R.stone[4] : R.plaster[1];
      }
      case Mat.Setts: {
        const [i, j] = [Math.floor(u), Math.floor(v)];
        const [fu, fv] = [u - i, v - j];
        if (rimOf(i, j, fu, fv) < 0.13) return R.stone[4];
        // Small stones set in arcs.
        const [a, b] = [u * 5, v * 5 + Math.sin(u * Math.PI * 2) * 0.5];
        const [p, q] = [Math.floor(a + (Math.floor(b) & 1) * 0.5), Math.floor(b)];
        if (b - q < 0.22) return R.stone[1];
        return hash(p, q, 181) > 0.7 ? R.stone[3] : hash(p, q, 181) < 0.2 ? R.tile[2] : R.stone[2];
      }
      case Mat.Asphalt:
      case Mat.Avenue:
      case Mat.Glide: {
        const [i, j] = [Math.floor(u), Math.floor(v)];
        const [fu, fv] = [u - i, v - j];
        const rim = rimOf(i, j, fu, fv);
        const glide = m === Mat.Glide;
        if (rim < 0.14) return glide ? R.plaster[3] : R.stone[4];
        if (rim < 0.19) return glide ? MARK[3] : R.stone[1];
        const way = (a: number, b: number) => isWay(tileMat(i + a, j + b));
        const [e, w, s, n] = [way(1, 0), way(-1, 0), way(0, 1), way(0, -1)];
        const dash = glide ? MARK[3] : m === Mat.Avenue ? R.lamp[1] : R.plaster[3];
        // A line along the middle wherever the road is one tile wide, and a crossing before a junction.
        const along = (e || w) && !s && !n ? [fu, fv] : (s || n) && !e && !w ? [fv, fu] : null;
        if (along) {
          const [a, c] = along;
          const d = along[0] === fu ? 1 : 0;
          const junction = (q: number) => (d ? way(q, 1) || way(q, -1) : way(1, q) || way(-1, q));
          const near = (junction(1) && a > 0.6 && a < 0.92) || (junction(-1) && a > 0.08 && a < 0.4);
          if (near && !glide) return (c * 6) % 1 < 0.5 ? R.plaster[3] : R.tile[2];
          if (Math.abs(c - 0.5) < (m === Mat.Avenue ? 0.05 : 0.04) && (glide || (a * 2) % 1 < 0.5)) return dash;
        }
        // Dark glass with light in its seams, so that the white towers stand out from it.
        if (glide) return fu < 0.04 || fv < 0.04 ? R.tile[2] : hash(Math.floor(u * 2), Math.floor(v * 2), 183) > 0.82 ? R.tile[2] : R.tile[1];
        return hash(x >> 1, y, 182) > 0.93 ? R.tile[1] : R.tile[2];
      }
      case Mat.Paver: {
        const row = Math.floor(v * 4);
        const along = u * 2 + (row & 1) * 0.5;
        if (v * 4 - row < 0.16 || along - Math.floor(along) < 0.08) return R.sand[1];
        const c = hash(Math.floor(along), row, 184);
        return c > 0.75 ? R.earth[3] : c > 0.4 ? R.sand[2] : R.sand[3];
      }
      case Mat.Path: {
        const t = fbm(u * 0.8, v * 0.8, 55, 2);
        return [R.earth[3], R.sand[1], R.sand[1], R.sand[2]][quant((t - 0.22) * 6.4 + th * 0.3, 4)];
      }
      case Mat.Paddy: {
        const [i, j] = [Math.floor(u), Math.floor(v)];
        const [fu, fv] = [u - i, v - j];
        const [west, east, north, south] = dykesAt(i, j).map((w, q) => (w ? [fu, 1 - fu, fv, 1 - fv][q] / w : 9));
        const edge = Math.min(west, east, north, south);
        // A grass dyke on every side, lighter where the sun falls on it.
        if (edge < DYKE - 0.06) return R.grass[Math.min(west, north) < DYKE ? 4 : 3];
        if (edge < DYKE) return R.earth[2];
        // The bank below the dykes at the back shows bare earth, and its shade lies on the water.
        if (Math.min(west, north) < DYKE + 0.08) return R.earth[2];
        if (Math.min(west, north) < DYKE + 0.17) return R.water[1];
        const t = fbm(u * 0.4 - v * 0.2, v * 0.6 + u * 0.2, 57, 2) + th * 0.04;
        return t > 0.6 ? R.water[3] : R.water[2];
      }
      case Mat.Sand: {
        const wet = toWater[k];
        const wobble = (vnoise(u * 2.2, v * 2.2, 71) - 0.5) * 5;
        if (wet < 3.2) {
          let bits = 0;
          for (let f = 0; f < FOAM_FRAMES; f++) if (LAP[f] < 2 && wet < 1.6 && vnoise(u * 1.6, v * 1.6, 90) > 0.35) bits |= 1 << f;
          return foam(true, bits);
        }
        if (wet + wobble < 8) return R.sand[1 + (wet + wobble + th * 3 > 6 ? 1 : 0)];
        const t = fbm(u * 0.34 + 9, v * 0.34, 73, 3);
        const nearGrass = toGrass[k] < 5 + wobble ? -0.8 : 0;
        return R.sand[1 + quant((t - 0.3) * 5.4 + nearGrass + th * 0.22, 3)];
      }
      case Mat.Fresh: {
        const d = toLand[k] + (fbm(u * 0.6, v * 0.6, 87, 2) - 0.5) * 16 + th * 4;
        return R.water[d < 6 ? 4 : d < 20 ? 3 : 2];
      }
    }
    if (mat[k] >= Mat.Crystal) {
      const [i, j] = [Math.floor(u), Math.floor(v)];
      return enchanted(mat[k], u, v, x, y, th, (a, b) => tileMat(i + a, j + b) === mat[k], () => turf(u, v, th));
    }
    const d = toLand[k];
    const drift = (fbm(u * 0.3 + v * 0.1, v * 0.3 - u * 0.1, 81, 3) - 0.5) * 46;
    const dd = d + drift * Math.min(1, d / 26) + th * 7;
    const band = dd < 13 ? 4 : dd < 31 ? 3 : dd < 56 ? 2 : 0;
    if (d < 14) {
      let bits = 0;
      const breakup = vnoise(u * 1.5, v * 1.5, 91);
      const wob = (vnoise(u * 2.6, v * 2.6, 92) - 0.5) * 4;
      for (let f = 0; f < FOAM_FRAMES; f++) if (Math.abs(d + wob - LAP[f]) < 0.85 && breakup > 0.5 + LAP[f] * 0.012) bits |= 1 << f;
      if (bits) return foam(false, bits);
      if (d < 1.6) return R.water[5];
    }
    if (band) return R.water[band];
    // Open sea: long dark drifts, stretched across the screen.
    const sx = x * 0.0105;
    const sy = y * 0.03;
    const t = fbm(sx + vnoise(sx * 2, sy * 2, 83) * 0.7, sy, 85, 3);
    return R.water[t + th * 0.035 > 0.5 ? 1 : 0];
  };

  // Walk each column from far to near. Nearer ground overwrites what it hides, and every drop leaves a cliff face.
  const depth = new Uint8Array(w * h);
  const source = new Int32Array(w * h);
  for (let x = 0; x < w; x++)
    for (let y = 0; y < h; y++) {
      const g = y * w + x;
      const lift = height[g];
      const next = y + 1 < h ? height[g + w] : lift;
      // Depth counts down from the rim of the terrace, also on its sloping foot.
      const rim = part[g] === Part.Bank ? (lvl[g] + 1) * LEVEL_H - lift : 0;
      for (let cut = 0; cut <= Math.max(0, lift - next); cut++) {
        const sy = y - lift + cut;
        if (sy < 0) continue;
        depth[sy * w + x] = part[g] === Part.Bank ? Math.max(1, rim + cut) : part[g] === Part.Tread ? cut + 1 : cut;
        source[sy * w + x] = g;
      }
    }
  // Outside this window the padding only feeds the distance fields and stamps that cross a border.
  const lo = PAD - 16;
  const hi = PAD + wide + 16;
  const loY = PAD_Y - 16;
  const hiY = PAD_Y + high + 16;
  for (let y = loY; y < hiY; y++)
    for (let x = lo; x < hi; x++) {
      const k = y * w + x;
      if (!depth[k]) slot[k] = paint(source[k], x + X0, Math.floor(source[k] / w) + Y0);
    }

  for (let y = loY; y < hiY; y++)
    for (let x = lo; x < hi; x++) {
      const k = y * w + x;
      const d = depth[k];
      if (!d) continue;
      const wx = x + X0;
      const top = mat[source[k]];
      const kind = part[source[k]];
      const rimLevel = lvl[source[k]] + (kind ? 1 : 0);
      const side = (q: number) => depth[q] || (lvl[source[q]] >= rimLevel ? 0 : LEVEL_H + 1);
      const slope = side(k - 5) - side(k + 5) + side(k - 8) - side(k + 8) + side(k - 11) - side(k + 11);
      const lit = slope > (d - 7) * 0.5 - 3;
      if (isWet(top)) {
        // Waterfall: bright strands whose glints step downwards.
        const strand = vnoise(wx * 0.42, 2, 48);
        slot[k] = d < 2 || (d > 10 && strand > 0.45) ? R.water[5] : strand > 0.66 ? R.plaster[3] : glint(strand > 0.36 ? 3 : 2, (64 + Math.floor(wx / 2) * 3 - (d >> 1)) % GLINT_PHASES);
        continue;
      }
      if (kind === Part.Tread || (isWay(top) && kind !== Part.Bank && part[source[k] + w] === Part.Tread)) {
        const cut = kind === Part.Tread ? d - 1 : d;
        const g = source[k];
        if (cut) slot[k] = cut === 1 ? R.stone[2] : R.stone[1];
        else if (height[g + w] < height[g]) slot[k] = R.stone[4];
        else slot[k] = height[g - 1] > height[g] || height[g + 1] > height[g] ? R.stone[2] : hash((x + X0) >> 2, (y + Y0) >> 1, 49) > 0.86 ? R.stone[2] : R.stone[3];
        continue;
      }
      const lip = 2 + Math.floor(vnoise(wx * 0.21, 5, 44) * 3 + hash(wx >> 1, 5, 44) * 1.4);
      const band = (d % LEVEL_H) + Math.round((vnoise(wx * 0.09, 0, 45) - 0.5) * 4);
      const foot = !depth[k + w] || !depth[Math.min(w * h - 1, k + 2 * w)];
      if (d <= lip && !bare[source[k]]) slot[k] = d === 1 ? R.grass[lit ? 4 : 3] : d === lip ? R.grass[0] : R.grass[lit ? 2 : 1];
      else if ((d === lip + 1 && !bare[source[k]]) || foot) slot[k] = R.earth[0];
      else {
        const crack = band === 8 || (band === 11 && vnoise(wx * 0.13, 7, 46) > 0.45);
        const chunk = vnoise(wx * 0.07 + band * 0.12, band * 0.45, 47);
        slot[k] = R.earth[Math.max(0, (lit ? 2 : 1) + (chunk > 0.62 && lit ? 1 : 0) - (crack ? 1 : 0))];
      }
    }

  // Banks and turf edges, then the shadow each terrace casts on lower ground.
  if (anyLand)
    for (let y = loY; y < hiY; y++)
      for (let x = lo; x < hi; x++) {
        const k = y * w + x;
        if (depth[k]) continue;
        const g = source[k];
        const m = mat[g];
        const above = (r: number) => g - r * w >= 0 && isTurf(mat[g - r * w]) && mat[g - r * w] !== m && lvl[g - r * w] === lvl[g] && !depth[k - r * w];
        if (m === Mat.Sand) {
          if (above(1)) slot[k] = R.grass[0];
          else if (above(2)) slot[k] = R.earth[2];
          else if (above(3)) slot[k] = R.sand[0];
        } else if (m === Mat.Fresh) {
          if (above(1)) slot[k] = R.grass[0];
          else if (above(2) || above(3)) slot[k] = R.earth[1];
          else if (above(4)) slot[k] = R.earth[0];
          else if (above(5) || above(6)) shadow[k] = 1;
        } else if (isWay(m) && mat[g - w] === Mat.Grass && lvl[g - w] === lvl[g]) slot[k] = R.grass[1];
        const l = lvl[g];
        // Where a terrace drops away sideways or behind, no face shows, so a rim keeps the edge readable.
        if (l && (m === Mat.Grass || m === Mat.Moss)) {
          const lower = (q: number) => lvl[source[q]] < l;
          if (lower(k - w)) slot[k] = R.grass[4];
          else if (lower(k - 1)) slot[k] = R.grass[3];
          else if (lower(k + 1) || lower(k + 2)) slot[k] = R.grass[0];
        }
        const ti = Math.floor(U[g]);
        const tj = Math.floor(V[g]);
        const reach = ti < 0 || tj < 0 || ti >= n || tj >= n ? 0 : shade[tj * n + ti] * LEVEL_H;
        if (reach > 0)
          for (let z = 2; z <= reach; z++) {
            const q = k - SHADOW_Y[z] * w - SHADOW_X[z];
            // Compare at the height of this ground, in ground coordinates.
            const p = q + l * LEVEL_H * w;
            const rise = p >= 0 && p < lvl.length ? (lvl[p] - l) * LEVEL_H : 0;
            if (rise >= z && (z < rise - 1 || (x + X0 + y + Y0) & 1)) {
              shadow[k] = 1;
              break;
            }
          }
      }

  const stamp = { w, h, X0, Y0, slot, depth, source, mat, toWater, toLand };
  if (anyLand) stampPaddies(world, stamp, full);
  stampGround(stamp);
  stampObjects(world, stamp, full);
  const tufts = anyLand ? scatterTufts(world, stamp, lvl, full, left, top, wide, high) : new Int16Array(0);

  const data = new Uint8Array(wide * high * 4);
  for (let y = 0; y < high; y++)
    for (let x = 0; x < wide; x++) {
      const k = (y + PAD_Y) * w + x + PAD;
      const i = (y * wide + x) * 4;
      data[i] = slot[k];
      data[i + 1] = shadow[k] ? 90 : 0;
      data[i + 3] = 255;
    }
  const covers = anyLand ? findCovers(world, { w, X0, Y0, source, U, V }, full, left, top, wide, high) : new Int32Array(0);
  return { data, tufts, covers };
}

interface Stamp {
  w: number;
  h: number;
  X0: number;
  Y0: number;
  slot: Uint8Array;
  depth: Uint8Array;
  source: Int32Array;
  mat: Uint8Array;
  toWater: Float32Array;
  toLand: Float32Array;
}

const onTop = (s: Stamp, x: number, y: number, m: Mat) =>
  x > 1 && y > 1 && x < s.w - 2 && y < s.h - 2 && !s.depth[y * s.w + x] && s.mat[s.source[y * s.w + x]] === m;

/** Small marks that hide repetition. Each comes from a hash of its world cell, so chunks agree at their borders. */
function stampGround(s: Stamp): void {
  const { w, h, slot, X0, Y0 } = s;
  const C = 7;
  for (let gy = Math.floor(Y0 / C); gy < (Y0 + h) / C; gy++)
    for (let gx = Math.floor(X0 / C); gx < (X0 + w) / C; gx++) {
      const r = (q: number) => hash(gx, gy, 500 + q);
      const wx = gx * C + Math.floor(r(0) * C);
      const wy = gy * C + Math.floor(r(1) * C);
      const x = wx - X0;
      const y = wy - Y0;
      if (x < 2 || y < 2 || x >= w - 12 || y >= h - 3) continue;
      const k = y * w + x;
      if (s.depth[k]) continue;
      const m = s.mat[s.source[k]];
      const c = slot[k];
      if (m === Mat.Grass) {
        const step = R.grass.indexOf(c);
        if (step < 1 || r(2) > vnoise(wx * 0.028, wy * 0.056, 301) * 1.3 - 0.25) continue;
        const mark = R.grass[Math.max(0, Math.min(5, step + (r(3) > 0.4 ? 1 : -1)))];
        for (const [dx, dy] of BLADES[Math.floor(r(4) * BLADES.length)])
          if (onTop(s, x + dx, y + dy, m) && slot[(y + dy) * w + x + dx] === c) slot[(y + dy) * w + x + dx] = mark;
      } else if (m === Mat.Sand || m === Mat.Path) {
        if (m === Mat.Sand && s.toWater[s.source[k]] < 10) continue;
        const step = R.sand.indexOf(c);
        if (step < 1 || r(2) > 0.32) continue;
        const len = 3 + Math.floor(r(3) * 5);
        for (let d = 0; d < len; d++) if (onTop(s, x + d, y, m) && slot[k + d] === c) slot[k + d] = R.sand[step - 1];
        if (r(5) > 0.93) {
          slot[k] = R.stone[2];
          slot[k + 1] = R.stone[1];
        }
      } else if (m === Mat.Water || m === Mat.Fresh) {
        const band = R.water.indexOf(c);
        if (band < 0 || r(2) > (m === Mat.Fresh ? 0.45 : 0.2) || s.toLand[s.source[k]] < 5) continue;
        const phase = Math.floor(r(3) * GLINT_PHASES);
        const len = 3 + Math.floor(r(4) * 4);
        for (let d = 0; d < len; d++) {
          const q = k + d + (d > 0 && d < len - 1 ? 0 : w);
          if (q < slot.length && slot[q] === c) slot[q] = glint(band, phase);
        }
      }
    }
}

/** Half the width of a dyke around a field, in tiles. */
const DYKE = 0.17;
/** A long field is cut into beds along lines this many tiles apart. */
const BED = 8;

/** How wide the dyke is on the west, east, north and south side of a paddy tile: whole around a field, and half between two beds. */
function dykes(world: World, i: number, j: number): number[] {
  const n = world.size;
  const field = (x: number, y: number) => x >= 0 && y >= 0 && x < n && y < n && world.mat[y * n + x] === Mat.Paddy && world.level[y * n + x] === world.level[j * n + i];
  // No bed is narrower than three tiles.
  const cut = (x: number, y: number, a: number, b: number) => (a ? x : y) % BED === 0 && [-3, -2, -1, 1, 2].every((q) => field(x + q * a, y + q * b));
  const side = (a: number, b: number) => {
    if (!field(i + a, j + b)) return 1;
    const [x, y] = [i + Math.max(a, 0), j + Math.max(b, 0)];
    return cut(x, y, Math.abs(a), Math.abs(b)) ? 0.6 : 0;
  };
  return [side(-1, 0), side(1, 0), side(0, -1), side(0, 1)];
}

/** Rice in even rows, a clump at a time, on every tile that is a paddy. */
function stampPaddies(world: World, s: Stamp, full: { ox: number; oy: number }): void {
  const n = world.size;
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      if (world.mat[j * n + i] !== Mat.Paddy) continue;
      const lift = world.level[j * n + i] * LEVEL_H;
      const bx = (i - j) * UNIT + full.ox - s.X0;
      if (bx < -40 || bx > s.w + 40) continue;
      const [west, east, north, south] = dykes(world, i, j).map((w) => (w ? 4 : 0));
      // Along a strip of one tile the rows run its whole length.
      const strip = !!west && !!east && !(north && south);
      for (let q = 4; q < UNIT; q += 8)
        for (let r = 2; r < UNIT; r += 4) {
          const [a, b] = strip ? [q === 4 ? 6 : 12, r] : [r, q];
          if (a < west || a > UNIT - east || b < north || b > UNIT - south) continue;
          const x = bx + a - b;
          const y = Math.floor(((i + j) * UNIT + a + b) / 2) + full.oy - s.Y0 - lift;
          if (!onTop(s, x, y, Mat.Paddy)) continue;
          // A clump: its shade on the water, the stems, and leaves that lean out to both sides.
          const dot = (dx: number, dy: number, c: number) => (s.slot[(y + dy) * s.w + x + dx] = c);
          dot(-1, 1, R.water[1]), dot(0, 1, R.water[1]), dot(1, 1, R.water[1]);
          dot(-1, 0, R.crop[0]), dot(0, 0, R.crop[0]), dot(1, 0, R.crop[0]);
          dot(-2, -1, R.crop[1]), dot(-1, -1, R.crop[0]), dot(0, -1, R.crop[1]), dot(1, -1, R.crop[0]);
          dot(-2, -2, R.crop[1]), dot(-1, -2, R.crop[1]), dot(0, -2, R.crop[2]), dot(1, -2, R.crop[1]);
          // The ears are ripe: they turn yellow and hang down a little.
          dot(-2, -3, R.crop[2]), dot(-1, -3, R.lamp[1]), dot(1, -3, R.crop[2]), dot(2, -2, R.crop[2]);
          if ((a + b) % 8) dot(-1, -4, R.crop[2]), dot(1, -4, R.lamp[1]);
        }
    }
}

/** Petals gather downwind of cherry trees; ripples ring rocks that stand in water. */
function stampObjects(world: World, s: Stamp, full: { ox: number; oy: number }): void {
  const { w, h, slot } = s;
  for (const o of world.objects) {
    if (o.key !== "tree.sakura" && o.key !== "nature.rock") continue;
    const cx = Math.round((o.x - o.y) * UNIT + full.ox) - s.X0;
    const lift = world.level[Math.floor(o.y) * world.size + Math.floor(o.x)] * LEVEL_H;
    const cy = Math.round(((o.x + o.y) * UNIT) / 2 + full.oy) - lift - s.Y0;
    if (cx < -90 || cy < -40 || cx > w + 90 || cy > h + 40) continue;
    if (o.key === "tree.sakura") {
      const r = rng(Math.floor(o.x * 917 + o.y * 7919));
      for (let i = 0; i < 80; i++) {
        const a = r() * Math.PI * 2;
        const q = Math.sqrt(r());
        const two = r() > 0.5;
        const light = r() > 0.5;
        const x = Math.round(cx + 14 + Math.cos(a) * q * 62);
        const y = Math.round(cy + 5 + Math.sin(a) * q * 27);
        if (!onTop(s, x, y, Mat.Grass) && !onTop(s, x, y, Mat.Path)) continue;
        slot[y * w + x] = R.sakura[light ? 4 : 3];
        if (two) slot[y * w + x + 1] = R.sakura[3];
      }
    } else if (world.mat[Math.floor(o.y) * world.size + Math.floor(o.x)] === Mat.Water)
      for (let y = -14; y <= 14; y++)
        for (let x = -30; x <= 34; x++) {
          const px = cx + x;
          const py = cy + y;
          if (!onTop(s, px, py, Mat.Water)) continue;
          const d = Math.hypot(x - 1, (y + 1) * 2.2);
          let bits = 0;
          for (let f = 0; f < FOAM_FRAMES; f++)
            if (Math.abs(d - 16.5 - f * 1.3) < 0.8 && hash(Math.floor(Math.atan2(y, x) * 4), f >> 1, 12) > 0.25 + f * 0.09) bits |= 1 << f;
          if (bits) slot[py * w + px] = foam(false, bits);
        }
  }
}

function scatterTufts(world: World, s: Stamp, lvl: Uint8Array, full: { ox: number; oy: number }, left: number, top: number, wide: number, high: number): Int16Array {
  const n = world.size;
  const out: [number, number, number][] = [];
  // Tufts lie under every object, so none may grow where it would have to cover the foot of one.
  const feet = world.objects.flatMap((o) => {
    const p = toScreen(o.x, o.y, full);
    const x = p.x - left;
    const y = p.y - top - levelUnder(world, o) * LEVEL_H;
    if (x < -20 || y < -20 || x > wide + 20 || y > high + 20) return [];
    return [{ x: x + PAD, y: y + PAD_Y, r: o.key === "nature.bush" || o.key === "nature.rock" ? 18 : 10 }];
  });
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const t = j * n + i;
      if (world.mat[t] !== Mat.Grass || world.taken[t]) continue;
      const lift = world.level[t] * LEVEL_H;
      const tx = (i - j) * UNIT + full.ox - s.X0;
      const ty = ((i + j) * UNIT) / 2 + full.oy - lift - s.Y0;
      if (tx < PAD - 40 || ty < PAD_Y - 40 || tx > PAD + wide + 40 || ty > PAD_Y + high + 40) continue;
      for (let q = 0; q < 4; q++) {
        const u = i + hash(i, j, 600 + q * 3);
        const v = j + hash(i, j, 601 + q * 3);
        const c = hash(i, j, 602 + q * 3);
        if (fbm(u * 0.5, v * 0.5, 401, 2) < 0.55 + c * 0.12) continue;
        const x = Math.round((u - v) * UNIT + full.ox) - s.X0;
        const y = Math.round(((u + v) * UNIT) / 2 + full.oy) - lift - s.Y0;
        if (x < PAD || y < PAD_Y || x >= PAD + wide || y >= PAD_Y + high) continue;
        if (feet.some((p) => Math.abs(x - p.x) < p.r && y > p.y - 3 && y < p.y + 11)) continue;
        const l = lvl[s.source[y * s.w + x]];
        const clear = [[0, 0], [9, 0], [-9, 0], [0, 6], [0, -6]].every(
          ([dx, dy]) => onTop(s, x + dx, y + dy, Mat.Grass) && lvl[s.source[(y + dy) * s.w + x + dx]] === l,
        );
        if (!clear) continue;
        const sunny = s.slot[y * s.w + x] >= R.grass[3] && s.slot[y * s.w + x] <= R.grass[5];
        out.push([x - PAD + left, y - PAD_Y + top, Math.floor(c * 97) % 3 + (sunny ? 3 : 0)]);
      }
    }
  out.sort((a, b) => a[1] - b[1]);
  return Int16Array.from(out.flat());
}
