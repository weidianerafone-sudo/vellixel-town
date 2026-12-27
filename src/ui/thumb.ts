import { itemOf, type GroundTool } from "../art/catalog";
import { UNIT } from "../art/iso";
import { buildLut } from "../art/palette";
import { getSprite, type SpriteKey } from "../art/registry";
import { bakeRegion, worldSize } from "../world/chunk";
import { Mat, type World } from "../world/types";

interface Picture {
  w: number;
  h: number;
  slot: (x: number, y: number) => number;
}

/** Zones show what grows in them. */
const ZONE_PICTURE: Record<string, string> = { "zone.home": "building.hut", "zone.shop": "building.market", "zone.work": "building.workshop", "zone.farm": "building.plot", "zone.none": "ground.grass" };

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

/** Picture of an item no larger than `max` pixels. Large ones keep every second or third pixel. */
export function picture(id: string, max: number): ImageData {
  let img = known.get(id);
  if (img) return img;
  const item = itemOf(ZONE_PICTURE[id] ?? id);
  const p = item && "ground" in item ? groundPicture(item.ground) : spritePicture((item?.id ?? id.split("#")[0]) as SpriteKey, Number(id.split("#")[1] ?? 0));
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
