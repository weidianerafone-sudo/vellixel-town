import { fbm, hash, vnoise } from "../art/noise";
import { FIRE, MARK, R } from "../art/palette";
import { stones } from "./enchanted";
import { Mat } from "./types";

const [ROSE, GOLD, , MANA] = MARK;
const WHITE = R.plaster[3];

/** Ground on the floor of the sea. The arguments are those of `enchanted`. */
export function seafloor(m: Mat, u: number, v: number, x: number, y: number, th: number, same: (a: number, b: number) => boolean): number {
  const [i, j] = [Math.floor(u), Math.floor(v)];
  const [fu, fv] = [u - i, v - j];
  const [a, b] = [fu - 0.5, fv - 0.5];
  const r = Math.hypot(a, b);
  const rim = () => Math.min(same(-1, 0) ? 1 : fu, same(1, 0) ? 1 : 1 - fu, same(0, -1) ? 1 : fv, same(0, 1) ? 1 : 1 - fv);
  switch (m) {
    case Mat.Nacre: {
      // Scales of mother of pearl, row over row.
      const row = Math.floor(v * 3);
      const q = u * 3 + (row & 1) * 0.5;
      const d = Math.hypot(q - Math.floor(q) - 0.5, v * 3 - row);
      return d > 0.96 ? R.sand[2] : d > 0.8 ? WHITE : [R.sand[4], R.sakura[5], R.water[5], R.sand[4]][Math.floor(hash(Math.floor(q), row, 300) * 4)];
    }
    case Mat.Tidal: {
      if (rim() < 0.08) return WHITE;
      // Tiles that together make waves.
      const t = ((v * 2 + Math.sin(u * Math.PI * 2) * 0.18) % 1 + 1) % 1;
      return fu < 0.03 || fv < 0.03 ? R.water[1] : t < 0.12 ? WHITE : t < 0.4 ? R.water[4] : t < 0.7 ? R.water[3] : R.water[2];
    }
    case Mat.Kelpway: {
      // A mat of plaited kelp.
      const [p, q] = [Math.floor(u * 4), Math.floor(v * 4)];
      const [c, d] = [u * 4 - p, v * 4 - q];
      const e = (p + q) % 2 ? c : d;
      return e < 0.12 ? R.foliage[0] : e > 0.8 ? R.foliage[1] : hash((p + q) % 2 ? x >> 2 : x, y, 301) > 0.85 ? R.foliage[4] : (p + q) % 2 ? R.foliage[3] : R.foliage[2];
    }
    case Mat.Girder: {
      if (fu < 0.05 || fv < 0.05) return R.stone[1];
      if (Math.abs(Math.abs(a) - 0.38) < 0.04 && Math.abs(Math.abs(b) - 0.38) < 0.04) return WHITE;
      return Math.abs(a - b) < 0.05 || Math.abs(a + b) < 0.05 ? R.stone[4] : (Math.floor(u * 8) + Math.floor(v * 8)) % 2 ? R.stone[3] : R.stone[2];
    }
    case Mat.Porthole: {
      if (r < 0.3) return r > 0.25 ? R.lamp[0] : a + b < -0.16 && a + b > -0.26 ? WHITE : hash(x, y, 302) > 0.97 ? MANA : vnoise(u * 4, v * 4, 303) > 0.5 ? R.water[2] : R.water[1];
      if (r < 0.36) return GOLD;
      return fu < 0.05 || fv < 0.05 ? R.stone[2] : a > 0.3 && b > 0.3 ? R.lamp[0] : R.stone[4];
    }
    case Mat.Basalt: {
      // Heads of six-sided columns.
      const [joint, id, du, dv] = stones(u * 2.6, v * 2.6, 304);
      return joint < 0.09 ? R.bark[0] : du + dv < -0.3 ? R.stone[3] : id > 0.6 ? R.stone[1] : id > 0.25 ? R.tile[1] : R.stone[2];
    }
    case Mat.Ventway: {
      const [joint, id, du, dv] = stones(u * 1.6, v * 1.6, 305);
      return joint < 0.05 ? GOLD : joint < 0.1 ? FIRE[1] : joint < 0.15 ? R.lacquer[1] : du + dv < -0.32 ? R.stone[2] : id > 0.5 ? R.stone[0] : R.bark[0];
    }
    case Mat.Pearled: {
      if (rim() < 0.08) return R.lamp[1];
      for (const [c, d, w] of [[0, 0, 0.2], [0.5, 0.5, 0.09], [-0.5, -0.5, 0.09], [0.5, -0.5, 0.09], [-0.5, 0.5, 0.09]]) {
        const e = Math.hypot(a - c, b - d);
        if (e < w) return a - c + b - d < -w * 0.5 ? WHITE : a - c + b - d > w * 0.6 ? R.sand[2] : R.sand[4];
        if (e < w + 0.05) return R.tile[1];
      }
      return (i + j) % 2 ? R.tile[2] : R.water[1];
    }
    case Mat.Barnacle: {
      const [joint, id, du, dv] = stones(u * 3.4, v * 3.4, 306);
      const e = Math.hypot(du, dv);
      return id > 0.45 ? (e < 0.13 ? R.bark[1] : e < 0.3 ? WHITE : joint < 0.1 ? R.stone[2] : R.plaster[1]) : joint < 0.1 ? R.stone[1] : id > 0.2 ? R.stone[3] : R.stone[2];
    }
    case Mat.Wreck: {
      // Planks of old ships, green at the seams.
      const row = Math.floor(v * 4);
      const q = u + hash(row, 7, 307);
      const end = q - Math.floor(q);
      if (v * 4 - row < 0.14 || end < 0.03) return hash(x >> 1, y, 308) > 0.5 ? R.foliage[1] : R.bark[0];
      if (end < 0.1 && Math.abs(v * 4 - row - 0.5) < 0.15) return GOLD;
      return hash(x >> 2, y, 309) > 0.8 ? R.wood[0] : hash(Math.floor(q), row, 310) > 0.5 ? R.wood[2] : R.wood[1];
    }
    case Mat.Current: {
      // Lines of light that all run the same way.
      const t = ((u * 1.5 - Math.abs(b) * 1.4) % 1 + 1) % 1;
      return Math.abs(b) > 0.45 ? WHITE : t < 0.14 ? MANA : t < 0.24 ? R.water[4] : hash(x, y, 311) > 0.985 ? WHITE : R.water[1];
    }
    case Mat.Bonewalk: {
      const t = ((u * 2.5) % 1 + 1) % 1;
      const wide = 0.42 - Math.abs(t - 0.4) * 0.12;
      return t < 0.6 && Math.abs(b) < wide ? (t < 0.12 ? WHITE : t > 0.48 ? R.sand[1] : Math.abs(b) > wide - 0.08 ? R.sand[2] : R.sand[4]) : Math.abs(b) < 0.08 ? R.sand[3] : hash(x >> 1, y, 312) > 0.8 ? R.earth[2] : R.earth[1];
    }
    case Mat.Abyssal: {
      if (rim() < 0.07) return MANA;
      const e = Math.abs(a) + Math.abs(b);
      if (Math.abs(e - 0.36) < 0.03) return MANA;
      if (e < 0.1) return (i + j) % 2 ? ROSE : WHITE;
      return fu < 0.04 || fv < 0.04 ? R.tile[2] : hash(x, y, 313) > 0.985 ? WHITE : (i + j) % 2 ? R.tile[0] : R.tile[1];
    }
    case Mat.Reefbed: {
      const [joint, id, du, dv] = stones(u * 1.7, v * 1.7, 314);
      const e = Math.hypot(du, dv) + (vnoise(u * 8, v * 8, 315) - 0.5) * 0.14;
      if (id > 0.45 && e < 0.26 && joint > 0.08) {
        const c = [[R.lacquer[3], R.lacquer[2]], [R.sakura[4], R.sakura[3]], [GOLD, R.lamp[0]], [R.water[5], R.water[3]], [R.tile[4], R.tile[3]]][Math.floor(id * 50) % 5];
        return du + dv > 0.12 ? c[1] : e < 0.07 ? WHITE : c[0];
      }
      const t = fbm(u * 0.7, v * 0.7, 316, 3) + th * 0.12;
      return t > 0.52 ? R.water[5] : t > 0.4 ? R.sand[4] : R.sand[3];
    }
    case Mat.Meadow: {
      const wave = Math.sin(u * 3 + v * 2 + vnoise(u, v, 317) * 4);
      const g = hash(x, y >> 2, 318);
      return g > 0.9 ? R.water[4] : g > 0.72 ? R.foliage[4] : wave + th * 0.4 > 0.35 ? R.foliage[3] : R.foliage[2];
    }
    case Mat.Ooze: {
      const t = fbm(u * 0.5, v * 0.5, 319, 3) + th * 0.1;
      const g = hash(x, y, 320);
      return g > 0.992 ? MANA : g > 0.985 ? R.tile[4] : t > 0.58 ? R.tile[3] : t > 0.44 ? R.tile[2] : R.tile[1];
    }
    case Mat.Vents: {
      const t = fbm(u * 0.9, v * 0.9, 321, 3);
      return Math.abs(t - 0.5) < 0.012 ? GOLD : Math.abs(t - 0.5) < 0.03 ? FIRE[1] : Math.abs(t - 0.5) < 0.05 ? R.lacquer[0] : hash(x >> 1, y, 322) > 0.93 ? R.stone[2] : t + th * 0.1 > 0.6 ? R.stone[1] : R.stone[0];
    }
    case Mat.Brine: {
      // Salt water that is too heavy to rise: a lake under the sea.
      const e = rim();
      if (e < 0.2 * (0.6 + vnoise(u * 5, v * 5, 323))) return e < 0.07 ? R.sand[2] : WHITE;
      const t = Math.sin(u * 3 + vnoise(u, v, 324) * 7);
      return t > 0.86 ? R.water[5] : t > 0.1 ? R.foliage[3] : R.water[2];
    }
    case Mat.Kelpbed: {
      const [p, q] = [Math.floor(u * 4), Math.floor(v * 3)];
      const c = hash(p, q, 325);
      const d = Math.abs(u * 4 - p - 0.5 + Math.sin(v * 18 + c * 6) * 0.12);
      return c > 0.4 && d < 0.13 ? (d < 0.06 ? R.crop[3] : R.foliage[1]) : fbm(u, v, 326, 2) + th * 0.1 > 0.5 ? R.water[3] : R.foliage[2];
    }
    case Mat.Glowbed: {
      const [joint, id, du, dv] = stones(u * 2.2, v * 2.2, 327);
      const e = Math.hypot(du, dv);
      if (e < 0.16 && id > 0.35 && joint > 0.05) return e < 0.07 ? WHITE : id > 0.7 ? ROSE : MANA;
      const t = fbm(u * 0.8, v * 0.8, 328, 2) + th * 0.12;
      return t > 0.55 ? R.water[2] : t > 0.42 ? R.water[1] : R.tile[1];
    }
    default: {
      // Sea bed: fine sand in ripples, with a shell here and there.
      const t = Math.sin((v * 2.2 + fbm(u * 0.6, v * 0.6, 329, 2) * 4) * Math.PI);
      const g = hash(x >> 1, y >> 1, 330);
      return g > 0.996 ? WHITE : g > 0.992 ? R.lacquer[3] : t + th * 0.5 > 0.75 ? R.sand[4] : t + th * 0.4 < -0.7 ? R.sand[2] : R.sand[3];
    }
  }
}
