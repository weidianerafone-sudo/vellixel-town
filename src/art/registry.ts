import type { Sprite } from "./canvas";
import * as a from "./sprites/animals";
import * as e from "./sprites/ages";
import { renew, RENEWED, type Renewed } from "./sprites/renew";
import * as kd from "./sprites/kingdoms";
import * as hv from "./sprites/heavens";
import * as sf from "./sprites/skyfolk";
import * as sg from "./sprites/skygarden";
import * as dp from "./sprites/depths";
import * as oc from "./sprites/seafolk";
import * as og from "./sprites/seagarden";
import * as fe from "./sprites/feast";
import * as fo from "./sprites/foes";
import * as le from "./sprites/leisure";
import * as gd from "./sprites/grid";
import * as tr from "./sprites/transit";
import * as jb from "./sprites/trades";
import * as td from "./sprites/tide";
import { WORLDS, type World } from "./sprites/worlds";
import * as mk from "./sprites/marks";
import * as pl from "./sprites/plenty";
import * as al from "./sprites/alarm";
import * as now from "./sprites/now";
import * as b from "./sprites/buildings";
import { bush, cedar } from "./sprites/cedar";
import * as lv from "./sprites/living";
import * as cr from "./sprites/crafts";
import * as d from "./sprites/decor";
import { lantern, torii } from "./sprites/gate";
import * as h from "./sprites/homes";
import * as c from "./sprites/civic";
import * as cp from "./sprites/crops";
import * as f from "./sprites/farms";
import * as st from "./sprites/street";
import * as sl from "./sprites/skyline";
import * as rd from "./sprites/rides";
import { GREAT_ZOOS } from "./sprites/zoo";
import { farmhouse, storehouse } from "./sprites/house";
import * as p from "./sprites/people";
import * as m from "./sprites/moon";
import * as g from "./sprites/glade";
import * as l from "./sprites/life";
import * as k from "./sprites/folk";
import * as n from "./sprites/plants";
import * as w from "./sprites/spells";
import * as y from "./sprites/tale";
import { flowers, petal, rock, tuft, bits, burst, gift, skyLantern } from "./sprites/small";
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

/** Buildings of Edo that get a new dress in each later age. The plot stays the same, so that one can take the place of the other. */
export const AGED = {
  hut: ["home", 1, [2, 2]], rowhouse: ["home", 1, [3, 2]], house: ["home", 2, [3, 3]], cottage: ["home", 2, [4, 3]], townhouse: ["home", 3, [3, 4]], villa: ["home", 3, [4, 4]], compound: ["home", 4, [5, 4]],
  market: ["shop", 1, [2, 1]], ramen: ["shop", 2, [2, 2]], teahouse: ["shop", 3, [3, 3]], store: ["shop", 4, [4, 4]],
  rack: ["work", 1, [2, 1]], workshop: ["work", 2, [3, 2]], storehouse: ["work", 3, [3, 3]], mill: ["work", 4, [4, 4]],
  plot: ["farm", 1, [3, 3]], farm: ["farm", 2, [4, 4]], estate: ["farm", 3, [5, 4]],
  school: ["civic", 1, [4, 3]], academy: ["civic", 1, [5, 4]], clinic: ["civic", 1, [3, 3]], hospital: ["civic", 1, [5, 4]], watchhouse: ["civic", 1, [2, 2]], magistrate: ["civic", 1, [5, 4]],
  firetower: ["civic", 1, [2, 2]], bell: ["civic", 1, [2, 2]], bathhouse: ["civic", 1, [3, 3]], theatre: ["civic", 1, [5, 4]], station: ["civic", 1, [4, 3]], windmill: ["civic", 1, [3, 3]],
} as const;
export type Aged = keyof typeof AGED;
export type AgeKey = `ages.${e.Age}.${Aged}`;
const AGE_NAMES: Record<Aged, [string, string, string, string, string]> = {
  hut: ["Brick cottage", "Small tin-roof house", "Slim city house", "City cabin", "Smart cabin"], rowhouse: ["Brick row houses", "Wooden flats", "Row of studios", "Terrace homes", "Module homes"],
  house: ["Western house", "Mortar house", "Modern house", "Architect's house", "Glow house"], cottage: ["Merchant's residence", "Family house with garden", "House with solar roof", "Eco house", "Garden shell house"],
  townhouse: ["Brick mansion", "Concrete flats", "City apartments", "High-rise flats", "Sky apartments"], villa: ["Foreigner's villa", "Showa villa", "Designer villa", "Glass villa", "Floating-light villa"], compound: ["Brick quarter", "Great housing block", "Apartment tower", "Skyline apartments", "Living tower"],
  market: ["Awning stall", "Street kiosk", "Snack kiosk", "Food truck corner", "Drone kiosk"], ramen: ["Beef-pot restaurant", "Neon ramen shop", "Convenience store", "Self-service diner", "Robot kitchen"], teahouse: ["Milk hall", "Shopping arcade", "Shopping centre", "Lifestyle mall", "Hologram mall"], store: ["Ginza store", "Department store", "Shopping tower", "Flagship store", "Sky mall"],
  rack: ["Smithy yard", "Bicycle workshop", "Parcel point", "Parcel lockers", "Print kiosk"], workshop: ["Brick workshop", "Backstreet factory", "Maker studio", "Print studio", "Robot workshop"], storehouse: ["Silk mill", "Assembly hall", "Office and depot", "Logistics centre", "Drone depot"], mill: ["Steam factory", "Chemical plant", "Chip factory", "Battery factory", "Fusion works"],
  plot: ["Steam field", "Greenhouse field", "Smart greenhouse", "Hydro greenhouse", "Light garden"], farm: ["Barn farm", "Cooperative farm", "High-tech farm", "Sensor farm", "Stacked farm"], estate: ["Pioneer estate", "Machine estate", "Greenhouse estate", "Glass farm", "Farm tower"],
  school: ["Brick school", "Showa school", "Modern school", "Digital school", "Future school"], academy: ["Imperial college", "State university", "City university", "Tech university", "Mind institute"], clinic: ["Western doctor", "Town clinic", "Medical centre", "Health centre", "Med pod"], hospital: ["Red Brick hospital", "General hospital", "City hospital", "Medical tower", "Life centre"],
  watchhouse: ["Police box", "Showa police box", "Police station", "Safety centre", "Guard hub"], magistrate: ["Court of law", "City hall", "Government office", "City hall tower", "Civic crown"], firetower: ["Steam pump house", "Fire station", "Fire brigade", "Rescue centre", "Rescue tower"], bell: ["Clock tower", "Siren tower", "Digital clock tower", "Display clock", "Chime needle"],
  bathhouse: ["Tiled bath", "Chimney bath", "Spa", "Wellness spa", "Steam dome"], theatre: ["Opera house", "Cinema", "Film palace", "Giant screen cinema", "Hologram stage"], station: ["Steam railway station", "Electric railway station", "Express station", "Central station", "Maglev station"], windmill: ["Wind pump", "Steel wind wheel", "Wind turbine", "Great wind turbine", "Spiral turbine"],
};
const AGES = [1, 2, 3, 4, 5] as const;
const aged = Object.fromEntries(
  AGES.flatMap((age) =>
    (Object.keys(AGED) as Aged[]).map((base) => {
      const [role, tier, [w, d]] = AGED[base];
      const size: [number, number] = [w, d];
      const make: Make = role === "civic" ? (v, m) => e.laterCivic(age, base as e.Civic, size, v, m) : role === "farm" ? (v, m) => e.laterFarm(age, tier, size, v, m) : (v, m) => e.later(age, role, tier, size, v, m);
      return [`ages.${age}.${base}`, def(AGE_NAMES[base][age - 1], role === "civic" ? 2 : role === "farm" ? 8 : 12, 2, size, make)];
    }),
  ),
) as Record<AgeKey, SpriteDef>;

