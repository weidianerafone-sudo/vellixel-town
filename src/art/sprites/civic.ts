import type { Sprite } from "../canvas";
import { hash } from "../noise";
import { PAPER_LIT, R } from "../palette";
import type { Pen } from "../piece";
import { masonry, noren } from "./buildings";
import { bales, barrel, chimney, CLOTHS, draw, eave, fence, lamp, logs, pot, roof, shrub, smoke, stoneLamp, storey, tree, yard } from "./homes";

/** Buildings that serve the whole town. Each has two or more designs. */

/** Tall narrow flag on a pole. */
const flag = (p: Pen, x: number, y: number, h: number, ramp: readonly number[], f = 0) => {
  p.post(x, y, 0, h, R.wood, 2);
  p.cloth(y + 1, x, x + 7, Math.round(h * 0.3), h - 1, (u, z) => (u > 5 + Math.round(Math.sin(z * 0.4 + f)) ? 0 : z % 7 === 3 && u > 1 && u < 5 ? R.plaster[3] : ramp[u ? 2 : 3] ?? ramp[2]));
};

/** School in a temple yard, with low desks on the porch. */
export const school = (v: number, mirror: boolean): Sprite =>
  draw("building.school", [4, 3], 72, mirror, [[28, 36, 14, 32]], (p) => {
    yard(p, 64, 48, 0);
    p.box(4, 4, 0, 50, 36, 4, R.wood, 2);
    storey(p, 6, 6, 48, 28, 4, 20, v ? "ochre" : "plaster", "wssssw", "wg");
    roof(p, "fine", 6, 6, 48, 30, 24, 20, v ? "copper" : "tile", "plaster", 5);
    for (const x of [12, 24, 36]) p.box(x, 31, 4, x + 7, 34, 7, R.lacquer, 2, (f) => (f === "top" ? R.plaster[3] : 0));
    // A board with today's letters.
    p.post(55, 14, 0, 18);
    p.box(53, 8, 8, 56, 26, 19, R.bark, 1, (f, a, z) => (f === "top" ? 0 : a > 9 && a < 25 && z > 9 && z < 18 ? (hash(a >> 1, z >> 1, 4) > 0.6 ? R.plaster[3] : R.tile[0]) : 0));
    tree(p, 57, 36, v ? 1 : 2);
    fence(p, "bamboo", "x", 45, 3, 22);
    fence(p, "bamboo", "x", 45, 34, 62);
  });

/** Academy of the domain: a long hall, a gate and a court of gravel. */
export const academy = (v: number, mirror: boolean): Sprite =>
  draw("building.academy", [5, 4], 92, mirror, [[40, 40, 16, 40]], (p) => {
    yard(p, 80, 64, 2);
    p.box(6, 4, 0, 74, 36, 6, R.stone, 3, masonry());
    p.box(32, 36, 0, 48, 40, 3, R.stone, 3);
    storey(p, 10, 7, 70, 31, 6, 22, "plaster", "wsssssw", "wgw", v ? R.lacquer : R.bark);
    p.hipped(3, 77, 0, 38, 27, 16, v ? "copper" : "ink", 0.45);
    storey(p, 24, 11, 56, 27, 37, 13, "plaster", "kkkk", "k");
    roof(p, "fine", 24, 11, 56, 27, 50, 18, v ? "copper" : "ink", "plaster", 6);
    for (const x of [14, 66]) tree(p, x, 50, 0);
    stoneLamp(p, 30, 50);
    stoneLamp(p, 50, 50);
    fence(p, "white", "x", 59, 3, 30);
    fence(p, "white", "x", 59, 50, 78);
    for (const x of [31, 46]) p.box(x, 58, 0, x + 3, 62, 18, R.bark, 2);
    p.gable(27, 53, 54, 66, 17, 7, v ? "copper" : "ink");
  });

/** Doctor with a garden of herbs. */
export const clinic = (v: number, mirror: boolean): Sprite =>
  draw("building.clinic", [3, 3], 70, mirror, [[18, 34, 14, 30]], (p) => {
    yard(p, 48, 48, 0);
    storey(p, 5, 5, 40, 28, 2, 20, v ? "grey" : "plaster", "dsss", "wm", v ? R.water : R.bark);
    roof(p, "hip", 5, 5, 40, 28, 22, 17, v ? "straw" : "copper", "plaster", 5);
    noren(p, 30, 6, 14, 12, 20, R.water);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 7; i++) shrub(p, 6 + i * 6, 35 + j * 5, 1.9, [R.foliage, R.crop, R.sakura][(i + j) % 3]);
    flag(p, 45, 10, 40, R.water);
    lamp(p, 44, 30, 10);
  });

