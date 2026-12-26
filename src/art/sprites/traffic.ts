import type { Sprite } from "../canvas";
import { hash } from "../noise";
import { PAPER_LIT, R } from "../palette";
import type { Pen } from "../piece";
import { masonry, noren } from "./buildings";
import { barrel, bales, chimney, CLOTHS, draw, eave, fence, lamp, logs, roof, shrub, smoke, stoneLamp, storey, tree, yard } from "./homes";

/** What keeps a town moving, and what turns its mills. */

/** Wheel that stands along x. */
const wheel = (p: Pen, y: number, cx: number, r: number, turn = 0) =>
  p.iso.planeY(y, cx - r, cx + r + 1, 0, r * 2 + 1, (x, z) => {
    const [a, b] = [x - cx, z - r];
    const q = Math.hypot(a, b);
    if (q > r + 0.3) return 0;
    const spoke = Math.abs((((Math.atan2(b, a) + turn) / Math.PI) * 4 + 16) % 1 - 0.5) > 0.36;
    return q > r - 1.4 ? R.bark[0] : q < 1.6 ? R.lamp[1] : spoke ? R.wood[1] : 0;
  });

/** Guard on a crossing who waves people through, under a roofed sign. */
export const cornerpost = (v: number, mirror: boolean): Sprite =>
  draw("building.cornerpost", [1, 1], 48, mirror, [[5, 0, 22, 26]], (p) => {
    p.box(-6, -5, 0, 4, 5, 2, R.stone, 3);
    p.box(-5, -4, 2, 3, 4, 17, R.wood, 2, (f, a, z) => (f === "top" ? 0 : z > 8 && z < 15 && Math.abs(a) < 3 ? R.bark[0] : a % 3 === 0 ? R.wood[0] : 0));
    p.gable(-8, 6, -7, 7, 16, 6, v ? "clay" : "tile");
    p.post(6, 5, 0, 38, R.bark, 2);
    // Red says wait, white says go.
    p.box(2, 5, 29, 11, 6, 37, v ? R.lacquer : R.plaster, 2, (f, a, z) => (f === "top" ? 0 : Math.abs(z - 33) < 1 && a > 3 && a < 9 ? R.plaster[3] : 0));
    lamp(p, 6, 7, 18, true);
  });

/** Round mound with an old pine, for a roundabout. */
export const mound = (v: number, mirror: boolean): Sprite =>
  draw("building.mound", [3, 3], 74, mirror, [[24, 40, 12, 26]], (p) => {
    p.turn(24, 24, 0, 5, () => 21, R.stone, 2.8, (t, f) => (t < 0.9 && hash(Math.round(f * 16), Math.round(t * 3), 2) > 0.66 ? R.stone[1] : 0));
    p.turn(24, 24, 5, 14, (t) => 19 * Math.sqrt(1 - t * t * 0.75), R.grass, 3);
    if (v % 3 === 0) tree(p, 24, 22, 0, 13);
    else if (v % 3 === 1) tree(p, 24, 22, 2, 13);
    else {
      p.turn(24, 23, 13, 19, () => 5, R.stone, 3);
      p.turn(24, 23, 19, 38, (t) => 3.4 - t, R.stone, 3);
      p.turn(24, 23, 38, 42, (t) => 5 * (1 - t) + 1, R.stone, 2.4);
    }
    for (const [x, y] of [[12, 30], [32, 36], [36, 16]]) shrub(p, x, y, 3, x % 3 ? R.sakura : R.foliage, 6);
    stoneLamp(p, 24, 41);
  });

/** Barrier where travellers pay for the road. */
export const tollgate = (v: number, mirror: boolean): Sprite =>
  draw("building.tollgate", [3, 2], 62, mirror, [[10, 30, 14, 26], [40, 30, 14, 26]], (p) => {
    p.box(1, 2, 0, 47, 30, 2, R.stone, 3);
    storey(p, 3, 4, 20, 24, 2, 18, "tiles", "kd", "w");
    storey(p, 30, 4, 46, 24, 2, 18, "tiles", "wo", "k");
    p.box(20, 6, 22, 30, 22, 25, R.bark, 2);
    p.gable(-1, 49, 0, 28, 22, 14, v ? "ink" : "tile");
    for (const x of [20, 29]) p.box(x, 22, 2, x + 2, 25, 24, R.bark, 2);
    for (let x = 22; x < 29; x += 2) p.box(x, 24, 2, x + 1, 25, 9, R.lacquer, 2);
    p.box(3, 26, 6, 18, 28, 8, R.wood, 2);
    for (const x of [4, 45]) lamp(p, x, 29, 12, true);
    // Coins on the scale.
    p.turn(38, 27, 2, 9, () => 1, R.lamp, 1);
    p.box(34, 26, 9, 42, 27, 10, R.lamp, 2);
  });