/** Later looks of what has no design of its own in the inventory. Nobody builds these: they grow out of the old ones. */
export type RenewKey = `renew.${e.Age}.${string}`;
const renewed = Object.fromEntries(
  AGES.flatMap((age) => (Object.keys(RENEWED) as Renewed[]).map((k) => [`renew.${age}.${k}`, def("Renewed", 2, 2, [...RENEWED[k]], (v, m) => renew(age, k, v, m))])),
) as Record<RenewKey, SpriteDef>;

/** What the four corners of the magic world call their buildings: ice, embers, sea and sky. */
const REALM_NAMES: Record<Aged, [string, string, string, string]> = {
  hut: ["Snow dome", "Ember hut", "Shell hut", "Cloud hut"], rowhouse: ["Icicle row", "Cinder row", "Coral row", "Cloud row"], house: ["Ice house", "Lava house", "Coral house", "Cloud villa"], cottage: ["Frost lodge", "Obsidian lodge", "Pearl lodge", "Sunbeam lodge"],
  townhouse: ["Glacier manor", "Volcano manor", "Reef manor", "Golden manor"], villa: ["Frost castle", "Fire castle", "Mermaid castle", "Angel castle"], compound: ["Ice palace", "Magma palace", "Sea palace", "Sky palace"],
  market: ["Shaved ice stand", "Ember grill", "Pearl stand", "Star stand"], ramen: ["Snowball shop", "Fire pepper kitchen", "Seaweed kitchen", "Cloud candy shop"], teahouse: ["Aurora café", "Lava lounge", "Bubble bar", "Breeze café"], store: ["Frost bazaar", "Dragon bazaar", "Tide bazaar", "Heaven bazaar"],
  rack: ["Ice cutter", "Coal digger", "Net mender", "Feather press"], workshop: ["Snowflake workshop", "Ember smithy", "Shell carver", "Harp maker"], storehouse: ["Frost store", "Obsidian foundry", "Pearl works", "Rainbow dye works"], mill: ["Aurora works", "Magma works", "Tide works", "Lightning works"],
  plot: ["Frost flower bed", "Fire pepper bed", "Kelp bed", "Cloud cotton bed"], farm: ["Ice crystal farm", "Fire pepper farm", "Kelp farm", "Cloud cotton farm"], estate: ["Winter estate", "Ember estate", "Reef estate", "Sky estate"],
  school: ["School of frost", "School of flame", "School of tides", "School of wings"], academy: ["Frost academy", "Flame academy", "Tide academy", "Star academy"], clinic: ["Snow healer", "Phoenix healer", "Pearl healer", "Angel healer"], hospital: ["Frost infirmary", "Phoenix infirmary", "Mermaid infirmary", "Heaven infirmary"],
  watchhouse: ["Frost watch", "Flame watch", "Tide watch", "Sky watch"], magistrate: ["Court of ice", "Court of fire", "Court of the sea", "Court of heaven"], firetower: ["Meltwater tower", "Rain caller", "Fountain tower", "Rain cloud tower"], bell: ["Ice bell", "Fire bell", "Sunken bell", "Heaven bell"],
  bathhouse: ["Steam ice bath", "Lava bath", "Mermaid lagoon", "Cloud bath"], theatre: ["Aurora stage", "Fire dance hall", "Whale song hall", "Harp hall"], station: ["Frost balloon port", "Ember balloon port", "Tide balloon port", "Sky balloon port"], windmill: ["Snow wind wheel", "Heat wheel", "Current wheel", "Cloud wheel"],
};
const kingdoms = Object.fromEntries(
  ([1, 2, 3, 4] as const).flatMap((k) =>
    (Object.keys(AGED) as Aged[]).map((base) => {
      const [role, tier, [w, d]] = AGED[base];
      const size: [number, number] = [w, d];
      const make: Make = role === "civic" ? (v, m) => kd.court(k, base as e.Civic, size, v, m) : role === "farm" ? (v, m) => kd.orchard(k, tier, size, v, m) : (v, m) => kd.manor(k, role, tier, size, v, m);
      return [`kingdom.${k}.${base}`, def(REALM_NAMES[base][k - 1], role === "civic" ? 2 : role === "farm" ? 4 : 6, 2, size, make)];
    }),
  ),
) as Record<`kingdom.${kd.Realm}.${Aged}`, SpriteDef>;

/** Buildings of the four provinces above the clouds that no other land has, on their plots. */
const SEATS = {
  cafe: ["café", 2, 2], loom: ["loom house", 3, 2], furnace: ["glass furnace", 3, 3], palace: ["palace", 6, 6], carousel: ["carousel", 4, 4], arena: ["arena", 4, 4],
  temple: ["temple", 5, 4], gate: ["gate", 4, 1], altar: ["altar", 2, 2], statue: ["statue", 2, 2], pagoda: ["pagoda", 3, 3],
} as const;
export type SkySeat = keyof typeof SEATS;
/** The provinces above the clouds. */
export const PROVINCES = ["Dawn", "Rainbow", "Star", "Storm"] as const;
const SKY_NAMES: Record<Aged, string> = {
  hut: "hut", rowhouse: "row houses", house: "house", cottage: "family house", townhouse: "manor", villa: "villa", compound: "residence",
  market: "stand", ramen: "kitchen", teahouse: "teahouse", store: "emporium", rack: "craft yard", workshop: "workshop", storehouse: "storehouse", mill: "works",
  plot: "field", farm: "farm", estate: "farm estate", school: "school", academy: "academy", clinic: "clinic", hospital: "hospital", watchhouse: "guard post", magistrate: "council",
  firetower: "rain tower", bell: "bell tower", bathhouse: "bath", theatre: "theatre", station: "sky station", windmill: "feather mill",
};
/** One province is enough for these, so that each category is as large as in the other lands. */
const UNBUILT = ["cloud.1.rowhouse", "cloud.3.rowhouse", "cloud.4.rowhouse", "cloud.1.academy", "cloud.4.academy", "cloud.4.furnace"] as const;
const skies = Object.fromEntries(
  ([1, 2, 3, 4] as const).flatMap((k) => [
    ...(Object.keys(AGED) as Aged[]).map((base) => {
      const [role, tier, [w, d]] = AGED[base];
      const size: [number, number] = [w, d];
      const make: Make = role === "civic" ? (v, m) => hv.seat(k, base as e.Civic, size, v, m) : role === "farm" ? (v, m) => hv.field(k, tier, size, v, m) : (v, m) => hv.hall(k, role, tier, size, v, m);
      return [`cloud.${k}.${base}`, def(`${PROVINCES[k - 1]} ${SKY_NAMES[base]}`, role === "civic" ? 2 : role === "farm" ? 3 : 6, 2, size, make)];
    }),
    ...(Object.keys(SEATS) as SkySeat[]).map((base) => {
      const [name, w, d] = SEATS[base];
      return [`cloud.${k}.${base}`, def(`${PROVINCES[k - 1]} ${name}`, 2, 2, [w, d], (v, m) => hv.seat(k, base, [w, d], v, m))];
    }),
    [`cloud.${k}.orchard`, def(`${PROVINCES[k - 1]} orchard`, 3, 2, [3, 3], (v, m) => hv.field(k, 4, [3, 3], v, m))],
  ]).filter(([key]) => !UNBUILT.includes(key as (typeof UNBUILT)[number])),
) as Record<Exclude<`cloud.${hv.Sky}.${Aged | SkySeat | "orchard"}`, (typeof UNBUILT)[number]>, SpriteDef>;

