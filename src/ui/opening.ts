/** The picture behind the first screen: a sunrise over the bay while the town and its castle go up. Drawn by hand into a small buffer, pixel by pixel. */

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
export const dither = (x: number, y: number) => BAYER[(y & 3) * 4 + (x & 3)];

export type Rgb = readonly [number, number, number];
export const rgb = (hex: string): Rgb => [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16)];
const ramp = (list: string) => list.split(" ").map(rgb);
export const word = ([r, g, b]: Rgb) => (0xff000000 | (b << 16) | (g << 8) | r) >>> 0;
const mix = (a: Rgb, b: Rgb, k: number): Rgb => [Math.round(a[0] + (b[0] - a[0]) * k), Math.round(a[1] + (b[1] - a[1]) * k), Math.round(a[2] + (b[2] - a[2]) * k)];
export const clamp = (v: number) => Math.max(0, Math.min(1, v));
export const ease = (v: number) => v * v * (3 - 2 * v);
export const chance = (n: number) => {
  const v = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return v - Math.floor(v);
};

/** The same scene at three hours. From the top of the sky to the horizon. */
const SKY = [ramp("131129 17173a 1b2148 1a3357 1f4b6a 24677a 3a8689"), ramp("1b2148 2f2c5c 5a3c6c 95506f d4726a f3a068 ffd58c"), ramp("2f7f93 4d9a9e 7bb8a8 b0d3b4 e2e4c0 fbe6b0 ffe193")];
/** Everything else, at the same hours: far hills, near hills, land, stone, wall, shade of the wall, roof, light on the roof, and wood. */
const THINGS = [ramp("1d3055 1a2849 171f3b 3a4366 6d7ba0 535f86 1b2242 2b3560 241d38"), ramp("8c5674 5c4066 33304f 6d5f78 f0c0a4 b98a92 33305a 5c4d7c 432a45"), ramp("8fb9ac 5c9a86 4f8148 9aa08f fbf0d8 d4c5b2 2d4a68 4a7488 6b4238")];

const three = (list: Rgb[][], i: number, dawn: number) => (dawn < 0.5 ? mix(list[0][i], list[1][i], ease(dawn * 2)) : mix(list[1][i], list[2][i], ease(dawn * 2 - 1)));

const GOLD = ["fdb04e", "ffcb6b", "ffe193", "fff3c4"].map((c) => word(rgb(c)));
const GOLD_EDGE = word(rgb("c9783a"));
const PETAL = ["fcb0ac", "fbd3cc", "ee8a96"].map((c) => word(rgb(c)));
const LIT = word(rgb("ffe193"));

export class Opening {
  /** Four tones of the clouds and their edge. */
  protected puffs: readonly number[] = GOLD;
  protected rim = GOLD_EDGE;
  readonly cells: Uint32Array<ArrayBuffer>;
  private houses: { x: number; w: number; h: number; at: number; low: number }[] = [];

  constructor(readonly w: number, readonly h: number) {
    this.cells = new Uint32Array(w * h);
    for (let x = Math.round(w * 0.36), n = 0; x < w + 4; n++) {
      const wide = 9 + Math.floor(chance(n) * 8);
      this.houses.push({ x, w: wide, h: 4 + Math.floor(chance(n + 40) * 3), at: 0.08 + chance(n + 80) * 0.8, low: n % 2 });
      x += wide - 2 + Math.floor(chance(n + 9) * 5);
    }
  }

  protected dot(x: number, y: number, c: number): void {
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.cells[y * this.w + x] = c;
  }

  protected box(x: number, y: number, w: number, h: number, c: number): void {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.dot(x + i, y + j, c);
  }

