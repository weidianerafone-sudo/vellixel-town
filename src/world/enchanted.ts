import { fbm, hash, vnoise } from "../art/noise";
import { MARK, R } from "../art/palette";
import { Mat } from "./types";

const [ROSE, GOLD, , MANA] = MARK;
const WHITE = R.plaster[3];

/** Point of an uneven net of stones that is nearest, and how close the joint to the next stone is. */
function stones(cu: number, cv: number, salt: number): [joint: number, id: number, du: number, dv: number] {
  let [near, next, id, du, dv] = [9, 9, 0, 0, 0];
  for (let b = -1; b <= 1; b++)
    for (let a = -1; a <= 1; a++) {
      const [p, q] = [Math.floor(cu) + a, Math.floor(cv) + b];
      const [x, y] = [cu - p - 0.2 - hash(p, q, salt) * 0.6, cv - q - 0.2 - hash(p, q, salt + 1) * 0.6];
      const d = Math.hypot(x, y);
      if (d < near) [next, near, id, du, dv] = [near, d, hash(p, q, salt + 2), x, y];
      else if (d < next) next = d;
    }
  return [next - near, id, du, dv];
}

/**
 * Ground of the magic world. u and v are tiles, x and y pixels, `th` a small dither.
 * `same` tells if the tile beside this one is made of the same stuff, and `turf` is the grass that would grow here.
 */