/** The districts on the floor of the sea. They keep the plots and the trades of the provinces above. */
export const DISTRICTS = ["Reef", "Glass", "Trench", "Vent"] as const;
const SEA_NAMES: Partial<Record<Aged | SkySeat, string>> = { station: "sub station", firetower: "pump tower", windmill: "tide mill", furnace: "vent furnace", loom: "sea silk house", carousel: "seahorse ride" };
type NotSunk = (typeof UNBUILT)[number] extends `cloud.${infer K}` ? K : never;
const depths = Object.fromEntries(
  Object.entries(skies).map(([key, { variants, size }]) => {
    const [, at, base] = key.split(".");
    const k = Number(at) as dp.Deep;
    const plot: [number, number] = [size[0], size[1]];
    const [role, tier] = base in AGED ? AGED[base as Aged] : ([base === "orchard" ? "farm" : "civic", 4] as const);
    const make: Make = role === "civic" ? (v, m) => dp.seat(k, base as e.Civic, plot, v, m) : role === "farm" ? (v, m) => dp.field(k, tier, plot, v, m) : (v, m) => dp.hall(k, role, tier, plot, v, m);
    const name = SEA_NAMES[base as Aged] ?? (base === "orchard" ? "coral orchard" : base in AGED ? SKY_NAMES[base as Aged] : SEATS[base as SkySeat][0]);
    return [`deep.${at}.${base}`, def(`${DISTRICTS[k - 1]} ${name}`, variants, 2, plot, make)];
  }),
) as Record<`deep.${Exclude<`${dp.Deep}.${Aged | SkySeat | "orchard"}`, NotSunk>}`, SpriteDef>;

const DEEPS = [1, 2, 3, 4] as const;
/** Everything smaller that belongs to the floor of the sea. */
const sunken = {
  "tree.kelptree": turns("Kelp tree", 3, og.kelpTree),
  "tree.fancoral": turns("Fan coral", 3, og.fanTree),
  "tree.tubesponge": turns("Tube sponge", 3, og.tubeTree),
  "tree.brainbloom": turns("Brain bloom", 3, og.brainTree),
  "tree.jellytree": turns("Jelly tree", 3, og.jellyTree),
  "tree.pearltree": turns("Pearl tree", 3, og.pearlTree),
  "tree.blacksmoker": turns("Black smoker", 3, og.ventTree),
  "tree.tubeworms": turns("Tube worms", 3, og.wormTree),
  "nature.anemone": turns("Anemone", 3, og.anemone),
  "nature.starfish": turns("Starfish", 3, og.starfish),
  "nature.urchin": turns("Sea urchin", 3, og.urchin),
  "nature.seagrass": turns("Seagrass", 3, og.seagrass),
  "nature.glowalgae": turns("Glowing algae", 3, og.glowalgae),
  "nature.seapen": turns("Sea pens", 3, og.seapen),
  "nature.bubbleweed": turns("Bubble weed", 3, og.bubbleweed),
  "nature.oyster": turns("Oyster", 3, og.oyster),
  "nature.seacucumber": turns("Sea cucumber", 3, og.cucumber),
  "nature.reefrock": turns("Reef rock", 3, og.reefRock),
  "nature.lavastone": turns("Lava stone", 3, og.lavastone),
  "nature.saltcrystal": turns("Salt crystal", 3, og.saltcrystal),
  "nature.sealotus": turns("Sea lotus", 3, og.sealotus),
  "nature.airspring": turns("Air spring", 3, og.seaSpring),
  "decor.clambench": def("Clam bench", 3, 2, [2, 1], og.clamBench),
  "decor.anchor": turns("Anchor", 3, og.anchorStone),
  "decor.divebell": turns("Diving bell", 3, og.diveBell),
  "decor.divehelmet": turns("Diving helmet", 3, og.helmetStand),
  "decor.amphora": turns("Amphora", 3, og.amphora),
  "decor.sunkenchest": turns("Sunken chest", 3, og.treasure),
  "decor.figurehead": turns("Figurehead", 3, og.figurehead),
  "decor.shipwheel": turns("Ship's wheel", 3, og.shipwheel),
  "decor.subsign": turns("Submarine sign", 3, og.subSign),
  "decor.periscope": turns("Periscope", 3, og.periscope),
  "decor.airtank": turns("Air tank", 3, og.airTank),
  "decor.gauge": turns("Pressure gauge", 3, og.pressureGauge),
  "decor.ballast": turns("Ballast pump", 3, og.pump),
  "decor.fishnet": turns("Fishing net stand", 3, og.gliderNet),
  "decor.shellmosaic": turns("Shell mosaic", 3, og.mosaic),
  "decor.fishbowl": turns("Fish bowl", 3, og.fishBowl),
  "decor.jellydrum": turns("Jellyfish drum", 3, og.drumJelly),
  "decor.bottlepost": turns("Bottle post", 3, og.messagePost),
  "decor.shellcart": def("Shell cart", 3, 2, [2, 1], og.shellCart),
  "decor.driftweed": turns("Drifting weed", 3, og.driftweed),
  "decor.coralfence": turns("Coral fence", 3, og.coralFence),
  "decor.ribfence": turns("Whalebone fence", 3, og.ribFence),
  "decor.pipefence": turns("Pipe fence", 3, og.pipeFence),
  "decor.pearlfence": turns("Pearl fence", 3, og.pearlFence),
  "decor.bulkhead": turns("Bulkhead", 3, og.bulkhead),
  "decor.glassbridge": def("Glass bridge", 3, 2, [5, 2], og.glassBridge),
  "decor.whalebridge": def("Whalebone bridge", 3, 2, [4, 1], og.whaleBridge),
  "building.shellpavilion": def("Shell pavilion", 3, 2, [2, 2], og.shellPavilion),
  "decor.tidepool": def("Tide pool", 3, 2, [3, 3], og.tidePool),
  "decor.whalefountain": def("Whale fountain", 3, 2, [2, 2], og.seaFountain),
  "decor.coralarch": def("Coral arch", 3, 2, [2, 1], og.coralArch),
  "decor.bubblecurtain": def("Bubble curtain", 3, 2, [2, 2], og.bubbleCurtain),
  "decor.kelptopiary": turns("Clipped kelp", 3, og.kelpTopiary),
  "decor.netswing": def("Net swing", 3, 2, [2, 1], og.netSwing),
  "building.fishpen": def("Fish pen", 3, 2, [3, 3], og.fishPen),
  "building.whalefall": def("Whale fall", 3, 2, [3, 3], og.whaleFall),
  "light.angler": turns("Angler lamp", 3, og.angler),
  "light.plankton": turns("Cloud of plankton", 3, og.plankton),
  "light.buoy": turns("Light buoy", 3, og.buoy),
  "light.pearlstring": def("String of pearl lights", 3, 2, [4, 1], og.lampString),
  "light.searchlight": turns("Searchlight", 3, og.searchlight),
  "light.glowtunnel": def("Glowing tunnel", 3, 2, [3, 1], og.glowTunnel),
  "animal.dolphin": turns("Dolphin", 3, oc.dolphin),
  "animal.shark": turns("Shark", 3, oc.shark),
  "animal.octopus": turns("Octopus", 3, oc.octopus),
  "animal.crab": turns("Giant crab", 3, oc.crab),
  "animal.seaturtle": turns("Sea turtle", 3, oc.seaturtle),
  "animal.mantaray": turns("Manta ray", 3, oc.mantaRay),
  "animal.narwhal": turns("Narwhal", 3, oc.narwhal),
  "animal.clownfish": turns("Clownfish", 3, oc.clown),
  "animal.lanternfish": turns("Lanternfish", 3, oc.lantern),
  "animal.lobster": turns("Lobster", 3, oc.lobster),
  "animal.seaotter": turns("Sea otter", 3, oc.otter),
  "animal.seal": turns("Seal", 3, oc.seal),
  "animal.penguin": turns("Penguin", 3, oc.penguin),
  "animal.electriceel": turns("Electric eel", 3, oc.eel),
  "animal.nautilus": turns("Nautilus", 3, oc.nautilus),
  "animal.pufferfish": turns("Pufferfish", 3, oc.pufferfish),
  "animal.seadragon": turns("Sea dragon", 3, oc.seadragon),
  "animal.bluewhale": turns("Blue whale", 3, oc.bluewhale),
  "people.bathysphere": turns("Bathysphere", 4, oc.sub("bathysphere", "bell")),
  "people.commutersub": turns("Commuter submarine", 4, oc.sub("commutersub", "bus")),
  "people.rov": turns("Research robot", 4, oc.sub("rov", "rov")),
  "people.subshuttle": turns("Submarine shuttle", 4, oc.sub("subshuttle", "dart")),
  "people.cargosub": turns("Cargo submarine", 4, oc.sub("cargosub", "cargo")),
  "people.crabwalker": turns("Crab walker", 3, oc.crabwalker),
  "people.jellycab": turns("Jellyfish cab", 3, oc.jellycab),
  "people.turtleferry": turns("Turtle ferry", 3, oc.turtleferry),
} as const satisfies Record<string, SpriteDef>;
const LAMP_NAMES = { post: "lamp post", bowl: "lamp bowl", float: "floating lamp" } as const;
const POD_NAMES = { coach: "coach", sled: "sled", jet: "jet" } as const;
const sealights = Object.fromEntries(DEEPS.flatMap((k) => [
  ...(["post", "bowl", "float"] as const).map((of) => [`light.sea${of}${k}`, turns(`${DISTRICTS[k - 1]} ${LAMP_NAMES[of]}`, 3, og.seaLamp(k, of))]),
  ...(["coach", "sled"] as const).map((of) => [`people.sea${of}${k}`, turns(`${DISTRICTS[k - 1]} ${POD_NAMES[of]}`, 4, oc.pod(k, of))]),
  [`decor.seabed${k}`, def(`${DISTRICTS[k - 1]} garden bed`, 3, 2, [2, 2], og.seaBed(k))],
])) as Record<`light.sea${"post" | "bowl" | "float"}${dp.Deep}` | `people.sea${"coach" | "sled"}${dp.Deep}` | `decor.seabed${dp.Deep}`, SpriteDef>;
const seafolk = Object.fromEntries(Object.entries(oc.SEAFOLK).map(([k, [label, make]]) => [`people.${k}`, turns(label, 3, make)])) as Record<`people.${keyof typeof oc.SEAFOLK}`, SpriteDef>;

