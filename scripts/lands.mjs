// Draws the small pictures of the kinds of island for the start window: public/terrain/*.png.
import { mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
const src = (p) => new URL(`../src/${p}.ts`, import.meta.url).href;
const { makeIsland } = await import(src("world/generate"));
const { TERRAINS } = await import(src("world/terrain"));
const { plainEdit } = await import(src("world/plain"));
const { applyEdit } = await import(src("world/edit"));
const { Mat } = await import(src("world/types"));

const [W, H, STEP] = [96, 52, 4];
const table = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n; });
const chunk = (type, data) => {
  const b = Buffer.concat([Buffer.from(type), data]);
  let c = ~0;
  for (const v of b) c = table[(c ^ v) & 255] ^ (c >>> 8);
  const o = Buffer.alloc(b.length + 8);
  o.writeUInt32BE(data.length); b.copy(o, 4); o.writeUInt32BE(~c >>> 0, b.length + 4);
  return o;
};
const GRASS = ["#6f9a3c", "#7ba845", "#8ab650", "#9ac35f", "#abd070", "#bcdb84", "#cbe59a"];
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
mkdirSync("public/terrain", { recursive: true });
for (const { id } of TERRAINS) {
  const w = makeIsland(undefined, id);
  if (id === "plain") applyEdit(w, plainEdit(w, "bare"));
  const n = w.size;
  const px = new Uint8Array(W * H * 4);
  const put = (x, y, c) => x >= 0 && y >= 0 && x < W && y < H && px.set([...rgb(c), 255], (y * W + x) * 4);
  const trees = new Map();
  for (const o of w.objects) if (o.key.startsWith("tree.")) { const k = `${Math.floor(o.x / 8)},${Math.floor(o.y / 8)}`; trees.set(k, (trees.get(k) ?? 0) + (o.key === "tree.sakura" ? 100 : 1)); }
  const N = n / STEP;
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const k = (j * STEP + 2) * n + i * STEP + 2;
      const [m, l] = [w.mat[k], w.level[k]];
      const x = Math.round(W / 2 + (i - j) / 2 - 0.5);
      const y = Math.round(7 + (i + j) / 4 - l);
      const c = m === Mat.Water ? ((i * 7 + j * 3) % 29 === 0 ? "#6fc0cf" : "#3f93ad") : m === Mat.Fresh ? "#58b4cc" : m === Mat.Sand ? "#ecd9a0" : m === Mat.Path || m === Mat.Board ? "#d9bd84" : m === Mat.Paddy ? "#a9c76a" : GRASS[Math.min(6, l + 1)];
      put(x, y, c);
      if (l) for (let d = 1; d <= l; d++) put(x, y + d, "#8a7250");
      const t = trees.get(`${i >> 1},${j >> 1}`) ?? 0;
      if (i % 2 && j % 2 && (t % 100 >= 3 || t >= 200)) { put(x, y - 1, t >= 200 ? "#f4a9bd" : "#3f6f3a"); put(x, y, t >= 200 ? "#d97f9b" : "#2f5a35"); }
    }
  const raw = Buffer.alloc((W * 4 + 1) * H);
  for (let y = 0; y < H; y++) raw.set(px.subarray(y * W * 4, (y + 1) * W * 4), y * (W * 4 + 1) + 1);
  const head = Buffer.alloc(13);
  head.writeUInt32BE(W); head.writeUInt32BE(H, 4); head[8] = 8; head[9] = 6;
  writeFileSync(`public/terrain/${id}.png`, Buffer.concat([Buffer.from("89504e470d0a1a0a", "hex"), chunk("IHDR", head), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]));
  console.log(id, w.objects.length);
}
