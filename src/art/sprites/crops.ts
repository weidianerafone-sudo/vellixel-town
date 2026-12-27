import { hash } from "../noise";
import { FIRE, R } from "../palette";
import type { Pen } from "../piece";
import type { Draw, Family } from "./leisure";
import { board, GOLD, MANA, ROSE, WHITE, type World } from "./worlds";

/** Beds of vegetables and fruit, one tile each. Furrows run on into the next tile, so many beds make one field. */

const { floor, abs } = Math;

/**
 * One plant, seen from the front. l leaf, L its shade, k light leaf, s stem, and the fruit: a its body, A its shade, b its light, c a second colour.
 */
const PLANTS = {
  melon: ["...L.......", "..L.bbab.L.", "...baAbaA..", "..baAbaAbA.", ".LbaAbaAbA.", "..aAbaAbAL.", "...AaAaA..."],
  carrot: ["..k...k..", "k.l.k.l.k", ".l.lkl.l.", "..lLlLl..", "...LlL...", "...bac...", "...aaA..."],
  potato: ["...ww....", "..kll.w..", ".klLlkll.", ".lLllLlL.", "..LlLlL..", ".ba.L.ba.", ".aA...aA."],
  corn: ["....y....", "...yly...", "....l....", ".k..l..k.", "..l.lbl..", "..lllal..", ".k..Lal..", "..lblAL..", "...all...", "...aLl...", "...LL....", "...LL...."],
  cabbage: ["...kkk...", "..kbbbk..", ".kbaabbl.", ".laabaal.", ".lLaaaLl.", "..LlllL.."],
  pumpkin: ["....LL.....", ".ll..s.lkl.", "lLl.bbaA.l.", "..bbaabaA..", ".lbaAbaaAl.", "..aaAaaAA.L", "...AAAAA..."],
  eggplant: ["...kl....", "..kllLk..", ".klLllLl.", ".lLl.lLl.", "..ls..sL.", "..ba..ba.", "..aA..aA.", "...A..A.."],
  tomato: ["....s....", "..klsk...", ".kllsllk.", ".lbasLba.", "..aAslaA.", ".kLlsll..", ".bals.ba.", ".aAlsLaA.", "...Ls....", "....s...."],
  chilli: ["...k.k...", "..klllk..", ".klLlLlk.", ".lalLbal.", ".aAl.aAl.", ".A.Ls.A..", "...Ls...."],
  strawberry: ["..k.wk...", ".klllklk.", ".lLlLlLl.", ".baLl.ba.", ".aA.lbaA.", "....saA.."],
  radish: [".k..k..k.", ".l.kl.kl.", "..llLll..", "...lLl...", "...bbA...", "...bba...", "...bba..."],
  onion: ["..k...k..", "..l.k.l..", "..l.l.l.k", "..Ll.Ll.l", "...lLl.L.", "...bLa...", "..bbaaA..", "...aaA..."],
  tea: ["...kkkkk...", "..kklkklk..", ".klllkllll.", ".lLllLlLlL.", ".LlLLlLLLL.", "..LLLLLLL.."],
  yam: ["..cl..cl.", ".cLlcclLl", ".lLcLlLc.", "..lLlLlL.", ".ba.L.aA.", "..aA....."],
  bean: ["..k.s....", ".klls.k..", ".l.alkl..", "..lasla..", ".kLalsa..", ".l.blsak.", "..las.al.", ".kLall.b.", "..l.sl...", "....s...."],
  sunflower: ["...aba...", "..baaab..", ".baACAab.", ".aaCCCaa.", ".baACAaA.", "..Aaaab..", "...ALA...", "....l.k..", ".kl.lll..", "..llL....", "....L....", "....L...."],
} as const;
export type Crop = keyof typeof PLANTS;
/** These grow so large that two of them fill a tile. */
const WIDE = new Set<Crop>(["melon", "pumpkin"]);

type Tones = readonly [body: number, shade: number, light: number];
const ORANGE: Tones = [R.lamp[0], R.earth[2], R.lamp[1]];
const RED: Tones = [R.lacquer[2], R.lacquer[1], R.lacquer[3]];
const YELLOW: Tones = [R.lamp[1], R.lamp[0], R.lamp[2]];
const WHITES: Tones = [R.plaster[2], R.plaster[1], R.plaster[3]];
const DUSK: Tones = [R.tile[2], R.tile[1], R.tile[3]];
const PINK: Tones = [R.sakura[3], R.sakura[1], R.sakura[5]];
const BROWN: Tones = [R.wood[2], R.wood[1], R.wood[3]];
const LEAF: Tones = [R.foliage[2], R.foliage[0], R.foliage[4]];
const PALE: Tones = [R.crop[2], R.foliage[3], R.plaster[3]];
const GLOW: Tones = [MANA, R.tile[3], WHITE];
const SHINE: Tones = [GOLD, R.lamp[1], WHITE];
const BLOOM: Tones = [ROSE, R.sakura[2], WHITE];

