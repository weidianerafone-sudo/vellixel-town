import { buildLut, R } from "../art/palette";
import { Mat, placeOf, type World } from "../world/types";

const W = 192;
const H = 96;

const GROUND: Record<Mat, number> = {
  [Mat.Water]: R.water[1], [Mat.Fresh]: R.water[3], [Mat.Sand]: R.sand[4], [Mat.Grass]: R.grass[3], [Mat.Paddy]: R.water[4], [Mat.Path]: R.sand[2],
  [Mat.Flag]: R.stone[3], [Mat.Gravel]: R.plaster[2], [Mat.Step]: R.stone[3], [Mat.Board]: R.wood[2], [Mat.Deck]: R.wood[3], [Mat.Moss]: R.foliage[3],
  [Mat.Rail]: R.earth[1], [Mat.Lane]: R.earth[3], [Mat.Grand]: R.stone[4], [Mat.Glowstep]: R.lacquer[2],
  [Mat.Crystal]: R.water[4], [Mat.Rune]: R.stone[3], [Mat.Star]: R.tile[1], [Mat.Cloud]: R.plaster[3], [Mat.Scale]: R.lacquer[1], [Mat.Root]: R.bark[2], [Mat.Mana]: R.tile[4],
  [Mat.Dust]: R.plaster[2], [Mat.Violet]: R.sakura[1], [Mat.Lume]: R.water[4], [Mat.Pool]: R.water[5], [Mat.Setts]: R.stone[2], [Mat.Asphalt]: R.tile[2], [Mat.Avenue]: R.tile[2], [Mat.Glide]: R.plaster[2], [Mat.Paver]: R.sand[2], [Mat.Ice]: R.water[4], [Mat.Ember]: R.lacquer[1], [Mat.Shell]: R.sand[3], [Mat.Rainbow]: R.lamp[1], [Mat.Gear]: R.wood[2],
  [Mat.Lava]: R.lacquer[2], [Mat.Frost]: R.plaster[3], [Mat.Coral]: R.sand[3], [Mat.CloudSea]: R.plaster[3], [Mat.Leaves]: R.earth[3], [Mat.Dry]: R.earth[3], [Mat.Snow]: R.plaster[3], [Mat.Court]: R.earth[3],
  // Above the clouds.
  [Mat.Feather]: R.plaster[3], [Mat.Dawn]: R.sand[3], [Mat.Prism]: R.sakura[4], [Mat.Zodiac]: R.tile[1], [Mat.Slate]: R.stone[2], [Mat.Puffs]: R.plaster[2], [Mat.Ribbon]: R.lacquer[3], [Mat.Moon]: R.tile[3], [Mat.Glass]: R.water[5], [Mat.Petals]: R.sakura[4], [Mat.Breeze]: R.water[5], [Mat.Aurora]: R.foliage[4], [Mat.Chime]: R.lamp[1],
  [Mat.Mint]: R.water[5], [Mat.Rose]: R.sakura[5], [Mat.Gilded]: R.lamp[2], [Mat.Storm]: R.stone[3], [Mat.Night]: R.tile[1], [Mat.Cotton]: R.plaster[2], [Mat.Rainpool]: R.water[3], [Mat.Dew]: R.foliage[4],
  // On the floor of the sea.
  [Mat.Nacre]: R.sand[4], [Mat.Tidal]: R.water[3], [Mat.Kelpway]: R.foliage[2], [Mat.Girder]: R.stone[3], [Mat.Porthole]: R.stone[4], [Mat.Basalt]: R.stone[1], [Mat.Ventway]: R.stone[0], [Mat.Pearled]: R.tile[2], [Mat.Barnacle]: R.stone[3], [Mat.Wreck]: R.wood[1], [Mat.Current]: R.water[1], [Mat.Bonewalk]: R.sand[3], [Mat.Abyssal]: R.tile[1],
  [Mat.Seabed]: R.sand[3], [Mat.Reefbed]: R.lacquer[3], [Mat.Meadow]: R.foliage[3], [Mat.Ooze]: R.tile[2], [Mat.Vents]: R.stone[0], [Mat.Brine]: R.foliage[3], [Mat.Kelpbed]: R.foliage[2], [Mat.Glowbed]: R.water[2],
};

const dot = (key: string) =>
  key === "tree.sakura" ? R.sakura[3] : key.startsWith("tree.") ? R.foliage[1] : key.startsWith("building.") ? R.lacquer[2] : key.startsWith("light.") ? R.lamp[1] : 0;

/** Draws the island as a small map and returns it as a data URL. */
export function minimap(world: World): string {
  const n = world.size;
  const slots = new Uint8Array(W * H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const [sum, diff] = [((y + 0.5) / H) * 2 * n, (((x + 0.5) / W) * 2 - 1) * n];
      const [i, j] = [Math.floor((sum + diff) / 2), Math.floor((sum - diff) / 2)];
      if (i < 0 || j < 0 || i >= n || j >= n) continue;
      const k = j * n + i;
      const m = world.mat[k];
      slots[y * W + x] = m === Mat.Grass ? R.grass[Math.min(5, 2 + world.level[k])] : GROUND[m as Mat];
    }
  for (const o of world.objects) {
    const slot = dot(o.key);
    if (slot) slots[Math.floor(((o.x + o.y) / (2 * n)) * H) * W + Math.floor(((o.x - o.y) / n + 1) * (W / 2))] = slot;
  }
  const lut = buildLut({ hour: 12, season: ((p) => (p === "moon" || p === "sky" || p === "deep" ? p : "spring" as const))(placeOf(world)), tick: 0, snow: false, gloom: 0 });
  const img = new ImageData(W, H);
  slots.forEach((slot, p) => slot && img.data.set([lut[slot * 4], lut[slot * 4 + 1], lut[slot * 4 + 2], 255], p * 4));
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  c.getContext("2d")!.putImageData(img, 0, 0);
  return c.toDataURL("image/png");
}