/** Hospital for everybody, founded by the lord. */
export const hospital = (v: number, mirror: boolean): Sprite =>
  draw("building.hospital", [5, 4], 84, mirror, [[40, 40, 16, 40]], (p) => {
    yard(p, 80, 64, 1);
    const kind = v ? "tile" : "copper";
    storey(p, 6, 5, 74, 22, 3, 19, "plaster", "wssssssw", "w", R.bark);
    roof(p, "along", 6, 5, 74, 22, 22, 13, kind, "plaster", 4);
    storey(p, 6, 22, 24, 52, 3, 19, "plaster", "ds", "sssw");
    roof(p, "across", 6, 18, 24, 52, 22, 12, kind, "plaster", 4);
    storey(p, 56, 22, 74, 52, 3, 19, "plaster", "sd", "wssw");
    p.turn(40, 34, 0, 8, () => 5, R.stone, 3, (t) => (t > 0.85 ? R.water[4] : 0));
    roof(p, "across", 56, 18, 74, 52, 22, 12, kind, "plaster", 4);
    for (let i = 0; i < 5; i++) for (const y of [46, 53]) shrub(p, 29 + i * 5.5, y, 2.1, [R.foliage, R.crop, R.sakura][(i + y) % 3]);
    flag(p, 28, 60, 38, R.water);
    flag(p, 50, 60, 38, R.water);
  });

/** Watch box of the night guards. */
export const watchhouse = (v: number, mirror: boolean): Sprite =>
  draw("building.watchhouse", [2, 2], 60, mirror, [[27, 28, 20, 30]], (p) => {
    p.box(2, 2, 0, 30, 30, 2, R.stone, 3);
    storey(p, 4, 4, 24, 22, 2, 18, v ? "tiles" : "dark", "dk", "w");
    roof(p, v ? "hip" : "along", 4, 4, 24, 22, 20, 13, v ? "ink" : "tile", "plaster", 3);
    // Poles and hooks to catch thieves.
    p.box(27, 4, 2, 29, 20, 4, R.wood, 1);
    for (const y of [6, 10, 14, 18]) {
      p.post(28, y, 4, 27, R.wood, 2);
      p.box(27, y - 2, 26, 29, y + 2, 28, R.tile, 3);
    }
    p.post(28, 28, 2, 28, R.bark, 2);
    lamp(p, 28, 28, 18, true);
    p.box(5, 25, 2, 15, 29, 6, R.wood, 2);
  });

/** Court and office of the town magistrate. */
export const magistrate = (v: number, mirror: boolean): Sprite =>
  draw("building.magistrate", [5, 4], 88, mirror, [[40, 60, 14, 40]], (p) => {
    yard(p, 80, 64, 2);
    storey(p, 8, 6, 72, 34, 5, 21, "tiles", "wssddssw", "wgw");
    p.hipped(2, 78, 0, 41, 25, 15, "ink", 0.45);
    storey(p, 26, 11, 54, 28, 35, 13, "plaster", "kkkk", "kk");
    roof(p, "fine", 26, 11, 54, 28, 48, 18, "ink", "plaster", 6);
    for (const x of [16, 64]) flag(p, x, 44, 34, v ? R.lacquer : R.tile);
    // Row houses with lattice form the outer wall, and the gate stands between them.
    fence(p, "white", "y", 76, 4, 58);
    for (const [a, b] of [[3, 30], [50, 77]]) {
      storey(p, a, 54, b, 61, 0, 12, "tiles", "kk", "b");
      p.gable(a - 2, b + 2, 50, 64, 11, 6, "ink");
    }
    for (const x of [31, 46]) p.box(x, 56, 0, x + 3, 62, 20, R.bark, 1);
    p.gable(27, 53, 51, 66, 19, 8, "ink");
  });