/** Everything smaller that belongs to the land above the clouds. */
const aloft = {
  "tree.cloudtree": turns("Cloud tree", 3, sg.cloudTree),
  "tree.suntree": turns("Sun tree", 3, sg.sunTree),
  "tree.bowtree": turns("Rainbow tree", 3, sg.bowTree),
  "tree.starfall": turns("Starfall willow", 3, sg.starfall),
  "tree.thundertree": turns("Thunder tree", 3, sg.thunderTree),
  "tree.feathertree": turns("Feather palm", 3, sg.featherTree),
  "tree.balloontree": turns("Balloon tree", 3, sg.balloonTree),
  "tree.dawncherry": turns("Dawn cherry", 3, sg.dawnCherry),
  "nature.cloudbush": turns("Cloud bush", 3, sg.cloudBush),
  "nature.sundisc": turns("Sky sunflowers", 3, sg.sunDisc),
  "nature.bowtulip": turns("Rainbow tulips", 3, sg.bowTulip),
  "nature.stargrass": turns("Star grass", 3, sg.starGrass),
  "nature.windpoppy": turns("Wind poppies", 3, sg.windPoppy),
  "nature.cottonflower": turns("Cotton flowers", 3, sg.cottonFlower),
  "nature.thunderthistle": turns("Thunder thistle", 3, sg.thunderThistle),
  "nature.featherreed": turns("Feather reed", 3, sg.featherReed),
  "nature.dewlily": turns("Dew lilies", 3, sg.dewLily),
  "nature.bellvine": turns("Bell vine", 3, sg.bellVine),
  "nature.cloudlotus": turns("Cloud lotus", 3, sg.cloudLotus),
  "nature.cloudrock": turns("Cloud rock", 3, sg.cloudRock),
  "nature.sunstone": turns("Sunstone", 3, sg.sunstone),
  "nature.skyislet": turns("Tiny island", 3, sg.skyIslet),
  "decor.cloudbench": def("Cloud sofa", 3, 2, [2, 1], sg.cloudBench),
  "decor.skysign": turns("Signpost of the winds", 3, sg.skySign),
  "decor.weathervane": turns("Weather vane", 3, sg.vane),
  "decor.windharp": turns("Wind harp", 3, sg.windHarp),
  "decor.starglobe": turns("Globe of stars", 3, sg.starGlobe),
  "decor.sundial": turns("Sundial", 3, sg.sundial),
  "decor.cloudpost": turns("Cloud mailbox", 3, sg.cloudPost),
  "decor.skytrumpets": turns("Trumpets of the dawn", 3, sg.skyTrumpets),
  "decor.starchart": turns("Star chart", 3, sg.starChart),
  "decor.rainbarrel": turns("Rain barrel", 3, sg.rainBarrel),
  "decor.pillowpile": turns("Pile of pillows", 3, sg.pillowPile),
  "decor.kitestand": turns("Flying kite", 3, sg.kiteStand),
  "decor.ribbonpole": turns("Ribbon pole", 3, sg.ribbonPole),
  "decor.moonswing": turns("Moon swing", 3, sg.moonSwing),
  "decor.bubbler": turns("Bubble machine", 3, sg.bubbler),
  "decor.skynest": turns("Nest with eggs", 3, sg.skyNest),
  "decor.skydrum": turns("Thunder drum", 3, sg.skyDrum),
  "decor.wingstatue": turns("Winged statue", 3, sg.wingStatue),
  "decor.wishbottle": turns("Bottle of wishes", 3, sg.wishBottle),
  "decor.candycart": def("Cotton candy cart", 3, 2, [2, 1], sg.candyCart),
  "decor.cloudfence": turns("Cloud fence", 3, sg.cloudFence),
  "decor.goldfence": turns("Golden fence", 3, sg.goldFence),
  "decor.bowfence": turns("Rainbow fence", 3, sg.bowFence),
  "decor.starfence": turns("Star fence", 3, sg.starFence),
  "decor.stormwall": turns("Storm wall", 3, sg.stormWall),
  "decor.bowbridge": def("Rainbow bridge", 1, 2, [5, 2], sg.bowBridge),
  "decor.cloudbridge": def("Cloud bridge", 1, 2, [4, 1], sg.cloudBridge),
  "decor.skypond": def("Pond in the clouds", 3, 2, [3, 3], sg.skyPond),
  "decor.skyfountain": def("Rain fountain", 3, 2, [2, 2], sg.skyFountain),
  "decor.bowarch": def("Rainbow arch", 3, 2, [2, 1], sg.bowArch),
  "decor.cloudfall": def("Waterfall of clouds", 3, 2, [2, 2], sg.cloudFall),
  "decor.skytopiary": turns("Sky topiary", 3, sg.skyTopiary),
  "decor.swingbower": def("Flower swing", 3, 2, [2, 1], sg.swingBower),
  "decor.skybed1": def("Dawn flower bed", 3, 2, [2, 2], sg.skyBed(1)),
  "decor.skybed2": def("Rainbow flower bed", 3, 2, [2, 2], sg.skyBed(2)),
  "decor.skybed3": def("Star flower bed", 3, 2, [2, 2], sg.skyBed(3)),
  "decor.skybed4": def("Storm flower bed", 3, 2, [2, 2], sg.skyBed(4)),
  "building.skypavilion": def("Sky pavilion", 4, 2, [2, 2], sg.skyPavilion),
  "building.cloudpasture": def("Cloud sheep meadow", 3, 2, [3, 3], sg.pasture),
  "building.skystair": def("Stairway of light", 3, 2, [3, 3], sg.skyStair),
  "light.skypost1": turns("Dawn lamp post", 3, sg.skyLamp(1, "post")),
  "light.skybowl1": turns("Bowl of sunfire", 3, sg.skyLamp(1, "bowl")),
  "light.skydrift1": turns("Drifting lantern", 3, sg.skyLamp(1, "drift")),
  "light.skypost2": turns("Rainbow lamp post", 3, sg.skyLamp(2, "post")),
  "light.skybowl2": turns("Rainbow bowl", 3, sg.skyLamp(2, "bowl")),
  "light.skydrift2": turns("Drifting rainbow", 3, sg.skyLamp(2, "drift")),
  "light.skypost3": turns("Star lamp post", 3, sg.skyLamp(3, "post")),
  "light.skybowl3": turns("Star crystal", 3, sg.skyLamp(3, "bowl")),
  "light.skydrift3": turns("Drifting star", 3, sg.skyLamp(3, "drift")),
  "light.skypost4": turns("Storm lamp post", 3, sg.skyLamp(4, "post")),
  "light.skybowl4": turns("Bowl of lightning", 3, sg.skyLamp(4, "bowl")),
  "light.skydrift4": turns("Drifting storm light", 3, sg.skyLamp(4, "drift")),
  "light.littlesun": turns("Little sun", 3, sg.littleSun),
  "light.starstring": def("String of stars", 3, 2, [4, 1], sg.starString),
  "light.cloudlamp": turns("Glowing cloud", 3, sg.cloudLamp),
  "light.boltjar": turns("Lightning in a jar", 3, sg.boltJar),
  "light.aurora": def("Aurora", 3, 2, [3, 1], sg.aurora),
  "light.waterstar": turns("Star on the water", 3, sg.waterStar),
  "people.skycoach1": turns("Sun coach", 4, sf.craft(1, "coach")),
  "people.skyship1": turns("Dawn junk", 4, sf.craft(1, "ship")),
  "people.skywing1": turns("Dawn glider", 4, sf.craft(1, "wing")),
  "people.skycoach2": turns("Rainbow coach", 4, sf.craft(2, "coach")),
  "people.skyship2": turns("Rainbow ship", 4, sf.craft(2, "ship")),
  "people.skywing2": turns("Rainbow glider", 4, sf.craft(2, "wing")),
  "people.skycoach3": turns("Star coach", 4, sf.craft(3, "coach")),
  "people.skyship3": turns("Star sailer", 4, sf.craft(3, "ship")),
  "people.skywing3": turns("Night glider", 4, sf.craft(3, "wing")),
  "people.skycoach4": turns("Storm coach", 4, sf.craft(4, "coach")),
  "people.skyship4": turns("Thunder ship", 4, sf.craft(4, "ship")),
  "people.skywing4": turns("Storm glider", 4, sf.craft(4, "wing")),
  "people.swanboat": turns("Flying swan", 3, sf.swanboat),
  "people.comet": turns("Comet rider", 3, sf.comet),
  "people.paperbird": turns("Paper crane glider", 4, sf.paperbird),
  "people.cloudtram": turns("Cloud tram", 4, sf.cloudtram),
  "animal.cloudpuppy": turns("Cloud puppy", 3, sf.puppy),
  "animal.sunlion": turns("Sun lion", 3, sf.lion),
  "animal.stardeer": turns("Star deer", 3, sf.stardeer),
  "animal.thundergoat": turns("Thunder goat", 3, sf.goat),
  "animal.rainbowparrot": turns("Rainbow parrot", 3, sf.parrot),
  "animal.skydragon": turns("Sky dragon", 3, sf.dragon),
  "animal.skyjelly": turns("Sky jellyfish", 3, sf.jelly),
  "animal.cloudmanta": turns("Cloud manta", 3, sf.manta),
  "animal.sunbutterfly": turns("Sun butterfly", 3, sf.butterfly),
  "animal.starturtle": turns("Star turtle", 3, sf.starturtle),
  "animal.cloudelephant": turns("Cloud elephant", 3, sf.elephant),
  "animal.suncrane": turns("Sun crane", 3, sf.suncrane),
  "animal.raiju": turns("Thunder beast", 3, sf.raiju),
  "animal.snowswan": turns("Swan", 3, sf.swan),
  "animal.dreamtapir": turns("Dream eater", 3, sf.tapir),
  "animal.cloudpanda": turns("Cloud panda", 3, sf.panda),
  "animal.skykoi": turns("Flying koi", 3, sf.skykoi),
  "animal.rainbowhorse": turns("Rainbow horse", 3, sf.rainbowhorse),
} as const satisfies Record<string, SpriteDef>;
const skyfolk = Object.fromEntries(Object.entries(sf.FOLK).map(([k, [label, make]]) => [`people.${k}`, turns(label, 3, make)])) as Record<`people.${keyof typeof sf.FOLK}`, SpriteDef>;

