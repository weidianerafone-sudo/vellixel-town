import type { Realm } from "../art/catalog";
import { PLOTS } from "./plots";

/** Ready-made quarters to put down in one go, or to learn from. Tiles count from the top corner of the quarter. */

export interface Plan {
  id: string;
  label: string;
  about: string;
  /** Why it works, for whoever wants to build something like it. */
  tip: string;
  realm: Realm;
  size: [w: number, d: number];
  /** What the roads and the open squares are made of on a free island, and the road of a town. */
  road: string;
  square: string;
  way: "ground.path" | "ground.flag";
  /** Rectangles, a later one over an earlier one: = road, + square, ~ water, p paddy, and H S W F for the zones of a town. */
  ground: string;
  /** What stands there in every game: key x y [facing] [variant]. */
  things: string;
  /** What the player puts there on a free island only. In a town people build in the zones, and make them look like this. */
  houses: string;
  /** Has no use in a town. */
  free?: true;
  /** A whole district with many zones, which the list shows first. */
  big?: true;
}

/** The same thing a number of times, each a step further. */
const row = (n: number, key: string, x: number, y: number, dx: number, dy: number, facing = 0) => Array.from({ length: n }, (_, i) => `${key} ${x + dx * i} ${y + dy * i} ${facing} ${i}`).join("; ");
const all = (...parts: string[]) => parts.join("; ");

/** Quarters that every world builds in its own way: a park to have fun in, a station and a place for festivals. */
const everywhere = (n: 1 | 2 | 3 | 4, realm: Realm, road: string, square: string): Plan[] => [
  {
    id: `funpark${n}`, label: "Amusement park", about: "A zoo, a water park, a ranch and restaurants around one crossing", tip: "Four kinds of fun, one for each corner. All of them bring things for the collection.",
    realm, size: [20, 17], road, square, way: "ground.path", free: true,
    ground: "+ 0 0 20 17; = 9 0 2 17; = 0 8 20 2",
    things: all(`festival.${n}.banner 8 7`, `festival.${n}.banner 11 7`, `festival.${n}.banner 8 10`),
    houses: all(
      `zoo.${n}.zoo 0 0`, `zoo.${n}.booth 1 7`, `zoo.${n}.feeder 5 7`,
      `waterpark.${n}.spiral 11 0`, `waterpark.${n}.funnel 14 0`, `waterpark.${n}.bucket 18 0`, `waterpark.${n}.pool 11 4`, `waterpark.${n}.jets 15 4`, `waterpark.${n}.sunbeds 18 3`, `waterpark.${n}.sunbeds 18 5 0 1`, `waterpark.${n}.gate 14 7`,
      `ranch.${n}.barn 0 10`, `ranch.${n}.stable 4 10`, `ranch.${n}.paddock 0 14`, `ranch.${n}.coop 4 14`, `ranch.${n}.silo 6 14`,
      `dining.${n}.sushi 11 10`, `dining.${n}.steak 14 10`, `dining.${n}.stew 17 10`, `dining.${n}.icecream 11 14`, `dining.${n}.coffee 14 14`, `dining.${n}.dessert 17 14`),
  },
  {
    id: `funfair${n}`, label: "Funfair", about: "Rides around an open square, with a gate and sweets", tip: "Tall rides at the back and low ones in front: then all of them can be seen.",
    realm, size: [20, 18], road, square, way: "ground.path", free: true,
    ground: "+ 0 0 20 18; = 0 17 20 1",
    things: all(row(3, `festival.${n}.banner`, 1, 16, 2, 0), row(4, `festival.${n}.banner`, 12, 16, 2, 0)),
    houses: all(
      `rides.${n}.wheel 0 0`, `rides.${n}.coaster 6 0`, `rides.${n}.drop 14 0`, `rides.${n}.swings 17 0`, `rides.${n}.ship 0 3`, `rides.${n}.ghosts 15 4`,
      `rides.${n}.circus 0 6`, `rides.${n}.carousel 6 7`, `rides.${n}.cups 11 7`, `rides.${n}.flume 15 8`, `rides.${n}.bumpers 0 11`, `rides.${n}.planes 5 12`, `rides.${n}.helter 9 12`, `rides.${n}.maze 12 12`, `rides.${n}.arcade 17 13`,
      `rides.${n}.floss 1 15`, `rides.${n}.balloons 10 15`, `rides.${n}.prizes 17 15`, `rides.${n}.gate 8 16`),
  },
  {
    id: `ring${n}`, label: "Station square", about: "A train line above the streets runs around shops and a station", tip: "Track that closes into a ring never makes the train turn back. Two tiles of road below keep the way free.",
    realm, size: [22, 16], road, square, way: "ground.path", free: true,
    ground: "= 0 0 22 16; + 2 2 18 12; = 10 3 2 11; = 2 7 18 2",
    things: all(row(8, `rail.${n}`, 1, 1, 1, 0), row(9, `rail.${n}`, 12, 1, 1, 0), row(12, `rail.${n}`, 1, 2, 0, 1), row(12, `rail.${n}`, 20, 2, 0, 1), row(20, `rail.${n}`, 1, 14, 1, 0), `transit.${n}.station 9 1`),
    houses: all(
      `transit.${n}.hall 3 3`, `transit.${n}.stand 6 4`, `transit.${n}.shelter 13 3`, `transit.${n}.tower 18 3`, `dining.${n}.cart 13 5`, `dining.${n}.tea 16 4`,
      `dining.${n}.bakery 2 10`, `dining.${n}.ramen 6 10`, `dining.${n}.bento 13 10`, `dining.${n}.juice 17 10`, `dining.${n}.picnic 17 11`, `festival.${n}.flowers 3 13`, `festival.${n}.flowers 14 13`),
  },
  {
    id: `fairground${n}`, label: "Festival ground", about: "Stalls, a stage and a fire for the nights of the festival", tip: "Leave the middle open, so that visitors can walk between the stalls.",
    realm, size: [18, 14], road, square, way: "ground.path", free: true,
    ground: "+ 0 0 18 14; = 8 3 2 10",
    things: all(`festival.${n}.stage 7 0`, `festival.${n}.arch 7 13`, row(3, `festival.${n}.banner`, 7, 5, 0, 3), row(3, `festival.${n}.banner`, 10, 5, 0, 3)),
    houses: all(
      `festival.${n}.launcher 1 1`, `festival.${n}.rockets 4 1`, `festival.${n}.confetti 5 1`, `festival.${n}.launcher 15 1`, `festival.${n}.rockets 13 1`,
      `festival.${n}.food 1 5`, `festival.${n}.mask 4 5`, `festival.${n}.game 1 8`, `festival.${n}.fish 4 8`, `festival.${n}.tent 1 10`, `festival.${n}.drum 5 11`,
      `festival.${n}.costume 12 5`, `festival.${n}.photo 15 5`, `festival.${n}.wheel 12 8`, `festival.${n}.beast 15 8`, `festival.${n}.bonfire 11 11`, `festival.${n}.tent 14 10`),
  },
];

