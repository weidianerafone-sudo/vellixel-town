import { Mat } from "../world/types";
import { defOf, type SpriteKey } from "./registry";

export const CATEGORIES = ["Paths", "Terrain", "Nature", "Houses", "Shrines", "Decor", "Garden", "Lights", "People", "Animals"] as const;
export type Category = (typeof CATEGORIES)[number];

/** The two halves of the inventory. Both hold the same kinds of things, and equally many of them. */
export const REALMS = ["Japanese", "Magic"] as const;
export type Realm = (typeof REALMS)[number];
/** What a kind is called on the magic side, where it differs. */
const MAGIC_NAME: Partial<Record<Category, string>> = { Shrines: "Wonders" };
export const nameOf = (c: Category, realm: Realm): string => (realm === "Magic" && MAGIC_NAME[c]) || c;

/** Where an item may stand. */
export type Footing = "land" | "water" | "any";

export type GroundTool = { op: "raise" | "lower" | "flatten" | "water" } | { op: "paint"; mat: Mat };

export type Item =
  | { id: string; label: string; category: Category; realm: Realm | null; ground: GroundTool }
  | { id: SpriteKey; label: string; category: Category; realm: Realm; footing: Footing };

const paint = (id: string, label: string, category: Category, mat: Mat, realm: Realm = "Japanese"): Item => ({ id, label, category, realm, ground: { op: "paint", mat } });
const shape = (op: "raise" | "lower" | "flatten" | "water", label: string): Item => ({ id: `ground.${op}`, label, category: "Terrain", realm: null, ground: { op } });
const stock = (realm: Realm) => (category: Category, ...keys: SpriteKey[]): Item[] => keys.map((id) => ({ id, label: defOf(id).label, category, realm, footing: footingOf(id) }));
const things = stock("Japanese");
const wonders = stock("Magic");

