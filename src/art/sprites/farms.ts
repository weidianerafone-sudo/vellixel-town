import type { Sprite } from "../canvas";
import { hash } from "../noise";
import { R } from "../palette";
import type { Pen, RoofKind } from "../piece";
import { bales, barrel, draw, fence, logs, POOR, roof, ROOFS, shrub, storey, tree, WALLS, washing } from "./homes";

type Crop = "leaf" | "tea" | "melon" | "grain" | "flower" | "bean" | "radish" | "mulberry";
const CROPS: Crop[] = ["leaf", "tea", "radish", "grain", "flower", "bean", "melon", "mulberry"];

/** Tilled ground with rows of one crop. */
function field(p: Pen, x0: number, y0: number, x1: number, y1: number, crop: Crop, seed: number): void {
  p.field(x0, x1, y0, y1, () => 1, 1, (_x, y) => ((y - y0) % 6 < 2 ? R.earth[1] : (y - y0) % 6 === 2 ? R.earth[3] : R.earth[2]));
  for (let y = y0 + 4; y < y1 - 1; y += 6)
    for (let x = x0 + 3; x < x1 - 1; x += crop === "tea" || crop === "mulberry" ? 5 : crop === "melon" ? 7 : 4) {
      const n = hash(x, y, seed);
      if (n < 0.07) continue;
      if (crop === "leaf") shrub(p, x, y, 1.7, n > 0.5 ? R.crop : R.foliage);
      else if (crop === "tea") shrub(p, x, y, 3, R.foliage);
      else if (crop === "melon") p.turn(x, y, 0, 4, (t) => 2.2 * Math.sin(Math.PI * (0.2 + t * 0.6)), n > 0.5 ? R.lamp : R.foliage, 1.8);
      else if (crop === "grain") for (const d of [0, 1]) p.box(x + d, y, 0, x + d + 1, y + 1, 5 + Math.round(n * 3), R.sand, 2 + d);
      else if (crop === "flower") p.turn(x, y, 0, 4, (t) => (t > 0.5 ? 1.6 : 0.6), [R.sakura, R.lamp, R.lacquer][Math.floor(n * 3)], 2, (t) => (t < 0.5 ? R.foliage[2] : 0));
      else if (crop === "bean") {
        p.post(x, y, 0, 12, R.wood, 2);
        shrub(p, x, y, 1.8, R.foliage, 3);
        shrub(p, x, y, 1.5, R.crop, 7);
      } else if (crop === "radish") p.turn(x, y, 0, 5, (t) => (t < 0.4 ? 1.1 : 1.8), R.crop, 2, (t) => (t < 0.4 ? R.plaster[3] : 0));
      else {
        p.turn(x, y, 0, 6, () => 0.8, R.bark, 2);
        shrub(p, x, y, 2.6, R.crop, 5);
      }
    }
}

/** Small field with a shed, three by three tiles. */
export const plot = (v: number, mirror: boolean): Sprite =>
  draw("building.plot", [3, 3], 44, mirror, [], (p) => {
    const crop = CROPS[v % 8];
    const kind = POOR[(v * 5 + (v >> 3)) % 6];
    const plan = v % 3;
    if (plan === 0) {
      field(p, 2, 2, 46, 46, crop, v);
      p.box(18, 16, 0, 34, 28, 2, R.earth, 2);
      storey(p, 20, 17, 32, 27, 0, 13, "wood", "d", "b");
      roof(p, "along", 20, 17, 32, 27, 13, 8, kind, "wood", 2);
    } else if (plan === 1) {
      storey(p, 4, 4, 22, 18, 0, 15, "log", "hw", "b");
      roof(p, "along", 4, 4, 22, 18, 15, 10, kind, "wood", 3);
      field(p, 25, 2, 46, 21, CROPS[(v + 3) % 8], v + 1);
      field(p, 2, 24, 46, 46, crop, v);
      barrel(p, 24, 21, 0, 6);
    } else {
      field(p, 2, 2, 46, 22, CROPS[(v + 2) % 8], v + 1);
      field(p, 2, 25, 30, 46, crop, v);
      bales(p, 36, 34);
      logs(p, 33, 45, 42, 3);
    }
  });