/** What fills a zone on a free island: something of four tiles and something of three, in the manner of each world. */
const FILL: Record<"H" | "S" | "W" | "F", [four: string, three: string][]> = {
  H: [["building.villa", "building.house"], ["building.treehouse", "building.treehouse"], ["cloud.1.villa", "cloud.1.house"], ["deep.1.villa", "deep.1.house"]],
  S: [["building.store", "building.teahouse"], ["building.bazaar", "building.dragoninn"], ["cloud.1.store", "cloud.1.teahouse"], ["deep.1.store", "deep.1.teahouse"]],
  W: [["building.mill", "building.storehouse"], ["building.forge", "building.alchemy"], ["cloud.1.mill", "cloud.1.storehouse"], ["deep.1.mill", "deep.1.storehouse"]],
  F: [["building.farm", "building.plot"], ["building.glasshouse", "building.glasshouse"], ["cloud.1.farm", "cloud.1.plot"], ["deep.1.farm", "deep.1.plot"]],
};
const TREES = [["tree.sakura", "tree.pine", "tree.maple"], ["tree.star", "tree.crystal", "tree.lantern"], ["tree.cloudtree", "tree.feathertree", "tree.dawncherry"], ["tree.kelptree", "tree.pearltree", "tree.fancoral"]];
/** Blocks of ten by eight between streets, so that every plot touches a road and nothing is left over. */
const [BW, BD] = [10, 8];
/** Blocks with services, for towns of every rank, for a village, and for a city. */
const CENTRES: Record<string, (n: number) => string[]> = {
  a: (n) => [`care.${n}.spring 0 0`, ...[2, 4, 6, 8].map((x) => `${TREES[n - 1][0]} ${x} 0 0 ${x}`), ...[1, 5, 8].map((x) => `${TREES[n - 1][1]} ${x} 7 0 ${x}`), `festival.${n}.banner 3 4`, `festival.${n}.banner 6 4`],
  b: (n) => [`care.${n}.spring 0 0`, `care.${n}.hall 3 0`, `care.${n}.policebox 8 0`, `care.${n}.pharmacy 8 2`, `care.${n}.prayer 0 5`, `care.${n}.library 6 5`, `${TREES[n - 1][0]} 4 5`, `${TREES[n - 1][2]} 4 7`],
  c: (n) => [`care.${n}.firehouse 0 0`, `care.${n}.kinder 5 0`, `care.${n}.spring 8 0`, `care.${n}.recycling 0 5`, `care.${n}.pharmacy 5 6`, `care.${n}.policebox 8 6`, `${TREES[n - 1][0]} 8 3`, `${TREES[n - 1][2]} 0 3`, `${TREES[n - 1][1]} 5 4`],
};

/** A district out of a plan of letters: H homes, S shops, W workshops, F farms, p paddies, and a b c for blocks with services. */
function district(n: 1 | 2 | 3 | 4, realm: Realm, road: string, square: string, id: string, label: string, about: string, tip: string, rows: string[]): Plan {
  const [cols, lines] = [rows[0].length, rows.length];
  // One row of trees all around, a street at the edge, and streets of two rows between the blocks.
  const [x0, y0] = [(i: number) => 2 + i * (BW + 2), (j: number) => 2 + j * (BD + 2)];
  const [w, d] = [x0(cols) - 2 + 2, y0(lines) - 2 + 2];
  const ground = [`= 1 1 ${w - 2} ${d - 2}`];
  const [things, houses]: [string[], string[]] = [[], []];
  rows.forEach((row, j) => [...row].forEach((c, i) => {
    const [x, y] = [x0(i), y0(j)];
    const put = (list: string[], part: string) => { const [key, a, b, ...rest] = part.split(" "); list.push([key, x + Number(a), y + Number(b), ...rest].join(" ")); };
    if (CENTRES[c]) {
      ground.push(`+ ${x} ${y} ${BW} ${BD}`);
      for (const part of CENTRES[c](n)) put(things, part);
      return;
    }
    ground.push(`${c} ${x} ${y} ${BW} ${BD}`);
    const fill = FILL[c as "H"]?.[n - 1];
    if (!fill) return;
    // Homes need water within reach.
    const water = c === "H";
    if (water) {
      ground.push(`. ${x} ${y} 2 2`);
      put(things, `care.${n}.spring 0 0`);
    }
    for (const low of [0, 1]) {
      let at = 0;
      [0, 1, 2].forEach((q) => {
        const four = q === (i + j + low) % 3;
        const wide = four && !(n === 2 && c !== "S");
        if (water && !low && !q) put(houses, `${TREES[n - 1][0]} 2 0 0 ${i}`);
        else put(houses, `${fill[four ? 0 : 1]} ${at} ${low ? (wide ? 4 : 5) : 0} 0 ${i * 5 + j * 3 + q + low}`);
        at += four ? 4 : 3;
      });
    }
  }));
  const trees = TREES[n - 1];
  for (let x = 0, q = 0; x < w; x += 3, q++) for (const y of [0, d - 1]) things.push(`${trees[(q + (y ? 1 : 0)) % 3]} ${x} ${y} 0 ${q}`);
  for (let y = 3, q = 0; y < d - 1; y += 3, q++) for (const x of [0, w - 1]) things.push(`${trees[(q + (x ? 1 : 0)) % 3]} ${x} ${y} 0 ${q}`);
  return { id: `${id}${n}`, label, about, tip, realm, size: [w, d], road, square, way: "ground.path", ground: ground.join("; "), things: things.join("; "), houses: houses.join("; "), big: true };
}

