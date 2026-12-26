import type { Sprite } from "../canvas";
import { hash } from "../noise";
import { MARK, PAPER_LIT, R } from "../palette";
import type { Face, Pen, RoofKind } from "../piece";
import { masonry, noren } from "./buildings";
import { flame } from "./decor";
import { barrel, chimney, CLOTHS, draw, eave, fence, lamp, logs, pot, roof, shrub, smoke, step, storey, yard, type Ramp, type WallKind } from "./homes";

/** Houses and wonders of the magic world: mushrooms, trees to live in, halls of stone and towers of crystal. */

/** Colours that shine by themselves at any hour. */
export const MANA = MARK[3];
export const ROSE = MARK[0];
export const GOLD = MARK[1];
export type Gem = readonly [dark: number, low: number, mid: number, high: number, tip: number];
export const GEMS: Gem[] = [
  [R.water[0], R.water[2], R.water[4], MANA, R.plaster[3]],
  [R.lacquer[0], R.lacquer[1], ROSE, ROSE, R.plaster[3]],
  [R.wood[0], R.wood[2], R.lamp[1], GOLD, R.plaster[3]],
  [R.tile[0], R.tile[1], R.tile[3], R.tile[4], R.plaster[3]],
];
export const CAPS: Ramp[] = [R.lacquer, R.water, [R.stone[0], R.lacquer[0], R.stone[1], R.stone[2], R.stone[3]], R.foliage, [R.wood[0], R.wood[1], R.lamp[0], R.lamp[1], R.lamp[2]], R.tile, R.earth];

/** Crystal with flat sides and a slanted tip. */
export const crystal = (p: Pen, x: number, y: number, z: number, h: number, r: number, gem: Gem) =>
  p.turn(x, y, z, z + h, (t) => (t < 0.12 ? r * (0.7 + t * 2.5) : t < 0.68 ? r : r * Math.max(0.06, (1 - t) / 0.32)), gem, 2, (t, f) => {
    if (t > 0.97) return gem[3];
    if (Math.abs(f + 0.28) < 0.1 && t < 0.8) return gem[4];
    return f < -0.28 ? gem[3] : f < 0.3 ? gem[t > 0.68 ? 3 : 2] : f < 0.72 ? gem[1] : gem[0];
  });

/** Round cap of a mushroom. */
export const cap = (p: Pen, x: number, y: number, z: number, r: number, h: number, ramp: Ramp, seed: number, dots = R.plaster[3]) => {
  p.turn(x, y, z - 2, z, () => r * 0.82, R.plaster, 1);
  p.turn(x, y, z, z + h, (t) => r * Math.sqrt(Math.max(0.02, 1 - t ** 2.2)), ramp, 2.6, (t, f) => {
    if (t < 0.06) return ramp[1];
    const [u, w] = [Math.round(f * 3.4 + t * 2), Math.round(t * 4.2)];
    const near = Math.abs(f * 3.4 + t * 2 - u) + Math.abs(t * 4.2 - w) < 0.42;
    return near && t < 0.84 && hash(u, w, seed) > 0.45 ? dots : 0;
  });
};
export const stalk = (p: Pen, x: number, y: number, z: number, h: number, r: number) => p.turn(x, y, z, z + h, (t) => r * (1.1 - t * 0.22), R.plaster, 2.7);

/** Round door and windows on the front of a stalk or trunk. */
export const door = (p: Pen, x: number, y: number, z: number, h: number, w: number) => {
  const mid = w / 2;
  p.iso.planeY(y, Math.round(x - mid), Math.round(x + mid), z, z + h, (u, q) => {
    const [a, b] = [u + 0.5 - x, q - z - h + mid];
    if (b > 0 && Math.hypot(a, b) > mid) return 0;
    const rim = b > 0 ? Math.hypot(a, b) > mid - 1.2 : Math.abs(a) > mid - 1.2;
    return rim ? R.bark[1] : Math.abs(a - mid * 0.4) < 0.7 && Math.abs(q - z - h * 0.42) < 0.8 ? GOLD : (u + 40) % 3 === 0 ? R.wood[0] : R.wood[1];
  });
};
export const pane = (p: Pen, x: number, y: number, z: number, r: number) =>
  p.iso.planeY(y, Math.floor(x - r), Math.ceil(x + r), Math.floor(z - r), Math.ceil(z + r), (u, q) => {
    const d = Math.hypot(u + 0.5 - x, q + 0.5 - z);
    return d > r ? 0 : d > r - 1.2 ? R.bark[1] : Math.abs(u + 0.5 - x) < 0.7 ? R.wood[1] : PAPER_LIT[2];
  });
/** Signs that glow in a band of a wall. */
export const runes = (z0: number, seed: number, ink = MANA) => (f: Face, a: number, z: number) => {
  if (f === "top" || z < z0 || z > z0 + 4) return 0;
  const [q, u] = [Math.floor(a / 5), ((a % 5) + 5) % 5];
  return u < 3 && hash(q * 7 + u, z - z0, seed) > 0.52 ? ink : 0;
};
export const moss = (p: Pen, w: number, d: number) => yard(p, w, d, 1);
export const glowcaps = (p: Pen, spots: [number, number][], seed: number) => spots.forEach(([x, y], i) => {
  const h = 4 + Math.floor(hash(i, seed, 3) * 4);
  p.turn(x, y, 0, h, () => 0.9, R.plaster, 2.4);
  p.turn(x, y, h, h + 3, (t) => 2.8 * Math.sqrt(1 - t * t * 0.9), i % 2 ? [R.water[2], MANA, MANA] : [R.lacquer[1], ROSE, ROSE], 1.4);
});

/** Mushroom to live in. */
export const shroom = (v: number, mirror: boolean): Sprite =>
  draw("building.shroom", [2, 2], 58, mirror, [[16, 26, 12, 22]], (p) => {
    const ramp = CAPS[v % 7];
    const plan = Math.floor(v / 7) % 3;
    moss(p, 32, 32);
    if (plan === 0) {
      stalk(p, 15, 14, 0, 22, 9);
      door(p, 13, 23, 0, 14, 9);
      pane(p, 21, 21, 13, 3);
      cap(p, 15, 14, 21, 16, 17 + (v % 3) * 3, ramp, v);
      glowcaps(p, [[28, 26], [25, 30]], v);
    } else if (plan === 1) {
      // Two that grew together.
      stalk(p, 10, 9, 0, 27, 6);
      cap(p, 10, 9, 26, 12, 14, CAPS[(v + 2) % 7], v + 9);
      stalk(p, 20, 19, 0, 16, 8);
      door(p, 18, 27, 0, 12, 8);
      cap(p, 20, 19, 15, 13, 13, ramp, v);
      glowcaps(p, [[7, 27]], v);
    } else {
      // Tall pointed cap with a chimney.
      stalk(p, 15, 15, 0, 19, 10);
      door(p, 11, 25, 0, 13, 8);
      pane(p, 20, 24, 10, 3);
      p.turn(15, 15, 17, 48, (t) => 15 * (1 - t) ** 0.8 + 1, ramp, 2.6, (t, f) => (t < 0.05 ? ramp[1] : hash(Math.round(f * 4 + t * 6), Math.round(t * 7), v) > 0.82 ? R.plaster[3] : 0));
      p.turn(23, 9, 20, 40, () => 1.7, R.earth, 2.4, (t) => (t > 0.9 ? R.bark[0] : 0));
      pot(p, 27, 28, v);
    }
  });

export const leafRamp = (v: number): Ramp => [R.foliage, R.maple, R.grass, [R.water[0], R.water[1], R.water[2], R.water[3], R.water[4]], R.sakura][v % 5];
/** Trunk that is wide enough to live in. */
export const trunk = (p: Pen, x: number, y: number, z0: number, z1: number, r: number) =>
  p.turn(x, y, z0, z1, (t) => r * (1 + (1 - t) ** 5 * 0.7), R.bark, 2.3, (t, f) => (hash(Math.round(f * 6), Math.round(t * 5), 5) > 0.74 ? R.bark[1] : 0));
export const crown = (p: Pen, x: number, y: number, z: number, r: number, ramp: Ramp, seed: number) => {
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + seed;
    shrub(p, x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * (0.5 + hash(i, seed, 2) * 0.14), ramp, z + Math.round(hash(i, seed, 4) * r * 0.4));
  }
  shrub(p, x, y, r * 0.66, ramp, z + Math.round(r * 0.55));
};