/** What each world calls it, and the colour that it ripens to there. */
const GROWN: Record<Crop, readonly [name: string, tones: Tones][]> = {
  melon: [["Watermelons", [R.foliage[3], R.foliage[0], R.crop[2]]], ["Moon melons", DUSK], ["Cloud melons", PINK], ["Bubble melons", GLOW]],
  carrot: [["Carrots", ORANGE], ["Ghost carrots", WHITES], ["Dawn carrots", PINK], ["Coral carrots", RED]],
  potato: [["Potatoes", BROWN], ["Rune potatoes", GLOW], ["Puff potatoes", WHITES], ["Pebble potatoes", DUSK]],
  corn: [["Corn", YELLOW], ["Star corn", GLOW], ["Rainbow corn", PINK], ["Reef corn", ORANGE]],
  cabbage: [["Cabbages", PALE], ["Whispering cabbages", DUSK], ["Mist cabbages", WHITES], ["Kelp cabbages", PALE]],
  pumpkin: [["Pumpkins", ORANGE], ["Lantern pumpkins", SHINE], ["Sun pumpkins", YELLOW], ["Lava pumpkins", RED]],
  eggplant: [["Eggplants", DUSK], ["Dragon eggs", RED], ["Twilight eggplants", BLOOM], ["Ink eggplants", DUSK]],
  tomato: [["Tomatoes", RED], ["Ruby tomatoes", BLOOM], ["Lamp tomatoes", SHINE], ["Anemone tomatoes", PINK]],
  chilli: [["Chillies", RED], ["Salamander chillies", [FIRE[1], FIRE[0], FIRE[2]]], ["Lightning chillies", SHINE], ["Vent chillies", ORANGE]],
  strawberry: [["Strawberries", RED], ["Pixie berries", BLOOM], ["Snow berries", WHITES], ["Pearl berries", WHITES]],
  radish: [["White radishes", WHITES], ["Mandrakes", BROWN], ["Icicle radishes", GLOW], ["Salt radishes", PINK]],
  onion: [["Onions", BROWN], ["Weeping onions", DUSK], ["Bell onions", SHINE], ["Sea onions", GLOW]],
  tea: [["Tea bushes", LEAF], ["Witches' tea", LEAF], ["Dew tea", LEAF], ["Algae tea", LEAF]],
  yam: [["Sweet potatoes", PINK], ["Dream yams", BLOOM], ["Dusk yams", DUSK], ["Seabed yams", ORANGE]],
  bean: [["Bean vines", PALE], ["Giant's beans", GLOW], ["Star beans", SHINE], ["Pearl beans", WHITES]],
  sunflower: [["Sunflowers", YELLOW], ["Moonflowers", GLOW], ["Daybreak flowers", ORANGE], ["Starfish flowers", BLOOM]],
};
export const CROP_IDS = Object.keys(PLANTS) as Crop[];

const inkOf = (w: World, [a, A, b]: Tones): Record<string, number> => ({
  l: R.foliage[3], L: R.foliage[1], k: w === 1 ? R.foliage[4] : R.crop[2], s: R.wood[2], w: WHITE, y: R.lamp[1], c: w === 1 ? R.sakura[1] : ROSE, C: w === 1 ? R.wood[1] : R.tile[0], a, A, b,
});

const bed = (id: Crop): Draw => (p: Pen, w, v) => {
  // Two ridges with a furrow on both sides of each.
  const soil = w < 3 ? R.earth : R.sand;
  const [ridge, side, low] = w < 3 ? [soil[2], soil[1], R.bark[1]] : [soil[2], soil[1], soil[0]];
  p.field(-8, 8, -8, 8, (_x, y) => (((y + 8) % 8) > 1 && ((y + 8) % 8) < 7 ? 1 : 0), 1, (x, y) => {
    const q = (y + 8) % 8;
    if (q < 1) return low;
    if (q < 2 || q > 6) return side;
    return hash(x + v * 16, y, 7) > 0.86 ? side : ridge;
  });
  const ink = inkOf(w, GROWN[id][w - 1][1]);
  const spots: [number, number][] = WIDE.has(id) ? [[-4, -4], [5, -3], [-3, 4]] : [[-4, -4], [4, -4], [-4, 4], [4, 4]];
  spots.forEach(([x, y], i) => {
    const n = hash(i, v, 23);
    const [sx, sy] = p.at(x, y, 1);
    const wide = floor(PLANTS[id][0].length / 2);
    // Its shade on the ground.
    for (let q = 1 - wide; q < wide; q++) if (abs(q) < 4) p.c.set(sx + q, sy, low);
    const art = PLANTS[id] as readonly string[];
    board(p, n > 0.5 ? art : art.map((l) => [...l].reverse().join("")), ink, x, y, 1);
  });
};
export const cropsOf = (w: World): Family =>
  Object.fromEntries(CROP_IDS.map((id) => [id, { name: GROWN[id][w - 1][0], size: [1, 1], high: 24, draw: bed(id), bare: true, still: true }]));
