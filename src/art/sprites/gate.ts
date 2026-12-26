import { bakeShadow, PixelCanvas, SHADOW_DIR, type Sprite } from "../canvas";
import { IsoPainter, UNIT } from "../iso";
import { PAPER_LIT, R } from "../palette";

/** Torii that spans a path running down-left, or down-right when mirrored. Four tiles wide, one deep. */
export function torii(mirror = false): Sprite {
  const W = 4 * UNIT;
  const mid = 8;
  const c = new PixelCanvas(W + UNIT + 24, 100, (mirror ? W : UNIT) + 12, 62);
  const p = new IsoPainter(c, mirror);
  const turn = ([top, front, side]: number[]): [number, number, number] => (mirror ? [top, side, front] : [top, front, side]);
  const red = turn([R.lacquer[3], R.lacquer[2], R.lacquer[1]]);
  // The far post first; the rail and lintel then pass in front of both.
  for (const x of [8, W - 14]) {
    p.box(x - 2, mid - 5, 0, x + 8, mid + 5, 3, turn([R.stone[4], R.stone[2], R.stone[1]]));
    p.box(x, mid - 3, 3, x + 6, mid + 3, 46, red);
    p.box(x, mid - 3, 3, x + 6, mid + 3, 8, turn([R.tile[2], R.tile[1], R.tile[0]]));
  }
  p.box(3, mid - 2, 33, W - 3, mid + 2, 38, red);
  p.box(W / 2 - 4, mid - 2, 38, W / 2 + 3, mid + 3, 46, turn([R.wood[3], R.tile[1], R.tile[0]]));
  // The lintel lifts towards its ends.
  const up = (x: number) => Math.round(Math.pow(Math.abs(x - W / 2) / (W / 2 + 4), 2.4) * 5);
  for (let x = -3; x < W + 3; x++) {
    const z = 46 + up(x);
    p.box(x, mid - 3, z, x + 1, mid + 3, z + 4, red);
    p.box(x, mid - 4, z + 4, x + 1, mid + 4, z + 7, turn([R.tile[3], R.tile[1], R.tile[0]]));
  }
  const shadow = bakeShadow(W + 90, 80, (mirror ? W : UNIT) + 12, 16, (sx, sy) => {
    let best = -3;
    for (let h = 0; h < 52; h++) {
      const gx = (sx - h * SHADOW_DIR[0] * 0.75) * (mirror ? -1 : 1);
      const gy = sy - h * SHADOW_DIR[1] * 0.75;
      const x = gy + gx / 2;
      const y = gy - gx / 2;
      const post = (x >= 8 && x < 14) || (x >= W - 14 && x < W - 8);
      const beam = (h > 32 && h < 38 && x > 3 && x < W - 3) || (h > 45 && x > -3 && x < W + 3);
      if (Math.abs(y - mid) < 4 && (post || beam)) best = 3;
    }
    return best;
  });
  return { key: "building.torii", footprint: mirror ? [1, 4] : [4, 1], frames: [c], shadow };
}

/** Stone lantern whose fire box lights up after sunset. */
export function lantern(): Sprite {
  const c = new PixelCanvas(24, 40, 12, 33);
  const p = new IsoPainter(c);
  const stone: [number, number, number] = [R.stone[4], R.stone[3], R.stone[1]];
  const block = (r: number, z0: number, z1: number, faces = stone) => p.box(-r, -r, z0, r, r, z1, faces);
  block(5, 0, 2);
  block(2, 2, 12, [R.stone[3], R.stone[3], R.stone[1]]);
  block(4, 12, 14);
  block(3, 14, 20, [R.stone[2], PAPER_LIT[2], PAPER_LIT[1]]);
  for (const x of [-3, 2]) p.planeY(3, x, x + 1, 14, 20, () => R.stone[2]);
  p.planeX(3, 2, 3, 14, 20, () => R.stone[0]);
  block(6, 20, 22);
  block(4, 22, 24);
  block(2, 24, 27);
  const shadow = bakeShadow(44, 22, 12, 9, (x, y) => (1 - Math.hypot((x - 8) / 13, (y - 2) / 5)) * 5);
  return { key: "decor.lantern", footprint: [1, 1], frames: [c], shadow, glows: [{ x: 0, y: -15, r: 24 }] };
}
