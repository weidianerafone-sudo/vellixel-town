import { bakeShadow, PixelCanvas, SHADOW_DIR, type Glow, type Sprite } from "../canvas";
import { IsoPainter, UNIT } from "../iso";
import { hash } from "../noise";
import { PAPER_LIT, R } from "../palette";

export interface HouseStyle {
  key: string;
  /** Tiles along the front. */
  frontage: number;
  /** Tiles from front to back. */
  depth: number;
  height: number;
  roof: "thatch" | "tile";
  /** Farmhouse: porch and paper doors. Storehouse: white walls with one heavy door. */
  walls: "farmhouse" | "storehouse";
  /** Roof height per pixel of depth. */
  pitch: number;
  seed: number;
}

const STRAW = [R.wood[0], R.bark[2], R.bark[3], R.wood[2], R.sand[1], R.sand[2]];

/** Gabled house. `mirror` turns it a quarter so the long side faces the other way. */
export function house(o: HouseStyle, mirror = false): Sprite {
  const W = o.frontage * UNIT;
  const D = o.depth * UNIT;
  const rise = D * o.pitch;
  const c = new PixelCanvas(W + D + 24, Math.ceil((W + D) / 2 + o.height + rise + 34), (mirror ? W : D) + 12, Math.ceil(o.height + rise + 26));
  const p = new IsoPainter(c, mirror);
  const front = mirror ? 1 : 0;
  const side = mirror ? 0 : 1;
  const face = (ramp: number[], s: number, plane: number) => ramp[Math.max(0, s - plane)];
  const farm = o.walls === "farmhouse";
  const thatch = o.roof === "thatch";

  const floor = farm ? 5 : 4;
  const bx0 = 6;
  const bx1 = W - 7;
  const by0 = 6;
  const by1 = farm ? D - 12 : D - 7;
  const wallTop = floor + o.height;

  // Foundation stones.
  p.top(3, 3, W - 3, 3, D - 3, (x, y) => (hash(x >> 2, y >> 2, o.seed) > 0.6 ? R.stone[2] : R.stone[3]));
  p.planeY(D - 3, 3, W - 3, 0, 3, (x, z) => (z === 2 ? face(R.stone, 4, front) : x % 8 === 0 ? R.stone[0] : face(R.stone, 2, front)));
  p.planeX(W - 3, 3, D - 3, 0, 3, (y, z) => (z === 2 ? face(R.stone, 4, side) : y % 8 === 0 ? R.stone[0] : face(R.stone, 2, side)));
  if (farm) {
    p.top(floor, bx0, bx1, by1, D - 5, (_x, y) => (y % 3 === 0 ? R.wood[1] : R.wood[2]));
    p.planeY(D - 5, bx0, bx1, 2, floor, (x, z) => (z === floor - 1 ? face(R.wood, 3, front) : x % 10 < 2 ? R.bark[1] : R.bark[0]));
    p.planeX(bx1, by1, D - 5, 2, floor, (_y, z) => (z === floor - 1 ? face(R.wood, 3, side) : R.bark[0]));
  }

  const span = bx1 - bx0;
  const bays = Math.round(span / 14);
  const doorFrom = Math.floor(span / 2) - 7;
  p.planeY(by1, bx0, bx1, floor, wallTop, (x, z) => {
    const h = z - floor;
    const u = x - bx0;
    const shade = h > o.height - 7 ? 1 : 0;
    if (!farm) {
      const door = u - doorFrom;
      if (door >= 0 && door < 14 && h < 19) {
        if (door < 2 || door > 11 || h > 16) return face(R.tile, 2, front);
        if (door === 6 || door === 7) return R.bark[0];
        return h % 6 === 5 ? face(R.wood, 0, front) : face(R.wood, 1, front);
      }
      // Dark tiles crossed by pale raised joints protect the foot of the wall.
      if (h < 9) return (u + h) % 8 === 0 || (u - h + 64) % 8 === 0 ? face(R.stone, 4, front) : face(R.tile, 1, front);
      if (h === 9) return R.stone[2];
      return face(R.plaster, 3 - shade, front);
    }
    const width = span / bays;
    const bay = Math.floor(u / width);
    const inBay = Math.floor(u - bay * width);
    if (inBay < 2 || u === span - 1) return face(R.bark, 2, front);
    if (h >= o.height - 6) return h === o.height - 6 ? face(R.bark, 2, front) : face(R.plaster, 1, front);
    if (bay === 0 || bay === bays - 1) {
      // Boarded ends with a small lattice window.
      if (h > 9 && h < 18 && inBay > 3 && inBay < 11) return inBay % 2 ? face(R.bark, 2, front) : PAPER_LIT[0];
      return inBay % 4 === 1 ? face(R.wood, 0, front) : face(R.wood, 1, front);
    }
    if (h < 4) return h === 3 ? face(R.wood, 2, front) : face(R.wood, 1, front);
    if ((inBay - 2) % 4 === 3 || (h - 4) % 5 === 4) return R.wood[1];
    return shade ? PAPER_LIT[0] : (inBay + h) % 8 < 5 ? PAPER_LIT[2] : PAPER_LIT[1];
  });
  p.planeX(bx1, by0, by1, floor, wallTop, (y, z) => {
    const h = z - floor;
    const v = y - by0;
    const mid = Math.floor((by1 - by0) / 2);
    if (!farm) {
      if (h < 9) return (v + h) % 8 === 0 || (v - h + 64) % 8 === 0 ? face(R.stone, 4, side) : face(R.tile, 1, side);
      return h === 9 ? R.stone[1] : face(R.plaster, 3, side);
    }
    if (v < 2 || y >= by1 - 2 || v === mid || v === mid + 1) return face(R.bark, 2, side);
    if (h < 8) return v % 4 === 1 ? R.bark[0] : face(R.wood, 1, side);
    return h === 8 ? face(R.bark, 2, side) : face(R.plaster, 3, side);
  });

  const ry0 = 0;
  const ry1 = D - 2;
  const ridgeY = (ry0 + ry1) / 2;
  const eaveZ = wallTop - 3;
  const thick = thatch ? 6 : 4;
  const zAt = (y: number) => {
    const t = Math.min(1, Math.abs(y - ridgeY) / (ridgeY - ry0));
    return eaveZ + rise * Math.pow(1 - t, thatch ? 0.94 : 1.2);
  };
  const peak = Math.ceil(eaveZ + rise);
  p.planeX(bx1, by0, by1, wallTop, peak, (y, z) => {
    if (z > zAt(y) - 2) return 0;
    if (!farm) {
      const d = Math.hypot(y - ridgeY, z - wallTop - 5);
      return d < 3.4 ? (d < 2.2 ? R.bark[0] : R.stone[1]) : face(R.plaster, 3, side);
    }
    if (Math.abs(y + 0.5 - ridgeY) < 1.5 || z < wallTop + 2) return face(R.bark, 2, side);
    return face(R.plaster, 2, side);
  });
  if (farm) for (const x of [bx0, Math.floor(W / 2) - 9, Math.floor(W / 2) + 7, bx1 - 3]) p.box(x, D - 8, floor, x + 2, D - 6, wallTop, [R.bark[3], face(R.bark, 3, front), face(R.bark, 2, side)]);

  const rx0 = 0;
  const rx1 = W - 1;
  const lift = front === 0 ? 1 : 0;
  p.slope(rx0, rx1, Math.floor(ridgeY), ry1, zAt, (x, run) => {
    if (thatch) {
      // Layered straw: each course ends in a ragged shaded line, with strands running down.
      const ragged = run + hash(x >> 1, 7, o.seed) * 3;
      const row = Math.floor(ragged / 9);
      const into = ragged - row * 9;
      if (into < 1.2) return STRAW[lift];
      const strand = hash(x >> 1, row, o.seed + 3);
      const tone = strand > 0.8 ? 1 : strand < 0.22 ? -1 : 0;
      return STRAW[Math.max(0, Math.min(5, 2 + lift + tone + (into > 6.5 ? 1 : 0)))];
    }
    const lap = run % 6;
    const roll = x % 5;
    if (roll === 0) return R.tile[lap < 1 ? 0 : 1];
    if (lap < 1) return R.tile[1];
    if (roll === 1 && lap < 3.4) return R.tile[2 + lift];
    return roll === 4 ? R.tile[lift] : R.tile[1 + lift];
  });
  p.planeY(ry1, rx0, rx1, eaveZ - thick, eaveZ, (x, z) => {
    const h = z - eaveZ + thick;
    if (thatch) return h === 0 ? R.bark[0] : h === thick - 1 ? STRAW[4 - front] : hash(x >> 1, h >> 1, o.seed + 5) > 0.6 ? STRAW[0] : STRAW[1];
    return h === 3 ? (x % 5 === 0 ? R.tile[0] : face(R.tile, 4, front)) : h === 2 ? R.tile[0] : x % 5 < 2 ? face(R.wood, 2, front) : R.bark[0];
  });
  for (let x = bx1; x < rx1; x++)
    p.planeX(x, ry0, Math.floor(ridgeY), eaveZ - thick, peak + 1, (y, z) => {
      const d = zAt(y + 0.5) - z;
      return d < 0 || d > thick ? 0 : d < 1.6 ? (thatch ? STRAW[2] : R.tile[1]) : R.bark[1];
    });
  p.planeX(rx1, ry0, ry1, eaveZ - thick, peak + 1, (y, z) => {
    const d = zAt(y + 0.5) - z;
    if (d < 0 || d > thick) return 0;
    if (thatch) return d < 1.6 ? STRAW[5 - side * 2] : d > thick - 1.4 ? R.bark[0] : hash(y >> 1, z >> 1, o.seed + 9) > 0.5 ? STRAW[2 - side] : STRAW[3 - side];
    return d < 1.6 ? face(R.tile, 3, side) : face(R.plaster, 3, side);
  });

  const ry = Math.round(ridgeY);
  if (thatch) {
    // Bark ridge cap held down by crossed poles.
    p.top(peak + 3, rx0, rx1 + 1, ry - 3, ry + 3, () => R.bark[3]);
    p.planeY(ry + 3, rx0, rx1 + 1, peak - 3, peak + 3, (x, z) => (z === peak + 2 ? face(R.wood, 3, front) : x % 13 < 3 ? face(R.wood, 2, front) : z === peak - 3 ? R.bark[0] : face(R.bark, 2, front)));
    p.planeX(rx1 + 1, ry - 3, ry + 3, peak - 3, peak + 3, () => face(R.bark, 2, side));
    for (let x = 7; x < W - 6; x += 13) p.box(x, ry - 4, peak + 3, x + 2, ry + 4, peak + 5, [R.wood[3], R.wood[2], R.wood[1]]);
  } else {
    p.top(peak + 3, rx0, rx1 + 1, ry - 2, ry + 2, () => R.tile[3]);
    p.planeY(ry + 2, rx0, rx1 + 1, peak - 2, peak + 3, (_x, z) => (z === peak + 2 ? R.tile[4] : z === peak ? face(R.plaster, 3, front) : face(R.tile, 2, front)));
    p.planeX(rx1 + 1, ry - 2, ry + 2, peak - 3, peak + 4, () => face(R.tile, 2, side));
  }

  const glows: Glow[] = farm ? [{ x: (W / 2 - by1) * (mirror ? -1 : 1), y: Math.floor((W / 2 + by1) / 2) - floor - 4, r: 34 }] : [];
  const shadow = bakeShadow(W + D + 90, (W + D) / 2 + 46, (mirror ? W : D) + 12, 20, (sx, sy) => {
    let hit = 0;
    for (let h = 0; h < peak; h++) {
      const gx = (sx - h * SHADOW_DIR[0] * 0.75) * (mirror ? -1 : 1);
      const gy = sy - h * SHADOW_DIR[1] * 0.75;
      const x = gy + gx / 2;
      const y = gy - gx / 2;
      if (x >= rx0 && x < rx1 && y >= ry0 && y < ry1 && zAt(y) >= h) hit++;
    }
    return hit > 1 ? 3 : hit === 1 ? 0 : -3;
  });
  return { key: o.key, footprint: mirror ? [o.depth, o.frontage] : [o.frontage, o.depth], frames: [c], shadow, glows };
}

export const farmhouse = (variant: number, mirror: boolean) =>
  house({ key: variant ? "building.cottage" : "building.farmhouse", frontage: variant ? 4 : 5, depth: variant ? 3 : 4, height: 33, roof: "thatch", walls: "farmhouse", pitch: 0.62, seed: 31 + variant * 17 }, mirror);

export const storehouse = (mirror: boolean) =>
  house({ key: "building.storehouse", frontage: 3, depth: 3, height: 34, roof: "tile", walls: "storehouse", pitch: 0.36, seed: 77 }, mirror);