/** House of elves in a tree. */
export const treehouse = (v: number, mirror: boolean): Sprite =>
  draw("building.treehouse", [3, 3], 104, mirror, [[24, 36, 40, 34], [40, 24, 36, 22]], (p) => {
    const ramp = leafRamp(v);
    const kind = (["moss", "straw", "copper", "bark"] as RoofKind[])[v % 4];
    moss(p, 48, 48);
    const plan = Math.floor(v / 2) % 3;
    trunk(p, 22, 20, 0, plan === 1 ? 34 : 60, 7);
    door(p, 22, 28, 0, 13, 8);
    if (plan === 0) {
      crown(p, 20, 16, 52, 17, ramp, v);
      p.box(8, 24, 28, 42, 44, 30, R.wood, 2);
      storey(p, 11, 24, 32, 39, 30, 15, v % 3 ? "wood" : "ochre", "wdw", "g");
      roof(p, "across", 11, 22, 32, 39, 45, 14, kind, "wood", 4);
    } else if (plan === 1) {
      p.box(4, 4, 32, 42, 40, 35, R.wood, 2);
      storey(p, 8, 8, 36, 32, 35, 16, "log", "wdg", "gw");
      p.hipped(2, 42, 2, 38, 50, 22, kind);
      crown(p, 10, 8, 62, 11, ramp, v);
    } else {
      // Two little rooms at different heights, joined by a bridge.
      crown(p, 22, 14, 56, 16, ramp, v);
      p.turn(12, 30, 22, 24, () => 9, R.wood, 2);
      p.turn(12, 30, 24, 38, () => 7, R.plaster, 2.7, (t, f) => (t < 0.12 ? R.bark[1] : Math.abs(f + 0.2) < 0.2 && t > 0.3 && t < 0.75 ? PAPER_LIT[2] : 0));
      p.turn(12, 30, 37, 52, (t) => 10 * (1 - t) + 0.6, CAPS[(v + 1) % 7], 2.6);
      p.turn(36, 22, 34, 36, () => 8, R.wood, 2);
      p.turn(36, 22, 36, 48, () => 6, R.wood, 2.4, (t, f) => (Math.abs(f + 0.1) < 0.25 && t > 0.2 && t < 0.8 ? PAPER_LIT[2] : 0));
      p.turn(36, 22, 47, 62, (t) => 9 * (1 - t) + 0.6, CAPS[(v + 3) % 7], 2.6);
      p.line([18, 32, 26], [33, 26, 37], R.sand[2], 3);
      p.line([18, 33, 29], [33, 27, 40], R.sand[1], 3);
    }
    for (const [x, y] of [[41, 40], [6, 42]]) lantern(p, x, y, 9 + (v % 3) * 2);
    for (let z = 2; z < 28; z += 4) p.box(34, 40, z, 40, 41, z + 1, R.wood, 3);
    glowcaps(p, [[44, 12], [42, 45]], v);
  });

/** Stone hall of dwarfs, with runes over the door. */
export const runehall = (v: number, mirror: boolean): Sprite =>
  draw("building.runehall", [3, 4], 92, mirror, [[24, 60, 14, 32]], (p) => {
    const kind = (["slate", "ink", "copper", "clay", "grey"] as RoofKind[])[v % 5];
    const ink = [MANA, GOLD, ROSE][v % 3];
    p.box(2, 2, 0, 46, 62, 4, R.stone, 2, masonry(8));
    const wide = v % 2 ? 40 : 34;
    const m = masonry(7);
    const sign = runes(20, v, ink);
    p.box(5, 5, 4, 5 + wide, 50, 28, R.stone, 3, (f, a, z) => sign(f, a, z) || m(f, a, z));
    door(p, 5 + wide / 2, 50, 4, 17, 13);
    for (const x of [10, wide]) p.box(x - 2, 50, 4, x + 3, 53, 26, R.stone, 3);
    if (v % 4 < 2) {
      roof(p, "across", 5, 5, 5 + wide, 50, 28, 20, kind, "grey", 5);
      storey(p, 12, 12, wide - 2, 30, 40, 14, "grey", "mm", "m");
      roof(p, "along", 12, 12, wide - 2, 30, 54, 12, kind, "grey", 4);
    } else {
      p.hipped(1, 9 + wide, 1, 54, 27, 14, kind, 0.5);
      p.box(12, 12, 38, wide - 2, 36, 52, R.stone, 3, (f, a, z) => (f !== "top" && z > 42 && z < 49 && a % 8 < 3 ? PAPER_LIT[2] : m(f, a, z)));
      p.hipped(8, wide + 2, 8, 40, 51, 18, kind);
    }
    chimney(p, 40, 10, 4, 58);
    crystal(p, 41, 57, 4, 13, 3, GEMS[v % 4]);
    crystal(p, 7, 58, 4, 10, 2.6, GEMS[v % 4]);
  });

/** Block of towers cut from crystal, for those who made their fortune. */
export const spire = (v: number, mirror: boolean): Sprite =>
  draw("building.spire", [5, 4], 128, mirror, [[38, 28, 70, 60], [60, 50, 16, 30], [18, 50, 16, 30]], (p) => {
    const gem = GEMS[v % 4];
    const kind = (["copper", "ink", "red", "slate"] as RoofKind[])[v % 4];
    p.box(2, 2, 0, 78, 62, 5, R.stone, 3, masonry(8));
    const wall: WallKind = v % 2 ? "plaster" : "grey";
    storey(p, 8, 8, 72, 40, 5, 20, wall, "wggwwggw", "wgw", R.stone);
    p.hipped(3, 77, 3, 45, 25, 10, kind, 0.5);
    const tall = 66 + (v % 3) * 10;
    if (v % 5 < 3) {
      p.turn(38, 24, 32, 38, () => 13, R.stone, 3);
      crystal(p, 38, 24, 36, tall, 11, gem);
      crystal(p, 20, 20, 32, tall * 0.55, 6, gem);
      crystal(p, 58, 26, 32, tall * 0.62, 7, gem);
      crystal(p, 50, 36, 32, tall * 0.3, 4, gem);
    } else {
      storey(p, 24, 12, 54, 36, 34, 20, wall, "wgw", "g", R.stone);
      p.hipped(19, 59, 7, 41, 53, 9, kind, 0.5);
      crystal(p, 39, 24, 58, tall * 0.6, 9, gem);
      for (const x of [14, 64]) crystal(p, x, 24, 32, 30, 5, gem);
    }
    storey(p, 30, 40, 50, 52, 5, 17, wall, "d", "w", R.stone);
    p.gable(27, 53, 38, 56, 21, 8, kind);
    for (const [x, y] of [[8, 54], [72, 54], [70, 46]]) crystal(p, x, y, 5, 10 + (x % 5), 2.6, gem);
    shrub(p, 18, 54, 4, leafRamp(v), 5);
    shrub(p, 62, 55, 4, leafRamp(v + 1), 5);
  });

/** Lantern on a post. */
export const lantern = (p: Pen, x: number, y: number, z: number, red = false) => {
  p.post(x, y - 1, 0, z + 9, R.bark, 2);
  lamp(p, x, y + 1, z, red);
};
export const flask = (p: Pen, x: number, y: number, z: number, n: number) => {
  const c = [MANA, ROSE, GOLD, R.foliage[4]][n % 4];
  p.turn(x, y, z, z + 5, (t) => (t < 0.6 ? 2 : 0.8), [R.water[1], c, c], 1.5);
};

/** Stall with charms and little bottles. */
export const charmstall = (v: number, mirror: boolean): Sprite =>
  draw("building.charmstall", [2, 1], 46, mirror, [[16, 8, 18, 22]], (p) => {
    const c = CLOTHS[v % 7];
    p.box(2, 2, 0, 30, 6, 20, R.bark, 2);
    p.box(3, 9, 0, 29, 14, 8, R.wood, 2, (f, a) => (f !== "top" && a % 5 === 0 ? R.wood[0] : 0));
    for (let i = 0; i < 5; i++) if (v % 3 !== 1 || i % 2) flask(p, 6 + i * 5, 11, 8, v + i);
      else crystal(p, 6 + i * 5, 11, 8, 8, 1.8, GEMS[(v + i) % 3]);
    for (const x of [3, 28]) p.post(x, 13, 0, 26, R.bark, 2);
    if (v % 2) p.hipped(-2, 34, -2, 18, 25, 13, (["copper", "red", "moss"] as RoofKind[])[v % 3]);
    else p.field(-1, 33, -2, 18, (_x, y) => 27 + (18 - y) * 0.45, 2, (x, _y, d) => (d ? c[0] : (x + 40) % 8 < 4 ? c[2] : R.plaster[3]));
    lamp(p, 30, 17, 14, v % 2 === 1);
  });

