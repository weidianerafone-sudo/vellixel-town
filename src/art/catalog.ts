import { Mat } from "../world/types";
import { defOf, type SpriteKey } from "./registry";

export const CATEGORIES = ["Paths", "Terrain", "Nature", "Houses", "Shrines", "Decor", "Garden", "Lights", "People", "Animals"] as const;
export type Category = (typeof CATEGORIES)[number];

/** Where an item may stand. */
export type Footing = "land" | "water" | "any";

export type GroundTool = { op: "raise" | "lower" | "flatten" | "water" } | { op: "paint"; mat: Mat };

export type Item =
  | { id: string; label: string; category: Category; ground: GroundTool }
  | { id: SpriteKey; label: string; category: Category; footing: Footing };

const paint = (id: string, label: string, category: Category, mat: Mat): Item => ({ id, label, category, ground: { op: "paint", mat } });
const shape = (op: "raise" | "lower" | "flatten" | "water", label: string): Item => ({ id: `ground.${op}`, label, category: "Terrain", ground: { op } });
const things = (category: Category, ...keys: SpriteKey[]): Item[] => keys.map((id) => ({ id, label: defOf(id).label, category, footing: footingOf(id) }));

const ON_WATER: SpriteKey[] = ["nature.lotus", "decor.boat", "light.floating", "animal.duck", "animal.koi"];
const ANYWHERE: SpriteKey[] = ["building.seatorii", "building.jetty", "building.watermill", "decor.bridge", "decor.plankbridge", "nature.rock", "nature.boulder", "nature.reeds"];

export function footingOf(key: SpriteKey): Footing {
  return ON_WATER.includes(key) ? "water" : ANYWHERE.includes(key) ? "any" : "land";
}

/** Plants step aside when something is built on their spot. */
export const isPlant = (key: SpriteKey) => key.startsWith("tree.") || key.startsWith("nature.");

export const ITEMS: Item[] = [
  paint("ground.path", "Dirt path", "Paths", Mat.Path),
  paint("ground.flag", "Stone path", "Paths", Mat.Flag),
  paint("ground.gravel", "Raked gravel", "Paths", Mat.Gravel),
  paint("ground.step", "Stepping stones", "Paths", Mat.Step),
  paint("ground.board", "Boardwalk", "Paths", Mat.Board),
  shape("raise", "Raise"),
  shape("lower", "Lower"),
  shape("flatten", "Flatten"),
  shape("water", "Water"),
  paint("ground.sand", "Sand", "Terrain", Mat.Sand),
  paint("ground.grass", "Grass", "Terrain", Mat.Grass),
  paint("ground.moss", "Moss", "Terrain", Mat.Moss),
  paint("ground.paddy", "Rice paddy", "Terrain", Mat.Paddy),
  ...things("Nature", "tree.sakura", "tree.maple", "tree.pine", "tree.cedar", "tree.bamboo", "tree.ginkgo", "tree.willow", "nature.bush", "nature.azalea", "nature.hydrangea", "nature.camellia", "nature.flowers", "nature.iris", "nature.lily", "nature.lavender", "nature.sunflower", "nature.pampas", "nature.reeds", "nature.lotus", "nature.rock", "nature.boulder", "nature.stump"),
  ...things("Houses", "building.farmhouse", "building.cottage", "building.townhouse", "building.teahouse", "building.storehouse", "building.watermill", "building.hotspring", "building.hut", "building.ramen", "building.market", "building.castle", "building.workshop", "building.granary", "building.jetty"),
  ...things("Shrines", "building.shrine", "building.temple", "building.pagoda", "building.gate", "building.bell", "building.torii", "building.smalltorii", "building.seatorii", "decor.hokora", "decor.kitsune", "decor.jizo", "decor.buddha", "decor.offering", "decor.basin", "decor.ema", "decor.taiko"),
  ...things("Decor", "decor.bench", "decor.parasol", "decor.well", "decor.banner", "decor.koinobori", "decor.chimes", "decor.boat", "decor.cart", "decor.sake", "decor.rice", "decor.firewood", "decor.rack", "decor.sign", "decor.postbox", "decor.scarecrow", "decor.daruma", "decor.kadomatsu", "decor.snowman"),
  ...things("Garden", "decor.bridge", "decor.plankbridge", "building.gazebo", "decor.shishi", "decor.bonsai", "decor.cairn", "nature.vegetables", "decor.fence", "decor.planks", "decor.redfence", "decor.wall", "decor.plaster", "decor.hedge"),
  ...things("Lights", "decor.lantern", "light.post", "light.string", "light.rack", "light.shrine", "light.garden", "light.andon", "light.street", "light.bamboo", "light.torch", "light.campfire", "light.floating"),
  ...things("People", "people.samurai", "people.guard", "people.rider", "people.rickshaw", "people.lady", "people.maiden", "people.monk", "people.ninja", "people.sumo", "people.farmer", "people.peddler", "people.fisher", "people.child"),
  ...things("Animals", "animal.shiba", "animal.cat", "animal.deer", "animal.fox", "animal.tanuki", "animal.macaque", "animal.horse", "animal.rabbit", "animal.crane", "animal.chicken", "animal.turtle", "animal.duck", "animal.koi"),
];

const byId = new Map(ITEMS.map((i) => [i.id, i]));
export const itemOf = (id: string | null) => (id ? byId.get(id) : undefined);