  /** `t` in seconds, `p` how much is loaded. */
  paint(t: number, p: number): void {
    const { w, h, cells } = this;
    const sea = Math.round(h * 0.66);
    const dawn = clamp(p * 1.02);
    const size = Math.min(w, h * 1.1);
    const [far, near, land, stone, wall, shade, roof, shine, wood] = THINGS[0].map((_, i) => word(three(THINGS, i, dawn)));
    const sky = SKY[0].map((_, i) => word(three(SKY, i, dawn)));
    for (let y = 0; y < sea; y++) {
      const v = (y / sea) * (sky.length - 1);
      const i = Math.floor(v);
      for (let x = 0; x < w; x++) cells[y * w + x] = sky[Math.min(sky.length - 1, i + (v - i > dither(x, y) ? 1 : 0))];
    }
    // Stars go out one after another.
    for (let n = 0; n < 70; n++) {
      if (chance(n + 200) < dawn * 2.2 || Math.sin(t * (1 + chance(n)) * 2 + n) < -0.7) continue;
      this.dot(Math.floor(chance(n + 300) * w), Math.floor(chance(n + 400) ** 1.4 * sea * 0.8), n % 4 ? 0xffb2d4a6 : 0xffd8f0fb);
    }
    this.sun(Math.round(w * 0.46), Math.round(sea + size * 0.2 - ease(dawn) * size * 0.4), Math.round(size * 0.17), dawn);
    this.mountain(Math.round(w * 0.2), sea, Math.round(size * 0.52), Math.round(size * 0.34), far, dawn);
    // Hills behind the town.
    for (let x = 0; x < w; x++) {
      const back = size * (0.05 + 0.025 * Math.sin(x * 0.045 + 1) + 0.012 * Math.sin(x * 0.13));
      const u = (x - w * 0.75) / (size * 0.36);
      const hill = u > -1 && u < 1 ? size * 0.115 * (1 - u * u) + Math.sin(x * 0.5) * 0.8 : 0;
      for (let y = Math.round(sea - back); y < sea; y++) this.dot(x, y, near);
      for (let y = Math.round(sea - hill); y < sea; y++) this.dot(x, y, (y - sea + hill) / 9 + dither(x, y) < 0.9 ? near : land);
    }
    this.castle(Math.round(w * 0.75), Math.round(sea - size * 0.105), size, p, { stone, wall, shade, roof, shine, wood });
    this.town(sea, t, p, dawn, { land, wall, shade, roof, shine, wood });
    this.water(sea, t, dawn);
    this.boat(((t * 5 + w * 0.3) % (w + 40)) - 20, sea + Math.round((h - sea) * 0.3), t, dawn, wood);
    this.gate(Math.round(w * 0.17), sea + Math.round((h - sea) * 0.52), Math.round(size * 0.15), t, dawn);
    this.branch(t);
    this.petals(t, p);
  }

  private sun(cx: number, cy: number, r: number, dawn: number): void {
    const rings = [mix(rgb("ee7440"), rgb("fff3c4"), dawn), mix(rgb("cf4035"), rgb("ffe193"), dawn)].map(word);
    for (let y = -r * 2; y <= r * 2; y++) for (let x = -r * 2; x <= r * 2; x++) {
      const d = Math.hypot(x, y) / r;
      if (d <= 1) this.dot(cx + x, cy + y, d < 0.86 || dither(x & 3, y & 3) > (d - 0.86) * 7 ? rings[0] : rings[1]);
      else if (d < 2 && (2 - d) * 0.42 * dawn > dither(cx + x, cy + y)) this.dot(cx + x, cy + y, rings[1]);
    }
  }

  private mountain(cx: number, base: number, half: number, high: number, body: number, dawn: number): void {
    const snow = word(mix(rgb("6d7ba0"), rgb("fbf0d8"), dawn));
    const cold = word(mix(rgb("3a4a78"), rgb("d3b9bd"), dawn));
    const top = Math.max(3, Math.round(half * 0.07));
    for (let y = 0; y < high; y++) {
      const v = y / high;
      const wide = top + (half - top) * v ** 1.45;
      for (let x = -Math.round(wide); x <= wide; x++) {
        const px = cx + x;
        const py = base - high + y;
        const edge = 0.3 + 0.07 * Math.sin(x * 0.9) + 0.05 * Math.sin(x * 2.3 + 1) + (x > 0 ? 0.03 : 0);
        if (v < edge) this.dot(px, py, x > wide * (0.05 + 0.25 * Math.sin(y * 0.7) * v) ? snow : cold);
        // Mist at the foot.
        else if (v < 0.72 || (1 - v) * 3.4 > dither(px, py)) this.dot(px, py, body);
      }
    }
  }

