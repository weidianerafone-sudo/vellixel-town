import { Mat } from "../world/types";
import { towersIn } from "./sprites/skyline";
import { COSTUMED, defOf, isSpriteKey, familyOf, MOVERS, type FamilyName, type Aged, type SkySeat, type SpriteKey } from "./registry";
import { SEAFOLK } from "./sprites/seafolk";
import { FOLK } from "./sprites/skyfolk";

export const CATEGORIES = ["Paths", "Terrain", "Nature", "Homes", "Shops", "Work", "Farms", "Public", "Leisure", "Zoo", "Rides", "Ranch", "On the water", "Dining", "Festival", "Transit", "Portals", "Shrines", "Decor", "Garden", "Lights", "People", "Vehicles", "Animals"] as const;
export type Category = (typeof CATEGORIES)[number];

/** The four parts of the inventory. All hold the same kinds of things, and equally many of them. */
export const REALMS = ["Japanese", "Magic", "Cloud", "Abyss"] as const;
export type Realm = (typeof REALMS)[number];
/** What a kind is called outside Japan, where it differs. */
const MAGIC_NAME: Partial<Record<Category, string>> = { Shrines: "Wonders" };
export const nameOf = (c: Category, realm: Realm): string => (realm !== "Japanese" && MAGIC_NAME[c]) || c;

/** Where an item may stand. */
export type Footing = "land" | "water" | "any" | "track";

export type GroundTool = { op: "raise" | "lower" | "flatten" | "water" } | { op: "paint"; mat: Mat };

export type Item =
  | { id: string; label: string; category: Category; realm: Realm | null; ground: GroundTool }
  | { id: SpriteKey; label: string; category: Category; realm: Realm | null; footing: Footing; /** Stands in older games, and is on no shelf any more. */ old?: true };

/** Buildings of the inventory. */
export const isHouse = (c: Category) => ["Homes", "Shops", "Work", "Farms", "Public", "Leisure", "Zoo", "Rides", "Ranch", "On the water", "Dining"].includes(c);

const paint = (id: string, label: string, category: Category, mat: Mat, realm: Realm = "Japanese"): Item => ({ id, label, category, realm, ground: { op: "paint", mat } });
const shape = (op: "raise" | "lower" | "flatten" | "water", label: string): Item => ({ id: `ground.${op}`, label, category: "Terrain", realm: null, ground: { op } });
const stock = (realm: Realm | null) => (category: Category, ...keys: SpriteKey[]): Item[] => keys.map((id) => ({ id, label: defOf(id).label, category, realm, footing: footingOf(id) }));
const things = stock("Japanese");
const wonders = stock("Magic");
const clouds = stock("Cloud");
const sea = stock("Abyss");
const EACH = [1, 2, 3, 4] as const;
const AGES = [1, 2, 3, 4, 5] as const;
/** The same kinds of building in all later ages, or in all four corners of the magic world. */
const ages = (...of: Aged[]): SpriteKey[] => of.flatMap((k) => AGES.map((a): SpriteKey => `ages.${a}.${k}`));
const corners = (...of: Aged[]): SpriteKey[] => EACH.flatMap((a) => of.map((k): SpriteKey => `kingdom.${a}.${k}`));

/** The same kinds of building in all four provinces above the clouds. */
const provinces = (...of: Exclude<Aged | SkySeat | "orchard", "rowhouse" | "academy" | "furnace">[]): SpriteKey[] => of.flatMap((k) => EACH.map((a): SpriteKey => `cloud.${a}.${k}`));
/** The same kinds of building in all four districts on the floor of the sea. */
const districts = (...of: Parameters<typeof provinces>): SpriteKey[] => of.flatMap((k) => EACH.map((a): SpriteKey => `deep.${a}.${k}`));

const ON_WATER: SpriteKey[] = ["nature.lotus", "decor.boat", "decor.ship", "light.floating", "animal.duck", "animal.koi", "nature.manalily", "light.waterorb", "animal.manafish", "nature.cloudlotus", "light.waterstar", "animal.snowswan"];
const ANYWHERE: SpriteKey[] = ["building.seatorii", "building.jetty", "building.watermill", "building.harbor", "building.fishery", "building.landing", "building.subpier", "decor.bridge", "decor.plankbridge", "nature.rock", "nature.boulder", "nature.reeds", "decor.crystalbridge", "decor.rootbridge", "nature.geode", "nature.floatrock", "people.craft11", "people.craft21", "people.craft31", "people.craft41", "people.craft12", "people.craft22", "people.craft32", "people.craft42", "animal.skywhale", "animal.seahorse",
  "people.skyship1", "people.skyship2", "people.skyship3", "people.skyship4", "people.skywing1", "people.skywing2", "people.skywing3", "people.skywing4", "people.swanboat", "people.comet", "people.paperbird", "nature.cloudrock", "nature.skyislet", "decor.bowbridge", "decor.cloudbridge", "animal.rainbowparrot", "animal.skydragon", "animal.skyjelly", "animal.cloudmanta", "animal.sunbutterfly", "animal.skykoi"];

