import type { SpriteKey } from "../art/registry";
import type { Land } from "../city/realm";

/** What zoos, water parks, ranches, piers, kitchens and festivals bring in: a collection that belongs to the player and travels along. */

/** 1 Japan and its countries, 2 the magic world, 3 the clouds, 4 the sea floor. */
export type Realm = 1 | 2 | 3 | 4;
export const REALM_IDS: Realm[] = [1, 2, 3, 4];
export const REALM_NAME: Record<Realm, string> = { 1: "Japan", 2: "Magic world", 3: "Cloud Kingdom", 4: "Abyssal Dome" };
export const realmOf = (land: Land): Realm => (land === "moon" ? 2 : land === "sky" ? 3 : land === "deep" ? 4 : 1);

export type Source = "zoo" | "waterpark" | "ranch" | "fishing" | "dining" | "festival" | "foe";
export const SOURCES: { id: Source; name: string; about: string }[] = [
  { id: "zoo", name: "Zoo", about: "Animal tokens, fodder and fences for exotic guests" },
  { id: "waterpark", name: "Waterpark", about: "Slide parts, pool tiles and summer goods" },
  { id: "ranch", name: "Barn and ranch", about: "Milk, wool, eggs and feed. Stables let you give out mounts" },
  { id: "fishing", name: "Fishing spot", about: "Fresh fish, sea fish and things that sank long ago" },
  { id: "dining", name: "Restaurants", about: "Meals cooked from your goods. They help for some days" },
  { id: "festival", name: "Festivals", about: "Gifts that lie on the streets while a festival lasts" },
  { id: "foe", name: "Yearly beast", about: "Only for those who win against it" },
];

export type Shape =
  | "token" | "sack" | "fence" | "slide" | "tile" | "ring" | "fan" | "bottle" | "wool" | "egg" | "fish" | "vase" | "shell" | "bowl" | "sushi" | "box" | "steak" | "bread" | "pot"
  | "lantern" | "ticket" | "pin" | "fang" | "feather" | "leaf" | "ribbon" | "core" | "cheese" | "heart"
  | "log" | "block" | "bolt" | "cask" | "hammer";
/** What eating or lighting it does: a better mood, more guests, or luck in finding things. */
export interface Boost { kind: "mood" | "guests" | "luck"; power: number; days: number }
export interface Good {
  id: string;
  name: string;
  source: Source;
  /** World in which it is found and works. Null for goods that work everywhere. */
  realm: Realm | null;
  shape: Shape;
  tones: [light: string, mid: string, dark: string];
  /** Mon that a merchant gives for one. */
  value: number;
  /** How often it turns up among the finds of its source. 0 when it is only made or won. */
  luck: number;
  recipe?: [good: string, n: number][];
  boost?: Boost;
}

const RED: Good["tones"] = ["#ec7a5a", "#cf4035", "#95243b"];
const GOLD: Good["tones"] = ["#ffe193", "#fdb04e", "#b0623a"];
const BLUE: Good["tones"] = ["#a6d4b2", "#4a9296", "#2f5a78"];
const SKY: Good["tones"] = ["#e2f0f9", "#94b8e0", "#5a7ab0"];
const GREEN: Good["tones"] = ["#c4c058", "#7a9a44", "#447040"];
const WOOD: Good["tones"] = ["#d49a62", "#a56a44", "#6b4034"];
const CREAM: Good["tones"] = ["#fffaf0", "#f0dcc0", "#c4a68c"];
const PINK: Good["tones"] = ["#fbd3cc", "#eba8bd", "#b0607c"];
const VIOLET: Good["tones"] = ["#e0a6ec", "#9a62c8", "#532f82"];
const TEAL: Good["tones"] = ["#bdf0e0", "#5aa8b0", "#2b5a77"];
const NAVY: Good["tones"] = ["#8fc6d8", "#3a6a9e", "#172a5e"];
const STONE: Good["tones"] = ["#dfe4e0", "#aab5be", "#6b7488"];
const BROWN: Good["tones"] = ["#e0a070", "#9c5a3c", "#5c3030"];

const good = (id: string, name: string, source: Source, realm: Realm | null, shape: Shape, tones: Good["tones"], value: number, luck: number, more: Partial<Good> = {}): Good => ({ id, name, source, realm, shape, tones, value, luck, ...more });
const meal = (id: string, name: string, shape: Shape, tones: Good["tones"], value: number, recipe: [string, number][], kind: Boost["kind"], power: number, days: number, realm: Realm | null = null) =>
  good(id, name, "dining", realm, shape, tones, value, 0, { recipe, boost: { kind, power, days } });