/** Shop under a pointed hat, with a kettle that bubbles. */
export const potions = (v: number, mirror: boolean): Sprite =>
  draw("building.potions", [2, 2], 78, mirror, [[14, 26, 14, 26]], (p, f) => {
    p.box(2, 2, 0, 30, 30, 2, R.stone, 2);
    const hat = CAPS[(v * 3 + 1) % 7];
    p.turn(13, 12, 2, 26, () => 10, v % 2 ? R.plaster : R.stone, 2.8, (t, q) => (t < 0.08 || Math.abs(t - 0.62) < 0.03 ? R.bark[1] : hash(Math.round(q * 6), Math.round(t * 6), v) > 0.85 ? R.stone[2] : 0));
    door(p, 10, 22, 2, 13, 8);
    pane(p, 18, 21, 15, 3.2);
    p.turn(13, 12, 24, 27, () => 15, hat, 2);
    p.turn(13, 12, 27, 62, (t) => 12 * (1 - t) ** 1.2 + 0.7, hat, 2.6, (t, q) => (Math.abs(t - 0.1) < 0.05 ? GOLD : hash(Math.round(q * 3 + t * 4), Math.round(t * 6), v + 3) > 0.86 ? R.lamp[2] : 0));
    p.turn(25, 26, 2, 9, (t) => 3 + Math.sin(t * 3) * 1.6, R.tile, 1.4, (t) => (t > 0.84 ? [MANA, ROSE, GOLD][v % 3] : 0));
    for (let i = 0; i < 3; i++) p.dot(24 + ((i * 2 + f) % 4), 26, 11 + ((f * 3 + i * 5) % 12), [MANA, ROSE, GOLD][v % 3]);
    flask(p, 28, 14, 2, v);
  }, { frames: 4, fps: 3 });

/** Inn with the head of a dragon on its ridge. */
export const dragoninn = (v: number, mirror: boolean): Sprite =>
  draw("building.dragoninn", [3, 3], 92, mirror, [[14, 44, 14, 30], [36, 44, 14, 30]], (p) => {
    const kind = (["red", "copper", "ink", "clay", "moss"] as RoofKind[])[v % 5];
    const w = (["log", "dark", "wood", "red"] as WallKind[])[v % 4];
    p.box(2, 2, 0, 46, 46, 3, R.stone, 2, masonry());
    storey(p, 5, 5, 42, 36, 3, 18, w, v % 2 ? "sdds" : "gddg", "wgw");
    eave(p, 2, 45, 36, 43, 18, kind);
    storey(p, 5, 5, 42, 34, 21, 14, "ochre", "kgk", "wg");
    roof(p, "along", 5, 5, 42, 34, 35, 22, kind, "ochre", 5);
    // Dragon heads at both ends of the ridge.
    for (const x of [2, 43]) {
      p.box(x, 18, 54, x + 4, 22, 64, R.foliage, 3);
      p.box(x + (x > 9 ? 2 : -3), 18, 62, x + (x > 9 ? 8 : 3), 22, 67, R.foliage, 3);
      p.dot(x + (x > 9 ? 5 : 0), 22, 65, GOLD);
      p.line([x + 2, 20, 67], [x + (x > 9 ? -3 : 6), 20, 73], R.plaster[3]);
    }
    noren(p, 38, 14, 32, 12, 20, CLOTHS[(v + 1) % 7]);
    for (const x of [6, 40]) lantern(p, x, 44, 10, true);
    barrel(p, 44, 40, 3, 8);
    barrel(p, 44, 33, 3, 8);
  });

/** Bazaar under round tents. */
export const bazaar = (v: number, mirror: boolean): Sprite =>
  draw("building.bazaar", [4, 4], 86, mirror, [[20, 52, 14, 34], [48, 52, 14, 34]], (p) => {
    p.box(1, 1, 0, 63, 63, 3, R.sand, 2, (f, x, y) => (f === "top" && (Math.floor(x / 7) + Math.floor(y / 7)) % 2 ? R.sand[2] : 0));
    const tent = (x: number, y: number, r: number, h: number, c: Ramp, z = 3) => {
      p.turn(x, y, z, z + h, () => r * 0.86, R.plaster, 2.5, (t, f) => (Math.abs(f + 0.15) < 0.24 && t < 0.72 ? (t > 0.6 ? c[1] : R.bark[0]) : Math.floor((f + 2) * 5) % 2 ? c[2] : 0));
      p.turn(x, y, z + h, z + h + Math.round(r * 1.5), (t) => (r + 1) * Math.sqrt(Math.max(0.01, 1 - t * t)) * (1 - t * 0.2), c, 2.6, (_t, f) => (Math.floor((f + 2) * 4) % 2 ? R.plaster[3] : 0));
      p.turn(x, y, z + h + Math.round(r * 1.5), z + h + Math.round(r * 1.5) + 7, (t) => 1.6 - t, [R.wood[1], GOLD, GOLD], 1.5);
    };
    tent(16, 16, 14, 16, CLOTHS[v % 7]);
    tent(46, 14, 13, 13, CLOTHS[(v + 2) % 7]);
    tent(30, 32, 18, 20, CLOTHS[(v + 4) % 7]);
    for (let i = 0; i < 4; i++) {
      const x = 6 + i * 15;
      p.box(x, 52, 3, x + 10, 58, 9, R.wood, 2);
      for (let k = 0; k < 3; k++) if ((i + v) % 2) flask(p, x + 2 + k * 3, 55, 9, i + k);
        else crystal(p, x + 2 + k * 3, 55, 9, 6, 1.5, GEMS[(i + k + v) % 3]);
    }
    for (const [x, y] of [[60, 34], [60, 60], [4, 60]]) lantern(p, x, y, 13);
  });

/** Small pit where crystals are dug. */
export const dig = (v: number, mirror: boolean): Sprite =>
  draw("building.dig", [2, 1], 30, mirror, [[16, 8, 8, 18]], (p) => {
    p.field(1, 31, 1, 15, (x, y) => (Math.hypot((x - 15) / 12, (y - 8) / 6) < 0.9 ? 1 : 3 + hash(x >> 1, y >> 1, v) * 2), 2, (x, y, d) => (d ? R.earth[1] : hash(x >> 1, y >> 1, v + 1) > 0.6 ? R.earth[3] : R.earth[2]));
    const gem = GEMS[v % 3];
    for (let i = 0; i < 4; i++) crystal(p, 7 + i * 5, 6 + (i % 2) * 4, 1, 8 + hash(i, v, 2) * 10, 2 + hash(i, v, 5), gem);
    if (v % 2) {
      p.box(24, 9, 2, 31, 14, 8, R.wood, 2);
      crystal(p, 27, 12, 7, 6, 1.6, gem);
    } else {
      p.line([26, 12, 2], [29, 9, 17], R.wood[2]);
      p.line([25, 9, 15], [32, 9, 17], R.tile[3]);
    }
  });

/** Workshop where signs are cut into stone. */
export const runeshop = (v: number, mirror: boolean): Sprite =>
  draw("building.runeshop", [3, 2], 64, mirror, [[12, 28, 12, 22], [38, 20, 16, 26]], (p, f) => {
    const kind = (["slate", "board", "copper", "ink", "moss"] as RoofKind[])[v % 5];
    yard(p, 48, 32, 0);
    storey(p, 3, 3, 28, 24, 0, 18, (["grey", "dark", "log"] as WallKind[])[v % 3], v % 2 ? "dw" : "gd", "wb");
    roof(p, v % 2 ? "across" : "along", 3, 3, 28, 24, 18, 14, kind, "wood", 4);
    // The stone that is being cut floats over its block.
    p.box(33, 8, 0, 44, 18, 6, R.stone, 2, masonry(5));
    const up = 10 + [0, 1, 2, 1][f];
    const ink = [MANA, GOLD, ROSE][v % 3];
    p.box(35, 10, up, 42, 16, up + 13, R.stone, 3, (q, a, z) => (q !== "top" && hash(a, z - up, v) > 0.72 && z > up + 1 && z < up + 11 ? ink : 0));
    for (let i = 0; i < 3; i++) p.box(32 + i * 5, 24, 0, 36 + i * 5, 28, 5 + i * 2, R.stone, 3);
    crystal(p, 6, 28, 0, 9, 2, GEMS[v % 3]);
  }, { frames: 4, fps: 3 });

/** Forge of the dwarfs, with a fire that never goes out. */
export const forge = (v: number, mirror: boolean): Sprite =>
  draw("building.forge", [3, 3], 86, mirror, [[34, 36, 8, 50]], (p, f) => {
    p.box(2, 2, 0, 46, 46, 3, R.stone, 2, masonry(8));
    const m = masonry(7);
    p.box(5, 5, 3, 28, 38, 25, R.stone, 3, (q, a, z) => runes(18, v, GOLD)(q, a, z) || m(q, a, z));
    door(p, 16, 38, 3, 15, 11);
    roof(p, "across", 5, 5, 28, 38, 25, 16, v % 2 ? "slate" : "clay", "grey", 4);
    p.box(31, 6, 3, 45, 26, 24, R.earth, 2, masonry(5));
    chimney(p, 38, 13, 24, 62);
    smoke(p, 38, 13, 63, f, true);
    p.iso.planeY(26, 33, 43, 4, 14, (x, z) => (Math.hypot(x - 38, Math.max(0, z - 8)) > 5 ? 0 : [R.lamp[0], R.lamp[1], R.lamp[2]][Math.floor(hash(x, z, f) * 3)]));
    p.box(33, 33, 3, 41, 39, 8, R.bark, 1);
    p.box(31, 34, 8, 43, 38, 11, R.tile, 2);
    if (f % 2) p.dot(37, 38, 13 + f, GOLD);
    barrel(p, 8, 43, 3, 7);
    logs(p, 18, 28, 42, 3, 3);
  }, { frames: 4, fps: 5 });