export function footingOf(key: SpriteKey): Footing {
  if (key.startsWith("people.sky") && /\d\d$/.test(key)) return "track";
  if (key.startsWith("people.plane")) return "any";
  if (/^rail\.\d\.ground$/.test(key)) return "land";
  if (/^rail\.|^transit\.\d\.station|^fishing\.\d\.(pier|deck|boathouse|lighthouse)/.test(key)) return "any";
  if (/^tide\.\d\.(ferry|marina|shipyard|rescue)$/.test(key)) return "any";
  if (/^fishing\.\d\.(boat|raft)$|^tide\.|^people\.boat\d/.test(key)) return "water";
  return ON_WATER.includes(key) ? "water" : ANYWHERE.includes(key) ? "any" : "land";
}

/** Plants step aside when something is built on their spot. */
export const isPlant = (key: SpriteKey) => key.startsWith("tree.") || key.startsWith("nature.");

/** Beds of vegetables and fruit, which are sown over a field like a zone. */
export const isCrop = (key: string) => key.startsWith("crop.");

/** The ways to the magic world, above the clouds and down to the sea floor. */
export const PORTALS: SpriteKey[] = ["building.moongate", "building.rocket", "building.subpier"];

/** Zoos, water parks, ranches, piers, restaurants, festival stalls, tracks and trophies: every world has its own. */
export const OUTING = /^(zoo|waterpark|ranch|fishing|tide|dining|festival|transit|trophy|rail|craft|keep|garden|rides|crop|tower|street|job|care|air|grid)\.([1-4])/;
/** The name on a card. Where a shelf holds one world only, its things need not say which. */
export const shortName = (id: string, label: string): string => {
  const plain = OUTING.test(id) && !id.startsWith("crop.") ? id.replace(/\.[2-4]/, ".1") : id;
  if (plain === id) return label;
  if (isSpriteKey(plain)) return defOf(plain).label;
  // Towers that do not stand in Japan.
  const bare = label.replace(/^(Enchanted|Sky|Undersea) /, "");
  return bare[0].toUpperCase() + bare.slice(1);
};

/** Single pens of older games. They still stand and can be moved, but a zoo is now one large place. */
export const PEN = /^zoo\.\d\.pen\d$/;

