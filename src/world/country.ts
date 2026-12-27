import { fbm, hash } from "../art/noise";
import { defOf, type SpriteKey } from "../art/registry";
import type { Land } from "../city/realm";
import { claimed } from "./edit";
import { OLD_SIZE } from "./generate";
import { removeSpecks, smooth, soften } from "./terraces";
import { Mat, type Placed, type World } from "./types";

/** The lands beyond the home island. They are smaller, and each asks for another kind of town. */

const SIZE = OLD_SIZE;
/** Middle of the hamlet in all of them. */
export const HEART: [number, number] = [100, 100];
const PAD = { x0: 86, y0: 91, x1: 115, y1: 110 };

export type Abroad = Exclude<Land, "home">;

interface Shape {
  /** Below 1 is land. */
  land: (x: number, y: number) => number;
  height: (x: number, y: number) => number;
  most: number;
  beach: number;
  lakes: [x: number, y: number, rx: number, ry: number][];
  /** River as points from its spring to the sea. */
  river?: [number, number][];
  trees: [key: SpriteKey, from: number, share: number][];
}

/** Rounded square around a middle, with a ragged coast. */
const blob = (x: number, y: number, cx: number, cy: number, r: number, seed: number, rag = 0.35) => {
  const wx = x + (fbm(x * 0.03, y * 0.03, seed) - 0.5) * 40;
  const wy = y + (fbm(x * 0.03, y * 0.03, seed + 2) - 0.5) * 40;
  return (Math.abs((wx - cx) / r) ** 2.6 + Math.abs((wy - cy) / r) ** 2.6) ** (1 / 2.6) + (fbm(x * 0.07, y * 0.07, seed + 4) - 0.5) * rag;
};

const SHAPES: Record<Abroad, Shape> = {
  bay: {
    // One broad island and a ring of small ones around a calm sea.
    land: (x, y) => {
      let d = blob(x, y, 100, 100, 46, 301);
      for (const [a, b, r] of [[40, 60, 17], [34, 118, 15], [70, 160, 18], [128, 164, 15], [165, 128, 17], [162, 74, 16], [124, 30, 15], [78, 28, 13]]) d = Math.min(d, blob(x, y, a, b, r, 311 + a, 0.5));
      return d;
    },
    height: (x, y) => 1.2 + Math.max(0, fbm(x * 0.03, y * 0.03, 321) - 0.62) * 14,
    most: 3,
    beach: 0.2,
    lakes: [],
    trees: [["tree.pine", 0.5, 0.3], ["tree.willow", 0.46, 0.03]],
  },
  valley: {
    land: (x, y) => blob(x, y, 96, 96, 84, 331, 0.2),
    // Hills all around, and level ground for fields between them.
    height: (x, y) => 1.3 + Math.max(0, Math.hypot(x - 96, y - 104) / 74 - 0.78 + (fbm(x * 0.03, y * 0.03, 341) - 0.5) * 0.5) * 14 * (x + y < 210 ? 1 : 0.35),
    most: 4,
    beach: 0.04,
    lakes: [[60, 128, 9, 6]],
    river: [[64, 34], [70, 60], [62, 84], [74, 112], [84, 134], [96, 156], [104, 188]],
    trees: [["tree.bamboo", 0.54, 0.3], ["tree.maple", 0.5, 0.05], ["tree.ginkgo", 0.48, 0.02]],
  },
  snow: {
    land: (x, y) => blob(x, y, 96, 96, 80, 351, 0.22),
    // Terraces that climb to the back.
    height: (x, y) => 1.4 + Math.max(0, 0.52 - (x + y) / (2 * SIZE) + (fbm((x - y) * 0.02, (x + y) * 0.03, 361) - 0.5) * 0.3) * 15,
    most: 4,
    beach: 0.03,
    lakes: [[52, 118, 11, 8], [138, 74, 9, 6]],
    river: [[120, 44], [126, 66], [122, 90], [134, 116], [130, 142], [140, 186]],
    trees: [["tree.cedar", 0.47, 0.42], ["tree.pine", 0.44, 0.04]],
  },
  moon: {
    land: (x, y) => blob(x, y, 96, 96, 76, 371, 0.5),
    height: (x, y) => 1.4 + Math.max(0, fbm(x * 0.024, y * 0.024, 381) - 0.5) * 17 * Math.min(1, Math.max(0, Math.hypot(x - 100, y - 100) - 18) / 16),
    most: 4,
    beach: 0.06,
    lakes: [[62, 66, 10, 7], [140, 136, 11, 8], [58, 138, 8, 6]],
    river: [[118, 36], [130, 58], [124, 78], [142, 98], [156, 110], [180, 124]],
    trees: [["tree.moon", 0.49, 0.32], ["nature.glowcap", 0.44, 0.08], ["nature.crystal", 0.4, 0.012]],
  },
  sky: {
    // One wide cloud with land on it, and small ones that drift around.
    land: (x, y) => {
      let d = blob(x, y, 100, 98, 58, 471, 0.3);
      for (const [a, b, r] of [[30, 52, 16], [26, 108, 13], [54, 164, 17], [112, 174, 14], [168, 150, 17], [174, 92, 13], [160, 40, 16], [100, 22, 14], [58, 26, 10]]) d = Math.min(d, blob(x, y, a, b, r, 481 + a, 0.5));
      return d;
    },
    height: (x, y) => 1.4 + Math.max(0, fbm(x * 0.03, y * 0.03, 491) - 0.52) * 15 * Math.min(1, Math.max(0, Math.hypot(x - 100, y - 100) - 18) / 16),
    most: 4,
    beach: 0.09,
    lakes: [[72, 70, 9, 6], [132, 128, 10, 7]],
    river: [[112, 50], [122, 68], [118, 84], [138, 100], [150, 116], [164, 128]],
    trees: [["tree.star", 0.52, 0.045], ["tree.spirit", 0.5, 0.07], ["tree.maple", 0.47, 0.03], ["nature.puffball", 0.42, 0.02]],
  },
  deep: {
    // A broad plateau of the sea floor, broken by trenches that nobody has measured.
    land: (x, y) => {
      let d = blob(x, y, 98, 98, 74, 571, 0.3);
      for (const [a, b, r] of [[24, 40, 14], [22, 156, 15], [170, 166, 16], [172, 34, 14]]) d = Math.min(d, blob(x, y, a, b, r, 581 + a, 0.5));
      const crack = Math.abs(fbm(x * 0.018, y * 0.018, 577) - 0.5) + Math.max(0, 24 - Math.hypot(x - 100, y - 100)) * 0.02;
      return Math.max(d, 1.12 - crack * 9);
    },
    height: (x, y) => 1.4 + Math.max(0, fbm(x * 0.028, y * 0.028, 591) - 0.5) * 16 * Math.min(1, Math.max(0, Math.hypot(x - 100, y - 100) - 18) / 16),
    most: 4,
    beach: 0.12,
    lakes: [],
    trees: [["tree.kelptree", 0.52, 0.12], ["tree.fancoral", 0.48, 0.05], ["tree.jellytree", 0.46, 0.03]],
  },
};