  /** Four storeys on a stone base. What is not built yet is a frame of poles. */
  private castle(cx: number, base: number, size: number, p: number, c: { stone: number; wall: number; shade: number; roof: number; shine: number; wood: number }): void {
    const s = Math.max(1, size / 150);
    const at = (v: number) => Math.round(v * s);
    const total = at(62);
    const built = Math.round(ease(clamp(p * 1.08 - 0.04)) * total);
    const line = base - built;
    const put = (x: number, y: number, color: number) => {
      if (y >= line + (dither(x, y) > 0.5 ? 1 : 0)) this.dot(x, y, color);
    };
    const foot = at(13);
    for (let y = 0; y < foot; y++) {
      const wide = Math.round(at(19) + (1 - (1 - y / foot) ** 0.6) * at(6));
      for (let x = -wide; x <= wide; x++) put(cx + x, base - foot + y, (x + (Math.floor(y / 2) % 2) * 2) % 5 === 0 || y % 3 === 2 ? c.shade : c.stone);
    }
    let y = base - foot;
    const storeys = [17, 13.5, 10, 6.5];
    storeys.forEach((v, n) => {
      const wide = at(v);
      const high = at(n === 3 ? 6 : 5.5);
      for (let j = 1; j <= high; j++) for (let x = -wide; x <= wide; x++) {
        const window = j > 1 && j < high - 1 && (x + 200) % 5 < 2 && Math.abs(x) < wide - 1;
        put(cx + x, y - j, window ? (p > 0.5 + n * 0.1 ? LIT : c.wood) : x > wide * 0.35 ? c.shade : c.wall);
      }
      y -= high;
      const thick = at(n === 3 ? 6.5 : 4.5);
      const eave = wide + at(4);
      const ridge = at(storeys[n + 1] ?? 3);
      for (let j = 0; j < thick; j++) {
        const k = j / (thick - 1 || 1);
        const row = Math.round(eave + (ridge - eave) * k ** 0.62);
        for (let x = -row; x <= row; x++) put(cx + x, y - j, j === 0 ? c.wood : (x + 200) % 3 === 0 ? c.shine : c.roof);
      }
      // The corners of each roof turn up.
      for (const side of [-1, 1]) {
        put(cx + side * (eave + 1), y - 1, c.roof);
        put(cx + side * (eave + 2), y - 2, c.shine);
      }
      // A gable in the middle of the second roof.
      if (n === 1) for (let j = 0; j < at(5); j++) for (let x = -(at(5) - j); x <= at(5) - j; x++) put(cx + x, y - j - 1, Math.abs(x) >= at(5) - j - 1 ? c.shine : c.wall);
      y -= thick;
    });
    const fish = GOLD[2];
    for (const side of [-1, 1]) for (let j = 0; j < 3; j++) put(cx + side * (at(3) - (j === 1 ? 1 : 0)), y - j, fish);
    if (built < total && p > 0.02) {
      const rise = Math.min(at(11), total - built);
      const wide = Math.round(at(21) - (built / total) * at(13));
      for (let x = -wide; x <= wide; x++) for (let j = 0; j < rise; j++) if ((x + wide) % at(6) === 0 || j % at(5) === at(4)) this.dot(cx + x, line - j, j % at(5) === at(4) ? GOLD_EDGE : c.wood);
    }
  }

  private town(sea: number, t: number, p: number, dawn: number, c: { land: number; wall: number; shade: number; roof: number; shine: number; wood: number }): void {
    const from = Math.round(this.w * 0.33);
    for (let x = from; x < this.w; x++) this.box(x, sea - 2 - (x > from + 4 ? 1 : 0), 1, 4, x % 7 === 0 ? c.wood : c.land);
    for (const back of [1, 0]) for (const { x, w, h, at, low } of this.houses) {
      if (low !== back) continue;
      const up = clamp((p - at) * 12);
      if (!up) continue;
      const base = sea - 2 - back * 3;
      const high = Math.round(h * up);
      this.box(x + 1, base - high, w - 2, high, c.wall);
      this.box(x + w - 3, base - high, 2, high, c.shade);
      if (up === 1) for (let i = x + 2; i < x + w - 3; i += 3) this.box(i, base - high + 2, 2, 2, dawn < 0.92 && Math.sin(t * 3 + i * 9) > -0.93 ? LIT : c.wood);
      for (let j = 0; j < 4; j++) this.box(x - 1 + j, base - high - j, w + 2 - j * 2, 1, j === 0 ? c.wood : j === 3 ? c.shine : c.roof);
    }
    // Pines between the houses and the water.
    for (let n = 0; n < 9; n++) {
      const x = Math.round(this.w * (0.35 + chance(n + 60) * 0.65));
      const r = 3 + Math.floor(chance(n + 70) * 3);
      this.box(x, sea - 4, 1, 4, c.wood);
      for (let j = 0; j < 3; j++) this.box(x - r + j, sea - 4 - j * 2, r * 2 - j * 2, 2, j === 2 ? c.shine : c.land);
    }
  }