/** High watchtower against fire, with its bell under a small roof. */
export const firetower = (v: number, mirror: boolean): Sprite =>
  draw("building.firetower", [2, 2], 112, mirror, [], (p) => {
    p.box(3, 3, 0, 29, 29, 4, R.stone, 3, masonry());
    if (v) storey(p, 5, 5, 27, 27, 4, 16, "dark", "db", "w");
    const lean = (z: number) => 5 + (z / 80) * 5;
    for (let z = v ? 20 : 4; z < 76; z++) {
      const k = Math.round(lean(z));
      if (z % 12 < 2) {
        p.box(k, 31 - k, z, 32 - k, 33 - k, z + 1, R.wood, 1);
        p.box(31 - k, k, z, 33 - k, 32 - k, z + 1, R.wood, 1);
      }
      for (const [x, y] of [[k, k], [30 - k, k], [k, 30 - k], [30 - k, 30 - k]]) p.box(x, y, z, x + 2, y + 2, z + 1, R.wood, 2);
    }
    for (let z = v ? 20 : 4; z < 76; z += 4) p.box(13, 27 - Math.round(z / 16), z, 19, 28 - Math.round(z / 16), z + 1, R.wood, 3);
    p.box(5, 5, 76, 27, 27, 78, R.wood, 2);
    for (const [x, y] of [[8, 8], [24, 8]]) p.post(x, y, 78, 94);
    p.turn(16, 16, 82, 91, (t) => 3.6 - t * 1.6, R.water, 2.6);
    p.post(8, 24, 78, 94);
    p.post(24, 24, 78, 94);
    p.box(5, 25, 78, 27, 27, 84, R.lacquer, 2, (f, a, z) => (f === "top" || z > 82 || a % 4 < 1 ? 0 : R.bark[0]));
    p.box(25, 5, 78, 27, 27, 84, R.lacquer, 2, (f, a, z) => (f === "top" || z > 82 || a % 4 < 1 ? 0 : R.bark[0]));
    p.hipped(3, 29, 3, 29, 93, 12, v ? "red" : "tile");
  });

/** Public bath: a tall roof with a vent, hot water behind and curtains in front. */
export const bathhouse = (v: number, mirror: boolean): Sprite =>
  draw("building.bathhouse", [3, 3], 86, mirror, [[24, 44, 14, 36]], (p, f) => {
    p.box(2, 2, 0, 46, 46, 3, R.stone, 3);
    chimney(p, 41, 7, 3, 52);
    smoke(p, 41, 7, 53, f);
    storey(p, 4, 6, 36, 40, 3, 21, v ? "ochre" : "tiles", "whhw", "bwb");
    roof(p, "fine", 4, 6, 36, 40, 24, 24, v ? "clay" : "tile", "plaster", 5);
    logs(p, 40, 46, 16, 7, 3);
    logs(p, 40, 46, 21, 5, 3);
    noren(p, 42, 12, 20, 13, 23, R.tile);
    noren(p, 42, 21, 29, 13, 23, R.lacquer);
    for (const [x, y] of [[40, 32], [44, 39]]) barrel(p, x, y, 3, 7);
    lamp(p, 5, 45, 12, v === 1);
  }, { frames: 4, fps: 4 });

/** Yard where the town's waste is sorted and carted off to the fields. */
export const wasteyard = (v: number, mirror: boolean): Sprite =>
  draw("building.wasteyard", [3, 2], 44, mirror, [], (p) => {
    yard(p, 48, 32, 0);
    storey(p, 3, 3, 19, 24, 0, 16, "wood", "h", "b");
    roof(p, "across", 3, 3, 19, 24, 16, 9, v ? "grey" : "board", "wood", 3);
    for (const [x, y] of [[26, 6], [34, 6], [42, 6], [26, 13]]) barrel(p, x, y, 0, 9);
    p.turn(39, 17, 0, 9, (t) => 7 * (1 - t) + 0.6, R.earth, 2.2, (t, q) => (hash(Math.round(t * 9), Math.round(q * 7), v) > 0.7 ? R.sand[1] : 0));
    // Cart with buckets.
    p.box(24, 22, 5, 40, 29, 7, R.wood, 2);
    for (const x of [27, 33, 38]) p.turn(x, 25, 7, 13, (t) => 2.2 + t * 0.6, R.wood, 2.6);
    p.iso.planeY(30, 27, 38, 0, 10, (x, z) => {
      const q = Math.hypot(x - 32, z - 5);
      return q > 5 ? 0 : q > 3.6 ? R.bark[0] : q < 1.2 || Math.abs(x - 32) < 0.7 || Math.abs(z - 5) < 0.7 ? R.wood[1] : 0;
    });
    logs(p, 4, 16, 27, 2);
  });