/** Works where golems lift and carry. */
export const golemworks = (v: number, mirror: boolean): Sprite =>
  draw("building.golemworks", [4, 4], 92, mirror, [[46, 50, 26, 30], [20, 58, 14, 26]], (p, f) => {
    p.box(2, 2, 0, 62, 62, 3, R.stone, 2, masonry(8));
    const kind = (["slate", "copper", "ink"] as RoofKind[])[v % 3];
    const m = masonry(8);
    p.box(5, 5, 3, 58, 32, 30, R.stone, 3, (q, a, z) => runes(24, v)(q, a, z) || (q !== "top" && z > 9 && z < 20 && a % 13 > 4 && a % 13 < 10 ? PAPER_LIT[1] : m(q, a, z)));
    for (let i = 0; i < 3; i++) roof(p, "across", 5 + i * 18, 5, 21 + i * 18, 32, 30, 13, kind, "grey", 2);
    chimney(p, 12, 10, 30, 64);
    smoke(p, 12, 10, 65, f);
    // The golem: legs, body, head and arms of rock with one glowing eye.
    const sway = [0, 1, 0, -1][f];
    const rock = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => p.box(x0, y0, z0, x1, y1, z1, v % 2 ? R.sand : R.earth, 2, (_q, a, z) => (hash(a >> 1, z >> 1, 7) > 0.9 ? R.foliage[3] : 0));
    rock(37, 48, 3, 43, 54, 13);
    rock(48, 48, 3, 54, 54, 13);
    rock(30, 48, 14 + sway, 35, 56, 31 + sway);
    rock(35, 46, 12, 56, 56, 31);
    rock(56, 48, 14 - sway, 61, 56, 31 - sway);
    rock(40, 47, 31, 51, 56, 40);
    p.iso.planeY(56, 35, 56, 12, 40, (x, z) => (z > 34 && z < 37 && (x === 43 || x === 44 || x === 47 || x === 48) ? MANA : Math.abs(x - 45.5) + Math.abs(z - 22) < 5 && Math.abs(x - 45.5) + Math.abs(z - 22) > 2.5 ? MANA : 0));
    p.box(6, 42, 3, 24, 56, 11, R.wood, 2, (q, a) => (q !== "top" && a % 6 === 0 ? R.wood[0] : 0));
    for (let i = 0; i < 4; i++) crystal(p, 9 + i * 4, 48 + (i % 2) * 4, 10, 9, 2, GEMS[(v + i) % 3]);
  }, { frames: 4, fps: 3 });

/** Bed of glowing mushrooms and moonberries. */
export const glowbed = (v: number, mirror: boolean): Sprite =>
  draw("building.glowbed", [3, 3], 30, mirror, [[24, 24, 6, 34]], (p) => {
    p.field(1, 47, 1, 47, (_x, y) => 1 + (y % 9 < 5 ? 2 : 0), 2, (x, y, d) => (y % 9 < 5 ? (hash(x >> 1, y >> 1, v) > 0.7 ? R.bark[2] : R.bark[1]) : d ? R.bark[0] : R.grass[1]));
    for (let j = 0; j < 5; j++)
      for (let i = 0; i < 6; i++) {
        const [x, y] = [6 + i * 7.4, 4 + j * 9];
        if ((j + v) % 3 === 0) {
          p.turn(x, y, 3, 8 + ((i + v) % 3), () => 0.9, R.plaster, 2.4);
          p.turn(x, y, 8 + ((i + v) % 3), 12 + ((i + v) % 3), (t) => 3.2 * Math.sqrt(1 - t * t * 0.9), v % 2 ? [R.water[2], MANA, MANA] : [R.lacquer[1], ROSE, ROSE], 1.4);
        } else if ((j + v) % 3 === 1) {
          shrub(p, x, y, 2.6, R.foliage, 3);
          for (const [a, b] of [[-1, 6], [2, 5], [0, 4]]) p.dot(x + a, y + 2, b + 2, MANA);
        } else crystal(p, x, y, 3, 5 + ((i * 3 + v) % 5), 1.3, GEMS[(v + j) % 3]);
      }
    if (v % 2) fence(p, "bamboo", "x", 46, 2, 46);
  });

/** Farm of the magic world. */
export const moonfarm = (v: number, mirror: boolean): Sprite =>
  draw("building.moonfarm", [4, 4], 66, mirror, [[16, 34, 12, 24], [44, 40, 8, 30]], (p) => {
    moss(p, 64, 64);
    stalk(p, 15, 15, 0, 20, 10);
    door(p, 12, 25, 0, 13, 8);
    pane(p, 21, 23, 11, 3);
    cap(p, 15, 15, 19, 17, 18, CAPS[(v + 1) % 7], v);
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 4; i++) {
        const [x, y] = [36 + i * 7, 8 + j * 9];
        p.turn(x, y, 0, 6, () => 0.8, R.foliage, 2);
        p.turn(x, y, 6, 12, (t) => 3 * Math.sin(Math.PI * (0.15 + t * 0.8)), (i + v) % 2 ? [R.water[2], MANA, MANA] : [R.lacquer[1], ROSE, ROSE], 1.5);
      }
    p.field(4, 60, 38, 60, () => 1, 1, (x, y) => (y % 7 < 4 ? R.bark[hash(x >> 1, y, v) > 0.7 ? 2 : 1] : 0));
    for (let j = 0; j < 3; j++) for (let i = 0; i < 8; i++) shrub(p, 8 + i * 6.8, 40 + j * 7, 2.4, [R.foliage, R.crop, R.water][(i + j + v) % 3], 1);
    fence(p, "bamboo", "y", 61, 4, 60);
  });

/** Great farm with an orchard of glowing trees. */
export const moonestate = (v: number, mirror: boolean): Sprite =>
  draw("building.moonestate", [5, 4], 84, mirror, [[24, 34, 14, 28], [62, 20, 26, 40]], (p) => {
    moss(p, 80, 64);
    storey(p, 6, 6, 42, 30, 2, 18, "log", "wdsw", "gw");
    p.hipped(1, 47, 1, 35, 20, 22, (["moss", "straw", "copper"] as RoofKind[])[v % 3]);
    for (const [x, y] of [[56, 10], [70, 12], [62, 26], [74, 30]]) {
      p.turn(x, y, 0, 15, (t) => 2 - t * 0.6, R.bark, 2);
      crown(p, x, y, 14, 7, leafRamp(v + 3), x);
      for (let i = 0; i < 4; i++) p.dot(x - 5 + i * 3, y + 6, 18 + ((i * 5) % 9), i % 2 ? MANA : GOLD);
    }
    p.turn(52, 46, 0, 28, () => 7, R.plaster, 2.6, (t) => (t > 0.45 && t < 0.52 ? R.bark[1] : 0));
    cap(p, 52, 46, 27, 11, 12, CAPS[v % 7], v);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) p.turn(6 + i * 6, 42 + j * 7, 0, 5, (t) => 2.4 * Math.sin(Math.PI * (0.2 + t * 0.7)), [[R.water[2], MANA, MANA], [R.lacquer[1], ROSE, ROSE]][(i + j + v) % 2], 1.5);
    fence(p, "board", "x", 61, 3, 77);
  });

// Wonders and works

