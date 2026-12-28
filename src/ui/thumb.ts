import { itemOf, type GroundTool } from "../art/catalog";
import { UNIT } from "../art/iso";
import { buildLut, MARK, R } from "../art/palette";
import { getSprite, type SpriteKey } from "../art/registry";
import { planOf, type Plan } from "../world/plans";
import { quarterOf } from "../world/quarter";
import { lineOf, stopOf } from "../world/route";
import { bakeRegion, worldSize } from "../world/chunk";
import { Mat, type World } from "../world/types";

interface Picture {
  w: number;
  h: number;
  slot: (x: number, y: number) => number;
}

/** Zones show what grows in them. */
const ZONE_PICTURE: Record<string, string> = { "zone.home": "building.hut", "zone.shop": "building.market", "zone.work": "building.workshop", "zone.farm": "building.plot", "zone.none": "ground.grass" };

const ZONE_INK: Record<string, [number, number]> = { "zone.home": [MARK[0], MARK[0]], "zone.shop": [MARK[1], MARK[1]], "zone.work": [MARK[2], MARK[2]], "zone.farm": [R.grass[4], R.earth[2]] };
const ROOF_INK: Record<string, [number, number]> = { "zone.home": [R.tile[2], R.tile[3]], "zone.shop": [R.lacquer[2], R.lacquer[3]], "zone.work": [R.wood[1], R.wood[2]] };

const known = new Map<string, ImageData>();
let lut: Uint8Array | null = null;

/** A corner of real ground, baked the way the island is. */
function groundPicture(tool: GroundTool): Picture {
  const n = 14;
  const c = 7;
  const world: World = { size: n, mat: new Uint8Array(n * n).fill(Mat.Grass), level: new Uint8Array(n * n), taken: new Uint8Array(n * n).fill(1), objects: [] };
  const { op } = tool;
  if (op === "lower") world.level.fill(1);
  for (let j = c - 1; j <= c + 1; j++)
    for (let i = c - 1; i <= c + 1; i++) {
      const k = j * n + i;
      if (op === "raise") world.level[k] = 1;
      else if (op === "lower") world.level[k] = 0;
      else if (op === "flatten") world.level[k] = i < c ? 1 : 0;
      else world.mat[k] = "mat" in tool ? tool.mat : Mat.Fresh;
    }
  const o = worldSize(n);
  const [w, h] = [80, 56];
  const [x0, y0] = [o.ox - w / 2, o.oy + (c + 0.5) * UNIT - h / 2 - (op === "raise" || op === "lower" ? 8 : 0)];
  const { data } = bakeRegion(world, x0, Math.round(y0), w, h);
  // Cut out as a tile, so the card shows a piece of ground and not a square photo.
  return { w, h, slot: (x, y) => (Math.abs(x - w / 2 + 0.5) / 2 + Math.abs(y - h / 2 + 0.5) > h / 2 - 4 ? 0 : data[(y * w + x) * 4]) };
}

function spritePicture(id: SpriteKey, variant = 0): Picture {
  const f = getSprite(id, variant).frames[0];
  let [x0, y0, x1, y1] = [f.w, f.h, 0, 0];
  f.px.forEach((slot, i) => {
    if (!slot) return;
    const [x, y] = [i % f.w, Math.floor(i / f.w)];
    [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x + 1), Math.max(y1, y + 1)];
  });
  return { w: x1 - x0, h: y1 - y0, slot: (x, y) => f.px[(y + y0) * f.w + x + x0] };
}

