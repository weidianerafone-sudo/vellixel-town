// Contact sheet without a browser: npm run sheet -- out.png "decor.*" [time] [season] [all]
import { mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
const at = (p) => new URL(`../src/art/${p}.ts`, import.meta.url).href;
const { SPRITES, getSprite, defOf } = await import(at("registry"));
const { buildLut, LUT_W, R } = await import(at("palette"));
const { bayer } = await import(at("noise"));
const [out, filter, hour = "13", season = "spring", all] = process.argv.slice(2);
const Z = Number(process.env.Z ?? 3);
const lut = buildLut({ hour: Number(hour), season, tick: 0, snow: false, gloom: 0 });
const night = Number(hour) < 5.6 || Number(hour) >= 17.8;
const tests = filter.split(",").map((f) => new RegExp("^" + f.replaceAll(".", "\\.").replaceAll("*", ".*") + "$"));
const list = [];
for (const key of Object.keys(SPRITES).filter((k) => tests.some((t) => t.test(k)))) {
  const d = defOf(key);
  for (let v = 0; v < (all ? d.variants : 1); v++) for (let f = 0; f < (process.env.ONE ? 1 : d.facings); f++) list.push(getSprite(key, v, f));
}
const cells = list.map((s) => {
  const f = s.frames[0];
  const [l, t] = [Math.max(f.ox, s.shadow?.ox ?? 0), Math.max(f.oy, s.shadow?.oy ?? 0)];
  return { s, f, l, t, w: l + Math.max(f.w - f.ox, s.shadow ? s.shadow.w - s.shadow.ox : 0) + 2, h: t + Math.max(f.h - f.oy, s.shadow ? s.shadow.h - s.shadow.oy : 0) + 2 };
});
const W = Number(process.env.WIDE ?? 520);
let [x, y, row] = [0, 0, 0];
for (const c of cells) {
  if (x + c.w > W) [x, y, row] = [0, y + row, 0];
  Object.assign(c, { x, y });
  x += c.w;
  row = Math.max(row, c.h);
}
const H = y + row;
const raw = Buffer.alloc((W * Z * 3 + 1) * H * Z);
for (let py = 0; py < H; py++)
  for (let px = 0; px < W; px++) {
    let slot = R.grass[2];
    let r = 0;
    const c = cells.find((q) => px >= q.x && px < q.x + q.w && py >= q.y && py < q.y + q.h);
    if (c) {
      const [ax, ay] = [px - c.x - c.l, py - c.y - c.t];
      if (c.s.shadow?.get(ax, ay)) r = 1;
      const s = c.f.get(ax, ay);
      if (s) [slot, r] = [s, 0];
      if (night) for (const g of c.s.glows ?? []) if ((1 - Math.hypot(ax - g.x, ay - g.y) / g.r) * 1.5 > bayer(px, py)) r = 2;
    }
    let i = (r * 2 * LUT_W + slot) * 4;
    if (lut[i + 3] / 255 > bayer(px, py)) i += LUT_W * 4;
    for (let b = 0; b < Z; b++) for (let a = 0; a < Z; a++) raw.set(lut.subarray(i, i + 3), (py * Z + b) * (W * Z * 3 + 1) + 1 + (px * Z + a) * 3);
  }
const table = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n; });
const chunk = (type, data) => {
  const b = Buffer.concat([Buffer.from(type), data]);
  let c = ~0;
  for (const v of b) c = table[(c ^ v) & 255] ^ (c >>> 8);
  const o = Buffer.alloc(b.length + 8);
  o.writeUInt32BE(data.length); b.copy(o, 4); o.writeUInt32BE(~c >>> 0, b.length + 4);
  return o;
};
const head = Buffer.alloc(13);
head.writeUInt32BE(W * Z); head.writeUInt32BE(H * Z, 4); head[8] = 8; head[9] = 2;
mkdirSync("shots", { recursive: true });
writeFileSync(out, Buffer.concat([Buffer.from("89504e470d0a1a0a", "hex"), chunk("IHDR", head), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]));
console.log(list.length, "sprites", W * Z, "x", H * Z);