/** Gate between two worlds: a ring of old stone in a red frame, with light that turns in it. */
export const moongate = (_v: number, mirror: boolean): Sprite =>
  draw("building.moongate", [4, 3], 112, mirror, [[32, 26, 40, 90], [8, 40, 14, 26], [56, 40, 14, 26]], (p, f) => {
    p.box(1, 1, 0, 63, 47, 4, R.stone, 2, masonry(8));
    p.box(6, 8, 4, 58, 40, 8, R.stone, 3, masonry(8));
    for (let i = 0; i < 3; i++) p.box(20, 40 + i * 2, 0, 44, 42 + i * 2, 8 - i * 2, R.stone, 3);
    const [cx, cz, r] = [32, 41, 25];
    for (const x of [2, 56]) p.box(x, 20, 8, x + 6, 26, 86, R.lacquer, 2, (q, _a, z) => (q !== "top" && z < 16 ? R.bark[1] : 0));
    p.cast(8, 21, 12, 56, 25, 66);
    // The light comes first, then the ring around it.
    p.iso.planeY(24, cx - r, cx + r + 1, cz - r, cz + r + 1, (x, z) => {
      const [a, b] = [x + 0.5 - cx, z + 0.5 - cz];
      const d = Math.hypot(a, b);
      if (d > r - 4) return 0;
      const turn = Math.atan2(b, a) * 2 + d * 0.32 - (f / 8) * Math.PI * 2;
      const s = Math.sin(turn) + (1 - d / r) * 0.9;
      return s > 1.05 ? R.plaster[3] : s > 0.45 ? MANA : s > -0.1 ? R.water[4] : s > -0.6 ? ROSE : R.water[1];
    });
    p.iso.planeY(26, cx - r - 4, cx + r + 5, cz - r - 4, cz + r + 5, (x, z) => {
      const [a, b] = [x + 0.5 - cx, z + 0.5 - cz];
      const d = Math.hypot(a, b);
      if (d <= r - 5 || d > r + 3) return 0;
      const part = ((Math.atan2(b, a) + Math.PI) / (Math.PI * 2)) * 16;
      if (part % 1 < 0.06) return R.stone[0];
      const lit = b - a > 0 ? 1 : 0;
      if (d > r - 2 && d < r + 1 && part % 1 > 0.35 && part % 1 < 0.65) return Math.floor(part) % 8 === f ? R.plaster[3] : MANA;
      return d > r + 1.6 ? R.stone[2 + lit] : R.stone[1 + lit + (hash(x >> 1, z >> 1, 3) > 0.75 ? 1 : 0)];
    });
    p.box(0, 19, 82, 64, 27, 87, R.lacquer, 2);
    p.box(-4, 17, 88, 68, 29, 92, R.tile, 2);
    p.box(29, 20, 74, 36, 26, 82, R.bark, 1);
    for (const [x, y] of [[8, 40], [56, 40]]) crystal(p, x, y, 8, 18, 4, GEMS[0]);
    for (const x of [14, 26, 38, 50]) p.cloth(28, x, x + 4, 70, 82, (u, z) => (u > 0 && u < 3 && (z >> 1) % 2 === 0 ? R.plaster[3] : u === 1 ? R.plaster[2] : 0));
  }, { frames: 8, fps: 8, room: 14 });

/** Yard for caravans: stables, tents and goods. */
export const caravanserai = (v: number, mirror: boolean): Sprite =>
  draw("building.caravanserai", [4, 3], 66, mirror, [[16, 36, 12, 28], [50, 40, 14, 24]], (p) => {
    yard(p, 64, 48, 0);
    storey(p, 4, 4, 60, 16, 0, 18, "ochre", "hwhwhwh", "w");
    roof(p, "along", 4, 4, 60, 16, 18, 10, v ? "clay" : "straw", "ochre", 3);
    storey(p, 4, 16, 20, 40, 0, 18, "ochre", "d", "hwh");
    roof(p, "across", 4, 12, 20, 40, 18, 9, v ? "clay" : "straw", "ochre", 3);
    for (const [x, c] of [[32, 0], [50, 3]] as const) {
      p.turn(x, 28, 0, 22, (t) => 9 * (1 - t) + 0.8, CLOTHS[(v * 2 + c) % 7], 2.6, (t, f) => (Math.floor((f + 2) * 4) % 2 ? R.plaster[3] : t < 0.06 ? R.bark[1] : 0));
    }
    for (const [x, y, h] of [[26, 41, 7], [32, 42, 9], [38, 41, 6]]) p.box(x, y, 0, x + 5, y + 5, h, R.wood, 2, (f, a) => (f !== "top" && a % 5 === 2 ? R.bark[1] : 0));
    crystal(p, 45, 43, 0, 9, 2.4, GEMS[0]);
    crystal(p, 49, 44, 0, 6, 1.8, GEMS[1]);
    p.post(58, 43, 0, 26, R.bark, 2);
    lamp(p, 58, 44, 17, true);
  });

/** Market square where both worlds meet around a small gate stone. */
export const moonmarket = (v: number, mirror: boolean): Sprite =>
  draw("building.moonmarket", [5, 4], 74, mirror, [[40, 30, 26, 50], [14, 54, 14, 26], [66, 54, 14, 26]], (p, f) => {
    p.box(1, 1, 0, 79, 63, 2, R.stone, 3, (q, x, y) => (q === "top" ? ((x >> 3) + (y >> 3)) % 2 ? R.stone[4] : R.stone[3] : 0));
    const booth = (x: number, y: number, c: Ramp, i: number) => {
      p.box(x, y, 2, x + 14, y + 3, 17, R.bark, 2);
      p.box(x + 1, y + 6, 2, x + 13, y + 10, 8, R.wood, 2);
      for (let k = 0; k < 3; k++) if (i % 2) flask(p, x + 3 + k * 4, y + 8, 8, i + k);
        else crystal(p, x + 3 + k * 4, y + 8, 8, 6, 1.4, GEMS[(i + k) % 3]);
      p.field(x - 1, x + 15, y - 1, y + 12, (_x, q) => 18 + (y + 12 - q) * 0.45, 2, (a, _y, d) => (d ? c[0] : (a - x + 8) % 6 < 3 ? c[2] : R.plaster[3]));
    };
    for (let i = 0; i < 4; i++) booth(5 + i * 18, 5, CLOTHS[(i + v * 3) % 7], i + v);
    p.turn(40, 32, 2, 6, () => 9, R.stone, 3);
    crystal(p, 40, 32, 9 + [0, 1, 2, 1][f], 24, 5, GEMS[v ? 1 : 0]);
    booth(6, 38, CLOTHS[(v + 4) % 7], 5);
    booth(58, 38, CLOTHS[(v + 5) % 7], 6);
    for (const [x, y] of [[4, 58], [28, 58], [52, 58], [76, 58]]) {
      p.post(x, y, 2, 22, R.bark, 2);
      lamp(p, x, y + 1, 13, (x + v) % 3 === 0);
    }
  }, { frames: 4, fps: 3 });

/** Tavern of the dwarfs, under a barrel as large as a hut. */
export const tavern = (v: number, mirror: boolean): Sprite =>
  draw("building.tavern", [3, 3], 80, mirror, [[14, 44, 12, 32], [34, 44, 12, 26]], (p) => {
    p.box(2, 2, 0, 46, 46, 3, R.stone, 2, masonry());
    storey(p, 5, 5, 42, 36, 3, 20, "log", "wdhw", "gwg");
    roof(p, "along", 5, 5, 42, 36, 23, 19, v ? "moss" : "clay", "log", 5);
    chimney(p, 12, 10, 24, 56);
    // The sign: a mug with foam.
    p.post(6, 43, 3, 30, R.bark, 2);
    p.box(6, 43, 28, 16, 44, 30, R.bark, 2);
    p.box(9, 42, 17, 15, 45, 26, R.lamp, 1, (f, _a, z) => (z > 22 ? R.plaster[3] : f === "top" ? 0 : 0));
    p.box(15, 43, 19, 17, 44, 24, R.wood, 2);
    // Giant barrel lying on its side.
    for (let i = 0; i < 14; i++) p.iso.planeY(34 + i, 25, 46, 3, 24, (x, z) => {
      const d = Math.hypot(x - 35, z - 13);
      return d > 10 ? 0 : i === 13 ? (d > 8.4 ? R.bark[1] : (x + 40) % 4 === 0 ? R.wood[1] : R.wood[2]) : i % 5 === 1 ? R.tile[1] : R.wood[1];
    });
    p.cast(25, 37, 3, 45, 46, 23);
    p.box(34, 46, 9, 36, 48, 11, R.lamp, 1);
  });

/** Sacred tree where elves settle, with small rooms and bridges in its crown. */
export const grove = (v: number, mirror: boolean): Sprite =>
  draw("building.grove", [3, 3], 124, mirror, [[22, 34, 50, 40], [38, 30, 28, 24]], (p) => {
    moss(p, 48, 48);
    p.turn(24, 24, 0, 3, () => 17, R.water, 3);
    const ramp = v ? R.sakura : leafRamp(3);
    trunk(p, 24, 22, 0, 74, 8);
    crown(p, 12, 26, 54, 14, ramp, 2 + v);
    crown(p, 34, 14, 60, 15, ramp, 5 + v);
    crown(p, 22, 16, 76, 17, ramp, 8 + v);
    crown(p, 32, 30, 56, 13, ramp, 11 + v);
    door(p, 24, 31, 3, 14, 8);
    for (const [x, y, z] of [[12, 34, 36], [36, 32, 44]]) {
      p.turn(x, y, z, z + 2, () => 8, R.wood, 2);
      p.turn(x, y, z + 2, z + 13, () => 5.6, R.plaster, 2.8, (t, f) => (Math.abs(f + 0.2) < 0.28 && t > 0.15 && t < 0.8 ? PAPER_LIT[2] : t < 0.1 ? R.bark[1] : 0));
      p.turn(x, y, z + 12, z + 25, (t) => 8 * (1 - t) + 0.6, v ? R.foliage : R.water, 2.6);
    }
    p.line([18, 36, 38], [32, 36, 46], R.sand[2], 4);
    for (const [x, y, z] of [[6, 38, 30], [44, 40, 34], [30, 44, 26]]) {
      p.line([x, y, z], [x, y, z + 14], R.sand[1]);
      lamp(p, x, y, z - 6);
    }
    glowcaps(p, [[8, 44], [42, 44], [44, 12]], v);
  });