const LAMPS = ["Gas lamp", "Neon street light", "Banner street light", "Slim street light", "Light needle"] as const;
const RIDES = ["Carriage", "Old-time car", "Car", "Electric car", "Hover car"] as const;
const RAILS = ["Steam tram", "Electric tram", "City tram", "Low-floor tram", "Maglev tram"] as const;
const street = Object.fromEntries(AGES.flatMap((a) => [
  [`ages.${a}.lamp`, turns(LAMPS[a - 1], 1, (v, m) => now.lantern(a, v, m))],
  [`people.ride${a}`, turns(RIDES[a - 1], 8, (v, m) => now.ride(a, v, m))],
  [`people.rail${a}`, turns(RAILS[a - 1], 6, (v, m) => now.railcar(a, v, m))],
])) as Record<`ages.${e.Age}.lamp` | `people.ride${e.Age}` | `people.rail${e.Age}`, SpriteDef>;

const AID = { fire: "Fire engine", medic: "Ambulance", guard: "Patrol car", crew: "Repair lorry" } as const;
const aid = Object.fromEntries(([1, 2, 3, 4] as const).flatMap((w) => (Object.keys(AID) as al.Aid[]).map((k) => [`people.aid${w}${k}`, turns(AID[k], 6, (v, m) => al.engine(w, k, v, m))]))) as Record<`people.aid${1 | 2 | 3 | 4}${al.Aid}`, SpriteDef>;