export const ITEMS: Item[] = [
  paint("ground.path", "Dirt path", "Paths", Mat.Path),
  paint("ground.flag", "Stone path", "Paths", Mat.Flag),
  paint("ground.gravel", "Raked gravel", "Paths", Mat.Gravel),
  paint("ground.step", "Stepping stones", "Paths", Mat.Step),
  paint("ground.board", "Boardwalk", "Paths", Mat.Board),
  paint("ground.grand", "Highway", "Paths", Mat.Grand),
  paint("ground.lane", "Caravan lane", "Paths", Mat.Lane),
  paint("ground.rail", "Tram rails", "Paths", Mat.Rail),
  paint("ground.setts", "Setts street", "Paths", Mat.Setts),
  paint("ground.asphalt", "Asphalt street", "Paths", Mat.Asphalt),
  paint("ground.avenue", "Avenue", "Paths", Mat.Avenue),
  paint("ground.glide", "Light street", "Paths", Mat.Glide),
  paint("ground.paver", "Brick pavement", "Paths", Mat.Paver),
  { ...paint("ground.bridge", "Bridge between islands", "Paths", Mat.Board), realm: null },
  { ...paint("ground.deck", "Platform on water", "Paths", Mat.Deck), realm: null },
  shape("raise", "Raise"),
  shape("lower", "Lower"),
  shape("flatten", "Flatten"),
  shape("water", "Water"),
  paint("ground.sand", "Sand", "Terrain", Mat.Sand),
  paint("ground.grass", "Grass", "Terrain", Mat.Grass),
  paint("ground.moss", "Moss", "Terrain", Mat.Moss),
  paint("ground.paddy", "Rice paddy", "Terrain", Mat.Paddy),
  paint("ground.leaves", "Fallen leaves", "Terrain", Mat.Leaves),
  paint("ground.dry", "Dry earth", "Terrain", Mat.Dry),
  paint("ground.snow", "Snow", "Terrain", Mat.Snow),
  paint("ground.court", "Clay court", "Terrain", Mat.Court),
  ...things("Nature", "tree.sakura", "tree.maple", "tree.pine", "tree.cedar", "tree.bamboo", "tree.ginkgo", "tree.willow", "nature.bush", "nature.azalea", "nature.hydrangea", "nature.camellia", "nature.flowers", "nature.iris", "nature.lily", "nature.lavender", "nature.sunflower", "nature.pampas", "nature.reeds", "nature.lotus", "nature.rock", "nature.boulder", "nature.stump"),
  ...things("Homes", "building.hut", "building.house", "building.cottage", "building.farmhouse", "building.rowhouse", "building.townhouse", "building.villa", "building.compound", ...ages("house", "townhouse", "villa", "compound"), "ages.2.rowhouse"),
  ...things("Shops", "building.market", "building.ramen", "building.teahouse", "building.store", ...ages("market", "ramen", "teahouse", "store")),
  ...things("Work", "building.storehouse", "building.workshop", "building.mill", "building.kiln", "building.granary", "building.jetty", "building.fishery", ...ages("rack", "workshop", "storehouse", "mill")),
  ...things("Farms", "building.plot", "building.farm", "building.estate", "building.watermill", "building.windmill", ...ages("plot", "farm", "estate", "windmill")),
  ...things("Public", "building.school", "building.academy", "building.clinic", "building.hospital", "building.watchhouse", "building.magistrate", "building.firetower", "building.wasteyard", "building.dump", "building.funeral", "building.cornerpost", "building.mound", "building.tollgate", "building.relay", ...ages("school", "hospital", "firetower")),
  ...things("Leisure", "building.bathhouse", "building.theatre", "building.sumo", "building.hotspring", "building.goldhall", "building.observatory", "building.castle", "building.harbor", "building.kago", "building.landing", "building.station", "building.expo", "building.radiotower", "building.wheel", ...ages("theatre", "station", "bathhouse"), "ages.1.bell", "ages.5.bell"),
  ...things("Shrines", "building.shrine", "building.temple", "building.pagoda", "building.gate", "building.bell", "building.torii", "building.smalltorii", "building.seatorii", "decor.hokora", "decor.kitsune", "decor.jizo", "decor.buddha", "decor.offering", "decor.basin", "decor.ema", "decor.taiko", "building.graveyard", "building.konstatue", "building.storystone", "building.heroes", "building.worldbell"),
  ...things("Decor", "decor.bench", "decor.trashbin", "decor.parasol", "decor.well", "decor.banner", "decor.koinobori", "decor.chimes", "decor.cart", "decor.sake", "decor.rice", "decor.firewood", "decor.rack", "decor.sign", "decor.postbox", "decor.scarecrow", "decor.daruma", "decor.kadomatsu", "decor.snowman", "decor.vending", "decor.phonebox"),
  ...things("Garden", "decor.bridge", "decor.plankbridge", "building.gazebo", "building.park", "decor.shishi", "decor.bonsai", "decor.cairn", "nature.vegetables", "decor.fence", "decor.planks", "decor.redfence", "decor.wall", "decor.plaster", "decor.hedge", "decor.fountain", "decor.playground", "decor.flowerbed", "decor.topiary"),
  ...things("Lights", "decor.lantern", "light.post", "light.string", "light.rack", "light.shrine", "light.garden", "light.andon", "light.street", "light.bamboo", "light.torch", "light.campfire", "light.floating", "ages.1.lamp", "ages.2.lamp", "ages.3.lamp", "ages.5.lamp", "light.signal", "light.neon"),
  ...things("People", "people.samurai", "people.guard", "people.lady", "people.maiden", "people.monk", "people.ninja", "people.sumo", "people.farmer", "people.peddler", "people.fisher", "people.child", "people.pupil", "people.healer", "people.fireman", "people.trashcart", "people.coffin", "people.mourner", "people.gent", "people.dame", "people.clerk", "people.office", "people.youth", "people.nova", "people.robot"),
  ...things("Vehicles", "people.palanquin", "people.packhorse", "people.carter", "people.rickshaw", "people.rider", "decor.boat", "decor.ship", "people.tram", ...([1, 2, 3, 5] as const).flatMap((a): SpriteKey[] => [`people.ride${a}`, `people.rail${a}`])),
  ...things("Animals", "animal.shiba", "animal.cat", "animal.deer", "animal.fox", "animal.tanuki", "animal.macaque", "animal.horse", "animal.rabbit", "animal.crane", "animal.chicken", "animal.turtle", "animal.duck", "animal.koi", "animal.boar", "animal.bear", "animal.squirrel", "animal.frog", "animal.crow"),
  paint("ground.crystal", "Crystal path", "Paths", Mat.Crystal, "Magic"),
  paint("ground.rune", "Rune path", "Paths", Mat.Rune, "Magic"),
  paint("ground.star", "Night sky path", "Paths", Mat.Star, "Magic"),
  paint("ground.glowstep", "Mushroom steps", "Paths", Mat.Glowstep, "Magic"),
  paint("ground.cloud", "Cloud path", "Paths", Mat.Cloud, "Magic"),
  paint("ground.scale", "Dragon scale path", "Paths", Mat.Scale, "Magic"),
  paint("ground.root", "Root path", "Paths", Mat.Root, "Magic"),
  paint("ground.mana", "Mana line path", "Paths", Mat.Mana, "Magic"),
  paint("ground.ice", "Ice path", "Paths", Mat.Ice, "Magic"),
  paint("ground.ember", "Ember path", "Paths", Mat.Ember, "Magic"),
  paint("ground.shell", "Shell path", "Paths", Mat.Shell, "Magic"),
  paint("ground.rainbow", "Rainbow path", "Paths", Mat.Rainbow, "Magic"),
  paint("ground.gear", "Gear path", "Paths", Mat.Gear, "Magic"),
  paint("ground.dust", "Star dust", "Terrain", Mat.Dust, "Magic"),
  paint("ground.violet", "Violet meadow", "Terrain", Mat.Violet, "Magic"),
  paint("ground.lume", "Glowing moss", "Terrain", Mat.Lume, "Magic"),
  paint("ground.pool", "Mana pool", "Terrain", Mat.Pool, "Magic"),
  paint("ground.lava", "Lava", "Terrain", Mat.Lava, "Magic"),
  paint("ground.frost", "Frost field", "Terrain", Mat.Frost, "Magic"),
  paint("ground.coral", "Coral sand", "Terrain", Mat.Coral, "Magic"),
  paint("ground.cloudsea", "Sea of clouds", "Terrain", Mat.CloudSea, "Magic"),
  ...wonders("Nature", "tree.moon", "nature.crystal", "nature.glowcap", "tree.spirit", "tree.crystal", "tree.lantern", "tree.ember", "tree.giantcap", "tree.coil", "tree.frost", "tree.star", "nature.moonflower", "nature.starbloom", "nature.glowbell", "nature.curlfern", "nature.snapper", "nature.puffball", "nature.coralbush", "nature.manalily", "nature.geode", "nature.floatrock", "nature.manaspring"),
  ...wonders("Homes", "building.shroom", "building.treehouse", "building.runehall", "building.spire", "building.starhouse", "building.cloudhouse", "building.crystalhome", "building.witchhut", "building.pumpkinhouse", "building.teapothouse", "building.shellhouse", "building.burrow", "building.skyisle", ...corners("hut", "house", "villa")),
  ...wonders("Shops", "building.charmstall", "building.potions", "building.dragoninn", "building.bazaar", "building.wandshop", "building.broomshop", "building.bakery", "building.moonmarket", ...corners("market", "ramen", "store")),
  ...wonders("Work", "building.dig", "building.runeshop", "building.forge", "building.golemworks", "building.manaworks", "building.alchemy", "building.magemill", ...corners("rack", "workshop", "storehouse", "mill")),
  ...wonders("Farms", "building.glowbed", "building.moonfarm", "building.moonestate", "building.glasshouse", "building.griffinstable", ...corners("plot", "farm", "estate", "windmill")),
  ...wonders("Public", "building.magicschool", "building.library", "building.guild", "building.runebank", "building.magetower", "kingdom.2.academy", ...corners("school", "clinic", "hospital", "watchhouse", "firetower")),
  ...wonders("Leisure", "building.caravanserai", "building.dragonpad", "building.tavern", "building.lodge", "building.crystalpalace", "building.skydock", "building.manabath", "building.magiccircus", ...corners("bathhouse", "theatre", "station", "magistrate", "bell")),
  ...wonders("Shrines", "building.warpstone", "building.grove", "building.pylon", "building.staraltar", "building.magictemple", "building.guardian", "building.dragonstatue", "building.worldtree", "building.stonecircle", "building.wishwell", "building.eternalflame", "building.orrery", "building.spiritshrine", "building.totem", "building.crystalarch", "building.elflight", "building.elfharp", "building.runeanvil", "building.manaprism", "building.sunaltar", "building.clocktower"),
  ...wonders("Decor", "decor.conduit", "decor.rift", "decor.cauldron", "decor.spellbook", "decor.crystalball", "decor.brooms", "decor.chest", "decor.runestone", "decor.swordstone", "decor.magebanner", "decor.mirror", "decor.hourglass", "decor.dragonegg", "decor.armour", "decor.armillary", "decor.pumpkin", "decor.runesign", "decor.potionshelf", "decor.snowglobe", "decor.telescope"),
  ...wonders("Garden", "decor.crystalbridge", "decor.rootbridge", "building.fairypavilion", "building.stargarden", "decor.manafountain", "decor.fairyring", "decor.glowpond", "decor.herbbed", "decor.mandrake", "decor.crystalfence", "decor.vinefence", "decor.runewall", "decor.thornhedge", "decor.icefence", "decor.garden1", "decor.garden2", "decor.garden3", "decor.garden4"),
  ...wonders("Lights", "light.mana", "light.crystal", "light.cap", "light.jar", "light.orb", "light.star", "light.brazier", "light.cage", "light.candles", "light.crescent", "light.waterorb", "light.vine", "light.beacon1", "light.beacon2", "light.beacon3", "light.beacon4", "light.moonball", "light.rainbow"),
  ...wonders("People", "people.elf", "people.dwarf", "people.mage", "people.beast", "people.witch", "people.runeknight", "people.fairy", "people.golem", "people.goblin", "people.alchemist", "people.druid", "people.bard", "people.nightlord", "people.fairyqueen", "people.centaur", "people.ghost", "people.frostling", "people.emberkin", "people.mermaid", "people.angel", "people.starkeeper", "people.moonrabbit", "people.cloudsailor", "people.puppet"),
  ...wonders("Vehicles", "decor.carpet", ...EACH.flatMap((a): SpriteKey[] => [`people.craft${a}0`, `people.craft${a}1`, `people.craft${a}2`]), "people.snailcoach", "people.pumpkincoach", "people.manatram"),
  ...wonders("Animals", "animal.wyvern", "animal.wisp", "animal.unicorn", "animal.griffin", "animal.phoenix", "animal.slime", "animal.jackalope", "animal.wingcat", "animal.spiritdeer", "animal.ninetails", "animal.captoad", "animal.owl", "animal.manafish", "animal.skywhale", "animal.seahorse", "animal.salamander", "animal.snowbear", "animal.cloudsheep"),
  paint("ground.feather", "Feather path", "Paths", Mat.Feather, "Cloud"),
  paint("ground.dawn", "Dawn tiles", "Paths", Mat.Dawn, "Cloud"),
  paint("ground.prism", "Prism path", "Paths", Mat.Prism, "Cloud"),
  paint("ground.zodiac", "Star map path", "Paths", Mat.Zodiac, "Cloud"),
  paint("ground.slate", "Storm slate", "Paths", Mat.Slate, "Cloud"),
  paint("ground.puffs", "Cloud stones", "Paths", Mat.Puffs, "Cloud"),
  paint("ground.ribbon", "Ribbon path", "Paths", Mat.Ribbon, "Cloud"),
  paint("ground.moon", "Moon path", "Paths", Mat.Moon, "Cloud"),
  paint("ground.glass", "Glass path", "Paths", Mat.Glass, "Cloud"),
  paint("ground.petals", "Petal path", "Paths", Mat.Petals, "Cloud"),
  paint("ground.breeze", "Breeze path", "Paths", Mat.Breeze, "Cloud"),
  paint("ground.aurora", "Aurora path", "Paths", Mat.Aurora, "Cloud"),
  paint("ground.chime", "Bell tiles", "Paths", Mat.Chime, "Cloud"),
  paint("ground.mint", "Mint cloud", "Terrain", Mat.Mint, "Cloud"),
  paint("ground.rose", "Rose cloud", "Terrain", Mat.Rose, "Cloud"),
  paint("ground.gilded", "Golden cloud", "Terrain", Mat.Gilded, "Cloud"),
  paint("ground.storm", "Storm cloud", "Terrain", Mat.Storm, "Cloud"),
  paint("ground.night", "Field of stars", "Terrain", Mat.Night, "Cloud"),
  paint("ground.cotton", "Cotton field", "Terrain", Mat.Cotton, "Cloud"),
  paint("ground.rainpool", "Rain pool", "Terrain", Mat.Rainpool, "Cloud"),
  paint("ground.dew", "Dew meadow", "Terrain", Mat.Dew, "Cloud"),
  ...clouds("Nature", "tree.cloudtree", "tree.suntree", "tree.bowtree", "tree.starfall", "tree.thundertree", "tree.feathertree", "tree.balloontree", "tree.dawncherry", "nature.cloudbush", "nature.sundisc", "nature.bowtulip", "nature.stargrass", "nature.windpoppy", "nature.cottonflower", "nature.thunderthistle", "nature.featherreed", "nature.dewlily", "nature.bellvine", "nature.cloudlotus", "nature.cloudrock", "nature.sunstone", "nature.skyislet"),
  ...clouds("Homes", ...provinces("hut", "house", "cottage", "townhouse", "villa", "compound"), "cloud.2.rowhouse"),
  ...clouds("Shops", ...provinces("market", "ramen", "teahouse", "store", "cafe")),
  ...clouds("Work", ...provinces("rack", "workshop", "storehouse", "mill", "loom"), "cloud.1.furnace", "cloud.2.furnace", "cloud.3.furnace"),
  ...clouds("Farms", ...provinces("plot", "farm", "estate", "orchard", "windmill"), "building.cloudpasture"),
  ...clouds("Public", ...provinces("school", "clinic", "hospital", "watchhouse", "magistrate", "firetower"), "cloud.2.academy", "cloud.3.academy"),
  ...clouds("Leisure", ...provinces("bathhouse", "theatre", "station", "carousel", "arena", "palace", "bell")),
  ...clouds("Shrines", ...provinces("temple", "pagoda", "gate", "altar", "statue"), "building.skystair"),
  ...clouds("Decor", "decor.cloudbench", "decor.skysign", "decor.weathervane", "decor.windharp", "decor.starglobe", "decor.sundial", "decor.cloudpost", "decor.skytrumpets", "decor.starchart", "decor.rainbarrel", "decor.pillowpile", "decor.kitestand", "decor.ribbonpole", "decor.moonswing", "decor.bubbler", "decor.skynest", "decor.skydrum", "decor.wingstatue", "decor.wishbottle", "decor.candycart"),
  ...clouds("Garden", "building.skypavilion", "decor.cloudfence", "decor.goldfence", "decor.bowfence", "decor.starfence", "decor.stormwall", "decor.bowbridge", "decor.cloudbridge", "decor.skypond", "decor.skyfountain", "decor.bowarch", "decor.cloudfall", "decor.skytopiary", "decor.swingbower", "decor.skybed1", "decor.skybed2", "decor.skybed3", "decor.skybed4"),
  ...clouds("Lights", "light.skypost1", "light.skybowl1", "light.skydrift1", "light.skypost2", "light.skybowl2", "light.skydrift2", "light.skypost3", "light.skybowl3", "light.skydrift3", "light.skypost4", "light.skybowl4", "light.skydrift4", "light.littlesun", "light.starstring", "light.cloudlamp", "light.boltjar", "light.aurora", "light.waterstar"),
  ...clouds("People", ...(Object.keys(FOLK) as (keyof typeof FOLK)[]).map((k): SpriteKey => `people.${k}`)),
  ...clouds("Vehicles", "people.skycoach1", "people.skyship1", "people.skywing1", "people.skycoach2", "people.skyship2", "people.skywing2", "people.skycoach3", "people.skyship3", "people.skywing3", "people.skycoach4", "people.skyship4", "people.skywing4", "people.swanboat", "people.comet", "people.paperbird", "people.cloudtram"),
  ...clouds("Animals", "animal.cloudpuppy", "animal.sunlion", "animal.stardeer", "animal.thundergoat", "animal.rainbowparrot", "animal.skydragon", "animal.skyjelly", "animal.cloudmanta", "animal.sunbutterfly", "animal.starturtle", "animal.cloudelephant", "animal.suncrane", "animal.raiju", "animal.snowswan", "animal.dreamtapir", "animal.cloudpanda", "animal.skykoi", "animal.rainbowhorse"),
  paint("ground.nacre", "Mother-of-pearl path", "Paths", Mat.Nacre, "Abyss"),
  paint("ground.tidal", "Tidal tiles", "Paths", Mat.Tidal, "Abyss"),
  paint("ground.kelpway", "Kelp mat path", "Paths", Mat.Kelpway, "Abyss"),
  paint("ground.girder", "Steel deck", "Paths", Mat.Girder, "Abyss"),
  paint("ground.porthole", "Porthole deck", "Paths", Mat.Porthole, "Abyss"),
  paint("ground.basalt", "Basalt columns", "Paths", Mat.Basalt, "Abyss"),
  paint("ground.ventway", "Glowing basalt", "Paths", Mat.Ventway, "Abyss"),
  paint("ground.pearled", "Pearl tiles", "Paths", Mat.Pearled, "Abyss"),
  paint("ground.barnacle", "Barnacle stones", "Paths", Mat.Barnacle, "Abyss"),
  paint("ground.wreck", "Shipwreck planks", "Paths", Mat.Wreck, "Abyss"),
  paint("ground.current", "Current lane", "Paths", Mat.Current, "Abyss"),
  paint("ground.bonewalk", "Whalebone walk", "Paths", Mat.Bonewalk, "Abyss"),
  paint("ground.abyssal", "Deep light tiles", "Paths", Mat.Abyssal, "Abyss"),
  paint("ground.seabed", "Sea bed", "Terrain", Mat.Seabed, "Abyss"),
  paint("ground.reefbed", "Coral reef", "Terrain", Mat.Reefbed, "Abyss"),
  paint("ground.meadow", "Seagrass meadow", "Terrain", Mat.Meadow, "Abyss"),
  paint("ground.ooze", "Deep ooze", "Terrain", Mat.Ooze, "Abyss"),
  paint("ground.vents", "Field of vents", "Terrain", Mat.Vents, "Abyss"),
  paint("ground.brine", "Brine lake", "Terrain", Mat.Brine, "Abyss"),
  paint("ground.kelpbed", "Kelp bed", "Terrain", Mat.Kelpbed, "Abyss"),
  paint("ground.glowbed", "Glowing algae field", "Terrain", Mat.Glowbed, "Abyss"),
  ...sea("Nature", "tree.kelptree", "tree.fancoral", "tree.tubesponge", "tree.brainbloom", "tree.jellytree", "tree.pearltree", "tree.blacksmoker", "tree.tubeworms", "nature.anemone", "nature.starfish", "nature.urchin", "nature.seagrass", "nature.glowalgae", "nature.seapen", "nature.bubbleweed", "nature.oyster", "nature.seacucumber", "nature.reefrock", "nature.lavastone", "nature.saltcrystal", "nature.sealotus", "nature.airspring"),
  ...sea("Homes", ...districts("hut", "house", "cottage", "townhouse", "villa", "compound"), "deep.2.rowhouse"),
  ...sea("Shops", ...districts("market", "ramen", "teahouse", "store", "cafe")),
  ...sea("Work", ...districts("rack", "workshop", "storehouse", "mill", "loom"), "deep.1.furnace", "deep.2.furnace", "deep.3.furnace"),
  ...sea("Farms", ...districts("plot", "farm", "estate", "orchard", "windmill"), "building.fishpen"),
  ...sea("Public", ...districts("school", "clinic", "hospital", "watchhouse", "magistrate", "firetower"), "deep.2.academy", "deep.3.academy"),
  ...sea("Leisure", ...districts("bathhouse", "theatre", "station", "carousel", "arena", "palace", "bell")),
  ...sea("Shrines", ...districts("temple", "pagoda", "gate", "altar", "statue"), "building.whalefall"),
  ...sea("Decor", "decor.clambench", "decor.anchor", "decor.divebell", "decor.divehelmet", "decor.amphora", "decor.sunkenchest", "decor.figurehead", "decor.shipwheel", "decor.subsign", "decor.periscope", "decor.airtank", "decor.gauge", "decor.ballast", "decor.fishnet", "decor.shellmosaic", "decor.fishbowl", "decor.jellydrum", "decor.bottlepost", "decor.shellcart", "decor.driftweed"),
  ...sea("Garden", "decor.coralfence", "decor.ribfence", "decor.pipefence", "decor.pearlfence", "decor.bulkhead", "decor.glassbridge", "decor.whalebridge", "building.shellpavilion", "decor.tidepool", "decor.whalefountain", "decor.coralarch", "decor.bubblecurtain", "decor.kelptopiary", "decor.netswing", "decor.seabed1", "decor.seabed2", "decor.seabed3", "decor.seabed4"),
  ...sea("Lights", "light.seapost1", "light.seabowl1", "light.seafloat1", "light.seapost2", "light.seabowl2", "light.seafloat2", "light.seapost3", "light.seabowl3", "light.seafloat3", "light.seapost4", "light.seabowl4", "light.seafloat4", "light.angler", "light.plankton", "light.buoy", "light.pearlstring", "light.searchlight", "light.glowtunnel"),
  ...sea("People", ...(Object.keys(SEAFOLK) as (keyof typeof SEAFOLK)[]).map((k): SpriteKey => `people.${k}`)),
  ...sea("Vehicles", "people.seacoach1", "people.seasled1", "people.seacoach2", "people.seasled2", "people.seacoach3", "people.seasled3", "people.seacoach4", "people.seasled4", "people.bathysphere", "people.commutersub", "people.rov", "people.subshuttle", "people.cargosub", "people.crabwalker", "people.jellycab", "people.turtleferry"),
  ...sea("Animals", "animal.dolphin", "animal.shark", "animal.octopus", "animal.crab", "animal.seaturtle", "animal.mantaray", "animal.narwhal", "animal.clownfish", "animal.lanternfish", "animal.lobster", "animal.seaotter", "animal.seal", "animal.penguin", "animal.electriceel", "animal.nautilus", "animal.pufferfish", "animal.seadragon", "animal.bluewhale"),
  // What every world has in a dress of its own.
  ...REALMS.flatMap((realm, i) => {
    const w = (i + 1) as 1 | 2 | 3 | 4;
    const own = stock(realm);
    const of = (name: FamilyName) => familyOf(name, w);
    const moving = (kind: string) => MOVERS.filter((k) => k.startsWith(`people.${kind}${w}`));
    return [
      ...own("Zoo", ...of("zoo")).map((i) => (PEN.test(i.id) ? { ...i, old: true as const } : i)),
      ...own("Rides", ...of("rides"), ...of("waterpark")),
      ...own("Farms", ...of("crop")),
      ...own("Ranch", ...of("ranch"), ...moving("mount")),
      ...own("On the water", ...of("tide"), ...of("fishing")),
      ...own("Dining", ...of("dining")),
      ...own("Festival", ...of("festival")),
      ...own("Transit", `rail.${w}`, `rail.${w}.fast`, `rail.${w}.ground`, `rail.${w}.span`, `rail.${w}.tube`, ...of("transit"), ...moving("sky"), ...of("air")).map((i) => (/\.(tube|metro|fast)$/.test(i.id) ? { ...i, old: true as const } : i)),
      ...own("Shrines", ...of("trophy")),
      ...own("Work", ...of("craft"), ...of("job")),
      ...own("Public", ...of("care"), ...of("grid")),
      ...own("Decor", ...of("keep")),
      ...own("Garden", ...of("garden")),
      ...own("Decor", ...of("street")),
      ...Object.entries(towersIn(w)).flatMap(([id, k]) => own(k.shelf, `tower.${w}.${id}`)),
      ...own("Vehicles", ...moving("fleet"), ...moving("boat"), ...moving("plane")),
    ];
  }),
  // Costumes know no borders.
  ...stock(null)("People", ...COSTUMED),
  ...stock(null)("Garden", "decor.dike"),
  // So are the ways from one world to the next.
  ...stock(null)("Portals", ...PORTALS),
  // The dock of older islands stood on dry land. It can still be moved there.
  ...stock(null)("Portals", "building.subdock").map((i) => ({ ...i, old: true as const })),
];

const byId = new Map(ITEMS.map((i) => [i.id, i]));
export const itemOf = (id: string | null) => (id ? byId.get(id) : undefined);

/** What one tab of the inventory shows. Tools that shape the land serve all parts. */
export const shelf = (realm: Realm, category: Category): Item[] => ITEMS.filter((i) => i.category === category && !("old" in i) && (i.realm === null || i.realm === realm));
