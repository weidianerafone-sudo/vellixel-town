import { bakeShadow, PixelCanvas, SHADOW_DIR, type Sprite } from "../canvas";
import { paintClumps, type Clump } from "../leaves";
import { rng } from "../noise";
import { R } from "../palette";

/** Tall cedar: drooping tiers painted bottom to top, each overlapping the one below. */
export function cedar(variant: number): Sprite {
  const r = rng(1500 + variant * 97);
  const tall = 66 + Math.round(r() * 14);
  const half = 14 + r() * 3;
  const tiers = Math.round(tall / 6);
  const clumps: Clump[] = [];
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1);
    const y = -9 - t * (tall - 11);
    const reach = Math.max(1.6, half * Math.pow(1 - t, 0.72) * (0.88 + r() * 0.24));
    const off = (r() - 0.5) * 3 * (1 - t);
    if (reach > 5) {
      clumps.push({ x: off + reach * 0.42, y: y + 1, rx: reach * 0.62, ry: 4.2 });
      clumps.push({ x: off - reach * 0.42, y: y + 1, rx: reach * 0.62, ry: 4.2 });
    }
    clumps.push({ x: off * 0.6, y: y - 0.5, rx: Math.max(1.8, reach * 0.66), ry: 4.8 });
  }
  const crown: Clump = { x: 0, y: -tall * 0.42, rx: half * 0.8, ry: tall * 0.75 };
  const frames = [0, 1, 2].map((f) => {
    const c = new PixelCanvas(44, tall + 10, 22, tall + 6);
    const sway = (y: number) => Math.round((f * Math.max(0, -y - 12)) / 40);
    for (let y = -11; y <= 0; y++) for (let x = -2; x <= 2; x++) c.set(x, y, R.bark[x < -1 ? 3 : x < 1 ? 2 : x < 2 ? 1 : 0]);
    // The stem fills the gaps between the thin upper tiers.
    for (let y = -tall + 6; y < -11; y++) for (let x = -1; x <= 1; x++) c.set(x + sway(y), y, R.foliage[x < 0 ? 2 : x < 1 ? 1 : 0]);
    paintClumps(c, clumps, { ramp: R.foliage, seed: 60 + variant * 211, cell: [3.6, 1.9], crown, jitter: 0.26, bias: -0.03 }, (k) => sway(k.y));
    return c.removeOrphans();
  });
  const shadow = bakeShadow(96, 34, 20, 12, (x, y) => {
    let d = -9;
    for (const k of clumps) {
      const bx = k.x - k.y * SHADOW_DIR[0] * 0.55;
      const by = -k.y * SHADOW_DIR[1] * 0.6;
      d = Math.max(d, (1 - Math.hypot((x - bx) / (k.rx + 2), (y - by) / 5.5)) * 5.5);
    }
    return Math.max(d, (1 - Math.hypot(x / 9, y / 4)) * 4);
  });
  return { key: "tree.cedar", footprint: [1, 1], frames, shadow };
}

export function bush(variant: number): Sprite {
  const r = rng(1700 + variant * 41);
  const wide = 9 + r() * 4;
  const clumps: Clump[] = [
    { x: 0, y: -8, rx: wide * 0.75, ry: 6 },
    { x: -wide * 0.55, y: -5, rx: wide * 0.6, ry: 5 },
    { x: wide * 0.55, y: -5, rx: wide * 0.6, ry: 5 },
    { x: (r() - 0.5) * 5, y: -3.5, rx: wide * 0.62, ry: 4.4 },
  ];
  const crown: Clump = { x: 0, y: -6, rx: wide * 1.2, ry: 8 };
  const frames = [0, 1].map((f) => {
    const c = new PixelCanvas(38, 22, 18, 18);
    paintClumps(c, clumps, { ramp: R.foliage, seed: 20 + variant * 17, cell: [3, 2.2], crown, bias: 0.02 }, (k) => (f && k.y < -6 ? 1 : 0));
    return c.removeOrphans();
  });
  const shadow = bakeShadow(48, 18, 20, 7, (x, y) => (1 - Math.hypot((x - 5) / (wide + 6), (y - 1) / 5.5)) * 5.5);
  return { key: "nature.bush", footprint: [1, 1], frames, shadow };
}