/** Playhouse with a drum turret, bill boards and flags. */
export const theatre = (v: number, mirror: boolean): Sprite =>
  draw("building.theatre", [5, 4], 108, mirror, [[24, 60, 18, 36], [56, 60, 18, 36]], (p, f) => {
    p.box(2, 2, 0, 78, 62, 3, R.stone, 3);
    const kind = v ? "ink" : "clay";
    storey(p, 5, 4, 75, 50, 3, 26, "dark", "bohhhob", "bwbw", R.lacquer, v);
    eave(p, 2, 78, 50, 60, 24, kind);
    storey(p, 5, 4, 75, 48, 29, 17, "plaster", "bbbbbbbb", "wbw", R.lacquer);
    for (let i = 0; i < 7; i++) p.box(8 + i * 9.4, 48, 32, 15 + i * 9.4, 50, 44, R.plaster, 3, (q, a, z) => (q === "top" ? 0 : z === 32 || z === 43 ? R.bark[1] : hash(a >> 1, z >> 1, i + v * 9) > 0.62 ? [R.lacquer[2], R.tile[1], R.lamp[1], R.sakura[2]][(i + v) % 4] : 0));
    roof(p, "along", 5, 4, 75, 48, 46, 24, kind, "plaster", 5);
    // Turret with the drum that calls the audience.
    p.box(32, 34, 60, 48, 48, 76, R.wood, 2, (q, a, z) => (q !== "top" && z > 63 && z < 73 && Math.hypot(a - (q === "left" !== p.mirror ? 40 : 41), z - 68) < 4 ? R.plaster[3] : 0));
    p.cloth(49, 31, 49, 60, 68, (x, z) => ((x + z) % 6 < 3 ? R.tile[1] : R.plaster[3]));
    p.hipped(28, 52, 30, 52, 76, 9, kind);
    for (const x of [5, 73]) flag(p, x, 60, 52, CLOTHS[(v * 2 + (x > 9 ? 1 : 4)) % 7], f);
    for (const x of [18, 30, 42, 54]) lamp(p, x + 2, 60, 12, true);
  }, { frames: 4, fps: 3 });

/** Ring for wrestling under a hanging roof, with benches around. */
export const sumo = (v: number, mirror: boolean): Sprite =>
  draw("building.sumo", [4, 4], 84, mirror, [[32, 32, 20, 40]], (p) => {
    yard(p, 64, 64, 0);
    for (const [k, z] of [[4, 9], [9, 6]]) {
      p.box(k, k, 0, 60, k + 5, z, R.wood, 2, (f, a) => (f === "top" && a % 5 < 2 ? CLOTHS[a % 7][2] : 0));
      p.box(k, k, 0, k + 5, 60, z, R.wood, 2, (f, _a, b) => (f === "top" && b % 5 < 2 ? CLOTHS[(b + 3) % 7][2] : 0));
    }
    p.box(17, 17, 0, 49, 49, 8, R.sand, 2, (f, x, y) => {
      if (f !== "top") return x % 6 === 0 ? R.sand[0] : 0;
      const d = Math.hypot(x - 33, y - 33);
      return d > 12 && d < 14.5 ? R.sand[4] : Math.abs(y - 33) < 3 && (x === 30 || x === 36) ? R.plaster[3] : 0;
    });
    p.post(19, 19, 8, 46, R.bark, 2);
    p.post(47, 19, 8, 46, R.bark, 2);
    for (const [x, c] of [[29, R.lacquer], [37, R.tile]] as const) {
      p.turn(x, 33, 8, 17, (t) => (t < 0.35 ? 2 : 3.2), R.sand, 2.8, (t) => (t > 0.35 && t < 0.55 ? c[1] : 0));
      p.turn(x, 33, 17, 21, () => 1.8, R.sand, 3, (t) => (t > 0.6 ? R.bark[0] : 0));
    }
    p.post(19, 47, 8, 46, R.bark, 2);
    p.post(47, 47, 8, 46, R.bark, 2);
    p.box(17, 47, 41, 49, 49, 46, v ? R.water : R.sakura, 2);
    p.box(47, 17, 41, 49, 49, 46, v ? R.water : R.sakura, 2);
    roof(p, "fine", 17, 17, 49, 49, 47, 24, v ? "tile" : "thatch", "wood", 5);
    for (const x of [6, 58]) flag(p, x, 58, 44, v ? R.tile : R.lacquer);
  });