/** Stars and crystals that shine in groups, in the worlds where such things grow. */
const GROVES: Partial<Record<Abroad, [a: SpriteKey, b: SpriteKey]>> = { moon: ["nature.crystal", "nature.glowcap"], sky: ["nature.starbloom", "nature.crystal"], deep: ["nature.crystal", "nature.crystal"] };

export function makeCountry(place: Abroad): World {
  const s = SHAPES[place];
  const n = SIZE * SIZE;
  const mat = new Uint8Array(n);
  const level = new Uint8Array(n);
  const fixed = new Uint8Array(n);
  const each = (fn: (k: number, i: number, j: number) => void) => {
    for (let j = 0; j < SIZE; j++) for (let i = 0; i < SIZE; i++) fn(j * SIZE + i, i, j);
  };
  const inPad = (i: number, j: number, more = 0) => i >= PAD.x0 - more && i < PAD.x1 + more && j >= PAD.y0 - more && j < PAD.y1 + more;
  each((k, i, j) => {
    const edge = Math.min(i, j, SIZE - 1 - i, SIZE - 1 - j);
    const d = s.land(i + 0.5, j + 0.5) + Math.max(0, 10 - edge) * 0.2;
    mat[k] = inPad(i, j, 3) ? Mat.Grass : d > 1 ? Mat.Water : d > 1 - s.beach - Math.max(0, fbm(i * 0.05, j * 0.05, 391) - 0.4) * 0.16 ? Mat.Sand : Mat.Grass;
    // The land rises gently from its shores.
    if (mat[k] === Mat.Grass) level[k] = Math.max(0, Math.min(s.most, Math.floor(Math.min(s.height(i, j), (1 - d) * 26))));
  });
  removeSpecks(mat, SIZE, 14);
  each((k, i, j) => {
    if (inPad(i, j)) {
      level[k] = 1;
      fixed[k] = 1;
    } else if (mat[k] !== Mat.Grass) {
      level[k] = 0;
      fixed[k] = 1;
    } else for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) if (mat[k + b * SIZE + a] !== Mat.Grass) [level[k], fixed[k]] = [0, 1];
  });
  smooth(level, fixed, SIZE, s.most);

  // The river only ever runs downhill, and keeps clear of the hamlet.
  if (s.river) {
    let flow: number = s.most;
    for (let q = 0; q < s.river.length - 1; q++) {
      const [[ax, ay], [bx, by]]: [number, number][] = [s.river[q], s.river[q + 1]];
      for (let t = 0; t < 40; t++) {
        const f = t / 40;
        const ease = f * f * (3 - 2 * f);
        const [x, y]: [number, number] = [ax + (bx - ax) * ease + (fbm(q + f, 3, 401) - 0.5) * 5, ay + (by - ay) * f];
        const c = Math.floor(y) * SIZE + Math.floor(x);
        if (mat[c] === Mat.Water) continue;
        flow = Math.min(flow, level[c]);
        const wide = 1.4 + (q / s.river.length) * 1.6;
        for (let b = -5; b <= 5; b++)
          for (let a = -5; a <= 5; a++) {
            const [i, j] = [Math.floor(x) + a, Math.floor(y) + b];
            const k = j * SIZE + i;
            const d = Math.hypot(i + 0.5 - x, j + 0.5 - y);
            if (i < 2 || j < 2 || i > SIZE - 3 || j > SIZE - 3 || inPad(i, j) || mat[k] === Mat.Water || mat[k] === Mat.Fresh || d > wide + 1.6) continue;
            level[k] = Math.min(level[k], flow);
            fixed[k] = 1;
            if (d < wide) mat[k] = Mat.Fresh;
          }
      }
    }
  }
  for (const [lx, ly, rx, ry] of s.lakes) {
    const l = level[ly * SIZE + lx];
    each((k, i, j) => {
      const e = Math.hypot((i - lx) / rx, (j - ly) / ry) + (fbm(i * 0.12, j * 0.12, 411) - 0.5) * 0.6;
      if (e > 1.35 || mat[k] !== Mat.Grass || inPad(i, j)) return;
      level[k] = l;
      fixed[k] = 1;
      if (e < 1) mat[k] = Mat.Fresh;
    });
  }
  soften(level, fixed, SIZE, s.most);
  removeSpecks(level, SIZE, 16);

  // Two dirt roads cross where the hamlet stands.
  const [hx, hy] = HEART;
  const road = (i: number, j: number) => {
    const k = j * SIZE + i;
    if (mat[k] === Mat.Grass) mat[k] = Mat.Path;
  };
  for (let i = PAD.x0 + 1; i < PAD.x1 - 1; i++) road(i, hy);
  for (let j = PAD.y0 + 1; j < PAD.y1 - 1; j++) road(hx, j);

  const objects: Placed[] = [];
  const add = (key: SpriteKey, variant: number, x: number, y: number) => objects.push({ id: objects.length, key, variant, facing: 0, x, y });
  const free = (i: number, j: number) => {
    const l = level[j * SIZE + i];
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (mat[(j + b) * SIZE + i + a] !== Mat.Grass || level[(j + b) * SIZE + i + a] !== l) return false;
    return true;
  };
  for (let j = 6; j < SIZE - 6; j++)
    for (let i = 6; i < SIZE - 6; i++) {
      const h = (q: number) => hash(i, j, q + 420);
      const k = j * SIZE + i;
      const [x, y, v] = [i + 0.25 + h(1) * 0.5, j + 0.25 + h(2) * 0.5, Math.floor(h(4) * 12)];
      if (mat[k] === Mat.Sand && h(3) < 0.014 && level[k] === 0) add("nature.rock", v % 4, x, y);
      if (mat[k] !== Mat.Grass || inPad(i, j, 2) || !free(i, j)) continue;
      const wood = fbm(i * 0.055, j * 0.055, 431, 3);
      const p = h(5);
      let from = 0;
      const found = s.trees.find(([, least, share]) => wood > least && (from += share) > p);
      if (found) add(found[0], v % (found[0] === "nature.glowcap" || found[0] === "nature.crystal" ? 6 : Math.min(4, defOf(found[0]).variants)), x, y);
      else if (h(6) < 0.02) add("nature.bush", v % 4, x, y);
      else if (h(7) < (fbm(i * 0.11, j * 0.11, 441) > 0.6 ? 0.12 : 0.004)) add("nature.flowers", v % 3, x, y);
      else if (h(8) < 0.006) add("nature.rock", v % 4, x, y);
    }
  const grove = GROVES[place];
  if (grove)
    for (const [cx, cy] of [[74, 84], [128, 62], [70, 120], [118, 134], [146, 82], [96, 64]])
      for (let q = 0; q < 9; q++) {
        const [i, j] = [cx + Math.floor(hash(q, cx, 451) * 9) - 4, cy + Math.floor(hash(q, cy, 452) * 9) - 4];
        if (free(i, j) && !objects.some((o) => Math.abs(o.x - i - 0.5) < 1 && Math.abs(o.y - j - 0.5) < 1)) add(grove[q % 3 ? 0 : 1], q % Math.min(6, defOf(grove[q % 3 ? 0 : 1]).variants), i + 0.5, j + 0.5);
      }
  return { size: SIZE, mat, level, taken: claimed(SIZE, objects), objects };
}
