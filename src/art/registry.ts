import type { Sprite } from "./canvas";
import * as a from "./sprites/animals";
import * as b from "./sprites/buildings";
import { bush, cedar } from "./sprites/cedar";
import * as d from "./sprites/decor";
import { lantern, torii } from "./sprites/gate";
import * as h from "./sprites/homes";
import * as c from "./sprites/civic";
import * as f from "./sprites/farms";
import { farmhouse, storehouse } from "./sprites/house";
import * as p from "./sprites/people";
import * as m from "./sprites/moon";
import * as n from "./sprites/plants";
import { flowers, petal, rock, tuft } from "./sprites/small";
import { sakura } from "./sprites/sakura";
import { shrine } from "./sprites/shrine";
import * as t from "./sprites/traffic";

export interface SpriteRequest {
  variant: number;
  facing: number;
}

export interface SpriteDef {
  label: string;
  variants: number;
  facings: number;
  /** Tiles along x and y in facing 0. Facing 1 swaps them. */
  size: readonly [number, number];
  make: (r: SpriteRequest) => Sprite;
}

type Make = (variant: number, mirror: boolean) => Sprite;
const def = (label: string, variants: number, facings: number, size: [number, number], make: Make): SpriteDef => ({
  label, variants, facings, size, make: (r) => make(r.variant, r.facing === 1),
});
/** Something round that looks the same from both sides. */
const small = (label: string, variants: number, make: Make) => def(label, variants, 1, [1, 1], make);
/** A single tile with a front. */
const turns = (label: string, variants: number, make: Make) => def(label, variants, 2, [1, 1], make);