// What every world has in a dress of its own: zoos, water parks, ranches, the shore, restaurants, festivals and trains.
const FAMILIES = { zoo: (w: World) => ({ ...GREAT_ZOOS, ...le.zooOf(w) }), waterpark: le.waterOf, ranch: le.ranchOf, fishing: le.fishOf, tide: td.tideOf, dining: fe.diningOf, festival: fe.festivalOf, transit: tr.transitOf, trophy: fo.statuesOf, craft: cr.craftOf, keep: cr.keepOf, garden: cr.gardenOf, rides: rd.ridesOf, crop: cp.cropsOf, tower: sl.skylineOf, street: st.streetOf, job: jb.jobsOf, care: jb.careOf, air: jb.airOf, grid: gd.gridOf } as const;
export type FamilyName = keyof typeof FAMILIES;
/** Families whose things have a name of their own in each world. */
const OWN_NAME = new Set<FamilyName>(["craft", "keep", "garden", "crop"]);
/** How a thing is called in each world. */
const DRESS: Record<World, string> = { 1: "", 2: "Enchanted ", 3: "Sky ", 4: "Undersea " };
const called = (w: World, name: string) => { const full = DRESS[w] + name; return full[0].toUpperCase() + full.slice(1); };
const outings = Object.fromEntries((Object.keys(FAMILIES) as FamilyName[]).flatMap((of) => WORLDS.flatMap((w) =>
  Object.entries(FAMILIES[of](w)).map(([id, it]) => [
    `${of}.${w}.${id}`,
    def(id.startsWith("pen") || OWN_NAME.has(of) ? it.name : of === "trophy" ? `${fo.FOE_NAMES[w]}: ${it.name}` : called(w, it.name), 4, 2, [it.size[0], it.size[1]], le.build(of, w, id, it)),
  ]),
))) as Record<`${FamilyName}.${string}`, SpriteDef>;
const living = Object.fromEntries(WORLDS.flatMap((w) => [
  [`people.night${w}`, turns(["Lantern walker", "Wisp walker", "Star lamp walker", "Jelly lamp walker"][w - 1], 3, lv.nightWalker(w))],
  [`people.herald${w}`, turns("Standard bearer", 2, lv.herald(w))],
  [`people.lord${w}`, turns(["Daimyo", "Elf queen", "Cloud queen", "Sea king"][w - 1], 2, lv.sovereign(w))],
])) as Record<`people.night${World}` | `people.herald${World}` | `people.lord${World}`, SpriteDef>;
const movers = Object.fromEntries(WORLDS.flatMap((w) => [
  [`rail.${w}`, def(called(w, "elevated track"), 32, 1, [1, 1], tr.track(w))],
  [`rail.${w}.fast`, def(called(w, "fast track"), 32, 1, [1, 1], tr.track(w, true))],
  [`rail.${w}.ground`, def(called(w, "railway track"), 32, 1, [1, 1], tr.groundTrack(w))],
  [`rail.${w}.span`, def(called(w, "floating track"), 769, 1, [1, 1], tr.over(w))],
  [`rail.${w}.tube`, def(called(w, "railway tunnel"), 16, 1, [1, 1], tr.tube(w))],
  [`foe.${w}`, def(fo.FOE_NAMES[w], 2, 2, [3, 3], fo.foe(w))],
  ...([0, 1, 2, 3] as const).map((t) => [`people.sky${w}${t}`, turns(tr.TRAINS[w][t], 18, tr.car(w, t))]),
  ...Object.entries(jb.planesOf(w)).map(([id, [name, make]]) => [`people.plane${w}${id}`, turns(called(w, name), 4, make)]),
  ...Object.entries(td.boatsOf(w)).map(([id, [name, make]]) => [`people.boat${w}${id}`, turns(called(w, name), 4, make)]),
  ...Object.entries(tr.fleet[w]).map(([id, [name, make]]) => [`people.fleet${w}${id}`, turns(name, 4, make)]),
  ...Object.entries(tr.MOUNTS[w]).map(([id, [name, make]]) => [`people.mount${w}${id}`, turns(name, 3, make)]),
])) as Record<`rail.${World}` | `rail.${World}.span` | `rail.${World}.fast` | `rail.${World}.ground` | `rail.${World}.tube` | `foe.${World}` | `people.sky${World}${0 | 1 | 2 | 3}` | `people.fleet${World}${string}` | `people.boat${string}` | `people.plane${string}` | `people.mount${World}${string}`, SpriteDef>;
const costumed = Object.fromEntries(Object.entries(fo.COSPLAY).map(([k, [label, make]]) => [`people.cos${k}`, turns(label, 3, make)])) as Record<`people.cos${keyof typeof fo.COSPLAY}`, SpriteDef>;
/** The things of one family in one world. */
export const familyOf = (of: FamilyName, w: World) => Object.keys(FAMILIES[of](w)).map((id): `${FamilyName}.${World}.${string}` => `${of}.${w}.${id}`);
export const COSTUMED = Object.keys(costumed) as (keyof typeof costumed)[];
export const MOVERS = Object.keys(movers) as (keyof typeof movers)[];