export function enchanted(m: Mat, u: number, v: number, x: number, y: number, th: number, same: (a: number, b: number) => boolean, turf: () => number): number {
  const [i, j] = [Math.floor(u), Math.floor(v)];
  const [fu, fv] = [u - i, v - j];
  /** How far it is to an edge where something else begins. */
  const rim = () => Math.min(same(-1, 0) ? 1 : fu, same(1, 0) ? 1 : 1 - fu, same(0, -1) ? 1 : fv, same(0, 1) ? 1 : 1 - fv);
  switch (m) {
    case Mat.Crystal: {
      const [joint, id, du, dv] = stones(u * 2.4, v * 2.4, 181);
      if (joint < 0.1) return R.water[1];
      return du + dv < -0.3 ? WHITE : id > 0.7 ? MANA : id > 0.35 ? R.water[4] : du > dv ? R.water[3] : R.water[4];
    }
    case Mat.Rune: {
      if (rim() < 0.08) return R.stone[1];
      if (fu < 0.05 || fv < 0.05) return R.stone[1];
      const [a, b] = [Math.floor((fu - 0.25) * 10), Math.floor((fv - 0.25) * 10)];
      if (a >= 0 && b >= 0 && a < 5 && b < 5 && hash(i * 9 + a, j * 9 + b, 184) > 0.55 && (a + b) % 2 === 0) return hash(i, j, 185) > 0.7 ? GOLD : MANA;
      return hash(i, j, 186) > 0.6 ? R.stone[2] : hash(x >> 1, y, 187) > 0.88 ? R.stone[4] : R.stone[3];
    }
    case Mat.Star: {
      if (rim() < 0.1) return GOLD;
      const [p, q] = [Math.floor(u * 3), Math.floor(v * 3)];
      const d = Math.abs(u * 3 - p - 0.5) + Math.abs(v * 3 - q - 0.5);
      if (hash(p, q, 188) > 0.72 && d < 0.34) return d < 0.14 ? WHITE : hash(p, q, 189) > 0.5 ? GOLD : MANA;
      const t = fbm(u * 0.5, v * 0.5, 190, 3) + th * 0.1;
      return t > 0.58 ? R.tile[2] : t > 0.42 ? R.tile[1] : R.tile[0];
    }
    case Mat.Glowstep: {
      for (const [n, [a, b]] of [[0.28, 0.3], [0.72, 0.72]].entries()) {
        const r = Math.hypot(fu - a, fv - b);
        const dots = hash(Math.floor(fu * 9), Math.floor(fv * 9), i + j + 191) > 0.8;
        if (r < 0.21) return dots ? WHITE : fu - a + fv - b < -0.12 ? (n ? R.water[4] : R.lacquer[3]) : n ? R.water[3] : R.lacquer[2];
        if (r < 0.26) return fu - a + fv - b > 0 ? R.grass[0] : WHITE;
      }
      return turf();
    }
    case Mat.Cloud: {
      const t = fbm(u * 1.3, v * 1.3, 192, 3) + th * 0.06;
      if (rim() < 0.16 * (0.6 + vnoise(u * 4, v * 4, 193))) return R.tile[4];
      return t > 0.5 ? WHITE : t > 0.38 ? R.plaster[2] : R.tile[4];
    }
    case Mat.Scale: {
      // Rows of round scales that lie over each other.
      const row = Math.floor(v * 4);
      const a = u * 4 + (row & 1) * 0.5;
      const [p, q] = [a - Math.floor(a) - 0.5, v * 4 - row];
      const d = Math.hypot(p, q);
      const shade = hash(Math.floor(a), row, 194);
      return d > 0.62 ? R.lacquer[0] : d > 0.5 ? R.lacquer[3] : shade > 0.85 ? GOLD : p < -0.1 ? R.lacquer[2] : R.lacquer[1];
    }
    case Mat.Root: {
      const bend = (vnoise(u * 1.2, v * 1.2, 195) - 0.5) * 2.4;
      const line = u * 3 + v * 3 + bend;
      const f = line - Math.floor(line);
      if (hash(Math.floor(u * 6), Math.floor(v * 6), 196) > 0.96) return MANA;
      return f < 0.16 ? R.foliage[2] : f < 0.3 ? R.bark[1] : f > 0.8 ? R.bark[3] : hash(Math.floor(line), Math.floor((u - v) * 3), 197) > 0.75 ? R.wood[1] : R.bark[2];
    }
    case Mat.Mana: {
      const arms = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => same(a, b));
      const near = (arms.length ? arms : [[1, 0], [-1, 0]]).some(([a, b]) => (a ? Math.abs(fv - 0.5) < 0.09 && (fu - 0.5) * a > -0.09 : Math.abs(fu - 0.5) < 0.09 && (fv - 0.5) * b > -0.09));
      if (near) return (x + y) % 9 < 2 ? WHITE : MANA;
      if (fu < 0.05 || fv < 0.05) return R.tile[1];
      return Math.abs(fu - 0.5) < 0.16 || Math.abs(fv - 0.5) < 0.16 ? R.tile[2] : hash(i, j, 198) > 0.5 ? R.stone[4] : R.tile[4];
    }
    case Mat.Dust: {
      const g = hash(x, y, 199);
      if (g > 0.985) return [WHITE, GOLD, MANA, ROSE][(x + y) & 3];
      const t = fbm(u * 0.5, v * 0.5, 200, 3) + th * 0.12;
      return t > 0.55 ? R.sakura[5] : t > 0.42 ? R.plaster[2] : R.plaster[1];
    }
    case Mat.Violet: {
      const t = fbm(u * 0.8, v * 0.8, 201, 3) + th * 0.14;
      const g = hash(x >> 1, y >> 1, 202);
      return g > 0.965 ? WHITE : g > 0.93 ? R.sakura[4] : t > 0.58 ? R.sakura[2] : t > 0.44 ? R.sakura[1] : R.sakura[0];
    }
    case Mat.Lume: {
      const t = fbm(u * 1.4, v * 1.4, 203, 3) + th * 0.08;
      const g = hash(x, y, 204);
      return t > 0.6 ? (g > 0.7 ? WHITE : MANA) : t > 0.52 ? R.water[4] : t > 0.38 ? R.foliage[2] : R.foliage[1];
    }
    default: {
      // Pool of mana inside a kerb of pale stones.
      const r = rim();
      if (r < 0.14) return hash(Math.floor(u * 4), Math.floor(v * 4), 205) > 0.4 ? R.stone[4] : R.stone[3];
      if (r < 0.2) return R.water[1];
      const t = Math.sin(u * 5 + vnoise(u, v, 206) * 9 + v * 3);
      return t > 0.82 ? WHITE : t > 0.35 ? MANA : t > -0.4 ? R.water[4] : R.water[3];
    }
  }
}