const ON_WATER: SpriteKey[] = ["nature.lotus", "decor.boat", "decor.ship", "light.floating", "animal.duck", "animal.koi", "nature.manalily", "light.waterorb", "animal.manafish"];
const ANYWHERE: SpriteKey[] = ["building.seatorii", "building.jetty", "building.watermill", "building.harbor", "building.fishery", "building.landing", "decor.bridge", "decor.plankbridge", "nature.rock", "nature.boulder", "nature.reeds", "decor.crystalbridge", "decor.rootbridge", "nature.geode", "nature.floatrock"];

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
  paint("ground.grand", "Highway", "Paths", Mat.Grand),
  paint("ground.lane", "Caravan lane", "Paths", Mat.Lane),
  paint("ground.rail", "Tram rails", "Paths", Mat.Rail),
  shape("raise", "Raise"),
  shape("lower", "Lower"),
  shape("flatten", "Flatten"),
  shape("water", "Water"),
  paint("ground.sand", "Sand", "Terrain", Mat.Sand),
  paint("ground.grass", "Grass", "Terrain", Mat.Grass),
  paint("ground.moss", "Moss", "Terrain", Mat.Moss),
  paint("ground.paddy", "Rice paddy", "Terrain", Mat.Paddy),
  ...things("Nature", "tree.sakura", "tree.maple", "tree.pine", "tree.cedar", "tree.bamboo", "tree.ginkgo", "tree.willow", "nature.bush", "nature.azalea", "nature.hydrangea", "nature.camellia", "nature.flowers", "nature.iris", "nature.lily", "nature.lavender", "nature.sunflower", "nature.pampas", "nature.reeds", "nature.lotus", "nature.rock", "nature.boulder", "nature.stump"),
  ...things("Houses", "building.farmhouse", "building.cottage", "building.townhouse", "building.teahouse", "building.storehouse", "building.watermill", "building.hotspring", "building.hut", "building.ramen", "building.market", "building.castle", "building.workshop", "building.granary", "building.jetty", "building.house", "building.rowhouse", "building.villa", "building.compound", "building.store", "building.mill", "building.plot", "building.farm", "building.estate", "building.school", "building.academy", "building.clinic", "building.hospital", "building.watchhouse", "building.magistrate", "building.firetower", "building.bathhouse", "building.wasteyard", "building.theatre", "building.sumo", "building.fishery", "building.harbor", "building.relay", "building.goldhall", "building.observatory", "building.cornerpost", "building.mound", "building.tollgate", "building.dump", "building.funeral", "building.kago", "building.landing", "building.station", "building.windmill", "building.kiln"),
  ...things("Shrines", "building.shrine", "building.temple", "building.pagoda", "building.gate", "building.bell", "building.torii", "building.smalltorii", "building.seatorii", "decor.hokora", "decor.kitsune", "decor.jizo", "decor.buddha", "decor.offering", "decor.basin", "decor.ema", "decor.taiko", "building.graveyard", "building.konstatue", "building.storystone", "building.heroes", "building.worldbell"),
  ...things("Decor", "decor.bench", "decor.trashbin", "decor.parasol", "decor.well", "decor.banner", "decor.koinobori", "decor.chimes", "decor.boat", "decor.ship", "decor.cart", "decor.sake", "decor.rice", "decor.firewood", "decor.rack", "decor.sign", "decor.postbox", "decor.scarecrow", "decor.daruma", "decor.kadomatsu", "decor.snowman"),
  ...things("Garden", "decor.bridge", "decor.plankbridge", "building.gazebo", "building.park", "decor.shishi", "decor.bonsai", "decor.cairn", "nature.vegetables", "decor.fence", "decor.planks", "decor.redfence", "decor.wall", "decor.plaster", "decor.hedge"),
  ...things("Lights", "decor.lantern", "light.post", "light.string", "light.rack", "light.shrine", "light.garden", "light.andon", "light.street", "light.bamboo", "light.torch", "light.campfire", "light.floating"),
  ...things("People", "people.samurai", "people.guard", "people.rider", "people.rickshaw", "people.lady", "people.maiden", "people.monk", "people.ninja", "people.sumo", "people.farmer", "people.peddler", "people.palanquin", "people.packhorse", "people.carter", "people.fisher", "people.child", "people.pupil", "people.healer", "people.fireman", "people.trashcart", "people.coffin", "people.mourner"),
  ...things("Animals", "animal.shiba", "animal.cat", "animal.deer", "animal.fox", "animal.tanuki", "animal.macaque", "animal.horse", "animal.rabbit", "animal.crane", "animal.chicken", "animal.turtle", "animal.duck", "animal.koi"),
  paint("ground.crystal", "Crystal path", "Paths", Mat.Crystal, "Magic"),
  paint("ground.rune", "Rune path", "Paths", Mat.Rune, "Magic"),
  paint("ground.star", "Night sky path", "Paths", Mat.Star, "Magic"),
  paint("ground.glowstep", "Mushroom steps", "Paths", Mat.Glowstep, "Magic"),
  paint("ground.cloud", "Cloud path", "Paths", Mat.Cloud, "Magic"),
  paint("ground.scale", "Dragon scale path", "Paths", Mat.Scale, "Magic"),
  paint("ground.root", "Root path", "Paths", Mat.Root, "Magic"),
  paint("ground.mana", "Mana line path", "Paths", Mat.Mana, "Magic"),
  paint("ground.dust", "Star dust", "Terrain", Mat.Dust, "Magic"),
  paint("ground.violet", "Violet meadow", "Terrain", Mat.Violet, "Magic"),
  paint("ground.lume", "Glowing moss", "Terrain", Mat.Lume, "Magic"),
  paint("ground.pool", "Mana pool", "Terrain", Mat.Pool, "Magic"),
  ...wonders("Nature", "tree.moon", "nature.crystal", "nature.glowcap", "tree.spirit", "tree.crystal", "tree.lantern", "tree.ember", "tree.giantcap", "tree.coil", "tree.frost", "tree.star", "nature.moonflower", "nature.starbloom", "nature.glowbell", "nature.curlfern", "nature.snapper", "nature.puffball", "nature.coralbush", "nature.manalily", "nature.geode", "nature.floatrock", "nature.manaspring"),
  ...wonders("Houses", "building.shroom", "building.treehouse", "building.runehall", "building.spire", "building.charmstall", "building.potions", "building.dragoninn", "building.bazaar", "building.dig", "building.runeshop", "building.forge", "building.golemworks", "building.glowbed", "building.moonfarm", "building.moonestate", "building.caravanserai", "building.moonmarket", "building.tavern", "building.lodge", "building.guild", "building.manaworks", "building.dragonpad", "building.magetower", "building.starhouse", "building.library", "building.wandshop", "building.broomshop", "building.alchemy", "building.bakery", "building.cloudhouse", "building.crystalhome", "building.witchhut", "building.pumpkinhouse", "building.teapothouse", "building.shellhouse", "building.burrow", "building.skyisle", "building.magicschool", "building.crystalpalace", "building.skydock", "building.clocktower", "building.griffinstable", "building.glasshouse", "building.manabath", "building.magiccircus", "building.runebank", "building.magemill"),
  ...wonders("Shrines", "building.moongate", "building.warpstone", "building.grove", "building.pylon", "building.staraltar", "building.magictemple", "building.guardian", "building.dragonstatue", "building.worldtree", "building.stonecircle", "building.wishwell", "building.eternalflame", "building.orrery", "building.spiritshrine", "building.totem", "building.crystalarch", "building.elflight", "building.elfharp", "building.runeanvil", "building.manaprism"),
  ...wonders("Decor", "decor.conduit", "decor.rift", "decor.cauldron", "decor.spellbook", "decor.crystalball", "decor.brooms", "decor.chest", "decor.runestone", "decor.swordstone", "decor.magebanner", "decor.mirror", "decor.hourglass", "decor.dragonegg", "decor.armour", "decor.armillary", "decor.pumpkin", "decor.runesign", "decor.potionshelf", "decor.carpet"),
  ...wonders("Garden", "decor.crystalbridge", "decor.rootbridge", "building.fairypavilion", "building.stargarden", "decor.manafountain", "decor.fairyring", "decor.glowpond", "decor.herbbed", "decor.mandrake", "decor.crystalfence", "decor.vinefence", "decor.runewall", "decor.thornhedge", "decor.icefence"),
  ...wonders("Lights", "light.mana", "light.crystal", "light.cap", "light.jar", "light.orb", "light.star", "light.brazier", "light.cage", "light.candles", "light.crescent", "light.waterorb", "light.vine"),
  ...wonders("People", "people.elf", "people.dwarf", "people.mage", "people.beast", "people.witch", "people.runeknight", "people.fairy", "people.golem", "people.goblin", "people.alchemist", "people.druid", "people.bard", "people.nightlord", "people.fairyqueen", "people.centaur", "people.ghost"),
  ...wonders("Animals", "animal.wyvern", "animal.wisp", "animal.unicorn", "animal.griffin", "animal.phoenix", "animal.slime", "animal.jackalope", "animal.wingcat", "animal.spiritdeer", "animal.ninetails", "animal.captoad", "animal.owl", "animal.manafish"),
];

const byId = new Map(ITEMS.map((i) => [i.id, i]));
export const itemOf = (id: string | null) => (id ? byId.get(id) : undefined);

/** What one tab of the inventory shows. Tools that shape the land serve both halves. */
export const shelf = (realm: Realm, category: Category): Item[] => ITEMS.filter((i) => i.category === category && (i.realm === null || i.realm === realm));