export const GOODS: Good[] = [
  // These work in every world.
  good("token", "Animal token", "zoo", null, "token", GOLD, 14, 5),
  good("fodder", "Exotic fodder", "zoo", null, "sack", GREEN, 10, 4),
  good("fence", "Enclosure fence", "zoo", null, "fence", WOOD, 16, 3),
  good("slide", "Slide module", "waterpark", null, "slide", BLUE, 22, 2),
  good("pooltile", "Pool tile", "waterpark", null, "tile", TEAL, 12, 5),
  good("swimring", "Swim ring", "waterpark", null, "ring", RED, 15, 4),
  good("fan", "Summer fan", "waterpark", null, "fan", PINK, 18, 3),
  good("milk", "Fresh milk", "ranch", null, "bottle", CREAM, 9, 5),
  good("wool", "Ball of wool", "ranch", null, "wool", CREAM, 14, 4),
  good("egg", "Eggs", "ranch", null, "egg", GOLD, 8, 5),
  good("feed", "Animal feed", "ranch", null, "sack", WOOD, 7, 5),
  good("river", "River fish", "fishing", null, "fish", GREEN, 10, 5),
  good("seafish", "Sea fish", "fishing", null, "fish", NAVY, 13, 5),
  good("shell", "Pretty shell", "fishing", null, "shell", PINK, 16, 3),
  good("relic", "Sunken relic", "fishing", null, "vase", BROWN, 60, 1),
  meal("ramen", "Bowl of ramen", "bowl", RED, 40, [["egg", 2], ["seafish", 1]], "mood", 5, 25),
  meal("sushi", "Sushi platter", "sushi", RED, 60, [["seafish", 3], ["river", 1]], "guests", 30, 25),
  meal("bento", "Bento box", "box", WOOD, 45, [["egg", 2], ["river", 2]], "mood", 6, 20),
  meal("steak", "Steak dinner", "steak", BROWN, 55, [["feed", 3], ["milk", 2]], "guests", 25, 30),
  meal("bread", "Warm bread", "bread", GOLD, 30, [["milk", 2], ["egg", 1]], "mood", 4, 30),
  meal("stew", "Tavern stew", "pot", BROWN, 65, [["river", 2], ["milk", 2], ["fodder", 1]], "luck", 2, 30),
  good("ticket", "Festival ticket", "festival", null, "ticket", RED, 20, 4),
  good("pin", "Collector's pin", "festival", null, "pin", GOLD, 28, 3),
  good("lantern", "Little lantern", "festival", null, "lantern", RED, 24, 4, { boost: { kind: "luck", power: 2, days: 12 } }),
  // These are found in one world, and only work there.
  good("cranefeather", "Crane feather", "zoo", 1, "feather", CREAM, 45, 1.5),
  good("bambooslide", "Bamboo slide", "waterpark", 1, "slide", GREEN, 45, 1.5),
  good("tealeaf", "Mountain tea", "ranch", 1, "leaf", GREEN, 40, 1.5, { boost: { kind: "mood", power: 4, days: 20 } }),
  good("goldcarp", "Golden carp", "fishing", 1, "fish", GOLD, 80, 1),
  meal("wagashi", "Wagashi sweets", "box", PINK, 110, [["tealeaf", 1], ["egg", 2], ["milk", 1]], "guests", 45, 30, 1),
  good("paperlantern", "Paper crane lantern", "festival", 1, "lantern", GOLD, 60, 2, { boost: { kind: "guests", power: 25, days: 15 } }),
  good("whisker", "Catfish whisker", "foe", 1, "ribbon", BROWN, 400, 0),
  good("edocore", "Dragon Vein Core", "foe", 1, "core", RED, 900, 0, { boost: { kind: "guests", power: 60, days: 90 } }),
  good("griffinfeather", "Griffin feather", "zoo", 2, "feather", GOLD, 50, 1.5),
  good("manatile", "Mana tile", "waterpark", 2, "tile", VIOLET, 48, 1.5),
  good("mooncheese", "Mooncow cheese", "ranch", 2, "cheese", VIOLET, 44, 1.5),
  good("runerelic", "Rune relic", "fishing", 2, "vase", VIOLET, 95, 1),
  meal("manabrew", "Mana brew", "bottle", VIOLET, 120, [["mooncheese", 1], ["fodder", 2], ["shell", 1]], "luck", 3, 30, 2),
  good("guildbadge", "Guild badge", "festival", 2, "pin", VIOLET, 62, 2, { boost: { kind: "guests", power: 25, days: 15 } }),
  good("golemheart", "Golem heart", "foe", 2, "heart", TEAL, 420, 0),
  good("manacore", "Mana Core", "foe", 2, "core", VIOLET, 950, 0, { boost: { kind: "luck", power: 4, days: 90 } }),
  good("mane", "Sun lion mane", "zoo", 3, "ribbon", GOLD, 50, 1.5),
  good("rainbowslide", "Rainbow slide", "waterpark", 3, "slide", PINK, 50, 1.5),
  good("cloudwool", "Cloud wool", "ranch", 3, "wool", SKY, 46, 1.5),
  good("starkoi", "Star koi", "fishing", 3, "fish", SKY, 90, 1),
  meal("sunbread", "Sun bread", "bread", RED, 115, [["cloudwool", 1], ["milk", 2], ["egg", 2]], "mood", 10, 30, 3),
  good("wishribbon", "Wish ribbon", "festival", 3, "ribbon", PINK, 60, 2, { boost: { kind: "mood", power: 5, days: 15 } }),
  good("stormfeather", "Storm feather", "foe", 3, "feather", NAVY, 420, 0),
  good("suncore", "Sun Core", "foe", 3, "core", GOLD, 950, 0, { boost: { kind: "mood", power: 12, days: 90 } }),
  good("dragonscale", "Sea dragon scale", "zoo", 4, "token", TEAL, 52, 1.5),
  good("bubbletile", "Bubble tile", "waterpark", 4, "tile", SKY, 48, 1.5),
  good("kelpsilk", "Kelp silk", "ranch", 4, "wool", TEAL, 48, 1.5),
  good("oyster", "Pearl oyster", "fishing", 4, "shell", STONE, 110, 1),
  meal("abyssstew", "Deep sea hotpot", "pot", NAVY, 125, [["oyster", 1], ["seafish", 3]], "guests", 50, 30, 4),
  good("glowcharm", "Jelly charm", "festival", 4, "lantern", TEAL, 60, 2, { boost: { kind: "luck", power: 3, days: 15 } }),
  good("fang", "Leviathan fang", "foe", 4, "fang", STONE, 440, 0),
  good("pressurecore", "Pressure Core", "foe", 4, "core", NAVY, 980, 0, { boost: { kind: "mood", power: 12, days: 90 } }),
];
const byId = new Map(GOODS.map((g) => [g.id, g]));
export const goodOf = (id: string) => byId.get(id);
/** What the winner against the beast of a world takes home: the common prize, and the core for a great beast. */
export const SPOILS: Record<Realm, [prize: string, core: string]> = { 1: ["whisker", "edocore"], 2: ["golemheart", "manacore"], 3: ["stormfeather", "suncore"], 4: ["fang", "pressurecore"] };
export const MOST = 99;