/** Boat house with nets, for fishers. */
export const fishery = (v: number, mirror: boolean): Sprite =>
  draw("building.fishery", [3, 3], 56, mirror, [[14, 32, 12, 26]], (p) => {
    yard(p, 48, 48, 0);
    storey(p, 4, 4, 30, 28, 0, 17, v ? "log" : "wood", "hw", "wb");
    roof(p, "along", 4, 4, 30, 28, 17, 13, v ? "grey" : "thatch", "wood", 3);
    // Nets on poles and fish on a rack.
    for (const y of [6, 26, 44]) p.post(43, y, 0, 24);
    for (let y = 7; y < 44; y++) for (let z = 6; z < 22 - Math.round(Math.sin(((y - 7) % 19) / 19 * Math.PI) * 5); z++) if ((y + z) % 4 === 0 || (y - z + 40) % 4 === 0) p.dot(43, y, z, R.sand[2]);
    for (const x of [5, 33]) p.post(x, 36, 0, 15);
    p.box(5, 36, 13, 34, 37, 14, R.wood, 2);
    for (let x = 8; x < 33; x += 4) p.box(x, 36, 7, x + 2, 37, 13, R.tile, 3, (_f, _a, z) => (z < 9 ? R.tile[1] : 0));
    for (const [x, y] of [[8, 43], [15, 44], [22, 43]]) p.turn(x, y, 0, 5, (t) => 2.6 + t, R.wood, 2.4, (t) => (t > 0.8 ? R.tile[4] : 0));
  });

/** Harbour: a quay, warehouses and a crane. */
export const harbor = (v: number, mirror: boolean): Sprite =>
  draw("building.harbor", [5, 4], 82, mirror, [[20, 40, 14, 34], [70, 56, 20, 34]], (p) => {
    p.box(0, 0, 0, 80, 64, 5, R.stone, 3, masonry());
    for (let i = 0; i < 2; i++) {
      storey(p, 4 + i * 27, 4, 27 + i * 27, 36, 5, 22, "tiles", "whw", "wb");
      roof(p, "across", 4 + i * 27, 4, 27 + i * 27, 36, 27, 13, v ? "clay" : "ink", "plaster", 3);
    }
    // Crane with a load on its rope.
    p.box(64, 14, 5, 74, 24, 9, R.wood, 1);
    p.post(69, 19, 9, 58, R.wood, 2);
    p.line([69, 19, 56], [69, 52, 66], R.wood[1]);
    p.line([70, 19, 56], [70, 52, 66], R.wood[3]);
    p.line([69, 19, 40], [69, 40, 62], R.wood[1]);
    p.line([69, 50, 65], [69, 50, 28], R.sand[2]);
    p.box(65, 47, 20, 73, 54, 28, R.wood, 2, (f, a) => (f !== "top" && a % 4 === 0 ? R.wood[0] : 0));
    bales(p, 8, 46);
    bales(p, 24, 50);
    for (const x of [40, 47]) barrel(p, x, 46, 5, 9);
    p.box(40, 52, 5, 52, 60, 12, R.wood, 2, (f, a) => (f !== "top" && a % 5 === 0 ? R.bark[1] : 0));
    stoneLamp(p, 76, 60);
    for (let x = 4; x < 80; x += 14) p.post(x, 62, 5, 10, R.bark, 2);
  });

/** Relay station of the high road: an inn for travellers with a stable. */
export const relay = (v: number, mirror: boolean): Sprite =>
  draw("building.relay", [4, 4], 76, mirror, [[18, 44, 14, 34], [48, 44, 12, 24]], (p) => {
    yard(p, 64, 64, 0);
    storey(p, 4, 4, 36, 36, 2, 18, "wood", "kdsk", "wb");
    eave(p, 1, 39, 36, 44, 17, v ? "clay" : "tile");
    storey(p, 4, 4, 36, 34, 20, 15, "plaster", "ssss", "wk");
    roof(p, "along", 4, 4, 36, 34, 35, 17, v ? "clay" : "tile", "plaster", 4);
    // Stable: open stalls with straw.
    p.box(42, 6, 0, 44, 34, 18, R.wood, 1);
    p.box(44, 6, 0, 60, 34, 2, R.sand, 2);
    for (const x of [48, 56]) bales(p, x - 2, 14);
    for (const y of [8, 22, 34]) p.post(60, y, 0, 18);
    roof(p, "along", 42, 6, 60, 34, 18, 11, "board", "wood", 3);
    p.turn(50, 46, 0, 5, () => 4, R.wood, 2.4, (t) => (t > 0.8 ? R.water[4] : 0));
    flag(p, 6, 56, 38, v ? R.foliage : R.lacquer);
    lamp(p, 34, 50, 12, true);
    logs(p, 48, 60, 56, 3);
  });