const districts = (n: 1 | 2 | 3 | 4, realm: Realm, road: string, square: string): Plan[] => [
  ["hamlet", "Instant village", "Homes, shops, farms and a small square in one go", "Four blocks are enough to begin: homes bring people, and shops and farms give them work.", ["HS", "aF"]],
  ["estate", "Housing estate", "Blocks of homes around a square with everything they need, and fields to feed them", "Homes grow when water, a doctor, a school and a place to pray are close. Here all of it stands in the middle.", ["HHS", "HbH", "FHp"]],
  ["mall", "Shopping district", "Shops on wide streets, with homes behind them", "Shops need people who live nearby. One block of homes for two of shops keeps the streets full.", ["SHS", "SbS", "HSH"]],
  ["works", "Factory district", "Workshops and storehouses with a fire station and clean streets", "Dirt stays among the workshops, and the fire station is only a corner away.", ["WWW", "WcW"]],
  ["fields", "Farm belt", "Farms and paddies for a hungry town", "Farms work the paddies next to them, and the families live at the edge.", ["pFp", "FaF", "HpH"]],
  ["whole", "Complete town", "Homes, shops, workshops and services for hundreds of people", "Shops in the middle, work at one end, homes all around: short ways, and quiet nights.", ["HHSH", "SbcH", "FpHW"]],
  ["giant", "Giant city", "Sixteen blocks at once: the fastest way to a great town", "Four quarters, each with its own shops, share two centres. Nobody walks far, so the roads stay free.", ["HSHH", "HbSH", "SHcW", "FpHF"]],
].map(([id, label, about, tip, rows]) => district(n, realm, road, square, id as string, label as string, about as string, tip as string, rows as string[]));