/** Stand where palanquins wait for people. */
export const kago = (v: number, mirror: boolean): Sprite =>
  draw("building.kago", [2, 2], 54, mirror, [[27, 28, 16, 26]], (p) => {
    yard(p, 32, 32, 0);
    for (const [x, y] of [[4, 4], [27, 4]]) p.post(x, y, 0, 21);
    p.box(4, 3, 0, 28, 5, 14, R.wood, 1, (f, a) => (f !== "top" && a % 5 === 0 ? R.wood[0] : 0));
    for (const [y, c] of [[8, R.lacquer], [15, CLOTHS[(v * 3) % 7]]] as const) {
      p.box(8, y, 2, 21, y + 5, 11, c, 2, (f, a, z) => (f === "top" || z < 4 || z > 9 || a % 6 < 1 ? 0 : PAPER_LIT[1]));
      p.box(7, y - 1, 11, 22, y + 6, 13, R.bark, 1);
      p.box(3, y + 2, 14, 27, y + 3, 15, R.wood, 2);
    }
    for (const [x, y] of [[4, 23], [27, 23]]) p.post(x, y, 0, 21);
    roof(p, "along", 4, 4, 28, 24, 21, 11, v ? "straw" : "clay", "wood", 3);
    p.box(5, 27, 0, 17, 30, 5, R.wood, 2);
    p.post(27, 29, 0, 26, R.bark, 2);
    lamp(p, 27, 30, 15, v === 0);
  });

/** Landing for river boats. */
export const landing = (v: number, mirror: boolean): Sprite =>
  draw("building.landing", [3, 2], 52, mirror, [[8, 26, 12, 24], [44, 28, 16, 26]], (p) => {
    p.box(0, 0, 4, 48, 22, 6, R.wood, 2, (f, a) => (f === "top" ? (a % 4 === 0 ? R.wood[1] : 0) : 0));
    for (const x of [2, 16, 30, 44]) p.post(x, 21, 0, 9, R.bark, 2);
    storey(p, 3, 3, 24, 17, 6, 14, "wood", "dk", "o");
    roof(p, "along", 3, 3, 24, 17, 20, 9, v ? "clay" : "bark", "wood", 3);
    p.box(28, 6, 6, 42, 10, 10, R.wood, 1);
    // A boat with a roof for passengers.
    p.field(4, 46, 22, 32, (x, y) => (Math.abs(y - 27) > 4.8 * Math.sqrt(Math.max(0, 1 - ((x - 25) / 21) ** 2)) + 0.3 ? NaN : 4 + ((x - 25) / 21) ** 4 * 4), 4, (_x, _y, d) => (d ? R.wood[1] : R.wood[2]));
    p.box(14, 24, 5, 32, 30, 11, R.wood, 1, (f, a) => (f !== "top" && a % 5 > 1 ? PAPER_LIT[1] : 0));
    p.box(12, 23, 11, 34, 31, 13, R.bark, 2);
    lamp(p, 45, 20, 12, true);
  });

/** Station of the ox tram: a long roof over a platform. */
export const station = (v: number, mirror: boolean): Sprite =>
  draw("building.station", [4, 3], 78, mirror, [[20, 44, 14, 30], [50, 44, 14, 30]], (p) => {
    p.box(1, 1, 0, 63, 47, 5, R.stone, 3, masonry(8));
    storey(p, 5, 5, 58, 26, 5, 19, v ? "red" : "plaster", "wdsssdw", "wgw", R.lacquer);
    roof(p, "fine", 5, 5, 58, 26, 24, 22, v ? "ink" : "copper", "plaster", 5);
    // Clock drum over the way in.
    p.box(26, 22, 36, 38, 30, 52, R.plaster, 3, (f, a, z) => {
      const d = Math.hypot(a - (f === "left" !== p.mirror ? 32 : 26), z - 44);
      return f === "top" ? 0 : d < 5 ? (d > 4 ? R.bark[0] : Math.abs(a - 32) < 0.7 || (z > 43 && z < 45 && a > 31) ? R.bark[0] : R.lamp[2]) : 0;
    });
    p.hipped(23, 41, 19, 33, 52, 9, v ? "ink" : "copper");
    for (const x of [6, 23, 40, 57]) p.post(x, 41, 5, 22, R.lacquer, 1);
    p.field(3, 61, 28, 46, (_x, y) => 24 - (y - 28) * 0.2, 2, (x, _y, d) => (d ? R.bark[0] : x % 6 < 3 ? R.lacquer[2] : R.plaster[3]));
    for (const x of [12, 46]) p.box(x, 34, 5, x + 9, 37, 9, R.wood, 2);
    for (const x of [20, 50]) lamp(p, x, 45, 12, true);
  });