export const SPRITES = {
  ...outings,
  ...movers,
  ...costumed,
  ...aged,
  ...renewed,
  ...street,
  ...aid,
  ...kingdoms,
  ...skies,
  ...aloft,
  ...skyfolk,
  ...depths,
  ...sunken,
  ...sealights,
  ...seafolk,
  "decor.vending": turns("Vending machine", 3, pl.vending),
  "decor.phonebox": turns("Phone box", 2, pl.phonebox),
  "decor.fountain": def("Fountain", 2, 2, [2, 2], pl.fountain),
  "decor.playground": def("Playground", 2, 2, [3, 2], pl.playground),
  "decor.flowerbed": def("Flower bed", 3, 2, [2, 1], pl.flowerbed),
  "decor.topiary": turns("Clipped hedge", 3, pl.topiary),
  "light.signal": turns("Traffic light", 1, pl.signal),
  "light.neon": turns("Neon sign", 3, pl.neon),
  "animal.boar": turns("Boar", 2, pl.boar),
  "animal.bear": turns("Bear", 2, pl.bear),
  "animal.squirrel": turns("Squirrel", 2, pl.squirrel),
  "animal.frog": turns("Frog", 2, pl.frog),
  "animal.crow": turns("Crow", 2, pl.crow),
  "animal.skywhale": turns("Sky whale", 2, pl.skywhale),
  "animal.seahorse": turns("Floating seahorse", 2, pl.seahorse),
  "animal.salamander": turns("Fire salamander", 2, pl.salamander),
  "animal.snowbear": turns("Star bear", 2, pl.snowbear),
  "animal.cloudsheep": turns("Cloud sheep", 2, pl.cloudsheep),
  "people.frostling": turns("Frostling", 3, pl.frostling),
  "people.emberkin": turns("Emberkin", 3, pl.emberkin),
  "people.mermaid": turns("Mermaid", 3, pl.mermaid),
  "people.angel": turns("Angel", 3, pl.angel),
  "people.starkeeper": turns("Star keeper", 3, pl.starkeeper),
  "people.moonrabbit": turns("Moon rabbit", 3, pl.moonrabbit),
  "people.cloudsailor": turns("Cloud sailor", 3, pl.cloudsailor),
  "people.puppet": turns("Clockwork puppet", 3, pl.puppet),
  "people.craft10": turns("Ice sled", 4, pl.craft(1, 0)),
  "people.craft11": turns("Snow ship", 4, pl.craft(1, 1)),
  "people.craft12": turns("Frost balloon", 4, pl.craft(1, 2)),
  "people.craft20": turns("Lava coach", 4, pl.craft(2, 0)),
  "people.craft21": turns("Ember ship", 4, pl.craft(2, 1)),
  "people.craft22": turns("Fire balloon", 4, pl.craft(2, 2)),
  "people.craft30": turns("Shell coach", 4, pl.craft(3, 0)),
  "people.craft31": turns("Tide gondola", 4, pl.craft(3, 1)),
  "people.craft32": turns("Bubble balloon", 4, pl.craft(3, 2)),
  "people.craft40": turns("Cloud coach", 4, pl.craft(4, 0)),
  "people.craft41": turns("Sky ship", 4, pl.craft(4, 1)),
  "people.craft42": turns("Star balloon", 4, pl.craft(4, 2)),
  "people.snailcoach": turns("Snail coach", 3, pl.snailcoach),
  "people.pumpkincoach": turns("Pumpkin coach", 2, pl.pumpkincoach),
  "people.manatram": turns("Mana tram", 3, pl.manatram),
  "light.beacon1": turns("Ice beacon", 2, pl.beacon(1)),
  "light.beacon2": turns("Ember bowl", 2, pl.beacon(2)),
  "light.beacon3": turns("Pearl lamp", 2, pl.beacon(3)),
  "light.beacon4": turns("Star on a cloud", 2, pl.beacon(4)),
  "light.moonball": turns("Small moon", 2, pl.moonball),
  "light.rainbow": def("Rainbow", 2, 2, [3, 1], pl.rainbow),
  "decor.garden1": def("Ice garden", 2, 2, [2, 2], pl.plot(1)),
  "decor.garden2": def("Lava pond", 2, 2, [2, 2], pl.plot(2)),
  "decor.garden3": def("Coral garden", 2, 2, [2, 2], pl.plot(3)),
  "decor.garden4": def("Cloud garden", 2, 2, [2, 2], pl.plot(4)),
  "decor.snowglobe": turns("Snow globe", 2, pl.snowglobe),
  "decor.telescope": turns("Star telescope", 2, pl.telescope),
  "building.sunaltar": def("Altar of the sun", 2, 2, [3, 3], pl.sunaltar),
  "building.expo": def("Exhibition palace", 2, 2, [5, 4], mk.expo),
  "building.radiotower": def("Radio tower", 2, 2, [4, 4], mk.radiotower),
  "building.wheel": def("Ferris wheel", 2, 2, [5, 3], mk.wheel),
  "building.subdock": def("Submarine dock", 2, 2, [4, 4], tr.subdock),
  "building.subpier": def("Submarine dock", 2, 2, [6, 5], tr.subpier),
  "building.rocket": def("Rocket base", 2, 2, [5, 5], mk.rocket),
  "people.gent": turns("Gentleman", 3, now.gent),
  "people.dame": turns("Lady with parasol", 4, now.dame),
  "people.clerk": turns("Office worker", 4, now.clerk),
  "people.office": turns("Office lady", 6, now.office),
  "people.youth": turns("Student", 6, now.youth),
  "people.nova": turns("Citizen of tomorrow", 6, now.nova),
  "people.robot": turns("Robot helper", 3, now.robot),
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
  "tree.moon": small("Magic tree", 4, m.moonTree),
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
  "building.dump": def("Dump", 4, 2, [4, 4], l.dump),
  "building.graveyard": def("Graveyard", 4, 2, [4, 4], l.graveyard),
  "building.funeral": def("Farewell hall", 2, 2, [4, 3], l.funeral),
  "decor.trashbin": turns("Trash bin", 4, l.trashbin),
  "people.coffin": turns("Coffin bearers", 2, l.coffin),
  "people.mourner": turns("Mourner", 3, l.mourner),
  "people.healer": turns("Doctor on the way", 2, l.healer),
  "people.fireman": turns("Fireman", 2, l.fireman),
  "people.hooded": turns("Somebody in a hood", 3, al.hooded),
  "fx.ring": def("Ring of candles", 1, 1, [3, 3], al.ring),
  "fx.spout": small("Burst water main", 1, al.spout),
  "fx.pothole": small("Hole in the road", 1, al.pothole),
  "fx.rubble": small("Rubble", 1, al.rubble),
  "fx.wreck": turns("Accident", 1, al.wreck),
  "fx.spray": turns("Water from the hose", 1, al.spray),
  "people.trashcart": turns("Trash collector", 3, l.trashcart),
  "people.pupil": turns("Pupil", 4, l.pupil),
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
  "building.bazaar": def("Magic bazaar", 14, 2, [4, 4], m.bazaar),
  "building.dig": def("Crystal dig", 12, 2, [2, 1], m.dig),
  "building.runeshop": def("Rune workshop", 15, 2, [3, 2], m.runeshop),
  "building.forge": def("Dwarf forge", 6, 2, [3, 3], m.forge),
  "building.golemworks": def("Golem works", 6, 2, [4, 4], m.golemworks),
  "building.glowbed": def("Glow garden", 12, 2, [3, 3], m.glowbed),
  "building.moonfarm": def("Mistberry farm", 14, 2, [4, 4], m.moonfarm),
  "building.moonestate": def("Mistberry estate", 14, 2, [5, 4], m.moonestate),
  "building.moongate": def("Magic gate", 1, 2, [4, 3], m.moongate),
  "building.caravanserai": def("Caravan yard", 2, 2, [4, 3], m.caravanserai),
  "building.moonmarket": def("Magic market", 2, 2, [5, 4], m.moonmarket),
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
  "people.planter": turns("Rice planter", 4, lv.planter),
  "people.temari": turns("Child with a ball", 4, lv.ballChild),
  "decor.dike": turns("Dike", 2, d.dike),
  ...living,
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
  "tree.spirit": small("Spirit willow", 6, g.spiritTree),
  "tree.crystal": small("Crystal tree", 3, g.crystalTree),
  "tree.lantern": small("Lantern tree", 4, g.lanternTree),
  "tree.ember": small("Ember tree", 4, g.emberTree),
  "tree.giantcap": small("Giant mushroom", 4, g.giantcap),
  "tree.coil": small("Winding tree", 4, g.coilTree),
  "tree.frost": small("Frost tree", 3, g.frostTree),
  "tree.star": small("Star tree", 3, g.starTree),
  "nature.moonflower": small("Shining cups", 3, g.moonflower),
  "nature.starbloom": small("Star flowers", 3, g.starbloom),
  "nature.glowbell": small("Glow bells", 3, g.glowbell),
  "nature.curlfern": small("Curled fern", 3, g.curlfern),
  "nature.snapper": small("Snapping plant", 3, g.snapper),
  "nature.puffball": small("Puffballs", 3, g.puffball),
  "nature.coralbush": small("Coral bush", 3, g.coralbush),
  "nature.manalily": small("Mana lily", 3, g.manalily),
  "nature.geode": small("Geode", 3, g.geode),
  "nature.floatrock": small("Floating rock", 3, g.floatrock),
  "nature.manaspring": small("Mana spring", 3, g.manaspring),
  "light.crystal": turns("Crystal lamp", 3, g.crystalLamp),
  "light.cap": turns("Mushroom lamp", 3, g.capLamp),
  "light.jar": turns("Firefly jar", 1, g.fireflyJar),
  "light.orb": turns("Floating light", 3, g.floatOrb),
  "light.star": turns("Star lamp", 3, g.starPost),
  "light.brazier": turns("Cold fire", 2, g.brazier),
  "light.cage": turns("Wisp cage", 3, g.wispCage),
  "light.candles": turns("Floating candles", 2, g.candles),
  "light.crescent": turns("Crescent lamp", 3, g.crescent),
  "light.waterorb": turns("Water light", 3, g.waterOrb),
  "decor.cauldron": turns("Cauldron", 3, g.cauldron),
  "decor.spellbook": turns("Spell book", 3, g.spellbook),
  "decor.crystalball": turns("Crystal ball", 3, g.crystalBall),
  "decor.brooms": turns("Broom rack", 1, g.brooms),
  "decor.chest": turns("Treasure chest", 3, g.chest),
  "decor.runestone": turns("Rune stone", 3, g.runestone),
  "decor.swordstone": turns("Sword in the stone", 1, g.swordstone),
  "decor.magebanner": turns("Mage banner", 4, g.mageBanner),
  "decor.mirror": turns("Magic mirror", 3, g.mirror),
  "decor.hourglass": turns("Hourglass", 3, g.hourglass),
  "decor.dragonegg": turns("Dragon egg", 4, g.dragonEgg),
  "decor.armour": turns("Suit of armour", 3, g.armour),
  "decor.armillary": turns("Star rings", 3, g.armillary),
  "decor.pumpkin": turns("Laughing pumpkin", 2, g.pumpkin),
  "decor.runesign": turns("Rune signpost", 3, g.runesign),
  "decor.mandrake": turns("Mandrake", 3, g.mandrake),
  "decor.crystalfence": turns("Crystal fence", 3, g.crystalFence),
  "decor.vinefence": turns("Flowering fence", 3, g.vineFence),
  "decor.runewall": turns("Rune wall", 3, g.runeWall),
  "decor.thornhedge": turns("Thorn hedge", 3, g.thornHedge),
  "decor.icefence": turns("Ice fence", 1, g.iceFence),
  "light.vine": def("Glowing garland", 4, 2, [4, 1], g.glowvine),
  "decor.potionshelf": def("Potion shelf", 4, 2, [2, 1], g.potionShelf),
  "decor.carpet": def("Flying carpet", 4, 2, [2, 1], g.carpet),
  "decor.crystalbridge": def("Crystal bridge", 1, 2, [5, 2], g.crystalBridge),
  "decor.rootbridge": def("Root bridge", 1, 2, [4, 1], g.rootBridge),
  "building.fairypavilion": def("Fairy pavilion", 3, 2, [2, 2], g.fairyPavilion),
  "building.stargarden": def("Star garden", 3, 2, [5, 5], g.starGarden),
  "decor.manafountain": def("Mana fountain", 3, 2, [2, 2], g.manaFountain),
  "decor.fairyring": def("Fairy ring", 3, 2, [2, 2], g.fairyRing),
  "decor.glowpond": def("Glowing pond", 3, 2, [3, 3], g.glowPond),
  "decor.herbbed": def("Herb bed", 4, 2, [2, 2], g.herbBed),
  "building.starhouse": def("Stargazer's house", 6, 2, [3, 3], w.starhouse),
  "building.library": def("Spell library", 6, 2, [4, 3], w.library),
  "building.wandshop": def("Wand shop", 6, 2, [2, 2], w.wandshop),
  "building.broomshop": def("Broom maker", 4, 2, [3, 2], w.broomshop),
  "building.alchemy": def("Alchemist's house", 6, 2, [3, 3], w.alchemy),
  "building.bakery": def("Cake bakery", 3, 2, [3, 2], w.bakery),
  "building.cloudhouse": def("Cloud house", 6, 2, [3, 3], w.cloudhouse),
  "building.crystalhome": def("Crystal cottage", 3, 2, [2, 2], w.crystalhome),
  "building.witchhut": def("Witch's hut", 3, 2, [2, 2], w.witchhut),
  "building.pumpkinhouse": def("Pumpkin house", 3, 2, [2, 2], w.pumpkinhouse),
  "building.teapothouse": def("Teapot house", 4, 2, [2, 2], w.teapothouse),
  "building.shellhouse": def("Shell house", 4, 2, [2, 2], w.shellhouse),
  "building.burrow": def("Hill burrow", 3, 2, [3, 2], w.burrow),
  "building.skyisle": def("Sky island", 6, 2, [3, 3], w.skyisle),
  "building.magicschool": def("School of magic", 3, 2, [5, 4], w.magicschool),
  "building.crystalpalace": def("Crystal palace", 3, 2, [6, 6], w.crystalpalace),
  "building.skydock": def("Airship dock", 6, 2, [4, 3], w.skydock),
  "building.clocktower": def("Clock tower", 4, 2, [2, 2], w.clocktower),
  "building.griffinstable": def("Griffin stable", 2, 2, [4, 3], w.griffinstable),
  "building.glasshouse": def("Glasshouse", 3, 2, [3, 3], w.glasshouse),
  "building.manabath": def("Mana bath", 6, 2, [3, 3], w.manabath),
  "building.magiccircus": def("Magic circus", 3, 2, [4, 4], w.magiccircus),
  "building.runebank": def("Rune bank", 2, 2, [3, 3], w.runebank),
  "building.magemill": def("Mill of light", 6, 2, [3, 3], w.magemill),
  "building.staraltar": def("Star altar", 3, 2, [2, 2], w.staraltar),
  "building.magictemple": def("Star temple", 2, 2, [5, 4], w.magictemple),
  "building.guardian": def("Stone guardian", 2, 2, [2, 2], w.guardian),
  "building.dragonstatue": def("Dragon statue", 3, 2, [3, 3], w.dragonstatue),
  "building.worldtree": def("World tree", 3, 2, [5, 5], w.worldtree),
  "building.stonecircle": def("Stone circle", 3, 2, [4, 4], w.stonecircle),
  "building.wishwell": def("Wishing well", 6, 2, [2, 2], w.wishwell),
  "building.eternalflame": def("Eternal flame", 3, 2, [2, 2], w.eternalflame),
  "building.elflight": def("Silwen's lamp", 3, 2, [2, 2], y.elflight),
  "building.konstatue": def("Statue of Kon", 3, 2, [2, 2], y.konstatue),
  "building.storystone": def("Story stone", 3, 2, [2, 1], y.storystone),
  "building.elfharp": def("Wind harp", 3, 2, [2, 2], y.elfharp),
  "building.runeanvil": def("Brumdar's anvil", 3, 2, [2, 2], y.runeanvil),
  "building.heroes": def("Heroes' stone", 3, 2, [2, 2], y.heroes),
  "building.manaprism": def("Ozra's prism", 3, 2, [2, 2], y.manaprism),
  "building.worldbell": def("Bell of two worlds", 3, 2, [3, 2], y.worldbell),
  "building.orrery": def("Dance of the planets", 4, 2, [3, 3], w.orrery),
  "building.spiritshrine": def("Spirit house", 6, 2, [1, 1], w.spiritshrine),
  "building.totem": def("Totem", 4, 2, [1, 1], w.totem),
  "building.crystalarch": def("Crystal arch", 3, 2, [4, 1], w.crystalarch),
  "people.witch": turns("Witch", 3, k.witch),
  "people.runeknight": turns("Rune knight", 3, k.runeknight),
  "people.fairy": turns("Fairy", 3, k.fairy),
  "people.golem": turns("Golem", 3, k.golem),
  "people.goblin": turns("Goblin", 3, k.goblin),
  "people.alchemist": turns("Alchemist", 6, k.alchemist),
  "people.druid": turns("Druid", 3, k.druid),
  "people.bard": turns("Bard", 3, k.bard),
  "people.nightlord": turns("Lord of the night", 3, k.nightlord),
  "people.fairyqueen": turns("Fairy queen", 3, k.fairyqueen),
  "people.centaur": turns("Centaur", 6, k.centaur),
  "people.ghost": turns("Friendly ghost", 3, k.ghost),
  "animal.unicorn": turns("Unicorn", 3, k.unicorn),
  "animal.griffin": turns("Griffin", 3, k.griffin),
  "animal.phoenix": turns("Phoenix", 2, k.phoenix),
  "animal.slime": turns("Slime", 4, k.slime),
  "animal.jackalope": turns("Horned hare", 3, k.jackalope),
  "animal.wingcat": turns("Winged cat", 3, k.wingcat),
  "animal.spiritdeer": turns("Spirit deer", 3, k.spiritdeer),
  "animal.ninetails": turns("Many-tailed fox", 3, k.ninetails),
  "animal.captoad": turns("Mushroom toad", 3, k.captoad),
  "animal.owl": turns("Letter owl", 3, k.owl),
  "animal.manafish": turns("Mana fish", 3, k.manafish),
  "ground.tuft": small("Grass tuft", 6, (v) => tuft(v)),
  "fx.petal": small("Petal", 1, () => petal()),
  "fx.burst": small("Firework", 5, burst),
  "fx.skylantern": small("Sky lantern", 4, skyLantern),
  "fx.bits": small("Festival confetti", 7, bits),
  "fx.shoal": small("Shoal of fish", 4, (v) => td.shoal(v, false)),
  "fx.gift": small("Gift", 4, gift),
  "fx.bubble": small("Bubble", 23, (v) => c.bubble(v)),
  "fx.saucer": small("Hollow ship", 1, m.saucer),
  "fx.star": small("Falling star", 1, () => m.star()),
  "fx.fallen": small("Star on the ground", 1, (v) => pl.fallen(v, false)),
  "fx.imp": turns("Imp", 3, m.imp),
  "fx.fire": small("Fire", 1, d.blaze),
} satisfies Record<string, SpriteDef>;

/** Families are built from lists, so their keys are patterns. */
export type SpriteKey = keyof typeof SPRITES | keyof typeof outings | keyof typeof movers;

export const isSpriteKey = (k: unknown): k is SpriteKey => typeof k === "string" && Object.hasOwn(SPRITES, k);
export const defOf = (key: SpriteKey): SpriteDef => (SPRITES as Record<string, SpriteDef>)[key];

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