/** Lodge of the beastfolk: hides, horns and totem poles. */
export const lodge = (v: number, mirror: boolean): Sprite =>
  draw("building.lodge", [4, 3], 80, mirror, [[30, 44, 12, 34]], (p, f) => {
    yard(p, 64, 48, 0);
    p.turn(24, 20, 0, 34, (t) => 20 * (1 - t) ** 0.75 + 1, v ? R.sand : R.wood, 2.5, (t, q) => (Math.floor((q + 2) * 5) % 4 === 0 ? R.bark[1] : Math.abs(t - 0.4) < 0.05 ? R.lacquer[2] : Math.abs(t - 0.5) < 0.03 ? R.plaster[3] : 0));
    door(p, 20, 37, 0, 17, 13);
    for (const [a, b] of [[-5, 4], [4, -5], [6, 5]]) p.line([24, 20, 30], [24 + a, 20 + b, 44], R.bark[2]);
    // Horns over the door.
    p.line([14, 38, 18], [9, 38, 27], R.plaster[3], 3);
    p.line([26, 38, 18], [31, 38, 27], R.plaster[3], 3);
    p.box(50, 8, 0, 57, 15, 46, R.wood, 2, (q, a, z) => {
      if (q === "top") return 0;
      const s = Math.floor(z / 15);
      const [u, w] = [a - (q === "left" !== p.mirror ? 50 : 8), z % 15];
      if (w < 1) return R.bark[0];
      if (w > 8 && w < 11 && (u === 1 || u === 5)) return GOLD;
      if (w === 4 && u > 0 && u < 6) return u % 2 ? R.plaster[3] : R.bark[0];
      return [R.lacquer[2], R.water[3], R.foliage[3]][s % 3];
    });
    p.box(45, 9, 36, 62, 13, 41, R.lacquer, 2);
    flame(p, 50, 34, 1, f, 0.7);
    for (const [x, y] of [[43, 34], [50, 41], [57, 33]]) logs(p, x - 3, x + 3, y, 2);
    p.post(60, 24, 0, 18, R.wood, 1);
    p.post(60, 42, 0, 18, R.wood, 1);
    p.box(60, 24, 6, 61, 42, 17, R.earth, 3, (q, a) => (q === "top" ? 0 : a % 7 === 0 ? R.earth[1] : 0));
  }, { frames: 4, fps: 6 });

/** Crooked tower of the mages, with a stone floating over it. */
export const magetower = (v: number, mirror: boolean): Sprite =>
  draw("building.magetower", [2, 2], 142, mirror, [[16, 26, 60, 30], [16, 16, 118, 40]], (p, f) => {
    p.turn(16, 16, 0, 6, () => 14, R.stone, 2.4);
    const lean = (z: number) => Math.round(Math.sin(z / 22) * 1.6);
    for (let z = 6; z < 78; z += 4) {
      const t = (z - 6) / 72;
      p.turn(16 + lean(z), 16, z, z + 4, () => 10.5 - t * 3, v ? R.plaster : R.stone, 2.8, (_q, a) => (hash(Math.round(a * 5), z >> 2, v) > 0.8 ? R.stone[2] : 0));
    }
    door(p, 14, 27, 6, 14, 8);
    for (const z of [32, 50, 66]) pane(p, 16 + lean(z), 26 - z * 0.03, z, 3);
    p.turn(17, 16, 74, 78, () => 13, R.wood, 2);
    p.turn(17, 16, 78, 90, () => 10, R.plaster, 2.8, (t, a) => (Math.floor((a + 2) * 4) % 2 && t > 0.2 && t < 0.85 ? PAPER_LIT[2] : t > 0.9 ? R.bark[1] : 0));
    const hat = v ? R.lacquer : R.tile;
    p.turn(17, 16, 89, 92, () => 15, hat, 1.6);
    p.turn(17, 16, 92, 116, (t) => 12.5 * (1 - t) ** 1.1 + 0.8, hat, 2.2, (t, a) => (hash(Math.round(a * 4 + t * 3), Math.round(t * 6), v + 5) > 0.82 ? GOLD : 0));
    crystal(p, 17, 16, 119 + [0, 1, 2, 1][f], 13, 3.6, GEMS[v ? 1 : 0]);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3 + f / 12) * Math.PI * 2;
      p.box(Math.round(17 + Math.cos(a) * 12), Math.round(16 + Math.sin(a) * 12), 104, Math.round(19 + Math.cos(a) * 12), Math.round(18 + Math.sin(a) * 12), 107, R.stone, 3);
    }
  }, { frames: 4, fps: 3 });

/** Guild of adventurers: a hall with a crossed blade sign, a board of jobs and straw men to fight. */
export const guild = (v: number, mirror: boolean): Sprite =>
  draw("building.guild", [4, 3], 88, mirror, [[24, 44, 14, 34]], (p) => {
    yard(p, 64, 48, 0);
    p.box(3, 3, 0, 48, 40, 4, R.stone, 2, masonry());
    storey(p, 6, 6, 45, 34, 4, 19, "log", "wddw", "gwg", R.lacquer);
    eave(p, 3, 48, 34, 42, 21, v ? "ink" : "red");
    storey(p, 6, 6, 45, 32, 23, 14, "plaster", "kgk", "gg", R.lacquer);
    roof(p, "fine", 6, 6, 45, 32, 37, 23, v ? "ink" : "red", "plaster", 5);
    // Shield with two blades.
    p.iso.planeY(43, 17, 34, 22, 37, (x, z) => {
      const [a, b] = [x - 25, z - 30];
      if (Math.abs(Math.abs(a) - Math.abs(b)) < 1 && Math.abs(a) < 8) return b > -4 ? R.tile[4] : R.lamp[1];
      return Math.abs(a) < 5 && b > -7 + Math.abs(a) && b < 6 ? (Math.abs(a) > 3 || b > 4 ? R.lamp[1] : R.lacquer[2]) : 0;
    });
    p.box(52, 6, 0, 54, 26, 22, R.bark, 2, (q, a, z) => (q === "top" || z < 8 || a < 8 || a > 24 ? 0 : hash(a >> 2, z >> 2, 9) > 0.35 ? R.plaster[3] : R.wood[1]));
    for (const [x, y] of [[56, 34], [58, 43]]) {
      p.post(x, y, 0, 18, R.wood, 1);
      p.box(x - 5, y, 11, x + 5, y + 2, 13, R.wood, 2);
      p.turn(x, y, 7, 15, () => 2.8, R.sand, 2.6, (t) => (t > 0.4 && t < 0.55 ? R.lacquer[2] : 0));
      p.turn(x, y, 15, 20, () => 2.2, R.sand, 3);
    }
    for (const x of [6, 46]) {
      p.post(x, 44, 0, 34, R.wood, 2);
      p.cloth(45, x, x + 7, 12, 33, (u, z) => (z < 3 && Math.abs(u - 3) < 3 - z ? 0 : u === 3 || z === 12 ? R.lamp[1] : R.lacquer[u ? 2 : 1]));
    }
  });

/** Works that turn crystals into mana and power. */
export const manaworks = (v: number, mirror: boolean): Sprite =>
  draw("building.manaworks", [4, 4], 118, mirror, [[32, 32, 56, 90], [54, 54, 12, 30], [10, 54, 12, 30]], (p, f) => {
    p.box(1, 1, 0, 63, 63, 4, R.stone, 2, masonry(8));
    p.turn(32, 32, 4, 14, () => 22, R.stone, 2.6, (t, a) => (t > 0.3 && t < 0.62 && hash(Math.round(a * 14), Math.round(t * 8), 3) > 0.5 ? MANA : 0));
    p.turn(32, 32, 14, 17, () => 18, R.tile, 2);
    for (const [x, y] of [[12, 12], [52, 12]]) {
      p.box(x - 4, y - 4, 4, x + 4, y + 4, 60, R.stone, 3, masonry(6));
      crystal(p, x, y, 60, 14, 3.4, GEMS[v ? 1 : 0]);
    }
    const up = [0, 1, 2, 3, 2, 1][f];
    crystal(p, 32, 32, 26 + up, 56, 12, GEMS[v ? 1 : 0]);
    // Rings that turn around the great crystal.
    for (let i = 0; i < 2; i++)
      for (let a = 0; a < 160; a++) {
        const t = (a / 160) * Math.PI * 2;
        const [x, y] = [32 + Math.cos(t) * 21, 32 + Math.sin(t) * 21];
        if (x + y < 60 && Math.hypot(x - 32, y - 32) > 0 && Math.abs(x - y) < 20) continue;
        p.dot(x, y, (i ? 62 : 42) + Math.sin(t + (f / 6) * Math.PI * 2) * 3, (a + f * 4) % 20 < 3 ? R.plaster[3] : R.lamp[1]);
        p.dot(x, y, (i ? 61 : 41) + Math.sin(t + (f / 6) * Math.PI * 2) * 3, R.wood[2]);
      }
    for (const [x, y] of [[12, 52], [52, 52]]) {
      p.box(x - 4, y - 4, 4, x + 4, y + 4, 40, R.stone, 3, masonry(6));
      crystal(p, x, y, 40, 14, 3.4, GEMS[v ? 1 : 0]);
    }
    p.box(26, 54, 4, 38, 62, 18, R.earth, 2, masonry(5));
    p.iso.planeY(62, 28, 36, 5, 13, (x, z) => ((x + z + f) % 4 < 2 ? MANA : R.water[2]));
  }, { frames: 6, fps: 6 });