/** Hall covered in gold leaf, over its own pond. */
export const goldhall = (_v: number, mirror: boolean): Sprite =>
  draw("building.goldhall", [5, 5], 104, mirror, [[40, 44, 20, 60]], (p) => {
    p.field(2, 78, 2, 78, () => 1, 1, (x, y) => {
      const d = Math.max(Math.abs(x - 40), Math.abs(y - 40)) + (hash(x >> 3, y >> 3, 6) - 0.5) * 5;
      return d > 36 ? R.grass[hash(x >> 1, y >> 1, 3) > 0.6 ? 4 : 3] : d > 33 ? R.stone[3] : hash(x >> 2, y >> 1, 8) > 0.9 ? R.water[5] : R.water[d > 27 ? 4 : 3];
    });
    const gold = [R.wood[2], R.lamp[0], R.lamp[1], R.lamp[2]];
    p.box(17, 17, 0, 61, 58, 5, R.stone, 3, masonry());
    storey(p, 21, 21, 57, 53, 5, 15, "plaster", "ssss", "ssw", R.bark);
    p.hipped(14, 64, 14, 60, 19, 11, "bark", 0.4);
    const floor = (k: number, z: number, h: number) => p.box(k, k, z, 78 - k, 74 - k, z + h, gold, 2, (f, a, q) => (f === "top" ? 0 : (a - k) % 9 === 0 || q === z + h - 2 ? gold[f === "left" ? 1 : 0] : (a - k) % 9 > 2 && (a - k) % 9 < 7 && q > z + 4 && q < z + h - 4 ? PAPER_LIT[2] : 0));
    floor(22, 25, 14);
    p.hipped(15, 63, 15, 59, 37, 12, "bark", 0.45);
    floor(28, 44, 12);
    p.hipped(21, 57, 21, 53, 54, 15, "bark");
    p.turn(39, 37, 69, 76, (t) => 1.6 - t, R.lamp, 2);
    for (const [x, y, k] of [[10, 66, 0], [68, 62, 0], [66, 10, 1]]) tree(p, x, y, k);
    for (const [x, y] of [[20, 68], [50, 70], [72, 40]]) p.turn(x, y, 0, 5, (t) => 4 * Math.sqrt(1 - t * t * 0.7), R.stone, 2.7);
  });

/** Tower of the sky watchers, with a globe of rings on its roof. */
export const observatory = (_v: number, mirror: boolean): Sprite =>
  draw("building.observatory", [3, 3], 116, mirror, [[24, 40, 14, 30], [24, 24, 80, 30]], (p) => {
    for (let i = 0; i < 34; i++) {
      const k = Math.round(3 + 7 * (i / 34));
      p.box(k, k, i, 48 - k, 48 - k, i + 1, R.stone, 3, (f, a) => (f === "top" ? 0 : masonry(8)(f, a, i)));
    }
    for (let i = 0; i < 17; i++) p.box(6 + i, 44 - Math.round(i * 0.3), i * 2, 9 + i, 48 - Math.round(i * 0.3), i * 2 + 2, R.stone, 3);
    storey(p, 12, 12, 36, 36, 34, 16, "plaster", "wdw", "ww");
    p.hipped(6, 42, 6, 42, 48, 12, "tile", 0.4);
    p.box(14, 14, 54, 34, 34, 56, R.wood, 2);
    for (let i = 0; i < 3; i++) for (let a = 0; a < 90; a++) {
      const t = (a / 90) * Math.PI * 2;
      const [u, w] = [Math.cos(t) * 11, Math.sin(t) * 11];
      if (i === 0) p.dot(24 + u, 24, 72 + w, R.lamp[1]);
      else if (i === 1) p.dot(24, 24 + u, 72 + w, R.lamp[0]);
      else p.dot(24 + u, 24 + w, 72, R.lamp[2]);
    }
    p.turn(24, 24, 56, 62, () => 1.4, R.lamp, 1);
    p.turn(24, 24, 68, 76, (t) => 4 * Math.sin(Math.PI * (0.12 + t * 0.76)), R.tile, 3);
    p.box(14, 33, 56, 34, 34, 61, R.lacquer, 2, (f, a, z) => (f === "top" || z > 59 || a % 4 < 1 ? 0 : R.bark[0]));
    p.box(33, 14, 56, 34, 34, 61, R.lacquer, 2, (f, a, z) => (f === "top" || z > 59 || a % 4 < 1 ? 0 : R.bark[0]));
  });

