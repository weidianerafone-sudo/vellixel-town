import { isOver, trackLook, tracksOf, tubesOf } from "../world/rails";
import { UNIT } from "../art/iso";
import { buildLut } from "../art/palette";
import { getSprite } from "../art/registry";
import { bakeRegion, worldSize } from "../world/chunk";
import { applyEdit } from "../world/edit";
import { standing, toScreen, toTile } from "../world/place";
import type { Plan } from "../world/plans";
import { lay, quarterOf } from "../world/quarter";
import { Mat, type World } from "../world/types";

const known = new Map<string, ImageData>();
const luts = new Map<string, Uint8Array>();

/** A quarter as it looks when it is done, drawn from the real ground and the real buildings. */
export function planPicture(plan: Plan): ImageData {
  const old = known.get(plan.id);
  if (old) return old;
  const q = quarterOf(plan, false);
  const n = Math.max(q.w, q.d) + 12;
  const c = 6;
  const world: World = { size: n, mat: new Uint8Array(n * n).fill(plan.realm === "Cloud" ? Mat.Mint : plan.realm === "Magic" ? Mat.Violet : plan.realm === "Abyss" ? Mat.Seabed : Mat.Grass), level: new Uint8Array(n * n).fill(1), taken: new Uint8Array(n * n), objects: [] };
  const { edit } = lay(world, q, c, c);
  applyEdit(world, { ...edit, add: edit.add.map((o, id) => ({ ...o, id })) });
  const o = worldSize(n);
  const up = 14;
  // Trees at the corners reach past the ground.
  const side = 28;
  const [wide, high] = [(q.w + q.d) * UNIT + side * 2, ((q.w + q.d) * UNIT) / 2 + 84];
  const left = o.ox + (c - (c + q.d)) * UNIT - side;
  const top = o.oy + c * UNIT - up - 80;
  const { data } = bakeRegion(world, left, top, wide, high);
  const slots = new Uint8Array(wide * high);
  for (let y = 0; y < high; y++)
    for (let x = 0; x < wide; x++) {
      const t = toTile(x + left + 0.5, y + top + up + 0.5, o);
      if (t.x >= c && t.y >= c && t.x < c + q.w && t.y < c + q.d) slots[y * wide + x] = data[(y * wide + x) * 4];
    }
  const tracks = tracksOf(world);
  const tubes = tubesOf(world);
  const front = (a: World["objects"][number]) => {
    const { box } = standing(world, a);
    return box.x0 + box.y0 + box.x1 + box.y1 + (isOver(a.key) ? 1.5 : 0);
  };
  for (const a of [...world.objects].sort((a, b) => front(a) - front(b))) {
    const f = getSprite(a.key, a.key.startsWith("rail.") ? trackLook(world, tracks, tubes, a) : a.variant, a.facing).frames[0];
    const { at, lift } = standing(world, a);
    const p = toScreen(...at, o);
    const [x0, y0] = [p.x - f.ox - left, p.y - f.oy - lift - top];
    f.px.forEach((slot, i) => {
      const [x, y] = [x0 + (i % f.w), y0 + Math.floor(i / f.w)];
      if (slot && x >= 0 && y >= 0 && x < wide && y < high) slots[y * wide + x] = slot;
    });
  }
  const season = plan.realm === "Abyss" ? "deep" : "spring";
  const lut = luts.get(season) ?? buildLut({ hour: 12, season, tick: 0, snow: false, gloom: 0 });
  luts.set(season, lut);
  const img = new ImageData(wide, high);
  slots.forEach((slot, i) => {
    if (slot) img.data.set([lut[slot * 4], lut[slot * 4 + 1], lut[slot * 4 + 2], 255], i * 4);
  });
  known.set(plan.id, img);
  return img;
}
