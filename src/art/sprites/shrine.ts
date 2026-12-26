import { bakeShadow, PixelCanvas, SHADOW_DIR, type Glow, type Sprite } from "../canvas";
import { IsoPainter, UNIT } from "../iso";
import { hash } from "../noise";
import { PAPER_LIT, R } from "../palette";

export interface ShrineSize {
  /** Tiles along the front. */
  frontage: number;
  /** Tiles from front to back. */
  depth: number;
  /** Wall height in pixels. */
  height: number;
}

export function shrine(size: ShrineSize = { frontage: 4, depth: 3, height: 31 }, mirror = false): Sprite {
  const W = size.frontage * UNIT;
  const D = size.depth * UNIT;
  const c = new PixelCanvas(W + D + 24, (W + D) / 2 + size.height + 74, (mirror ? W : D) + 12, size.height + 58);
  const p = new IsoPainter(c, mirror);

  // The plane that faces the viewer's left gets the sun.
  const front = mirror ? 1 : 0;
  const side = mirror ? 0 : 1;
  const face = (ramp: number[], s: number, plane: number) => ramp[Math.max(0, s - plane)];

  const deckZ = 10;
  const bx0 = 8;
  const bx1 = W - 9;
  const by0 = 8;
  const by1 = D - 17;
  const wallTop = deckZ + size.height;

  // Stone base in two courses.
  const course = (inset: number, z0: number, z1: number) => {
    p.top(z1, inset, W - inset, inset, D - inset, (x, y) => (hash(x >> 3, y >> 3, 3) > 0.8 ? R.stone[2] : R.stone[3]));
    p.planeY(D - inset, inset, W - inset, z0, z1, (x, z) =>
      z === z1 - 1 ? face(R.stone, 4, front) : x % 11 === 0 ? face(R.stone, 1, front) : face(R.stone, 2, front),
    );
    p.planeX(W - inset, inset, D - inset, z0, z1, (y, z) =>
      z === z1 - 1 ? face(R.stone, 4, side) : y % 11 === 0 ? face(R.stone, 1, side) : face(R.stone, 2, side),
    );
  };
  course(0, 0, 3);
  course(2, 3, 6);

  // Raised timber deck.
  p.top(deckZ, 4, W - 3, 4, D - 5, (_x, y) => (y % 4 === 0 ? R.wood[1] : R.wood[2]));
  p.planeY(D - 5, 4, W - 3, 6, deckZ, (x, z) => (z === deckZ - 1 ? face(R.wood, 3, front) : x % 9 < 2 ? face(R.wood, 1, front) : R.wood[0]));
  p.planeX(W - 3, 4, D - 5, 6, deckZ, (y, z) => (z === deckZ - 1 ? face(R.wood, 3, side) : y % 9 < 2 ? face(R.wood, 1, side) : R.bark[0]));

  // Walls. The eave shades the top five rows.
  const span = bx1 - bx0;
  const bays = Math.max(3, Math.round(span / 13));
  p.planeY(by1, bx0, bx1, deckZ, wallTop, (x, z) => {
    const h = z - deckZ;
    const bay = ((x - bx0) * bays) / span;
    const inBay = Math.floor((bay % 1) * (span / bays));
    if (inBay < 2 || x === bx1 - 1) return face(R.lacquer, h > size.height - 6 ? 1 : 2, front);
    if (h >= size.height - 8) return face(R.lacquer, 1, front);
    if (h < 5) return h === 4 ? face(R.wood, 3, front) : face(R.wood, 1, front);
    const bar = (inBay - 2) % 4 === 3 || (h - 5) % 5 === 4;
    if (bar) return R.wood[1];
    return h > size.height - 13 ? PAPER_LIT[0] : (inBay + h) % 7 < 5 ? PAPER_LIT[2] : PAPER_LIT[1];
  });
  p.planeX(bx1, by0, by1, deckZ, wallTop, (y, z) => {
    const h = z - deckZ;
    const mid = Math.floor((by0 + by1) / 2);
    if (y < by0 + 2 || y >= by1 - 2 || y === mid || y === mid - 1) return face(R.lacquer, 2, side);
    if (h < 3 || h === 13 || h === 14) return face(R.lacquer, 2, side);
    return h > size.height - 6 ? face(R.plaster, 1, side) : face(R.plaster, 3, side);
  });

  // Roof profile: steep at the ridge, flaring out at the eave.
  const ry0 = 2;
  const ry1 = D - 5;
  const ridgeY = (by0 + by1) / 2;
  const eaveZ = wallTop - 3;
  const rise = 11 + D * 0.27;
  const zAt = (y: number) => {
    const t = Math.min(1, Math.abs(y - ridgeY) / (y > ridgeY ? ry1 - ridgeY : ridgeY - ry0));
    return eaveZ + rise * Math.pow(1 - t, 1.32);
  };

  // Gable wall under the roof end.
  p.planeX(bx1, by0, by1, wallTop, Math.ceil(eaveZ + rise), (y, z) => {
    if (z > zAt(y) - 3) return 0;
    if (Math.abs(y + 0.5 - ridgeY) < 1.5) return face(R.lacquer, 1, side);
    return z < wallTop + 2 ? face(R.lacquer, 2, side) : face(R.plaster, 2, side);
  });

  // Veranda posts and rail.
  const postY = D - 10;
  const step0 = Math.floor(W / 2) - 8;
  const step1 = step0 + 16;
  const post = (x: number, y: number, top: number) => {
    p.box(x, y, deckZ, x + 3, y + 3, top, [R.lacquer[3], face(R.lacquer, 2, front), face(R.lacquer, 2, side)]);
    p.box(x, y, deckZ, x + 3, y + 3, deckZ + 2, [R.tile[2], R.tile[1], R.tile[0]]);
  };
  const rail = (x: number, z: number) => z === 5 || z === 6 || (x % 5 === 0 && z < 5);
  p.planeX(W - 4, by0, D - 6, deckZ, deckZ + 7, (y, z) => (rail(y, z - deckZ) ? face(R.lacquer, z === deckZ + 6 ? 3 : 2, side) : 0));
  p.planeY(D - 6, 5, W - 4, deckZ, deckZ + 7, (x, z) =>
    (x < step0 || x >= step1) && rail(x, z - deckZ) ? face(R.lacquer, z === deckZ + 6 ? 3 : 1, front) : 0,
  );
  for (const x of [6, step0 - 3, step1, W - 9]) post(x, postY, wallTop - 4);

  // Steps.
  for (const [y0, y1, z] of [
    [D - 5, D - 1, 8],
    [D - 1, D + 3, 5],
    [D + 3, D + 7, 2],
  ] as const)
    p.box(step0, y0, 0, step1, y1, z, [R.stone[4], face(R.stone, 2, front), face(R.stone, 2, side)]);

  // Lanterns hang from the eave, in front of the posts.
  const glows: Glow[] = [];
  const lantern = (x: number, y: number) => {
    const sx = x - y;
    const sy = Math.floor((x + y) / 2) - (eaveZ - 4);
    const rows = ["..k..", ".ddd.", "abbbc", "abbbc", "abbbc", "abbbc", ".ddd.", "..r.."];
    const map: Record<string, number> = {
      k: R.tile[0], d: R.tile[1], a: PAPER_LIT[2], b: PAPER_LIT[1], c: PAPER_LIT[0], r: R.lacquer[2],
    };
    rows.forEach((row, ry) =>
      [...row].forEach((ch, rx) => {
        if (map[ch]) c.set((mirror ? -1 - sx : sx) + rx - 2, sy + ry, map[ch]);
      }),
    );
    glows.push({ x: mirror ? -1 - sx : sx, y: sy + 4, r: 26 });
  };

  // Front slope: rows of rolled tiles.
  const rx0 = 2;
  const rx1 = W - 4;
  p.slope(rx0, rx1, Math.floor(ridgeY), ry1, zAt, (x, run) => {
    const lap = run % 6;
    const roll = (((x - rx0) % 5) + 5) % 5;
    const lift = front === 0 ? 1 : 0;
    if (roll === 0) return R.tile[lap < 1 ? 0 : 1];
    if (lap < 1) return R.tile[1];
    if (roll === 1 && lap < 3.4) return R.tile[2 + lift];
    if (roll === 4) return R.tile[lift];
    return R.tile[1 + lift];
  });
  // Eave: tile ends over a shaded rafter row.
  p.planeY(ry1, rx0, rx1, Math.floor(eaveZ) - 4, Math.floor(eaveZ), (x, z) => {
    const h = z - (Math.floor(eaveZ) - 4);
    const roll = (((x - rx0) % 5) + 5) % 5;
    if (h === 3) return roll === 0 ? R.tile[0] : face(R.tile, 4, front);
    if (h === 2) return R.tile[0];
    return roll < 2 ? face(R.wood, 3, front) : h === 1 ? R.bark[0] : 0;
  });
  // The far slope shows its edge as a solid band, so the board never floats free of the wall.
  for (let x = bx1; x < rx1; x++)
    p.planeX(x, ry0, Math.floor(ridgeY), Math.floor(eaveZ) - 4, Math.ceil(eaveZ + rise) + 1, (y, z) => {
      const d = zAt(y + 0.5) - z;
      return d < 0 || d > 4 ? 0 : d < 1.6 ? R.tile[1] : R.bark[1];
    });
  // Barge board following both slopes.
  p.planeX(rx1, ry0, ry1, Math.floor(eaveZ) - 5, Math.ceil(eaveZ + rise) + 1, (y, z) => {
    const d = zAt(y + 0.5) - z;
    if (d < 0 || d > 5) return 0;
    if (d < 1.6) return face(R.tile, 2, side);
    return d < 4 ? face(R.lacquer, 2 + front, side) : R.lacquer[0];
  });

  // Ridge cap, logs and crossed finials.
  const ry = Math.round(ridgeY);
  const rz = Math.round(eaveZ + rise);
  p.top(rz + 3, rx0 - 1, rx1 + 1, ry - 2, ry + 2, () => R.tile[3]);
  p.planeY(ry + 2, rx0 - 1, rx1 + 1, rz - 2, rz + 3, (_x, z) => (z === rz + 2 ? R.tile[4] : z === rz - 1 ? R.tile[0] : face(R.tile, 2, front)));
  p.planeX(rx1 + 1, ry - 2, ry + 2, rz - 3, rz + 3, () => face(R.tile, 2, side));
  const logs = Math.max(2, Math.round(size.frontage));
  for (let i = 0; i < logs; i++) {
    const x = Math.round(rx0 + 8 + ((rx1 - rx0 - 19) * i) / (logs - 1));
    p.box(x, ry - 5, rz + 3, x + 3, ry + 4, rz + 6, [R.lacquer[3], R.lamp[1], face(R.lacquer, 2, side)]);
  }
  for (const x of [rx0 + 1, rx1 - 1])
    for (let k = 0; k < 13; k++) {
      const z = rz - 1 + k;
      const tip = k > 10;
      for (const dir of [-1, 1]) {
        const y = ry + dir * (k * 0.75 - 2);
        const sx = Math.round(x - y);
        const sy = Math.round((x + y) / 2 - z);
        p.plot(sx, sy, tip ? R.lamp[1] : R.lacquer[dir < 0 ? 3 : 2]);
        p.plot(sx + 1, sy, tip ? R.lamp[0] : R.lacquer[1]);
      }
    }
  lantern(18, ry1);
  lantern(W - 17, ry1);
  glows.push({ x: (W / 2 - by1) * (mirror ? -1 : 1), y: Math.floor((W / 2 + by1) / 2) - deckZ - 6, r: 30 });

  // Every point of the building whose sun ray lands on this ground pixel casts shadow.
  const heightAt = (x: number, y: number) => {
    if (x >= rx0 && x < rx1 && y >= ry0 && y < ry1) return zAt(y);
    return x >= 0 && x < W && y >= 0 && y < D ? 6 : -1;
  };
  const shadow = bakeShadow(W + D + 90, (W + D) / 2 + 46, (mirror ? W : D) + 12, 20, (sx, sy) => {
    let hit = 0;
    for (let h = 0; h < eaveZ + rise; h += 1) {
      const gx = (sx - h * SHADOW_DIR[0] * 0.75) * (mirror ? -1 : 1);
      const gy = sy - h * SHADOW_DIR[1] * 0.75;
      const x = gy + gx / 2;
      const y = gy - gx / 2;
      if (heightAt(x, y) >= h) hit++;
    }
    return hit > 1 ? 3 : hit === 1 ? 0 : -3;
  });
  return { key: "building.shrine", footprint: mirror ? [size.depth, size.frontage] : [size.frontage, size.depth], frames: [c], shadow, glows };
}