  private water(sea: number, t: number, dawn: number): void {
    const { w, h, cells } = this;
    const deep = three([ramp("131129"), ramp("33305a"), ramp("24677a")], 0, dawn);
    const pale = word(three([ramp("3a8689"), ramp("ffd58c"), ramp("fff3c4")], 0, dawn));
    for (let y = sea; y < h; y++) {
      const depth = (y - sea) / (h - sea);
      const from = Math.max(0, Math.round(sea - (y - sea) * 1.15));
      const slip = Math.round(Math.sin(y * 0.9 + t * 1.7) * (0.6 + depth * 2.4));
      const k = 0.42 + depth * 0.4;
      for (let x = 0; x < w; x++) {
        const v = cells[from * w + Math.max(0, Math.min(w - 1, x + slip))];
        const r = (v & 255) + (deep[0] - (v & 255)) * k;
        const g = ((v >> 8) & 255) + (deep[1] - ((v >> 8) & 255)) * k;
        const b = ((v >> 16) & 255) + (deep[2] - ((v >> 16) & 255)) * k;
        cells[y * w + x] = (0xff000000 | (b << 16) | (g << 8) | r) >>> 0;
      }
    }
    // Short lines of light, closer together under the sun.
    for (let n = 0; n < (w * (h - sea)) / 190; n++) {
      const y = sea + 2 + Math.floor(chance(n + 500) * (h - sea - 3));
      const life = Math.sin(t * (0.8 + chance(n + 510)) + n * 2.4);
      if (life < 0.15) continue;
      const spread = chance(n + 520) - 0.5;
      const x = Math.round(w * (n % 3 ? 0.46 + spread * 0.3 : 0.5 + spread) + Math.sin(t * 0.4 + n) * 3);
      this.box(x, y, Math.round(2 + life * 5 * (0.4 + (y - sea) / (h - sea))), 1, pale);
    }
  }

  private boat(x: number, y: number, t: number, dawn: number, wood: number): void {
    const left = Math.round(x);
    const top = y + Math.round(Math.sin(t * 1.5) * 0.6);
    const sail = word(mix(rgb("8a94b4"), rgb("fbf0d8"), dawn));
    const fold = word(mix(rgb("5a6690"), rgb("e5b9a0"), dawn));
    for (let j = 0; j < 3; j++) this.box(left + j, top - 2 + j, 18 - j * 2, 1, wood);
    this.box(left + 16, top - 4, 2, 2, wood);
    this.box(left + 8, top - 17, 1, 15, wood);
    for (let j = 0; j < 11; j++) this.box(left + 3 + (j > 1 && j < 9 ? 1 : 0), top - 16 + j, 11, 1, j % 4 === 3 ? fold : sail);
    for (let j = 1; j < 9; j += 2) this.box(left + 4 + Math.round(Math.sin(t * 2 + j)), top + 1 + j, 10 - j, 1, fold);
  }

  /** The red gate that stands in the water, with its own reflection. */
  private gate(cx: number, base: number, high: number, t: number, dawn: number): void {
    const red = word(mix(rgb("5b2140"), rgb("cf4035"), dawn));
    const dark = word(mix(rgb("2c1836"), rgb("95243b"), dawn));
    const cap = word(mix(rgb("131129"), rgb("33305a"), dawn));
    const half = Math.round(high * 0.42);
    const post = Math.max(2, Math.round(high * 0.09));
    const row = (y: number, put: (x: number, c: number) => void) => {
      const beam = Math.max(2, Math.round(high * 0.09));
      if (y < beam) {
        const wide = half + Math.round(high * 0.26) - y;
        for (let x = -wide; x <= wide; x++) put(x, cap);
      } else if (y < beam * 2) for (let x = -half - 4; x <= half + 4; x++) put(x, red);
      else {
        const lower = y >= Math.round(high * 0.34) && y < Math.round(high * 0.34) + beam;
        if (lower) for (let x = -half - 2; x <= half + 2; x++) put(x, red);
        else if (y < high * 0.34) for (let x = -1; x <= 1; x++) put(x, dark);
        for (const side of [-1, 1]) for (let i = 0; i < post; i++) put(side * (half - i + Math.round((y / high) * 2)), i === 0 ? red : dark);
      }
    };
    for (let y = 0; y < high; y++) {
      const lift = (x: number) => (y < high * 0.18 && Math.abs(x) > half ? Math.round((Math.abs(x) - half) / 4) : 0);
      row(y, (x, c) => this.dot(cx + x, base - high + y - lift(x), c));
      const below = base + Math.round((high - y) * 0.7);
      const slip = Math.round(Math.sin(below * 0.9 + t * 1.7) * 1.6);
      row(y, (x, c) => dither(cx + x, below) < 0.55 && this.dot(cx + x + slip, below, c));
    }
  }

