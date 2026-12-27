import { fbm, hash, vnoise } from "../art/noise";
import { FIRE, MARK, R } from "../art/palette";
import { seafloor } from "./seafloor";
import { Mat } from "./types";

const [ROSE, GOLD, , MANA] = MARK;
const WHITE = R.plaster[3];

/** Point of an uneven net of stones that is nearest, and how close the joint to the next stone is. */
export function stones(cu: number, cv: number, salt: number): [joint: number, id: number, du: number, dv: number] {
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
  if (m >= Mat.Nacre) return seafloor(m, u, v, x, y, th, same);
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
    case Mat.Ice: {
      if (rim() < 0.1) return WHITE;
      const [joint, id, du, dv] = stones(u * 1.1, v * 1.1, 207);
      if (joint < 0.045) return WHITE;
      // Light slides over it in long bands.
      const band = (u * 2 - v * 2 + id * 3) % 3;
      return band > 0 && band < 0.35 ? WHITE : du * dv > 0.02 ? R.water[5] : id > 0.5 ? R.water[4] : R.water[3];
    }
    case Mat.Ember: {
      const [joint, id, du, dv] = stones(u * 2.2, v * 2.2, 210);
      if (joint < 0.07) return FIRE[2];
      if (joint < 0.14) return FIRE[1];
      return du + dv < -0.28 ? R.bark[3] : id > 0.6 ? R.tile[1] : R.bark[1];
    }
    case Mat.Shell: {
      // Rows of fans, pale on sand.
      const row = Math.floor(v * 3);
      const a = u * 3 + (row & 1) * 0.5;
      const [p, q] = [a - Math.floor(a) - 0.5, v * 3 - row];
      const d = Math.hypot(p, q);
      if (d > 0.56) return R.sand[1];
      if (d > 0.46) return WHITE;
      return Math.abs((Math.atan2(p, q + 0.05) * 3.2) % 1) < 0.24 ? R.lacquer[3] : hash(Math.floor(a), row, 213) > 0.6 ? R.sand[4] : WHITE;
    }
    case Mat.Rainbow: {
      // It bends where the path does: the stripes run along the way it goes on.
      const [e, w, s, n] = [same(1, 0), same(-1, 0), same(0, 1), same(0, -1)];
      const across = e !== w && s !== n ? Math.hypot(fu - (e ? 1 : 0), fv - (s ? 1 : 0)) : (s || n) && !(e && w) ? fu : fv;
      const k = Math.floor(Math.min(0.999, across) * 7);
      return [ROSE, FIRE[1], GOLD, R.foliage[4], MANA, R.water[2], R.tile[4]][k];
    }
    case Mat.Gear: {
      if (fu < 0.05 || fv < 0.05) return R.bark[0];
      const [du, dv] = [fu - 0.5, fv - 0.5];
      const r = Math.hypot(du, dv);
      const tooth = Math.cos(Math.atan2(dv, du) * 8 + (i + j) * Math.PI) > 0 ? 0.42 : 0.34;
      if (r < 0.08) return R.bark[0];
      if (r < 0.15) return GOLD;
      if (r < tooth) return r > tooth - 0.06 ? R.lamp[2] : r < 0.22 ? R.wood[1] : (i + j) % 2 ? R.lamp[0] : R.wood[3];
      return hash(x >> 1, y, 214) > 0.9 ? R.bark[2] : R.bark[1];
    }
    case Mat.Lava: {
      const t = fbm(u * 0.7 + vnoise(u, v, 215), v * 0.7, 216, 3) + th * 0.05;
      if (rim() < 0.12 * (0.6 + vnoise(u * 5, v * 5, 217))) return R.bark[1];
      return t > 0.58 ? R.bark[1] : t > 0.54 ? R.lacquer[1] : t > 0.45 ? R.lacquer[2] : t > 0.34 ? FIRE[0] : t > 0.27 ? FIRE[1] : FIRE[2];
    }
    case Mat.Frost: {
      const g = hash(x, y, 218);
      const t = fbm(u * 0.6, v * 0.6, 219, 3) + th * 0.12;
      return g > 0.988 ? MANA : t > 0.6 ? R.water[5] : t > 0.54 ? R.water[4] : t > 0.36 ? WHITE : R.plaster[2];
    }
    case Mat.Coral: {
      const [joint, id, du, dv] = stones(u * 1.8, v * 1.8, 220);
      const r = Math.hypot(du, dv);
      if (id > 0.62 && r < 0.2 && joint > 0.1) return r < 0.08 ? WHITE : [ROSE, R.lacquer[3], GOLD][Math.floor(id * 40) % 3];
      const t = fbm(u * 0.7, v * 0.7, 223, 3) + th * 0.12;
      return t > 0.56 ? R.sand[4] : t > 0.42 ? R.sand[3] : R.sand[2];
    }
    case Mat.CloudSea: {
      const t = fbm(u * 0.55, v * 0.75, 224, 4) + th * 0.05;
      return t > 0.62 ? R.water[4] : t > 0.55 ? R.water[5] : t > 0.46 ? R.plaster[2] : WHITE;
    }
    case Mat.Leaves: {
      const [p, q] = [Math.floor(u * 4), Math.floor(v * 4)];
      const c = hash(p, q, 225);
      const d = Math.abs(u * 4 - p - 0.5) + Math.abs(v * 4 - q - 0.5);
      if (d < 0.5 && c > 0.3) return [R.lacquer[2], R.lamp[0], R.wood[3], R.lacquer[3], R.lamp[1]][Math.floor(c * 50) % 5];
      return R.earth[fbm(u * 0.6, v * 0.6, 234, 2) + th * 0.1 > 0.5 ? 2 : 1];
    }
    case Mat.Dry: {
      const [joint, id] = stones(u * 1.5, v * 1.5, 226);
      return joint < 0.06 ? R.earth[1] : joint < 0.12 ? R.earth[2] : hash(x >> 1, y, 229) > 0.93 ? R.earth[2] : id > 0.5 ? R.sand[2] : R.sand[1];
    }
    case Mat.Snow: {
      const t = fbm(u * 0.45, v * 0.45, 230, 3) + th * 0.12;
      const [p, q] = [Math.floor(u * 4), Math.floor(v * 4)];
      // A few prints of small feet.
      if (hash(p, q, 231) > 0.93 && Math.hypot(u * 4 - p - 0.5, v * 4 - q - 0.5) < 0.2) return R.stone[4];
      return t > 0.6 ? R.plaster[1] : t > 0.52 ? R.plaster[2] : WHITE;
    }
    case Mat.Court: {
      if (rim() < 0.09) return WHITE;
      return hash(x >> 1, y, 232) > 0.92 ? R.earth[2] : fbm(u * 0.4, v * 0.4, 233, 2) + th * 0.1 > 0.55 ? R.sand[1] : R.earth[3];
    }
    case Mat.Feather: {
      // Feathers that lie side by side, row over row.
      const row = Math.floor(v * 2);
      const a = u * 4 + (row & 1) * 0.5;
      const [p, q] = [a - Math.floor(a) - 0.5, v * 2 - row];
      const wide = 0.46 * Math.sin(Math.min(1, q * 1.15) * Math.PI) ** 0.6;
      if (Math.abs(p) > wide) return R.tile[3];
      if (Math.abs(p) < 0.06) return R.stone[3];
      return (Math.floor(q * 12 + Math.abs(p) * 5) & 3) === 0 ? R.plaster[2] : hash(Math.floor(a), row, 240) > 0.8 ? R.sakura[5] : WHITE;
    }
    case Mat.Dawn: {
      if (rim() < 0.07) return GOLD;
      const [p, q] = [Math.floor(u * 2), Math.floor(v * 2)];
      const [a, b] = [u * 2 - p - 0.5, v * 2 - q - 0.5];
      const d = Math.hypot(a, b);
      if (Math.max(Math.abs(a), Math.abs(b)) > 0.46) return R.sand[1];
      if (d < 0.14) return GOLD;
      if (d < 0.32) return Math.cos(Math.atan2(b, a) * 8) > 0 ? FIRE[1] : R.sand[4];
      return (p + q) % 2 ? R.lacquer[3] : R.sand[3];
    }
    case Mat.Prism: {
      const [p, q] = [Math.floor(u * 3), Math.floor(v * 3)];
      const [a, b] = [u * 3 - p, v * 3 - q];
      if (a < 0.08 || b < 0.08) return WHITE;
      const c = [ROSE, FIRE[1], GOLD, R.foliage[4], MANA, R.tile[4]][(((p + q * 2) % 6) + 6) % 6];
      return a + b < 0.6 ? WHITE : a > b ? c : hash(p, q, 241) > 0.7 ? WHITE : c;
    }
    case Mat.Zodiac: {
      if (rim() < 0.08) return R.tile[4];
      // Every tile holds a star, and thin lines join it to the next.
      const at = (a: number, b: number): [number, number] => [a + 0.25 + hash(a, b, 242) * 0.5, b + 0.25 + hash(a, b, 243) * 0.5];
      const s = at(i, j);
      const d = Math.abs(u - s[0]) + Math.abs(v - s[1]);
      if (d < 0.14) return d < 0.06 ? WHITE : GOLD;
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const e = at(i + a, j + b);
        const [dx, dy] = [e[0] - s[0], e[1] - s[1]];
        const t = ((u - s[0]) * dx + (v - s[1]) * dy) / (dx * dx + dy * dy);
        if (t > 0 && t < 1 && Math.hypot(u - s[0] - dx * t, v - s[1] - dy * t) < 0.03) return MANA;
      }
      return hash(x, y, 244) > 0.985 ? WHITE : (i + j) % 2 ? R.tile[1] : R.water[0];
    }
    case Mat.Slate: {
      const [joint, id, du, dv] = stones(u * 1.7, v * 1.7, 245);
      if (joint < 0.07) return id > 0.8 ? GOLD : R.stone[0];
      return du + dv < -0.35 ? R.stone[4] : id > 0.6 ? R.stone[2] : id > 0.3 ? R.tile[2] : R.stone[3];
    }
    case Mat.Puffs: {
      for (const [a, b, s] of [[0.3, 0.3, 0.2], [0.72, 0.68, 0.22]]) {
        const [p, q] = [fu - a, fv - b];
        const r = Math.hypot(p, q) + (vnoise(u * 9, v * 9, 246) - 0.5) * 0.09;
        if (r < s) return p + q > s * 0.7 ? R.tile[4] : WHITE;
        if (r < s + 0.05) return R.tile[3];
      }
      return turf();
    }
    case Mat.Ribbon: {
      const wave = Math.sin((u - v) * 3.2) * 0.12;
      const t = (((u + v) * 1.5 + wave) % 1 + 1) % 1;
      return t < 0.08 ? GOLD : t < 0.42 ? ROSE : t < 0.5 ? GOLD : t < 0.58 ? WHITE : t < 0.92 ? R.water[4] : WHITE;
    }
    case Mat.Moon: {
      if (fu < 0.05 || fv < 0.05) return R.tile[2];
      const [a, b] = [fu - 0.5, fv - 0.5];
      const s = (((i + j) % 4) + 4) % 4;
      const r = Math.hypot(a, b);
      if (r > 0.33) return R.tile[(i + j) % 2 ? 3 : 4];
      // The moon grows from tile to tile.
      return s === 0 ? WHITE : Math.hypot(a - 0.15 * s, b + 0.05 * s) < 0.33 ? R.tile[2] : GOLD;
    }
    case Mat.Glass: {
      if (rim() < 0.08) return WHITE;
      if (Math.abs((((u + v) * 2) % 1 + 1) % 1 - 0.5) < 0.03 || Math.abs((((u - v) * 2) % 1 + 1) % 1 - 0.5) < 0.03) return R.stone[4];
      const c = [R.water[5], R.sakura[5], R.foliage[4], R.sand[4]][Math.floor(hash(Math.floor((u + v) * 2 + 0.5), Math.floor((u - v) * 2 + 0.5), 247) * 4)];
      return hash(x >> 1, y >> 1, 248) > 0.93 ? WHITE : c;
    }
    case Mat.Petals: {
      const [p, q] = [Math.floor(u * 5), Math.floor(v * 5)];
      const c = hash(p, q, 249);
      const d = Math.hypot(u * 5 - p - 0.5, (v * 5 - q - 0.5) * 1.5);
      return d < 0.42 && c > 0.25 ? [ROSE, R.sakura[4], R.sakura[5], WHITE][Math.floor(c * 40) % 4] : fbm(u, v, 250, 2) + th * 0.1 > 0.5 ? R.lacquer[3] : R.sakura[3];
    }
    case Mat.Breeze: {
      const t = ((v * 3 + Math.sin(u * 4) * 0.35) % 1 + 1) % 1;
      const curl = Math.hypot(((u * 1.5) % 1 + 1) % 1 - 0.5, t - 0.5);
      return Math.abs(curl - 0.24) < 0.05 ? R.foliage[4] : t < 0.12 ? WHITE : t < 0.55 ? R.water[5] : R.tile[4];
    }
    case Mat.Aurora: {
      const t = ((u + v) * 0.7 + Math.sin((u - v) * 2) * 0.35 + vnoise(u * 2, v * 2, 251) * 0.4) % 1;
      const k = (t + 1) % 1;
      if (hash(x, y, 252) > 0.985) return WHITE;
      return k < 0.16 ? MANA : k < 0.34 ? R.foliage[4] : k < 0.5 ? R.foliage[3] : k < 0.66 ? R.tile[2] : k < 0.84 ? ROSE : R.tile[3];
    }
    case Mat.Chime: {
      if (fu < 0.06 || fv < 0.06) return R.lamp[0];
      const [a, b] = [fu - 0.53, fv - 0.5];
      if (b > -0.3 && b < 0.18 && Math.abs(a) < 0.09 + (b + 0.3) ** 2 * 0.9) return Math.abs(a) < 0.03 ? WHITE : GOLD;
      if (Math.hypot(a, b - 0.24) < 0.06) return R.wood[1];
      return (i + j) % 2 ? R.foliage[4] : R.sand[4];
    }
    case Mat.Mint:
    case Mat.Rose:
    case Mat.Gilded:
    case Mat.Storm: {
      // Cloud to walk on: round heaps with a shadow below each.
      const [lit, mid, low, dot] = {
        [Mat.Mint]: [WHITE, R.foliage[4], R.water[5], MANA],
        [Mat.Rose]: [R.sakura[5], R.sakura[4], R.lacquer[3], WHITE],
        [Mat.Gilded]: [R.sand[4], R.lamp[2], R.lamp[1], WHITE],
        [Mat.Storm]: [R.stone[4], R.stone[3], R.stone[2], GOLD],
      }[m];
      const [joint, id, du, dv] = stones(u * 0.9 + vnoise(u, v, 253) * 0.5, v * 0.9, 254);
      if (hash(x, y, 255) > 0.994) return dot;
      const s = du + dv + th * 0.12;
      return joint < 0.05 ? mid : s > 0.55 ? low : s > 0.42 ? mid : s > 0.3 && id > 0.5 ? mid : lit;
    }
    case Mat.Night: {
      const g = hash(x >> 1, y, 256);
      const t = fbm(u * 0.5, v * 0.5, 257, 3) + th * 0.1;
      return g > 0.985 ? WHITE : g > 0.975 ? GOLD : t > 0.6 ? R.tile[3] : t > 0.48 ? R.tile[2] : R.tile[1];
    }
    case Mat.Cotton: {
      const [p, q] = [Math.floor(u * 3), Math.floor(v * 3)];
      const r = Math.hypot(u * 3 - p - 0.5, v * 3 - q - 0.5);
      const c = hash(p, q, 258);
      return c > 0.35 && r < 0.3 ? (r < 0.2 ? WHITE : R.plaster[2]) : hash(x >> 1, y, 259) > 0.8 ? R.foliage[4] : R.foliage[fbm(u, v, 260, 2) > 0.5 ? 3 : 2];
    }
    case Mat.Rainpool: {
      const r = rim();
      if (r < 0.16 * (0.6 + vnoise(u * 5, v * 5, 261))) return r < 0.06 ? R.tile[4] : WHITE;
      const [p, q] = [Math.floor(u * 1.5), Math.floor(v * 1.5)];
      const d = Math.hypot(u * 1.5 - p - 0.5, v * 1.5 - q - 0.5);
      return hash(p, q, 262) > 0.4 && (Math.abs(d - 0.2) < 0.03 || Math.abs(d - 0.36) < 0.03) ? R.water[5] : fbm(u, v, 263, 2) > 0.5 ? R.water[3] : R.water[2];
    }
    case Mat.Dew: {
      const g = hash(x >> 1, y >> 1, 264);
      const t = fbm(u * 0.7, v * 0.7, 265, 3) + th * 0.14;
      return g > 0.97 ? WHITE : g > 0.95 ? MANA : g > 0.935 ? GOLD : t > 0.56 ? R.water[4] : t > 0.42 ? R.foliage[4] : R.foliage[3];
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