/** Obelisk that holds up a dome against monsters. */
export const pylon = (v: number, mirror: boolean): Sprite =>
  draw("building.pylon", [2, 2], 98, mirror, [[16, 16, 72, 60]], (p, f) => {
    p.box(2, 2, 0, 30, 30, 4, R.stone, 2, masonry(7));
    p.box(6, 6, 4, 26, 26, 9, R.stone, 3, masonry(6));
    const sign = runes(0, 4 + v);
    for (let z = 9; z < 56; z++) {
      const k = 9 + Math.floor((z - 9) / 12);
      p.box(k, k, z, 32 - k, 32 - k, z + 1, v ? R.tile : R.stone, 3, (q, a) => (q !== "top" && (z + f * 3) % 12 < 5 ? sign(q, a, (z + f * 3) % 12) : 0));
    }
    p.turn(16, 16, 56, 59, () => 6, R.lamp, 1);
    crystal(p, 16, 16, 63 + [0, 1, 2, 1][f], 22, 5, GEMS[0]);
    for (const [x, y] of [[4, 4], [28, 4], [4, 28], [28, 28]]) crystal(p, x, y, 4, 9, 1.8, GEMS[0]);
  }, { frames: 4, fps: 4 });

const DRAKE = { body: R.lacquer, belly: R.sand, wing: R.earth };
/** Wyvern that sits or flies. x runs along its body. */
export const wyvernAt = (p: Pen, x: number, y: number, z: number, flap: number, ramp: Ramp = DRAKE.body, wing: Ramp = DRAKE.wing) => {
  const blob = (dx: number, dy: number, dz: number, r: number, q: Ramp = ramp) => p.turn(x + dx, y + dy, z + dz, z + dz + Math.round(r * 1.7), (t) => r * Math.sqrt(Math.max(0.08, 1 - (t * 2 - 1) ** 2)), q, 2.4);
  const sail = (side: 1 | -1) => {
    for (let i = 0; i < 24; i++) {
      const s = i / 23;
      const long = 15 * (1 - s * 0.45) * (1 - (Math.abs(((s * 3) % 1) - 0.5) < 0.12 ? 0.25 : 0));
      for (let k = 0; k < long; k++) p.dot(x + 3 - k, y + side * (3 + i), z + 9 + Math.round(Math.sin(s * 2) * flap - (k * k) / 40), k === 0 ? ramp[1] : k > long - 1.5 ? wing[1] : (i % 8 === 0 ? wing[1] : wing[2 + (side > 0 ? 1 : 0)]));
    }
  };
  sail(-1);
  for (let i = 9; i > 0; i--) blob(-5 - i * 1.9, Math.sin(i * 0.6) * 1.5, 4 + i * 0.35, 2.7 - i * 0.22);
  blob(-3, 0, 2, 4.6);
  blob(3, 0, 3, 5);
  for (let i = 0; i < 5; i++) blob(7 + i * 1.5, 0, 6 + i * 2.3, 2.7 - i * 0.12);
  blob(16, 0, 17, 3.4);
  p.box(x + 17, y - 2, z + 18, x + 23, y + 2, z + 21, ramp, 2);
  p.dot(x + 17, y + 3, z + 21, GOLD);
  p.line([x + 14, y - 1, z + 22], [x + 9, y - 2, z + 27], R.plaster[3]);
  p.line([x + 14, y + 2, z + 22], [x + 9, y + 3, z + 27], R.plaster[3]);
  sail(1);
};

/** Round platform for dragon couriers. */
export const dragonpad = (v: number, mirror: boolean): Sprite =>
  draw("building.dragonpad", [5, 5], 90, mirror, [[10, 70, 20, 36], [70, 10, 20, 36], [70, 70, 20, 40]], (p, f) => {
    p.turn(40, 40, 0, 8, () => 38, R.stone, 2.6, (t, a) => (t < 0.9 && hash(Math.round(a * 26), Math.round(t * 3), 2) > 0.7 ? R.stone[1] : 0));
    p.iso.top(8, 4, 76, 4, 76, (x, y) => {
      const d = Math.hypot(x - 40, y - 40);
      if (d > 37) return 0;
      const ring = (d > 32 && d < 34) || (d > 13 && d < 15);
      if (ring) return MANA;
      const star = Math.abs(((Math.atan2(y - 40, x - 40) / Math.PI) * 4 + 8) % 1 - 0.5) < 0.05 + (32 - d) * 0.004;
      return d < 32 && d > 15 && star ? R.lamp[1] : hash(x >> 2, y >> 2, 5) > 0.8 ? R.stone[2] : R.stone[3];
    });
    for (const [x, y] of [[12, 12], [68, 12], [12, 68]]) {
      p.box(x - 3, y - 3, 8, x + 3, y + 3, 30, R.stone, 3, masonry(5));
      flame(p, x, y, 30, f, 0.8);
    }
    wyvernAt(p, 34, 40, 8, [3, 4, 5, 4][f], [R.lacquer, R.water][v % 2], [R.earth, R.tile][v % 2]);
    p.box(65, 65, 8, 71, 71, 30, R.stone, 3, masonry(5));
    flame(p, 68, 68, 30, f, 0.8);
    storey(p, 58, 34, 74, 48, 8, 14, "wood", "d", "w");
    roof(p, "hip", 58, 34, 74, 48, 22, 9, v ? "copper" : "red", "wood", 3);
  }, { frames: 4, fps: 3, room: 16 });

/** Ring of stones that sends people to the next one. */
export const warpstone = (v: number, mirror: boolean): Sprite =>
  draw("building.warpstone", [2, 2], 56, mirror, [[16, 16, 16, 44]], (p, f) => {
    p.turn(16, 16, 0, 3, () => 15, R.stone, 2.8);
    p.iso.top(3, 2, 30, 2, 30, (x, y) => {
      const d = Math.hypot(x - 16, y - 16);
      return d > 12 ? 0 : (d + f * 1.5) % 6 < 2.4 ? MANA : R.water[d < 6 ? 4 : 2];
    });
    const slab = (x: number, y: number, h: number) => p.box(x - 2, y - 2, 3, x + 3, y + 3, 3 + h, R.stone, 3, (q, a, z) => (q !== "top" && hash(a, z >> 1, x + v) > 0.76 ? MANA : 0));
    for (const [x, y, h] of [[6, 6, 24], [17, 3, 28], [3, 17, 26]]) slab(x, y, h);
    for (let i = 0; i < 6; i++) p.dot(10 + i * 2.4, 14 + ((i * 5) % 7), 6 + ((f * 5 + i * 7) % 26), i % 2 ? MANA : R.plaster[3]);
    for (const [x, y, h] of [[28, 10, 22], [10, 28, 20], [26, 26, 14]]) slab(x, y, h);
  }, { frames: 4, fps: 6 });

/** Post that hands mana on to the next. */
export const conduit = (_v: number, mirror: boolean): Sprite =>
  draw("decor.conduit", [1, 1], 44, mirror, [[0, 0, 32, 26]], (p, f) => {
    p.box(-4, -4, 0, 4, 4, 5, R.stone, 3);
    p.box(-2, -2, 5, 2, 2, 24, R.stone, 3, (q, _a, z) => (q !== "top" && (z + f * 2) % 8 < 2 ? MANA : 0));
    p.box(-4, -4, 24, 4, 4, 26, R.lamp, 1);
    crystal(p, 0, 0, 28 + (f % 2), 11, 2.6, GEMS[0]);
  }, { frames: 4, fps: 5 });

