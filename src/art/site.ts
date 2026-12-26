import { PixelCanvas, type Sprite } from "./canvas";
import { hash } from "./noise";
import { R } from "./palette";

/** Pictures of a building on its way up, before the finished one. */
export const STAGES = 7;
/** Room around the finished picture for poles that stand out. */
export const SITE_PAD = 4;

/**
 * A building of `w` by `d` tiles while people work on it. It goes up in layers that follow its two front walls,
 * inside a scaffold of poles that comes down when the roof is on. The origin is the one of the finished sprite.
 */
export function siteOf(sprite: Sprite, w: number, d: number, stage: number): PixelCanvas {
  const [f] = sprite.frames;
  const p = SITE_PAD;
  const c = new PixelCanvas(f.w + p * 2, f.h + p * 2, f.ox + p, f.oy + p);
  const single = w === 1 && d === 1;
  // The front corner, and the foot of the front walls left and right of it.
  const [fx, fy] = single ? [0, 8] : [(w - d) * 16, (w + d) * 8];
  const [left, right] = single ? [-14, 14] : [fx - w * 16 + 1, fx + d * 16 - 1];
  const foot = (x: number) => fy - Math.abs(x - fx) / 2;
  let high = 0;
  for (let i = 0; i < f.px.length; i++) if (f.px[i]) high = Math.max(high, foot((i % f.w) - f.ox) - (Math.floor(i / f.w) - f.oy));
  const done = (stage / STAGES) * (high + 2);
  // Trodden earth under it all.
  const back = single ? -8 : 0;
  for (let y = back; y <= fy; y++)
    for (let x = left - 1; x <= right + 1; x++) {
      const inside = single ? Math.abs(x) / 2 + Math.abs(y) <= 7 : y <= foot(x) && y >= Math.max((x - 0) / 2, -(x - 0) / 2);
      if (inside) c.set(x, y, hash(x, y, 3) < 0.12 ? R.earth[2] : (x + y * 2) % 7 === 0 ? R.sand[0] : R.sand[1]);
    }
  for (let i = 0; i < f.px.length; i++) {
    if (!f.px[i]) continue;
    const [x, y] = [(i % f.w) - f.ox, Math.floor(i / f.w) - f.oy];
    const up = foot(x) - y;
    if (up <= done + hash(x >> 2, 1, 9) * 3) c.set(x, y, f.px[i]);
  }
  // Poles along the front, with rails that follow the walls.
  const top = Math.min(high * 0.72 + 6, done + 14);
  for (let x = left; x <= right; x++) {
    const y0 = Math.round(foot(x));
    const pole = Math.abs(x - fx) % 10 === 0 || x === left || x === right;
    if (pole)
      for (let h = 0; h <= top; h++) {
        c.set(x, y0 - h, R.wood[3]);
        c.set(x + 1, y0 - h, R.wood[1]);
      }
    for (let h = 9; h < top - 2; h += 12) {
      c.set(x, y0 - h, R.wood[3]);
      c.set(x, y0 - h + 1, R.wood[1]);
    }
  }
  return c;
}

/** Puffs of dust, from small and thick to wide and thin. */
export function dustFrames(): PixelCanvas[] {
  return [2.2, 3.4, 4.6, 5.4, 5.8].map((r, f) => {
    const c = new PixelCanvas(13, 13, 6, 6);
    for (let y = -6; y <= 6; y++)
      for (let x = -6; x <= 6; x++) {
        const far = Math.hypot(x, y * 1.15);
        if (far > r || hash(x, y, 60 + f) < Math.max(0, f - 1) * 0.24) continue;
        c.set(x, y, R.plaster[far < r * 0.45 && y < 1 ? 3 : y > r * 0.4 ? 1 : 2]);
      }
    return c;
  });
}
