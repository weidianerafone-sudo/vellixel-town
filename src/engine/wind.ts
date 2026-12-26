import { vnoise } from "../art/noise";

/** Gust fronts travel down-right across the island. Returns 0..1 at a world pixel. */
export function windAt(x: number, y: number, t: number, strength: number): number {
  const along = x * 0.011 + y * 0.013;
  const front = vnoise(along - t * 0.55, (x * 0.004 - y * 0.012) + 40, 11);
  const flutter = vnoise(x * 0.05 - t * 1.7, y * 0.07, 12);
  return Math.max(0, Math.min(1, (front * 1.5 - 0.35 + (flutter - 0.5) * 0.35) * (0.35 + strength)));
}

export const windFrame = (w: number, frames: number) => Math.min(frames - 1, Math.floor(w * frames));