/** Farm of four by four tiles: a house, a barn and fields. */
export const farm = (v: number, mirror: boolean): Sprite =>
  draw("building.farm", [4, 4], 66, mirror, [[16, 30, 12, 28]], (p) => {
    const kind = (["thatch", "straw", "moss", "board", "thatch", "bark"] as RoofKind[])[(v * 5) % 6];
    const w = WALLS[(v * 3 + 1) % 7];
    const plan = v % 3;
    const crop = CROPS[(v * 3) % 8];
    if (plan === 0) {
      storey(p, 5, 5, 38, 26, 2, 17, w, "bdsw", "bw");
      roof(p, "along", 5, 5, 38, 26, 19, 19, kind, w, 4);
      field(p, 42, 3, 61, 30, CROPS[(v + 5) % 8], v);
      field(p, 3, 34, 61, 61, crop, v);
      barrel(p, 38, 31);
    } else if (plan === 1) {
      storey(p, 5, 5, 30, 32, 2, 17, w, "wd", "bws");
      roof(p, "across", 5, 5, 30, 32, 19, 17, kind, w, 4);
      storey(p, 40, 6, 58, 24, 0, 15, "wood", "h", "b");
      roof(p, "across", 40, 6, 58, 24, 15, 10, "board", "wood", 3);
      bales(p, 40, 31);
      bales(p, 51, 31);
      field(p, 3, 40, 61, 61, crop, v);
      tree(p, 36, 34, 1 + (v % 2));
    } else {
      field(p, 3, 3, 61, 24, crop, v);
      storey(p, 6, 28, 44, 48, 2, 17, w, "bsdw", "wb");
      roof(p, "hip", 6, 28, 44, 48, 19, 18, kind, w, 5);
      washing(p, 6, 34, 57, v);
      field(p, 48, 28, 61, 60, CROPS[(v + 4) % 8], v);
    }
  });

/** Estate of a rich farmer, five by four tiles. */
export const estate = (v: number, mirror: boolean): Sprite =>
  draw("building.estate", [5, 4], 80, mirror, [[28, 34, 14, 36]], (p) => {
    const kind = ([...ROOFS, "thatch", "straw"] as RoofKind[])[(v * 3 + 6) % 8];
    const w = WALLS[(v * 5) % 7];
    const crop = CROPS[(v * 5 + 1) % 8];
    if (v % 2) {
      storey(p, 6, 5, 48, 30, 3, 20, w, "wsdssw", "wg");
      roof(p, "fine", 6, 5, 48, 30, 23, 24, kind, w, 5);
      storey(p, 56, 5, 75, 26, 2, 24, "tiles", "h", "w");
      roof(p, "across", 56, 5, 75, 26, 26, 11, "ink", "plaster", 3);
      field(p, 3, 40, 40, 61, crop, v);
      field(p, 44, 34, 77, 61, CROPS[(v + 3) % 8], v);
    } else {
      storey(p, 6, 5, 58, 26, 3, 19, w, "bwssdw", "w");
      roof(p, "along", 6, 5, 58, 26, 22, 20, kind, w, 5);
      storey(p, 6, 26, 24, 50, 2, 16, "wood", "h", "bb");
      roof(p, "across", 6, 26, 24, 50, 18, 10, "board", "wood", 3);
      field(p, 30, 36, 77, 61, crop, v);
      field(p, 64, 4, 77, 32, CROPS[(v + 3) % 8], v);
      bales(p, 32, 32);
      tree(p, 48, 33, 1);
    }
    fence(p, "bamboo", "x", 62, 3, 30);
    fence(p, "bamboo", "x", 62, 46, 78);
  });