/** Tram car on rails, pulled by an ox. The last three designs roll away from the viewer, so the ox is behind the car. */
export const tram = (v: number, mirror: boolean): Sprite =>
  draw("people.tram", [1, 1], 40, mirror, [[0, 0, 18, 26]], (p, f) => {
    const c = [R.lacquer, R.water, R.foliage][v % 3];
    const leg = f % 2;
    if (v > 2) {
      for (const [x, y] of [[-20 + leg, -2], [-28 - leg, -2], [-20 - leg, 2], [-28 + leg, 2]]) p.box(x, y, 0, x + 2, y + 2, 5, R.bark, 1);
      p.box(-36, -3, 8, -30, 3, 15, R.bark, 2);
      p.line([-32, -3, 15], [-35, -5, 18], R.plaster[3]);
      p.line([-32, 3, 15], [-35, 5, 18], R.plaster[3]);
      p.box(-31, -4, 5, -18, 4, 13, R.bark, 2);
    }
    wheel(p, -5, -8, 4, f);
    wheel(p, -5, 4, 4, f);
    p.box(-14, -6, 4, 9, 6, 9, c, 2);
    p.box(-14, -6, 9, 9, 6, 20, R.wood, 2, (q, a) => (q === "top" ? 0 : (a + 60) % 6 > 1 ? PAPER_LIT[2] : c[2]));
    p.box(-16, -8, 20, 11, 8, 23, c, 1);
    p.box(-12, -5, 23, 7, 5, 25, R.plaster, 3);
    wheel(p, 7, -8, 4, f);
    wheel(p, 7, 4, 4, f);
    if (v > 2) return;
    // The ox.
    for (const [x, y] of [[16 + leg, -2], [24 - leg, -2], [16 - leg, 2], [24 + leg, 2]]) p.box(x, y, 0, x + 2, y + 2, 5, R.bark, 1);
    p.box(14, -4, 5, 27, 4, 13, R.bark, 2);
    p.box(26, -3, 8, 32, 3, 15, R.bark, 2);
    p.line([28, -3, 15], [31, -5, 18], R.plaster[3]);
    p.line([28, 3, 15], [31, 5, 18], R.plaster[3]);
    p.line([9, 0, 8], [15, 0, 9], R.sand[2]);
  }, { frames: 4, fps: 6, room: 22 });

/** Mill whose sails turn with the wind. */
export const windmill = (v: number, mirror: boolean): Sprite =>
  draw("building.windmill", [3, 3], 108, mirror, [[16, 42, 12, 26]], (p, f) => {
    yard(p, 48, 48, 1);
    p.turn(22, 20, 0, 6, () => 15, R.stone, 2.8);
    p.turn(22, 20, 6, 56, (t) => 13 - t * 4, v ? R.wood : R.plaster, 2.6, (t, q) => (t < 0.05 || Math.abs(t - 0.5) < 0.02 ? R.bark[1] : t > 0.6 && t < 0.72 && Math.abs(q + 0.2) < 0.2 ? PAPER_LIT[2] : t > 0.02 && t < 0.3 && Math.abs(q + 0.35) < 0.26 ? R.wood[t > 0.27 ? 0 : 1] : 0));
    p.turn(22, 20, 55, 72, (t) => 13 * (1 - t) + 1, v ? R.foliage : R.earth, 2.5);
    // Four sails of cloth on frames.
    const [cx, cz] = [22, 56];
    p.box(21, 28, 55, 24, 36, 58, R.bark, 2);
    p.iso.planeY(36, cx - 27, cx + 28, cz - 27, cz + 28, (x, z) => {
      const [a, b] = [x - cx, z - cz];
      const d = Math.hypot(a, b);
      if (d < 2.6) return R.bark[0];
      if (d > 26) return 0;
      const q = (((Math.atan2(b, a) - (f / 8) * (Math.PI / 2)) / (Math.PI / 2)) % 1 + 1) % 1;
      const off = q * (Math.PI / 2) * d;
      if (off < 1.4) return R.bark[1];
      if (d < 6 || off > 7.5 || q > 0.6) return 0;
      return off > 6.4 || Math.round(d) % 6 === 0 ? R.wood[2] : R.plaster[3];
    });
    bales(p, 36, 38);
    bales(p, 40, 12);
    if (v) fence(p, "bamboo", "x", 46, 2, 46);
  }, { frames: 8, fps: 7, room: 12 });

/** Charcoal kilns: domes of earth that smoke. */
export const kiln = (v: number, mirror: boolean): Sprite =>
  draw("building.kiln", [3, 2], 62, mirror, [[12, 26, 6, 28]], (p, f) => {
    yard(p, 48, 32, 0);
    for (const [x, y, r] of [[13, 13, 11], [35, 12, 9]]) {
      p.turn(x, y, 0, r * 1.4, (t) => r * Math.sqrt(Math.max(0.05, 1 - t * t)), R.earth, 2.3, (t, q) => (hash(Math.round(q * 6), Math.round(t * 5), v) > 0.76 ? R.earth[1] : 0));
      p.iso.planeY(y + r - 1, x - 3, x + 3, 0, 6, (a, z) => (Math.hypot(a - x + 0.5, Math.max(0, z - 3)) > 3 ? 0 : [R.lamp[0], R.lamp[1]][Math.floor(hash(a, z, f) * 2)]));
      chimney(p, x + 2, y - 3, Math.round(r * 1.2), 30);
      smoke(p, x + 2, y - 3, 31, f, true);
    }
    logs(p, 22, 32, 26, 4);
    barrel(p, 41, 27, 0, 7);
    p.turn(8, 28, 0, 5, (t) => 5 * (1 - t) + 1, R.bark, 1);
    noren(p, 31, 40, 46, 4, 8, R.tile);
    if (v) eave(p, 18, 30, 2, 12, 20, "board");
  }, { frames: 4, fps: 4 });