  /** A cherry branch reaches in from the corner. */
  private branch(t: number): void {
    const { w } = this;
    const wood = word(rgb("4c2a3a"));
    const long = Math.round(Math.min(w * 0.42, 74));
    for (let i = 0; i < long; i++) {
      const k = i / long;
      const y = Math.round(6 + k * 20 + Math.sin(i * 0.12) * 3 + Math.sin(t * 0.8) * k * 1.6);
      this.box(w - i, y, 1, Math.max(1, Math.round(4 - k * 3.5)), wood);
      if (i % 9 !== 4) continue;
      for (const side of [-1, 1]) {
        const [cx, cy, r] = [w - i + Math.round(chance(i) * 6), y + side * (4 + Math.round(chance(i + 5) * 5)), 4 + Math.round(chance(i + side) * 4)];
        for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) {
          const d = Math.hypot(a, b * 1.15) / r;
          if (d < 1 && (d < 0.7 || dither(cx + a, cy + b) > (d - 0.7) * 3)) this.dot(cx + a, cy + b, PETAL[a + b < -r * 0.5 ? 1 : a + b > r * 0.5 ? 2 : 0]);
        }
      }
    }
  }

  private petals(t: number, p: number): void {
    const { w, h } = this;
    for (let n = 0; n < Math.round(14 + p * 26); n++) {
      const speed = 9 + chance(n + 600) * 12;
      const y = ((chance(n + 610) * h + t * speed) % (h + 8)) - 4;
      const x = (((chance(n + 620) * w - t * speed * 0.8 + Math.sin(t * 1.6 + n) * 5) % w) + w) % w;
      const flat = Math.sin(t * 4 + n * 2) > 0;
      this.box(Math.round(x), Math.round(y), flat ? 2 : 1, flat ? 1 : 2, PETAL[n % 3]);
    }
  }

  /** Golden clouds come in from both sides. At 1 they cover everything; `open` leaves nothing behind them. */
  clouds(amount: number, t: number, open: boolean): void {
    const { w, h, cells } = this;
    const band = Math.max(12, Math.round(h / 13));
    if (open) cells.fill(0);
    for (let y = 0; y < h; y++) {
      for (const layer of [0, 1]) {
        const b = Math.floor((y + layer * (band >> 1)) / band);
        const v = ((y + layer * (band >> 1)) % band) - band / 2 + 0.5;
        const round = band / 2 - Math.sqrt(Math.max(0, (band / 2) ** 2 - v * v));
        for (const side of [0, 1]) {
          const luck = chance(b * 7 + side * 3 + layer * 50);
          // Every band moves at its own pace; the slowest is there at the end too.
          const go = clamp(amount * (1.35 + luck * 0.5) - luck * 0.5 * (1 - amount) - 0.18);
          const length = Math.round(ease(go) * (w * (0.55 + luck * 0.2) + band) + (amount < 1 ? Math.sin(t * 0.7 + b) * 2 : 0) - round);
          if (go <= 0 || length <= 0) continue;
          for (let i = 0; i < Math.min(w, length); i++) {
            const x = side ? w - 1 - i : i;
            const rim = length - i;
            cells[y * w + x] = rim < 2 || v > band / 2 - 1.2 ? this.rim : this.puffs[Math.max(0, Math.min(3, Math.floor(2.4 - (v / band) * 3 + dither(x, y) - 0.5)))];
          }
        }
      }
    }
  }
}