/** Buildings that bring goods, by the start of their name. */
export const SOURCE_KEY = /^(zoo|waterpark|ranch|fishing|dining)\.([1-4])\./;

/** Who may get a mount of their own. */
export type Rider = "courier" | "guest" | "mayor";
export const RIDERS: { id: Rider; name: string; about: string }[] = [
  { id: "courier", name: "Courier", about: "Speed brings more guests and goods" },
  { id: "guest", name: "Guest of honour", about: "Charm draws visitors to your town" },
  { id: "mayor", name: "You, the mayor", about: "People like to see you ride by" },
];
/** Speed and charm of each mount, from 1 to 5. The first three of Japan are at home in every world. */
export const MOUNT_STATS: Record<string, [speed: number, charm: number]> = {
  "people.mount1horse": [4, 2], "people.mount1donkey": [2, 3], "people.mount1camel": [3, 3], "people.mount1bear": [2, 5], "people.mount1boar": [5, 2], "people.mount1deer": [4, 4],
  "people.mount2strider": [5, 3], "people.mount2unicorn": [4, 5], "people.mount2griffin": [5, 4], "people.mount2salamander": [3, 3], "people.mount2stag": [4, 4], "people.mount2toad": [2, 4],
  "people.mount3sunlion": [4, 4], "people.mount3elephant": [1, 5], "people.mount3rainbowhorse": [5, 5], "people.mount3goat": [4, 2], "people.mount3panda": [2, 5], "people.mount3crane": [5, 3],
  "people.mount4seaturtle": [2, 4], "people.mount4dolphin": [5, 4], "people.mount4crab": [2, 3], "people.mount4manta": [4, 4], "people.mount4narwhal": [4, 3], "people.mount4seadragon": [5, 5],
};
export const MOUNTS = Object.keys(MOUNT_STATS) as SpriteKey[];
export const mountRealm = (key: string): Realm | null => (/mount1(horse|donkey|camel)$/.test(key) ? null : (Number(key["people.mount".length]) as Realm));