/** Garden to stroll in: a pond, a red bridge, a tea house and trees. */
export const park = (v: number, mirror: boolean): Sprite =>
  draw("building.park", [5, 5], 60, mirror, [[60, 26, 12, 26]], (p) => {
    yard(p, 80, 80, 1);
    p.field(4, 76, 4, 76, () => 1, 1, (x, y) => {
      const d = ((x - 36) / 24) ** 2 + ((y - 46) / 20) ** 2 + (hash(x >> 3, y >> 3, 12 + v) - 0.5) * 0.35;
      const way = Math.abs(d - 1.55) < 0.2;
      return d > 1 ? (way ? R.sand[(x + y) % 5 ? 2 : 1] : 0) : d > 0.84 ? R.stone[3] : hash(x >> 2, y >> 1, 9) > 0.92 ? R.water[5] : R.water[d > 0.55 ? 4 : d > 0.25 ? 3 : 2];
    });
    tree(p, 10, 12, v ? 1 : 2);
    tree(p, 28, 9, 0);
    storey(p, 50, 10, 70, 26, 2, 14, "ochre", "ss", "g");
    roof(p, "hip", 50, 10, 70, 26, 16, 12, v ? "bark" : "thatch", "ochre", 4);
    tree(p, 9, 36, v ? 2 : 1);
    for (let i = 0; i < 30; i++) {
      const t = i / 29;
      const z = 2 + Math.sin(t * Math.PI) * 8;
      p.box(33 - 3, 26 + i * 1.4, z, 33 + 4, 27.6 + i * 1.4, z + 2, R.lacquer, 2);
      if (i % 6 === 0) p.post(37, 27 + i * 1.4, z + 1, z + 7, R.lacquer, 2);
    }
    for (const [x, y, r] of [[52, 40, 4], [58, 46, 5], [14, 60, 5], [22, 68, 4], [66, 36, 4]]) shrub(p, x, y, r, (x + v) % 4 ? R.foliage : R.sakura);
    stoneLamp(p, 60, 56);
    tree(p, 68, 62, 0);
    tree(p, 48, 72, v ? 1 : 2);
    pot(p, 74, 28, v);
  });

/** Sailing ship that lies off the harbour. */
export const ship = (v: number, mirror: boolean): Sprite =>
  draw("decor.ship", [5, 2], 86, mirror, [[12, 16, 18, 24]], (p) => {
    const wide = (x: number) => 14 * Math.sqrt(Math.max(0, 1 - ((x - 40) / 40) ** 2 * (x > 40 ? 1 : 0.55)));
    p.field(0, 80, 0, 32, (x, y) => {
      const e = Math.abs(y + 0.5 - 16) / Math.max(0.1, wide(x));
      if (e > 1) return NaN;
      const rim = 11 + ((x - 40) / 40) ** 2 * 7;
      return e > 0.84 || x < 3 || x > 76 ? rim : 8;
    }, 12, (x, y, d) => {
      const e = Math.abs(y + 0.5 - 16) / Math.max(0.1, wide(x));
      if (e > 0.84 || x < 3 || x > 76) return d ? (d === 4 ? R.lacquer[2] : R.wood[d > 8 ? 0 : 1]) : R.wood[3];
      return d ? 0 : x % 6 === 0 ? R.wood[1] : R.wood[2];
    });
    storey(p, 6, 8, 24, 24, 8, 12, "wood", "kk", "k");
    p.gable(4, 26, 5, 27, 19, 6, "board");
    for (const x of [58, 66]) barrel(p, x, 16, 8, 7);
    p.post(40, 16, 8, 80, R.wood, 2);
    // The sail bellies out towards the bow.
    for (let y = -4; y < 36; y++) for (let z = 26; z < 74; z++) {
      const belly = Math.round(Math.sin(((z - 26) / 48) * Math.PI) * 5);
      p.dot(42 + belly, y, z, (y + 4) % 13 === 0 ? R.plaster[1] : Math.hypot(y - 16, z - 52) < 8 ? CLOTHS[v % 7][2] : R.plaster[p.mirror ? 3 : 2]);
    }
    p.box(40, -5, 74, 42, 37, 76, R.wood, 1);
    p.cast(40, -4, 26, 44, 36, 74);
  }, { room: 20 });