const HAND_MADE: Plan[] = [
  {
    id: "village", label: "First village", about: "Homes, a field, rice and a small market around one crossing", tip: "Every plot touches the road, and the well stands where all homes reach it.",
    realm: "Japanese", size: [15, 13], road: "ground.path", square: "ground.step", way: "ground.path",
    ground: "H 1 1 6 5; H 8 1 6 5; F 1 7 6 5; S 11 7 3 5; p 8 7 3 5; = 0 6 15 1; = 7 0 1 13",
    things: all("decor.well 14 5", "decor.hokora 0 5", "light.post 0 7", "light.post 14 7", "tree.sakura 0 0", "tree.sakura 14 0", "tree.pine 0 12", "tree.sakura 14 12", "tree.pine 0 9", "nature.azalea 0 2 0 1", "nature.azalea 14 2"),
    houses: all("building.house 1 3 0 1", "building.house 4 3 0 4", "building.hut 1 1 0 2", "building.hut 4 1 0 6", "building.cottage 8 3 0 2", "building.hut 12 4 0 9", "building.hut 9 1 0 12", "building.hut 12 1 0 3", "building.farm 1 7 0 1", "nature.vegetables 5 7", "nature.vegetables 5 9 0 1", "building.teahouse 11 7 0 3", "building.market 11 10 0 5"),
  },
  {
    id: "market", label: "Market street", about: "Shops on both sides of a wide street with lanterns and cherry trees", tip: "Shops face each other across a road of two tiles, so it never gets crowded. Homes belong one row behind.",
    realm: "Japanese", size: [20, 13], road: "ground.flag", square: "ground.gravel", way: "ground.flag",
    ground: "= 0 5 20 2; S 1 1 18 4; S 1 7 18 4",
    things: all("building.smalltorii 0 5 1", "building.smalltorii 19 5 1", "light.post 0 4", "light.post 0 7", "light.post 19 4", "light.post 19 7", "decor.banner 0 3 0 1", "decor.banner 19 8 0 2", "decor.well 0 9", "decor.trashbin 19 3", row(7, "tree.sakura", 1, 12, 3, 0), "tree.sakura 2 0", "tree.pine 6 0", "tree.sakura 9 0", "tree.sakura 13 0", "tree.pine 17 0", "decor.bench 4 11"),
    houses: all("building.store 1 1 0 1", "building.teahouse 5 2 0 2", "building.ramen 8 3 0 4", "building.store 10 1 0 5", "building.teahouse 14 2 0 7", "building.ramen 17 3 0 8", "building.teahouse 1 7 0 9", "building.ramen 4 7 0 11", "building.ramen 6 7 0 14", "building.teahouse 8 7 0 12", "building.market 11 7 0 3", "building.market 11 9 0 6", "building.store 13 7 0 9", "building.ramen 17 7 0 17", "building.market 8 1 0 8", "building.market 17 1 0 2", "building.market 4 9 0 10", "building.market 6 9 0 12", "building.market 17 9 0 15"),
  },
  {
    id: "school", label: "School quarter", about: "School, doctor, bath and a park between good homes", tip: "One school, one doctor and one bath in the middle look after every home around them.",
    realm: "Japanese", size: [20, 17], road: "ground.flag", square: "ground.gravel", way: "ground.flag",
    ground: "= 0 7 20 1; = 9 7 1 10; H 15 2 5 5; H 10 8 9 8; H 0 13 9 4",
    things: all("building.school 0 4", "decor.playground 4 5", "building.clinic 8 4", "building.bathhouse 11 4", "building.park 0 8", "building.gazebo 6 9", "decor.well 14 6", "decor.well 8 12", "light.post 7 6", "light.post 14 4", "light.post 19 8", row(7, "tree.sakura", 0, 1, 2, 0), "tree.maple 5 3", "tree.maple 7 3", "tree.pine 5 8", "tree.pine 8 8", "nature.hydrangea 5 12", "nature.hydrangea 6 12 0 1", "decor.fence 1 3", "decor.fence 2 3", "decor.fence 3 3"),
    houses: all("building.villa 15 3 0 2", "building.villa 10 8 0 5", "building.townhouse 14 8 0 7", "building.hut 17 8 0 4", "building.hut 17 10 0 14", "building.townhouse 10 12 0 12", "building.villa 13 12 0 9", "building.hut 17 12 0 21", "building.hut 17 14 0 30", "building.cottage 0 13 0 4", "building.house 4 13 0 8", "building.hut 7 13 0 11", "building.hut 7 15 0 16"),
  },
  {
    id: "temple", label: "Temple grounds", about: "Torii, a long path of lanterns, a temple and a pond", tip: "Everything is the same on both sides of the path, so the eye goes straight to the temple.",
    realm: "Japanese", size: [22, 20], road: "ground.flag", square: "ground.gravel", way: "ground.flag",
    ground: "= 10 7 2 13; = 7 8 8 1; ~ 14 11 6 5",
    things: all("building.temple 8 1", "building.shrine 2 3", "building.bell 17 4", "building.torii 9 18", "building.smalltorii 10 11", "decor.bridge 14 13", "decor.basin 7 9", "decor.taiko 7 7", "decor.offering 14 7", row(4, "decor.lantern", 9, 10, 0, 2), row(4, "decor.lantern", 12, 10, 0, 2), row(4, "tree.sakura", 7, 12, 0, 2), row(3, "tree.maple", 4, 9, 0, 3), row(3, "tree.sakura", 1, 9, 0, 3), "nature.lotus 15 11", "nature.lotus 18 12 0 1", "nature.lotus 16 15 0 2", row(4, "tree.cedar", 0, 0, 2, 0), row(3, "tree.cedar", 16, 0, 2, 0), "tree.cedar 21 3", "tree.cedar 21 7", "tree.willow 13 17", "tree.willow 20 17", "tree.pine 16 17", "nature.iris 20 10", "nature.iris 20 12 0 1", "decor.kitsune 9 9", "decor.jizo 2 18", "decor.jizo 3 18 0 1", "decor.jizo 4 18 0 2"),
    houses: "",
  },
  {
    id: "pagoda", label: "Pagoda in the lake", about: "A pagoda on an island, with a red bridge and blossoms all around", tip: "Water keeps the space around a landmark free, and one bridge makes it special.",
    realm: "Japanese", size: [16, 18], road: "ground.flag", square: "ground.step", way: "ground.flag",
    ground: "~ 2 2 12 12; . 5 5 6 6; = 0 17 16 1; = 7 15 2 2; . 2 2 1 1; . 13 2 1 1; . 2 13 1 1; . 13 13 1 1",
    things: all("building.pagoda 6 5", "decor.bridge 7 10 1", "decor.lantern 5 10", "decor.lantern 10 10", "decor.lantern 6 15", "decor.lantern 9 15", "tree.pine 5 5", "tree.maple 10 5", "tree.maple 5 8", "tree.pine 10 8", row(7, "tree.sakura", 0, 1, 0, 2), row(7, "tree.sakura", 15, 1, 0, 2), row(6, "tree.sakura", 2, 0, 2, 0), "building.gazebo 1 15", "building.gazebo 13 15", "nature.lotus 3 4", "nature.lotus 4 11 0 1", "nature.lotus 12 6 0 2", "nature.lotus 11 12 0 3", "nature.lotus 7 3", "nature.iris 4 15", "nature.iris 11 15 0 1"),
    houses: "",
  },
  {
    id: "craft", label: "Craft quarter", about: "Workshops and storehouses, with guards and clean streets", tip: "Workshops make dirt, so they keep to themselves, with a waste yard close by and trees around.",
    realm: "Japanese", size: [18, 14], road: "ground.path", square: "ground.gravel", way: "ground.path",
    ground: "= 0 6 18 1; = 8 6 1 8; W 1 2 13 4; W 9 7 8 6; W 1 7 7 4",
    things: all("building.granary 15 4", "building.wasteyard 1 12", "building.watchhouse 5 12", "building.bell 15 1", "decor.well 0 5", "decor.well 17 7", "light.post 14 5", "light.post 0 7", "light.post 17 5", "decor.cart 15 13", "decor.firewood 9 13", "decor.sake 12 13", row(7, "tree.pine", 0, 0, 2, 0), "tree.cedar 0 10", "tree.cedar 17 10"),
    houses: all("building.mill 1 2 0 1", "building.storehouse 5 3 0 3", "building.workshop 8 4 0 5", "building.storehouse 11 3 0 8", "building.workshop 8 2 0 12", "building.workshop 1 7 0 9", "building.storehouse 5 7 0 11", "building.workshop 1 9 0 15", "building.mill 9 7 0 5", "building.storehouse 13 7 0 16", "building.workshop 9 11 0 18", "building.workshop 13 11 0 21"),
  },
  {
    id: "castle", label: "Castle and moat", about: "A keep behind water, with the houses of its people at its feet", tip: "The road leads straight to the keep, and the town grows along the road in front of the moat.",
    realm: "Japanese", size: [22, 24], road: "ground.flag", square: "ground.gravel", way: "ground.flag",
    ground: "~ 2 1 18 15; . 5 4 12 9; = 10 11 2 13; = 0 18 22 1; H 0 19 10 5; H 12 19 10 5",
    things: all("building.castle 8 4", "building.smalltorii 10 13", "decor.lantern 9 12", "decor.lantern 12 12", row(4, "decor.plaster", 5, 12, 1, 0), row(4, "decor.plaster", 13, 12, 1, 0), "tree.pine 5 5", "tree.sakura 6 8", "tree.sakura 6 10", "tree.pine 16 5", "tree.sakura 15 8", "tree.sakura 15 10", "nature.lotus 3 3", "nature.lotus 18 6", "nature.lotus 4 14", "nature.lotus 16 14", row(5, "tree.sakura", 0, 16, 2, 0), row(5, "tree.sakura", 13, 16, 2, 0), row(5, "tree.pine", 0, 1, 0, 3), row(5, "tree.pine", 21, 1, 0, 3), "decor.well 9 17", "decor.well 12 17", "decor.hokora 0 17", "light.post 21 17"),
    houses: all("building.villa 0 19 0 3", "building.townhouse 4 19 0 6", "building.house 7 19 0 9", "building.townhouse 12 19 0 14", "building.villa 15 19 0 11", "building.house 19 19 0 15", "building.hut 7 22 0 5", "building.hut 19 22 0 17"),
  },
  {
    id: "farmland", label: "Rice country", about: "Paddies, farms, a granary and a windmill", tip: "Paddies feed the town and the farms work them. Keep them next to each other, with a granary for the winter.",
    realm: "Japanese", size: [20, 16], road: "ground.path", square: "ground.step", way: "ground.path",
    ground: "p 1 1 8 6; p 11 8 8 6; F 11 2 5 5; F 1 8 8 5; = 0 7 20 1; = 9 0 1 16; H 1 13 8 3",
    things: all("building.windmill 16 4", "building.granary 17 1", "decor.well 10 6", "decor.scarecrow 0 3", "decor.scarecrow 10 11", "decor.rice 10 8", "decor.rice 10 9", "light.post 10 13", "tree.ginkgo 0 0", "tree.ginkgo 19 15", "tree.willow 11 0", "tree.willow 14 0", "tree.pine 19 8", "nature.sunflower 12 15", "nature.sunflower 14 15 0 1", "nature.sunflower 16 15 0 2", "tree.pine 0 14"),
    houses: all("building.estate 11 3 0 2", "building.farm 1 8 0 4", "building.plot 5 8 0 6", "building.cottage 1 13 0 6", "building.house 5 13 0 12"),
  },
  {
    id: "neon", label: "Neon crossing", about: "Towers, neon signs and cars around a great crossing", tip: "The highest buildings stand at the corners of the crossing, and lower ones fill the sides.",
    realm: "Japanese", size: [22, 20], road: "ground.asphalt", square: "ground.paver", way: "ground.flag", free: true,
    ground: "+ 0 0 22 20; = 0 9 22 2; = 10 0 2 20",
    things: all("light.signal 9 8", "light.signal 12 11", "light.neon 6 8", "light.neon 15 8 0 1", "light.neon 4 11 0 2", "light.neon 18 11", "decor.vending 0 8", "decor.vending 1 8 0 1", "decor.phonebox 21 11", "light.string 17 19"),
    houses: all("ages.3.store 6 4", "ages.3.compound 1 0 0 3", "ages.3.teahouse 0 5 0 2", "ages.2.theatre 12 4", "ages.3.store 18 4 0 4", "building.radiotower 13 0", "ages.3.villa 18 0 0 5", "ages.3.townhouse 6 0 0 2", "ages.2.store 6 12 0 5", "ages.2.ramen 4 12 0 3", "ages.2.ramen 2 12 0 6", "ages.2.teahouse 0 14 0 5", "ages.3.compound 4 16 0 7", "ages.3.store 12 12 0 8", "ages.3.ramen 16 12 0 4", "ages.2.ramen 18 12 0 9", "ages.3.ramen 20 12 0 8", "ages.3.compound 17 14 0 9", "building.wheel 12 16", "people.ride3 3 9", "people.ride3 7 10 0 2", "people.ride3 15 9 0 4", "people.ride3 19 10 0 5", "people.ride3 10 4 1 6", "people.ride3 11 16 1 3", "people.youth 9 11", "people.office 12 8 0 2", "people.clerk 5 11 0 1", "ages.3.lamp 3 8", "ages.3.lamp 8 11", "ages.3.lamp 13 8", "ages.3.lamp 16 11", "ages.3.lamp 20 8"),
  },
  {
    id: "future", label: "City of tomorrow", about: "Glowing towers, maglev, gardens of light and a rocket", tip: "One colour of light holds it together, and the open square in the middle lets the towers shine.",
    realm: "Japanese", size: [22, 20], road: "ground.glide", square: "ground.paver", way: "ground.flag", free: true,
    ground: "+ 0 0 22 20; = 0 10 22 2; = 7 0 1 20; ~ 9 13 4 3",
    things: all("light.floating 9 13", "light.floating 12 15 0 1", "light.floating 11 14"),
    houses: all("building.rocket 8 4", "tower.1.eye 1 0", "tower.1.lift 1 5 0 1", "tower.1.sail 9 0", "tower.1.spiral 13 0 0 1", "tower.1.wave 18 0 0 2", "tower.1.neon 13 4 0 1", "tower.1.pods 19 5", "tower.1.isle 1 13", "tower.1.rings 9 16", "tower.1.needle 14 16", "tower.1.grove 17 15 0 1", "ages.5.station 14 12", "ages.5.teahouse 18 12 0 6", "ages.5.lamp 6 9", "ages.5.lamp 8 9", "ages.5.lamp 6 12", "ages.5.lamp 8 12", "ages.5.lamp 13 12", "ages.5.lamp 21 9", "people.ride4 3 10", "people.ride4 11 11 0 3", "people.ride4 18 10 0 5", "people.robot 13 11 0 1", "people.nova 10 12 0 2", "people.nova 0 9 0 4"),
  },
  {
    id: "fairy", label: "Fairy village", about: "Mushroom houses around the world tree, with springs and glowing lamps", tip: "The tree is the middle, and every path leads around it.",
    realm: "Magic", size: [20, 19], road: "ground.root", square: "ground.glowstep", way: "ground.path",
    ground: "H 0 1 6 6; H 14 1 6 6; H 0 11 6 7; H 14 11 6 7; = 6 0 1 19; = 13 0 1 19; = 0 8 20 1; = 6 15 8 1; . 7 8 6 1",
    things: all("building.worldtree 7 3", "decor.manafountain 9 10", "decor.fairyring 7 13", "decor.fairyring 11 13", "building.fairypavilion 9 13", "light.cap 7 9", "light.cap 12 9", "light.jar 7 12", "light.jar 12 12", "light.orb 7 2", "light.orb 12 2", "nature.glowcap 0 7", "nature.glowcap 3 9 0 2", "nature.glowcap 17 9 0 3", "nature.moonflower 1 9", "nature.starbloom 19 9", "nature.glowbell 15 9", "nature.starbloom 5 10", "tree.moon 7 0", "tree.moon 12 0", "tree.spirit 0 10", "tree.spirit 19 10", "tree.giantcap 8 17", "tree.giantcap 11 17", "tree.lantern 2 0", "tree.lantern 17 0", "nature.manaspring 9 17", "decor.runestone 14 9", "building.spiritshrine 5 9"),
    houses: all("building.treehouse 0 1 0 2", "building.shroom 3 1 0 1", "building.shroom 3 4 0 4", "building.shroom 0 5 0 7", "building.treehouse 14 1 0 5", "building.shroom 17 1 0 9", "building.pumpkinhouse 17 4", "building.shroom 14 5 0 12", "building.shroom 0 11 0 14", "building.teapothouse 3 11", "building.treehouse 0 14 0 8", "building.shroom 4 14 0 17", "building.shroom 14 11 0 18", "building.witchhut 17 11", "building.treehouse 14 14 0 11", "building.shroom 17 14 0 20"),
  },
  {
    id: "startemple", label: "Star temple", about: "A temple of stars with an arch, guardians and dancing planets", tip: "Pairs of guardians and lamps along the road make even a small temple look great.",
    realm: "Magic", size: [18, 18], road: "ground.star", square: "ground.rune", way: "ground.path",
    ground: "= 8 6 2 12; = 3 9 12 1; + 6 6 6 3; = 8 6 2 3",
    things: all("building.magictemple 7 1", "building.orrery 2 4", "building.stonecircle 13 3", "building.guardian 5 7", "building.guardian 11 7", "building.staraltar 3 11", "building.wishwell 13 11", "decor.glowpond 2 14", "decor.glowpond 13 14", row(4, "light.star", 7, 10, 0, 2), row(4, "light.star", 10, 10, 0, 2), row(3, "tree.star", 5, 11, 0, 2), row(3, "tree.star", 12, 11, 0, 2), "tree.crystal 0 0", "tree.crystal 3 0", "tree.crystal 14 0", "tree.crystal 17 0", "nature.crystal 5 2 0 1", "nature.crystal 12 2 0 3", "decor.telescope 5 5", "decor.armillary 12 5", "nature.starbloom 0 9", "nature.starbloom 17 9"),
    houses: "building.crystalarch 7 17",
  },
  {
    id: "academy", label: "Academy of magic", about: "School, library, mage tower and a yard with a clock", tip: "Four large buildings around one yard feel like a school at once.",
    realm: "Magic", size: [20, 18], road: "ground.rune", square: "ground.star", way: "ground.path", free: true,
    ground: "+ 5 6 10 7; = 9 13 2 5; = 0 9 5 1; = 15 9 5 1",
    things: all("decor.manafountain 9 8", "building.magetower 2 2", "building.magetower 16 2", "building.orrery 1 5", "building.guardian 7 13", "building.guardian 11 13", "decor.spellbook 6 7", "decor.crystalball 13 7", "decor.telescope 6 11", "decor.magebanner 8 6", "decor.magebanner 11 6", "light.orb 5 6", "light.orb 14 6", "light.orb 5 12", "light.orb 14 12", row(3, "light.mana", 8, 15, 0, 1), "decor.herbbed 12 15", "decor.herbbed 14 15", "tree.coil 0 0", "tree.coil 5 0", "tree.coil 14 0", "tree.coil 19 0", "tree.moon 6 16", "tree.moon 12 17"),
    houses: all("building.magicschool 7 1", "building.library 0 11", "building.clocktower 16 6", "building.alchemy 16 11", "building.wandshop 0 15", "building.broomshop 3 15", "building.glasshouse 16 15", "building.potions 13 3", "people.puppet 12 9"),
  },
  {
    id: "crystal", label: "Crystal palace", about: "A palace of crystal behind mirrors of mana water", tip: "Two long pools reflect the light, and the crystals grow smaller towards the edge.",
    realm: "Magic", size: [20, 20], road: "ground.crystal", square: "ground.shell", way: "ground.path", free: true,
    ground: "+ 6 8 8 3; = 9 8 2 12; ~ 5 12 3 6; ~ 12 12 3 6",
    things: all("building.dragonstatue 2 7", "building.dragonstatue 15 7", "decor.manafountain 6 9", "decor.manafountain 12 9", row(3, "light.crystal", 8, 12, 0, 3), row(3, "light.crystal", 11, 12, 0, 3), "nature.manalily 5 13", "nature.manalily 7 15 0 1", "nature.manalily 13 13 0 2", "nature.manalily 14 16", "light.waterorb 6 16", "light.waterorb 13 15", row(4, "tree.crystal", 1, 11, 0, 2), row(4, "tree.crystal", 18, 11, 0, 2), row(3, "nature.crystal", 3, 12, 0, 2), row(3, "nature.crystal", 16, 12, 0, 2), "tree.frost 0 0", "tree.frost 6 0", "tree.frost 13 0", "tree.frost 19 0", "nature.geode 6 6", "nature.geode 13 6"),
    houses: all("building.crystalpalace 7 1", "building.spire 1 1 0 2", "building.spire 14 1 0 6", "building.crystalarch 8 19", "building.crystalhome 0 18", "building.crystalhome 18 18 0 1"),
  },
  {
    id: "dragons", label: "Dragon market", about: "A magic bazaar with an inn, a circus and an airship dock", tip: "Many small stalls around one large bazaar make a market look busy.",
    realm: "Magic", size: [20, 17], road: "ground.ember", square: "ground.gear", way: "ground.path", free: true,
    ground: "+ 6 6 8 6; = 0 8 20 2; = 9 0 2 17",
    things: all("building.dragonstatue 11 10", "light.brazier 6 7", "light.brazier 13 7", "light.brazier 6 10", "light.brazier 8 12", "decor.dragonegg 7 11", "decor.chest 6 11", "decor.cauldron 7 7", "decor.pumpkin 12 7", "tree.ember 0 0", "tree.ember 19 0", "tree.ember 0 16", "tree.ember 19 16", "decor.potionshelf 4 7", "decor.runesign 8 7"),
    houses: all("building.bazaar 5 2", "building.dragoninn 1 4", "building.magiccircus 11 2", "building.skydock 15 4", "building.potions 0 10", "building.charmstall 2 10", "building.charmstall 4 10 0 3", "building.charmstall 2 11 0 5", "building.bakery 0 12", "building.wandshop 3 13", "building.runebank 5 13", "building.griffinstable 15 10", "building.forge 11 13", "building.burrow 15 13", "building.charmstall 1 2 0 7", "building.charmstall 15 2 0 9", "building.charmstall 17 2 0 4"),
  },
  {
    id: "dawn", label: "Temple of dawn", about: "Golden temple, pagodas and homes in the morning light", tip: "Only red, gold and white. Few colours look richer than many.",
    realm: "Cloud", size: [20, 20], road: "ground.dawn", square: "ground.feather", way: "ground.path",
    ground: "+ 6 6 8 3; = 9 6 2 14; = 0 13 20 1; H 0 14 8 5; H 12 14 8 5",
    things: all("cloud.1.temple 7 1", "cloud.1.pagoda 2 3", "cloud.1.pagoda 14 3", "cloud.1.statue 6 9", "cloud.1.statue 12 9", "decor.skyfountain 2 8", "decor.skyfountain 16 8", "decor.skybed1 4 10", "decor.skybed1 14 10", "light.skypost1 8 9", "light.skypost1 11 9", "light.skypost1 8 11", "light.skypost1 11 11", "light.skybowl1 8 15", "light.skybowl1 11 15", "light.littlesun 6 5", "light.littlesun 13 5", "decor.skytrumpets 6 0", "decor.skytrumpets 13 0", "tree.dawncherry 0 0", "tree.dawncherry 19 0", "tree.dawncherry 0 6", "tree.dawncherry 19 6", "tree.suntree 0 11", "tree.suntree 19 11", "nature.sundisc 2 11", "nature.sundisc 17 11", "decor.wingstatue 8 17", "decor.wingstatue 11 17"),
    houses: all("cloud.1.villa 0 14", "cloud.1.house 4 14 0 2", "cloud.1.villa 12 14 0 3", "cloud.1.house 16 14 0 4", "cloud.1.gate 8 19"),
  },
  {
    id: "rainbow", label: "Rainbow park", about: "Carousel, rainbow bridge, ponds and sweet stalls", tip: "Put the ride in the middle and let water, flowers and benches take turns around it.",
    realm: "Cloud", size: [20, 18], road: "ground.ribbon", square: "ground.prism", way: "ground.path", free: true,
    ground: "+ 7 5 6 6; ~ 1 9 5 7; = 9 11 2 7; = 0 7 7 1; = 13 7 7 1; . 6 7 1 1",
    things: all("decor.bowbridge 1 12", "decor.skypond 15 9", "decor.skybed2 7 12", "decor.skybed2 11 12", "decor.skybed2 14 13", "decor.skyfountain 17 13", "decor.candycart 5 6", "decor.candycart 13 6", "decor.cloudbench 7 11", "decor.cloudbench 11 11", "decor.bubbler 7 5", "decor.bubbler 12 5", "decor.ribbonpole 7 10", "decor.ribbonpole 12 10", "decor.moonswing 14 12", "decor.kitestand 18 12", "light.skypost2 8 14", "light.skypost2 11 14", "light.skypost2 8 16", "light.skypost2 11 16", "decor.swingbower 14 16", "tree.balloontree 0 0", "tree.balloontree 19 0", "tree.bowtree 0 17", "tree.bowtree 19 17", "tree.bowtree 6 16", "tree.cloudtree 13 17", "nature.bowtulip 6 9", "nature.bowtulip 6 11", "nature.bowtulip 6 13", "nature.cloudlotus 2 10", "nature.cloudlotus 4 15", "animal.snowswan 3 14"),
    houses: all("cloud.2.carousel 8 6", "cloud.2.theatre 7 0", "cloud.2.cafe 3 5", "cloud.2.teahouse 0 3", "cloud.2.cafe 15 5", "cloud.2.teahouse 17 3", "cloud.2.market 4 3", "cloud.2.market 13 3 0 2", "cloud.2.hut 2 0", "cloud.2.hut 15 0"),
  },
  {
    id: "starpalace", label: "Star palace", about: "A palace of the night with a star garden and two ponds", tip: "Dark ground and few bright lamps make the palace glow at night.",
    realm: "Cloud", size: [20, 20], road: "ground.zodiac", square: "ground.moon", way: "ground.path", free: true,
    ground: "+ 6 8 8 4; = 9 8 2 12; ~ 2 13 5 5; ~ 13 13 5 5",
    things: all("cloud.3.pagoda 2 3", "cloud.3.pagoda 15 3", "cloud.3.statue 6 9", "cloud.3.statue 12 9", "decor.skybed3 3 8", "decor.skybed3 15 8", "decor.starglobe 5 7", "decor.starchart 14 7", "light.skypost3 8 12", "light.skypost3 11 12", "light.skypost3 8 15", "light.skypost3 11 15", "light.skypost3 8 18", "light.skypost3 11 18", "light.waterstar 3 14", "light.waterstar 5 16", "light.waterstar 14 16", "light.waterstar 16 14", "tree.starfall 0 0", "tree.starfall 5 0", "tree.starfall 14 0", "tree.starfall 19 0", "tree.starfall 0 12", "tree.starfall 19 12", "nature.stargrass 1 10", "nature.stargrass 18 10", "nature.stargrass 7 14", "nature.stargrass 12 14", "decor.wishbottle 5 11", "decor.wishbottle 14 11"),
    houses: all("cloud.3.palace 7 1", "cloud.3.gate 8 19", "cloud.3.bell 0 6", "cloud.3.bell 18 6"),
  },
  {
    id: "storm", label: "Storm fortress", about: "Towers and walls of thunder around a council hall", tip: "Walls with a tower at every corner make a fortress, and the gap shows the way in.",
    realm: "Cloud", size: [20, 19], road: "ground.slate", square: "ground.breeze", way: "ground.path", free: true,
    ground: "+ 3 3 14 12; = 9 9 2 10",
    things: all(row(4, "decor.stormwall", 4, 1, 1, 0), row(4, "decor.stormwall", 12, 1, 1, 0), row(11, "decor.stormwall", 1, 4, 0, 1), row(11, "decor.stormwall", 18, 4, 0, 1), row(5, "decor.stormwall", 4, 16, 1, 0), row(5, "decor.stormwall", 11, 16, 1, 0), "cloud.4.pagoda 3 4", "cloud.4.pagoda 14 4", "cloud.4.statue 7 10", "cloud.4.statue 11 10", "light.skybowl4 8 13", "light.skybowl4 11 13", "light.boltjar 8 9", "light.boltjar 11 9", "light.skypost4 8 18", "light.skypost4 11 18", "decor.skydrum 7 3", "decor.skydrum 12 3", "tree.thundertree 0 0", "tree.thundertree 19 0", "tree.thundertree 0 18", "tree.thundertree 19 18", "nature.thunderthistle 5 18", "nature.thunderthistle 14 18", "decor.rainbarrel 3 13", "decor.weathervane 16 13"),
    houses: all("cloud.4.magistrate 7 4", "cloud.4.firetower 1 1", "cloud.4.firetower 17 1", "cloud.4.firetower 1 15", "cloud.4.firetower 17 15", "cloud.4.bell 9 1", "cloud.4.arena 3 8", "cloud.4.storehouse 13 11", "cloud.4.watchhouse 14 8"),
  },
  {
    id: "firstdome", label: "First dome", about: "Homes, shops and workshops under glass around one crossing", tip: "Down here the way to the dock should be short. Lamps make up for the missing sun.",
    realm: "Abyss", size: [20, 13], road: "ground.porthole", square: "ground.nacre", way: "ground.path",
    ground: "= 0 6 20 1; = 9 0 2 13; H 0 1 9 5; H 11 1 9 5; S 0 7 9 4; W 11 7 9 4",
    things: all("light.seapost1 8 5", "light.seapost1 11 5", "light.seapost1 8 11", "light.seapost1 11 11", "light.seabowl1 0 5", "light.seabowl1 19 5", "tree.fancoral 0 0", "tree.kelptree 8 0", "tree.kelptree 11 0", "tree.fancoral 19 0", "tree.jellytree 0 12", "tree.pearltree 19 12", "nature.anemone 4 0", "nature.starfish 15 0", "nature.oyster 4 12", "nature.anemone 15 12"),
    houses: all("deep.1.cottage 0 2", "deep.1.house 5 2 0 2", "deep.1.villa 11 1 0 1", "deep.1.house 16 2 0 3", "deep.1.teahouse 0 7", "deep.1.ramen 3 7", "deep.1.cafe 6 7", "deep.1.storehouse 11 7", "deep.1.workshop 15 7", "decor.divebell 4 10", "decor.subsign 7 10", "decor.anchor 12 11"),
  },
  {
    id: "pearlpalace", label: "Pearl palace", about: "A palace of mother-of-pearl with whale fountains and two pools", tip: "Pale stone and warm lamps stand out best against dark water.",
    realm: "Abyss", size: [20, 20], road: "ground.pearled", square: "ground.nacre", way: "ground.path", free: true,
    ground: "+ 6 7 8 5; = 9 7 2 13; ~ 2 13 5 5; ~ 13 13 5 5",
    things: all("decor.whalefountain 6 9", "decor.whalefountain 12 9", "deep.1.statue 7 7", "deep.1.statue 11 7", "decor.seabed1 3 9", "decor.seabed1 15 9", row(4, "light.seapost1", 8, 12, 0, 2), row(4, "light.seapost1", 11, 12, 0, 2), "tree.pearltree 0 0", "tree.pearltree 5 0", "tree.pearltree 14 0", "tree.pearltree 19 0", "tree.fancoral 0 12", "tree.fancoral 19 12", "tree.jellytree 0 19", "tree.jellytree 19 19", "decor.kelptopiary 7 12", "decor.kelptopiary 12 12"),
    houses: all("deep.1.palace 7 1", "deep.1.pagoda 2 3", "deep.1.pagoda 15 3", "deep.1.gate 8 19", "deep.1.bell 0 8", "deep.1.bell 18 8"),
  },
  {
    id: "deepstation", label: "Research station", about: "Laboratories, a dock and a whale skeleton in the trench", tip: "Dark metal floors, few lamps and one bright dome make the deep feel deep.",
    realm: "Abyss", size: [20, 18], road: "ground.girder", square: "ground.basalt", way: "ground.path", free: true,
    ground: "+ 0 0 20 18; = 9 0 2 18; = 0 8 20 2",
    things: all("building.whalefall 12 11", "decor.anchor 8 7", "decor.gauge 11 7", "decor.airtank 8 10", "decor.airtank 7 10", "decor.periscope 11 10", "light.searchlight 0 7", "light.searchlight 19 7", "light.seapost4 8 17", "light.seapost4 11 17", "tree.blacksmoker 16 12", "tree.tubeworms 17 13", "tree.blacksmoker 18 15", "tree.tubeworms 15 15", "decor.divehelmet 0 10", "decor.bulkhead 0 17", "decor.bulkhead 19 17"),
    houses: all("deep.4.school 0 0", "deep.4.clinic 5 0", "deep.4.station 0 4", "deep.4.watchhouse 5 4", "deep.3.academy 11 0", "deep.4.firetower 17 0", "deep.4.storehouse 11 4", "deep.4.workshop 15 4", "building.subdock 1 11", "deep.3.furnace 5 11"),
  },
];

/** Quarters made for one world, then those that every world has. */
export const PLANS: Plan[] = [
  ...HAND_MADE,
  ...everywhere(1, "Japanese", "ground.flag", "ground.gravel"), ...everywhere(2, "Magic", "ground.crystal", "ground.shell"),
  ...everywhere(3, "Cloud", "ground.ribbon", "ground.feather"), ...everywhere(4, "Abyss", "ground.porthole", "ground.nacre"),
  ...districts(1, "Japanese", "ground.flag", "ground.gravel"), ...districts(2, "Magic", "ground.root", "ground.shell"),
  ...districts(3, "Cloud", "ground.ribbon", "ground.feather"), ...districts(4, "Abyss", "ground.porthole", "ground.nacre"),
];

const byId = new Map([...PLANS, ...PLOTS].map((p) => [`plan.${p.id}`, p]));
/** The quarter in hand, if that is what the item is. */
export const planOf = (item: string | null) => (item ? byId.get(item) : undefined);