export const SPRITES = {
  "tree.sakura": small("Cherry", 4, (v) => sakura(v)),
  "tree.sakura.bare": small("Cherry, winter", 4, (v) => sakura(v, { bare: true })),
  "tree.maple": small("Maple", 4, (v) => sakura(v, { maple: true })),
  "tree.cedar": small("Cedar", 4, (v) => cedar(v)),
  "tree.pine": small("Garden pine", 4, n.pine),
  "tree.bamboo": small("Bamboo", 4, n.bamboo),
  "tree.ginkgo": small("Ginkgo", 3, n.ginkgo),
  "tree.willow": small("Willow", 3, n.willow),
  "nature.bush": small("Bush", 4, (v) => bush(v)),
  "nature.azalea": small("Azalea", 3, (v) => n.shrub("azalea", v)),
  "nature.hydrangea": small("Hydrangea", 3, (v) => n.shrub("hydrangea", v)),
  "nature.camellia": small("Camellia", 3, (v) => n.shrub("camellia", v)),
  "nature.flowers": small("Flowers", 3, (v) => flowers(v)),
  "nature.iris": small("Iris", 3, (v) => n.stems("iris", v)),
  "nature.lily": small("Spider lily", 3, (v) => n.stems("lily", v)),
  "nature.lavender": small("Bellflower", 3, (v) => n.stems("lavender", v)),
  "nature.sunflower": small("Sunflowers", 3, (v) => n.stems("sunflower", v)),
  "nature.pampas": small("Pampas grass", 3, (v) => n.stems("pampas", v)),
  "nature.reeds": small("Reeds", 3, (v) => n.stems("reeds", v)),
  "nature.lotus": small("Lotus", 4, n.lotus),
  "nature.vegetables": def("Vegetables", 3, 1, [2, 2], n.vegetables),
  "nature.rock": small("Rocks", 4, (v) => rock(v)),
  "nature.boulder": def("Boulder", 3, 1, [2, 2], n.boulder),
  "nature.stump": small("Tree stump", 2, n.stump),
  "nature.crystal": small("Crystals", 6, m.crystals),
  "nature.glowcap": small("Glowing mushrooms", 6, m.glowcap),
  "tree.moon": small("Moon tree", 4, m.moonTree),
  "nature.ash": small("Ashes", 4, (v) => c.ash(v, false)),
  "building.shrine": def("Shrine", 1, 2, [4, 3], (_v, m) => shrine(undefined, m)),
  "building.farmhouse": def("Farmhouse", 1, 2, [5, 4], (_v, m) => farmhouse(0, m)),
  "building.cottage": def("Cottage", 31, 2, [4, 3], (v, m) => (v ? h.cottageOf(v - 1, m) : farmhouse(1, m))),
  "building.house": def("House", 24, 2, [3, 3], h.houseOf),
  "building.rowhouse": def("Row house", 24, 2, [3, 2], h.rowhouse),
  "building.villa": def("Villa", 24, 2, [4, 4], h.villaOf),
  "building.storehouse": def("Storehouse", 21, 2, [3, 3], (v, m) => (v ? h.worksOf(v - 1, m) : storehouse(m))),
  "building.mill": def("Great workshop", 16, 2, [4, 4], h.millOf),
  "building.townhouse": def("Townhouse", 39, 2, [3, 4], (v, m) => (v > 2 ? h.townhouseOf(v - 3, m) : b.townhouse(v, m))),
  "building.teahouse": def("Teahouse", 25, 2, [3, 3], (v, m) => (v ? h.innOf(v - 1, m) : b.teahouse(m))),
  "building.store": def("Grand store", 16, 2, [4, 4], h.storeOf),
  "building.compound": def("Town block", 20, 2, [5, 4], h.compound),
  "building.watermill": def("Watermill", 1, 2, [4, 3], (_v, m) => b.watermill(m)),
  "building.hotspring": def("Hot spring", 1, 2, [4, 4], (_v, m) => b.hotspring(m)),
  "building.temple": def("Temple hall", 1, 2, [6, 5], (_v, m) => b.temple(m)),
  "building.pagoda": def("Pagoda", 1, 2, [4, 4], (_v, m) => b.pagoda(m)),
  "building.castle": def("Castle keep", 1, 2, [6, 6], (_v, m) => b.castle(m)),
  "building.bell": def("Bell tower", 1, 2, [2, 2], (_v, m) => b.bellTower(m)),
  "building.gate": def("Temple gate", 1, 2, [4, 2], (_v, m) => b.templeGate(m)),
  "building.torii": def("Torii gate", 1, 2, [4, 1], (_v, m) => torii(m)),
  "building.smalltorii": def("Small torii", 1, 2, [2, 1], (_v, m) => b.smallTorii(m)),
  "building.seatorii": def("Sea torii", 1, 2, [5, 2], (_v, m) => b.seaTorii(m)),
  "building.ramen": def("Ramen stall", 27, 2, [2, 2], (v, m) => (v > 1 ? h.shopOf(v - 2, m) : b.ramen(v, m))),
  "building.market": def("Market stall", 22, 2, [2, 1], (v, m) => (v > 1 ? h.stall(v - 2, m) : b.market(v, m))),
  "building.gazebo": def("Garden pavilion", 1, 2, [2, 2], (_v, m) => b.gazebo(m)),
  "building.hut": def("Hut", 37, 2, [2, 2], (v, m) => (v ? h.hutOf(v - 1, m) : b.hut(m))),
  "building.workshop": def("Craft workshop", 26, 2, [3, 2], (v, m) => (v ? h.workshopOf(v - 1, m) : b.workshop(m))),
  "building.granary": def("Granary", 1, 2, [2, 2], (_v, m) => b.granary(m)),
  "building.jetty": def("Jetty", 1, 2, [4, 1], (_v, m) => b.boathouse(m)),
  "building.school": def("Temple school", 2, 2, [4, 3], c.school),
  "building.academy": def("Academy", 2, 2, [5, 4], c.academy),
  "building.clinic": def("Doctor", 2, 2, [3, 3], c.clinic),
  "building.hospital": def("Hospital", 2, 2, [5, 4], c.hospital),
  "building.watchhouse": def("Watch house", 2, 2, [2, 2], c.watchhouse),
  "building.magistrate": def("Magistrate", 2, 2, [5, 4], c.magistrate),
  "building.firetower": def("Fire tower", 2, 2, [2, 2], c.firetower),
  "building.bathhouse": def("Public bath", 2, 2, [3, 3], c.bathhouse),
  "building.wasteyard": def("Waste yard", 2, 2, [3, 2], c.wasteyard),
  "building.theatre": def("Playhouse", 2, 2, [5, 4], c.theatre),
  "building.sumo": def("Sumo ring", 2, 2, [4, 4], c.sumo),
  "building.fishery": def("Fishers' hut", 2, 2, [3, 3], c.fishery),
  "building.harbor": def("Harbour", 2, 2, [5, 4], c.harbor),
  "building.relay": def("Relay station", 2, 2, [4, 4], c.relay),
  "building.park": def("Strolling garden", 2, 2, [5, 5], c.park),
  "building.goldhall": def("Golden hall", 1, 2, [5, 5], c.goldhall),
  "building.observatory": def("Observatory", 1, 2, [3, 3], c.observatory),
  "building.plot": def("Vegetable field", 24, 2, [3, 3], f.plot),
  "building.farm": def("Farm", 24, 2, [4, 4], f.farm),
  "building.estate": def("Farm estate", 16, 2, [5, 4], f.estate),
  "building.cornerpost": def("Corner guard", 2, 2, [1, 1], t.cornerpost),
  "building.mound": def("Roundabout", 3, 2, [3, 3], t.mound),
  "building.tollgate": def("Toll gate", 2, 2, [3, 2], t.tollgate),
  "building.kago": def("Palanquin stand", 2, 2, [2, 2], t.kago),
  "building.landing": def("Boat landing", 2, 2, [3, 2], t.landing),
  "building.station": def("Tram station", 2, 2, [4, 3], t.station),
  "building.windmill": def("Windmill", 2, 2, [3, 3], t.windmill),
  "building.kiln": def("Charcoal kiln", 2, 2, [3, 2], t.kiln),
  "building.shroom": def("Mushroom house", 21, 2, [2, 2], m.shroom),
  "building.treehouse": def("Elf treehouse", 20, 2, [3, 3], m.treehouse),
  "building.runehall": def("Rune hall", 20, 2, [3, 4], m.runehall),
  "building.spire": def("Crystal spire", 20, 2, [5, 4], m.spire),
  "building.charmstall": def("Charm stall", 14, 2, [2, 1], m.charmstall),
  "building.potions": def("Potion shop", 14, 2, [2, 2], m.potions),
  "building.dragoninn": def("Dragon inn", 20, 2, [3, 3], m.dragoninn),
  "building.bazaar": def("Moon bazaar", 14, 2, [4, 4], m.bazaar),
  "building.dig": def("Crystal dig", 12, 2, [2, 1], m.dig),
  "building.runeshop": def("Rune workshop", 15, 2, [3, 2], m.runeshop),
  "building.forge": def("Dwarf forge", 6, 2, [3, 3], m.forge),
  "building.golemworks": def("Golem works", 6, 2, [4, 4], m.golemworks),
  "building.glowbed": def("Glow garden", 12, 2, [3, 3], m.glowbed),
  "building.moonfarm": def("Moonberry farm", 14, 2, [4, 4], m.moonfarm),
  "building.moonestate": def("Moonberry estate", 14, 2, [5, 4], m.moonestate),
  "building.moongate": def("Moon gate", 1, 2, [4, 3], m.moongate),
  "building.caravanserai": def("Caravan yard", 2, 2, [4, 3], m.caravanserai),
  "building.moonmarket": def("Moon market", 2, 2, [5, 4], m.moonmarket),
  "building.tavern": def("Dwarf tavern", 2, 2, [3, 3], m.tavern),
  "building.grove": def("Elf grove", 2, 2, [3, 3], m.grove),
  "building.lodge": def("Beastfolk lodge", 2, 2, [4, 3], m.lodge),
  "building.magetower": def("Mage tower", 2, 2, [2, 2], m.magetower),
  "building.guild": def("Adventurers' guild", 2, 2, [4, 3], m.guild),
  "building.manaworks": def("Mana works", 2, 2, [4, 4], m.manaworks),
  "building.pylon": def("Barrier pylon", 2, 2, [2, 2], m.pylon),
  "building.dragonpad": def("Dragon landing", 2, 2, [5, 5], m.dragonpad),
  "building.warpstone": def("Warp stone", 2, 2, [2, 2], m.warpstone),
  "decor.conduit": turns("Mana conduit", 1, m.conduit),
  "decor.rift": def("Rift", 1, 2, [2, 2], m.rift),
  "decor.ship": def("Sailing ship", 7, 2, [5, 2], c.ship),
  "decor.lantern": small("Stone lantern", 1, () => lantern()),
  "decor.bench": def("Tea bench", 1, 2, [2, 1], d.teaBench),
  "decor.parasol": small("Red parasol", 1, d.parasol),
  "decor.well": turns("Well", 1, d.well),
  "decor.fence": turns("Bamboo fence", 1, d.bambooFence),
  "decor.planks": turns("Plank fence", 1, d.plankFence),
  "decor.redfence": turns("Red railing", 1, d.redFence),
  "decor.wall": turns("Stone wall", 1, d.stoneWall),
  "decor.plaster": turns("Garden wall", 1, d.plasterWall),
  "decor.hedge": turns("Hedge", 1, d.hedge),
  "decor.bridge": def("Red bridge", 1, 2, [5, 2], d.redBridge),
  "decor.plankbridge": def("Plank bridge", 1, 2, [4, 1], d.plankBridge),
  "decor.boat": def("Rowboat", 2, 2, [3, 1], d.rowboat),
  "decor.banner": turns("Banner", 4, d.banner),
  "decor.koinobori": small("Carp streamers", 1, d.koinobori),
  "decor.chimes": def("Wind chimes", 1, 2, [2, 1], d.windChimes),
  "decor.jizo": small("Jizo statue", 4, d.jizo),
  "decor.kitsune": turns("Fox statue", 1, d.kitsune),
  "decor.buddha": def("Great Buddha", 1, 1, [2, 2], d.buddha),
  "decor.hokora": turns("Wayside shrine", 1, d.shrineBox),
  "decor.offering": turns("Offering box", 1, d.offering),
  "decor.basin": def("Water basin", 1, 2, [2, 2], d.basin),
  "decor.ema": def("Prayer plaques", 1, 2, [2, 1], d.ema),
  "decor.shishi": turns("Bamboo spout", 1, d.shishi),
  "decor.taiko": turns("Taiko drum", 1, d.taiko),
  "decor.sake": def("Sake barrels", 1, 2, [2, 1], d.sake),
  "decor.rice": turns("Rice bales", 1, d.rice),
  "decor.cart": def("Handcart", 2, 2, [2, 1], d.cart),
  "decor.firewood": def("Firewood", 1, 2, [2, 1], d.firewood),
  "decor.rack": def("Drying rack", 20, 2, [2, 1], (v, m) => (v > 1 ? h.craftYard(v - 2, m) : d.rack(v, m))),
  "decor.scarecrow": turns("Scarecrow", 1, d.scarecrow),
  "decor.sign": turns("Signpost", 2, d.signpost),
  "decor.postbox": small("Post box", 1, d.postbox),
  "decor.daruma": small("Daruma", 1, d.daruma),
  "decor.kadomatsu": small("New Year pine", 1, d.kadomatsu),
  "decor.bonsai": turns("Bonsai", 1, d.bonsai),
  "decor.cairn": small("Stone cairn", 1, d.cairn),
  "decor.snowman": small("Snowman", 1, d.snowman),
  "light.post": turns("Paper lantern", 2, d.paperLantern),
  "light.string": def("Lantern string", 1, 2, [4, 1], d.lanternString),
  "light.rack": def("Lantern stand", 1, 2, [2, 1], d.lanternRack),
  "light.shrine": small("Shrine lantern", 1, d.steppedLantern),
  "light.garden": small("Garden light", 1, d.gardenLight),
  "light.andon": small("Floor lamp", 1, d.andon),
  "light.street": small("Street lamp", 1, d.streetLamp),
  "light.bamboo": small("Bamboo light", 1, d.bambooLight),
  "light.torch": small("Torch", 1, d.torch),
  "light.campfire": small("Campfire", 1, d.campfire),
  "light.floating": small("Floating lantern", 2, d.floating),
  "light.mana": turns("Mana lamp", 1, m.manaLamp),
  "people.samurai": turns("Samurai", 3, p.samurai),
  "people.guard": turns("Armoured samurai", 2, p.guard),
  "people.rider": turns("Mounted samurai", 2, p.rider),
  "people.rickshaw": def("Rickshaw", 2, 2, [2, 1], p.rickshaw),
  "people.lady": turns("Lady in kimono", 3, p.lady),
  "people.maiden": turns("Shrine maiden", 1, p.maiden),
  "people.monk": turns("Monk", 2, p.monk),
  "people.ninja": turns("Ninja", 2, p.ninja),
  "people.sumo": turns("Sumo wrestler", 1, p.sumo),
  "people.farmer": turns("Farmer", 2, p.farmer),
  "people.carpenter": turns("Carpenter", 3, p.carpenter),
  "people.peddler": turns("Peddler", 2, p.peddler),
  "people.fisher": turns("Fisher", 1, p.fisher),
  "people.child": turns("Child", 2, p.child),
  "people.palanquin": turns("Palanquin", 2, p.palanquin),
  "people.packhorse": turns("Pack horse", 6, p.packhorse),
  "people.carter": turns("Carter", 6, p.carter),
  "people.tram": turns("Ox tram", 6, t.tram),
  "people.elf": turns("Elf", 6, p.elf),
  "people.dwarf": turns("Dwarf", 3, p.dwarf),
  "people.mage": turns("Mage", 3, p.mage),
  "people.beast": turns("Beastfolk", 3, p.beast),
  "animal.wyvern": turns("Wyvern", 3, m.wyvern),
  "animal.wisp": turns("Wisp", 2, m.wisp),
  "animal.shiba": turns("Shiba dog", 3, a.shiba),
  "animal.cat": turns("Cat", 3, a.cat),
  "animal.deer": turns("Deer", 2, a.deer),
  "animal.fox": turns("Fox", 2, a.fox),
  "animal.tanuki": turns("Tanuki", 1, a.tanuki),
  "animal.macaque": turns("Snow monkey", 1, a.macaque),
  "animal.horse": turns("Horse", 3, a.horse),
  "animal.rabbit": turns("Rabbit", 2, a.rabbit),
  "animal.crane": turns("Crane", 1, a.crane),
  "animal.chicken": turns("Chicken", 2, a.chicken),
  "animal.duck": turns("Duck", 2, a.duck),
  "animal.koi": turns("Koi carp", 3, a.koi),
  "animal.turtle": turns("Turtle", 1, a.turtle),
  "ground.tuft": small("Grass tuft", 6, (v) => tuft(v)),
  "fx.petal": small("Petal", 1, () => petal()),
  "fx.bubble": small("Bubble", 11, (v) => c.bubble(v)),
  "fx.saucer": small("Hollow ship", 1, m.saucer),
  "fx.star": small("Falling star", 1, () => m.star()),
  "fx.imp": turns("Imp", 3, m.imp),
  "fx.fire": small("Fire", 1, d.blaze),
} satisfies Record<string, SpriteDef>;

export type SpriteKey = keyof typeof SPRITES;

export const isSpriteKey = (k: unknown): k is SpriteKey => typeof k === "string" && Object.hasOwn(SPRITES, k);
export const defOf = (key: SpriteKey): SpriteDef => SPRITES[key];

export function footprintOf(key: SpriteKey, facing: number): [number, number] {
  const [w, d] = defOf(key).size;
  return facing === 1 ? [d, w] : [w, d];
}

const cache = new Map<string, Sprite>();

/** Swaps a generated sprite for another source, such as an imported PNG sheet, under the same key. */
export function overrideSprite(key: SpriteKey, r: SpriteRequest, sprite: Sprite): void {
  cache.set(`${key}/${r.variant}/${r.facing}`, sprite);
}

export function getSprite(key: SpriteKey, variant = 0, facing = 0): Sprite {
  const id = `${key}/${variant}/${facing}`;
  let s = cache.get(id);
  if (!s) {
    s = defOf(key).make({ variant, facing });
    cache.set(id, s);
  }
  return s;
}