export const manaLamp = (_v: number, mirror: boolean): Sprite =>
  draw("light.mana", [1, 1], 38, mirror, [[0, 0, 26, 44]], (p, f) => {
    p.turn(0, 0, 0, 3, () => 3, R.stone, 3);
    p.turn(0, 0, 3, 20, () => 0.9, R.bark, 2);
    p.turn(0, 0, 21 + (f % 2), 30 + (f % 2), (t) => 3.8 * Math.sqrt(Math.max(0.1, 1 - (t * 2 - 1) ** 2)), [R.water[4], MANA, R.plaster[3]], 1.2);
    for (let i = 0; i < 2; i++) p.line([i ? 3 : -3, 0, 18], [i ? 4 : -4, 0, 27], R.bark[1], 2);
  }, { frames: 2, fps: 2 });

export const crystals = (v: number): Sprite =>
  draw("nature.crystal", [1, 1], 34, false, [[0, 0, 10, 22]], (p) => {
    const gem = GEMS[v % 3];
    for (const [x, y, h, r] of [[-3, -3, 12, 2.2], [3, -2, 20 + (v % 2) * 5, 3], [-2, 3, 15, 2.4], [4, 4, 8, 1.8]]) crystal(p, x, y, 0, h, r, gem);
  });
export const glowcap = (v: number): Sprite =>
  draw("nature.glowcap", [1, 1], 26, false, [[0, 0, 10, 20]], (p) => {
    const ramp = v % 2 ? [R.water[2], MANA, MANA] : [R.lacquer[1], ROSE, ROSE];
    for (const [x, y, h, r] of [[-2, -2, 12 + (v % 3) * 2, 5], [4, 1, 7, 3.4], [-3, 4, 5, 2.8]]) {
      p.turn(x, y, 0, h, () => r * 0.26 + 0.4, R.plaster, 2.4);
      p.turn(x, y, h, h + Math.round(r), (t) => r * Math.sqrt(1 - t * t * 0.95), ramp, 1.5, (_t, f) => (hash(Math.round(f * 4), h, v) > 0.8 ? R.plaster[3] : 0));
    }
  });
/** Tree with pale bark and leaves that hold a little light. */
export const moonTree = (v: number): Sprite =>
  draw("tree.moon", [1, 1], 74, false, [[0, 0, 40, 30]], (p) => {
    p.turn(0, 0, 0, 30, (t) => 2.6 - t * 1.2 + (1 - t) ** 6 * 2, R.plaster, 2, (t, f) => (hash(Math.round(f * 3), Math.round(t * 8), v) > 0.75 ? R.stone[1] : 0));
    const ramp: Ramp = [[R.water[0], R.water[1], R.water[2], R.water[3], R.water[4]], R.sakura, [R.tile[0], R.tile[1], R.tile[2], R.tile[3], R.tile[4]], R.sakura][v % 4];
    crown(p, 0, 0, 24, 13 + (v % 2) * 2, ramp, v + 1);
    for (let i = 0; i < 9; i++) p.dot(-10 + ((i * 7) % 21), 8 - ((i * 5) % 11), 28 + ((i * 11) % 22), i % 3 ? MANA : R.plaster[3]);
  }, { room: 14 });

/** Tear in the air that monsters come out of. */
export const rift = (_v: number, mirror: boolean): Sprite =>
  draw("decor.rift", [2, 2], 70, mirror, [[16, 16, 26, 60]], (p, f) => {
    p.iso.top(1, 0, 32, 0, 32, (x, y) => {
      const d = Math.hypot(x - 16, y - 16) + hash(x >> 1, y >> 1, 4) * 4;
      return d > 15 ? 0 : (d + f) % 5 < 1.5 ? ROSE : d < 9 ? R.tile[0] : R.bark[0];
    });
    p.iso.planeY(16, 4, 30, 4, 62, (x, z) => {
      const t = (z - 4) / 58;
      const mid = 16 + Math.sin(t * 9 + f) * 2.2;
      const w = 9 * Math.sin(Math.PI * t) ** 0.8;
      const d = Math.abs(x - mid);
      return d > w ? 0 : d > w - 1.6 ? ROSE : d > w - 3 ? MANA : hash(x, z >> 1, f) > 0.9 ? R.plaster[3] : R.tile[0];
    });
    p.cast(8, 14, 6, 26, 18, 58);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + f * 0.26;
      p.box(Math.round(16 + Math.cos(a) * 14), Math.round(16 + Math.sin(a) * 14), 8 + i * 8, Math.round(19 + Math.cos(a) * 14), Math.round(19 + Math.sin(a) * 14), 11 + i * 8, R.stone, 2);
    }
  }, { frames: 6, fps: 8 });

/** The hollow ship: a round vessel of lacquer and iron with windows of glass. */
export const saucer = (_v: number): Sprite =>
  draw("fx.saucer", [1, 1], 44, false, [[0, 0, 12, 60]], (p, f) => {
    p.turn(0, 0, 0, 5, (t) => 12 + t * 12, R.tile, 1.6, (t, a) => (t > 0.5 && Math.floor((a + 2) * 5 + f) % 5 === 0 ? GOLD : 0));
    p.turn(0, 0, 5, 9, () => 26, R.lacquer, 2, (_t, a) => (Math.floor((a + 2) * 8) % 4 === 0 ? R.lamp[1] : 0));
    p.turn(0, 0, 9, 14, (t) => 25 - t * 11, R.lacquer, 2.6);
    p.turn(0, 0, 14, 26, (t) => 13 * Math.sqrt(Math.max(0.02, 1 - t * t)), R.water, 3, (_t, a) => (Math.floor((a + 2) * 4) % 3 === 0 ? R.bark[1] : 0));
    p.turn(0, 0, 26, 30, (t) => 2 - t, [R.wood[1], GOLD, GOLD], 1.4);
  }, { frames: 5, fps: 8, room: 24 });

/** Head of a falling star, with its tail. */
export const star = (): Sprite =>
  draw("fx.star", [1, 1], 96, false, [[0, 0, 6, 70]], (p, f) => {
    const c = p.c;
    for (let i = 60; i >= 0; i--) {
      const r = 7 * (1 - i / 62) + 0.6;
      for (let y = -Math.ceil(r); y <= r; y++)
        for (let x = -Math.ceil(r); x <= r; x++) {
          if (Math.hypot(x, y) > r - hash(x + i, y, f) * 1.6) continue;
          c.set(Math.round(i * 0.7) + x, -6 - i + y - Math.round(i * 0.3), i < 3 ? R.plaster[3] : i < 16 ? R.lamp[2] : i < 34 ? GOLD : R.lamp[0]);
        }
    }
  }, { frames: 3, fps: 12, room: 60 });

export const wyvern = (v: number, mirror: boolean): Sprite =>
  draw("animal.wyvern", [1, 1], 66, mirror, [], (p, f) => wyvernAt(p, -4, 0, 14, [9, 4, -3, -7, -3, 4][f], [R.lacquer, R.water, R.tile][v % 3], [R.earth, R.tile, R.stone][v % 3]), { frames: 6, fps: 8, room: 34 });

/** Little flame spirit that floats. */
export const wisp = (v: number, mirror: boolean): Sprite =>
  draw("animal.wisp", [1, 1], 36, mirror, [[0, 0, 16, 34]], (p, f) => {
    const up = 10 + [0, 1, 2, 1][f];
    const ramp = v % 2 ? [R.lacquer[1], ROSE, R.plaster[3]] : [R.water[4], MANA, R.plaster[3]];
    p.turn(0, 0, up, up + 14, (t) => (t < 0.4 ? 2 + t * 6 : 4.4 * (1 - (t - 0.4) / 0.6) + 0.4), ramp, 1.1);
    for (const x of [-2, 1]) p.c.set(x, -up - 4, R.bark[0]);
    p.dot(-1 + (f % 2) * 2, 0, up + 17, ramp[1]);
  }, { frames: 4, fps: 5 });

/** Small round monster from a rift. */
export const imp = (v: number, mirror: boolean): Sprite =>
  draw("fx.imp", [1, 1], 26, mirror, [], (p, f) => {
    const hop = [0, 3, 5, 3][f];
    const ramp = [R.water, R.lacquer, R.tile][v % 3];
    p.turn(0, 0, hop, hop + 11, (t) => (7 - hop * 0.3) * Math.sqrt(Math.max(0.05, 1 - (t * 1.25 - 0.25) ** 2)), ramp, 2.8);
    const side = p.mirror ? 2 : -2;
    for (const x of [-3, 2]) for (let k = 0; k < 4; k++) p.c.set(x + side + (k & 1), -4 - hop + (k >> 1), GOLD);
    for (let x = -2; x < 3; x++) p.c.set(x + side, -hop, x % 2 ? R.plaster[3] : R.bark[0]);
    if (v % 3) for (const x of [-4, 3]) p.line([x, 0, hop + 9], [x + (x > 0 ? 2 : -2), 0, hop + 14], R.plaster[3]);
  }, { frames: 4, fps: 6 });