/** A ready-made plot, seen as a small model: its road, its zones and a house on each piece of ground. */
function plotPicture(plan: Plan, max: number): Picture {
  const q = quarterOf(plan, true);
  const hw = Math.max(2, Math.min(8, Math.floor((max - 2) / (q.w + q.d))));
  const base = 3;
  const room = 10;
  const [w, h] = [(q.w + q.d) * hw, Math.ceil(((q.w + q.d) * hw) / 2) + base + room];
  const px = new Uint8Array(w * h);
  const ink = (id: string | null) => ZONE_INK[id ?? ""] ?? (id === "ground.paddy" ? [R.water[2], R.crop[1]] : id ? [R.sand[2], R.sand[1]] : [R.grass[3], R.grass[2]]);
  const dot = (x: number, y: number, c: number) => x >= 0 && y >= 0 && x < w && y < h && (px[y * w + x] = c);
  const tile = (x: number, y: number): [number, number] => {
    const [a, b] = [(x + 0.5 - q.d * hw) / hw, ((y + 0.5 - room) * 2) / hw];
    return [(a + b) / 2, (b - a) / 2];
  };
  for (let x = 0; x < w; x++)
    for (let y = 0; y < h; y++) {
      const [i, j] = tile(x, y);
      if (i >= 0 && j >= 0 && i < q.w && j < q.d) {
        const [plain, dark] = ink(q.ground[Math.floor(j) * q.w + Math.floor(i)]);
        dot(x, y, (Math.floor(i) + Math.floor(j)) % 2 ? dark : plain);
        for (let d = 1; d <= base; d++) dot(x, y + d, x < q.d * hw ? R.earth[1] : R.earth[2]);
      }
    }
  // Houses, from the back to the front.
  const used = new Set<number>();
  for (let j = 0; j < q.d; j++)
    for (let i = 0; i < q.w; i++) {
      const id = q.ground[j * q.w + i];
      const size = id === "zone.farm" ? 0 : id?.startsWith("zone.") ? 2 : 0;
      if (!size) continue;
      const under = [0, 1].flatMap((b) => [0, 1].map((a) => (j + b) * q.w + i + a));
      if (i + 2 > q.w || j + 2 > q.d || under.some((k) => used.has(k) || q.ground[k] !== id)) continue;
      under.forEach((k) => used.add(k));
      const [cx, cy] = [(i - j + q.d) * hw, ((i + j + 2) * hw) / 2 + room];
      const r = Math.max(2, Math.round(hw * 1.3));
      const tall = Math.max(2, Math.round(hw * 0.7));
      const roof = ROOF_INK[id!];
      for (let x = -r; x < r; x++) {
        const reach = Math.floor((r - Math.abs(x + 0.5)) / 2);
        for (let y = -reach - 1; y <= reach; y++) for (let up = 0; up <= tall; up++) dot(cx + x, Math.round(cy) + y - up, up === tall ? roof[x < 0 ? 1 : 0] : x < 0 ? R.plaster[2] : R.plaster[1]);
      }
    }
  return { w, h, slot: (x, y) => px[y * w + x] };
}

/** Picture of an item no larger than `max` pixels. Large ones keep every second or third pixel. */
export function picture(id: string, max: number): ImageData {
  let img = known.get(id);
  if (img) return img;
  const line = lineOf(id);
  if (line) return known.set(id, (img = picture(stopOf(line), max))).get(id)!;
  const item = itemOf(ZONE_PICTURE[id] ?? id);
  const plan = planOf(id);
  const p = plan ? plotPicture(plan, max) : item && "ground" in item ? groundPicture(item.ground) : spritePicture((item?.id ?? id.split("#")[0]) as SpriteKey, Number(id.split("#")[1] ?? 0));
  lut ??= buildLut({ hour: 12, season: "spring", tick: 0, snow: false, gloom: 0 });
  const step = Math.ceil(Math.max(p.w, p.h) / max);
  img = new ImageData(Math.floor(p.w / step), Math.floor(p.h / step));
  for (let y = 0; y < img.height; y++)
    for (let x = 0; x < img.width; x++) {
      const slot = p.slot(x * step, y * step);
      if (slot) img.data.set(lut.subarray(slot * 4, slot * 4 + 3), (y * img.width + x) * 4), (img.data[(y * img.width + x) * 4 + 3] = 255);
    }
  known.set(id, img);
  return img;
}

/** Draws one picture each frame, so opening the inventory never stalls the island. */
const queue: (() => void)[] = [];
let running = false;
export function later(work: () => void): () => void {
  queue.push(work);
  const run = () => {
    const start = performance.now();
    while (queue.length && performance.now() - start < 6) queue.shift()!();
    running = queue.length > 0;
    if (running) requestAnimationFrame(run);
  };
  if (!running) {
    running = true;
    requestAnimationFrame(run);
  }
  return () => {
    const i = queue.indexOf(work);
    if (i >= 0) queue.splice(i, 1);
  };
}