/** What a fire leaves behind. */
export const ash = (v: number, mirror: boolean): Sprite =>
  draw("nature.ash", [1, 1], 20, mirror, [], (p) => {
    p.field(-8, 8, -8, 8, () => 0.5, 1, (x, y) => (Math.hypot(x, y) > 7 + hash(x >> 1, y >> 1, v) * 3 ? 0 : hash(x >> 1, y >> 1, v + 5) > 0.7 ? R.stone[1] : R.bark[hash(x, y, v) > 0.8 ? 1 : 0]));
    if (v % 4 !== 3) p.box(-5 + v, -3, 0, -3 + v, -1, 13 - v * 2, R.bark, 1);
    if (v % 2) p.box(2, 2, 0, 4, 4, 7, R.bark, 1);
    logs(p, -5, 5, 3, 1 + (v % 2));
  });

const ICONS = [
  // Water, fire, faith, fun, learning, health, safety, clean, work, road, rice.
  "...b...|..bbb..|..bbb..|.bbbbb.|.bwbbb.|.bbbbb.|..bbb..",
  "...r...|..rr...|..rrr..|.rryrr.|.ryyyr.|.ryyyr.|..rrr..",
  ".rrrrr.|r.....r|.rrrrr.|.r...r.|.r...r.|.r...r.|.r...r.",
  "...yy..|...yyy.|...y.y.|...y...|.yyy...|yyyy...|.yy....",
  ".......|.ddwdd.|dwwdwwd|dwwdwwd|dwwdwwd|.dddddd|.......",
  "...g...|..ggg..|...g...|.ggggg.|ggwwwgg|gggwggg|.ggggg.",
  ".sssss.|sslllss|sllllls|sllllls|.sllls.|..sls..|...s...",
  ".o...o.|..ooo..|.ooooo.|ooeoeoo|.ooooo.|..ooo..|.o...o.",
  ".sss...|sssss..|.sss...|..oo...|...oo..|....oo.|.....o.",
  "..o.o..|..o.o..|.oo.oo.|.o...o.|.o.y.o.|oo.y.oo|o..y..o",
  "..y.y..|.y.y.y.|..yyy..|...g...|...g...|..ggg..|...g...",
  // Rubbish, grave, heart, joy, sorrow, anger, illness, song, money, sleep, surprise, star.
  "..sss..|sssssss|.dllld.|.dldld.|.dldld.|.dldld.|.ddddd.",
  "..sss..|.sslss.|.slsls.|.sslss.|.sssss.|.sssss.|ggggggg",
  ".rr.rr.|rwrrrrr|rrrrrrr|rrrrrrr|.rrrrr.|..rrr..|...r...",
  ".yyyyy.|yyyyyyy|yeyyyey|yyyyyyy|yeyyyey|yyeeeyy|.yyyyy.",
  ".lllll.|lllllll|lelllel|lllllbl|lleeell|lellleb|.lllll.",
  ".rrrrr.|rerrrer|rrererr|rerrrer|rrrrrrr|rreeerr|.rrrrr.",
  ".ggggg.|gegggeg|ggggggg|gegggeg|ggggggg|gewewwg|.ggggg.",
  "...oooo|...o..o|...o..o|...o..o|.ooo.oo|oooooo.|.oo....",
  "..yyy..|.yyyyy.|yyoooyy|yyoyyyy|yyoooyy|.yyyyy.|..yyy..",
  "ssss...|..s....|.s.....|ssssss.|...ss..|..ss...|.sssss.",
  "...r...|...r...|...r...|...r...|...r...|.......|...r...",
  "...y...|...y...|.yyyyy.|yyyyyyy|..yyy..|.yy.yy.|.y...y.",
];
/** Bubble over a building that shows what it misses. */
export const bubble = (v: number): Sprite =>
  draw("fx.bubble", [1, 1], 26, false, [], (p) => {
    const inks: Record<string, number> = { b: R.water[2], w: R.plaster[3], r: R.lacquer[2], y: R.lamp[1], d: R.tile[1], g: R.foliage[3], s: R.tile[2], l: R.tile[4], o: R.wood[1], e: R.bark[0] };
    const c = p.c;
    for (let y = 0; y < 13; y++)
      for (let x = 0; x < 13; x++) {
        const corner = (x < 1 || x > 11) && (y < 1 || y > 11);
        if (corner) continue;
        c.set(x - 6, y - 18, x === 0 || y === 0 || x === 12 || y === 12 ? R.bark[0] : PAPER_LIT[2]);
      }
    for (let i = 0; i < 3; i++) for (let x = -2 + i; x <= 2 - i; x++) c.set(x, -6 + i, Math.abs(x) === 2 - i ? R.bark[0] : PAPER_LIT[2]);
    ICONS[v].split("|").forEach((row, y) => [...row].forEach((q, x) => inks[q] && c.set(x - 3, y - 15, inks[q])));
  });
