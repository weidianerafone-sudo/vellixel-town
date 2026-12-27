import type { SpriteKey } from "../art/registry";
import type { Realm } from "../joy/goods";
import { realmOf } from "../joy/goods";
import { MAGIC_NAMES, NAMES } from "./life";
import { cityItem } from "./rules";
import type { Town } from "./town";

/** Everyday wishes: what children, parents, workers and old people miss in a town, each world in its own way. */

export type Who = "child" | "parent" | "worker" | "youth" | "elder";
export interface Wish {
  id: string;
  /** Worlds that know it. Without any, all of them do. */
  realms?: Realm[];
  who: Who;
  /** What is missing, for the list of feelings. */
  title: string;
  text: string;
  thanks: string;
  /** Card that helps. {r} stands for the number of the world. */
  item: string;
  /** Everything that counts as such a thing. */
  keys: string;
  /** People for whom one of them is enough. */
  per: number;
  /** How many one family asks for. */
  want?: number;
}

const w = (id: string, who: Who, title: string, text: string, thanks: string, item: string, keys: string, per: number, want?: number, realms?: Realm[]): Wish => ({ id, who, title, text, thanks, item, keys, per, ...(want ? { want } : {}), ...(realms ? { realms } : {}) });

export const WISHES: Wish[] = [
  // Everywhere
  w("school", "child", "A school nearby", "I am old enough to learn to read, but the way to school is too far!", "Today I wrote my own name for the first time!", "building.school", "^building\\.(school|academy|magicschool)|\\.(school|academy)$", 260),
  w("play", "child", "A playground", "We only play between the carts. May we have a playground?", "I went down the slide twenty times!", "decor.playground", "playground|swing", 220),
  w("bins", "parent", "Trash bins", "Where should I throw the rubbish? Please put {n} trash bins near our street.", "The street is clean at last, and the children may play outside again.", "decor.trashbin", "^decor\\.trashbin$", 120, 2),
  w("office", "worker", "Office work", "I write well and I am good with numbers. Is there no office that needs me?", "I have a desk of my own now, and ink on my fingers!", "building.relay", "^building\\.(relay|magistrate|tollgate)|transit\\.\\d\\.(hall|depot)", 500),
  w("doctor", "elder", "A doctor close by", "My knees hurt with every step. A doctor nearby would help me so much.", "The doctor says I will dance again by spring!", "building.clinic", "clinic|hospital", 320),
  w("park", "parent", "A park for the weekend", "On our free day we just sit indoors. A park would be lovely.", "We had a picnic on the grass until it got dark.", "building.park", "^building\\.(park|gazebo|grove|stargarden)|pavilion", 380),
  w("benches", "elder", "Benches to rest on", "I have to stop so often on the way to the market. Could you put up {n} benches?", "Now I sit in the sun and talk to everybody who passes.", "decor.bench", "bench", 160, 2),
  w("post", "youth", "A postbox", "My sweetheart lives far away. Where can I post my letters?", "The answer came today. It was four pages long!", "decor.postbox", "postbox|skypost$|cloudpost|bottlepost|building\\.relay", 300),
  w("coffee", "worker", "A coffee house", "Without something warm to drink I am no use before noon.", "Two cups each morning. My boss is amazed!", "dining.{r}.coffee", "\\.(coffee|tea|juice)$", 340),
  w("sweets", "child", "Ice cream", "I saved up all my coins, but nobody here sells ice cream!", "Strawberry! And a second one for my little sister.", "dining.{r}.icecream", "\\.(icecream|dessert|bakery)$|candycart", 340),
  w("lunch", "worker", "A place for lunch", "We have half an hour for lunch and nowhere to go. A lunch shop would save us.", "Every day something else in the box. We are never late again.", "dining.{r}.bento", "^dining\\.\\d\\.(bento|buffet|ramen|cart|bbq|stew|grill|sushi|steak)$", 260),
  w("dinner", "parent", "A good restaurant", "It is our wedding day soon. Is there a restaurant where we can celebrate?", "The cook even sang for us!", "dining.{r}.ramen", "^dining\\.\\d\\.(ramen|sushi|steak|stew|grill|buffet)$", 520),
  w("zoo", "child", "A petting zoo", "I have never touched a real animal. Please, please, please?", "A goat ate my hat. It was the best day ever!", "zoo.{r}.petting", "^zoo\\.", 700),
  w("swim", "youth", "Somewhere to swim", "It is so hot, and the only water here is in the well. Build us a pool!", "I jumped in with my clothes on!", "waterpark.{r}.pool", "^waterpark\\.\\d\\.(pool|wave|river|spiral|racer|funnel|bucket)$", 800),
  w("ride", "worker", "A stop on the way to work", "I walk an hour to work and an hour back. A stop with a roof would help.", "I even have time for breakfast now.", "transit.{r}.shelter", "^transit\\.|^building\\.(station|kago|landing|warpstone|skydock)$", 420),
  w("guard", "parent", "Guards at night", "I heard footsteps on the roof last night. Could guards pass by here?", "They greet the children by name. We sleep with the window open.", "building.watchhouse", "watchhouse|watchtower|building\\.magistrate|\\.watch$", 360),
  w("lamps", "youth", "Lights on the way home", "I walk home late, and it is pitch dark. Please put up {n} lamps.", "I am not afraid of the dark any more. Not much, anyway.", "light.post", "^light\\.", 60, 3),
  w("bath", "worker", "A bath house", "I am covered in dust from head to toe, and there is no bath house!", "I had forgotten that my hair is black.", "building.bathhouse", "bathhouse|hotspring|manabath|\\.bath$", 460),
  w("stage", "youth", "A stage", "We have a band! But we only play in the shed. We need a stage.", "Forty people came, and half of them were not even our mothers!", "festival.{r}.stage", "\\.stage$|theatre|amphitheatre|magiccircus", 900),
  w("flowers", "elder", "Flowers in the street", "In my youth there were flowers at every corner. Plant {n} beds for me, will you?", "It smells like the street where I was born.", "decor.flowerbed", "flowerbed|flowers|herbbed|skybed|seabed\\d|azalea|iris|lavender|hydrangea|camellia|sunflower", 90, 2),
  w("fish", "elder", "A fishing pier", "My rod has been standing in the corner for years. A small pier would be enough.", "The big one got away. Tomorrow!", "fishing.{r}.pier", "^fishing\\.", 700),
  w("milk", "parent", "Fresh milk", "The little ones need milk. Is there a dairy anywhere near?", "They have milk moustaches every morning.", "ranch.{r}.milk", "^ranch\\.", 700),
  w("inn", "worker", "Beds for travellers", "My brother wants to visit, but there is no bed in our house. We need an inn.", "He stayed three days longer than planned!", "craft.{r}.inn", "\\.inn$|hotel|building\\.lodge", 900),
  // Japan
  w("shade", "elder", "Cherry trees", "Once more I want to sit under blossoms. Plant {n} cherry trees near our house.", "Pink snow on my tea! Thank you, dear.", "tree.sakura", "^tree\\.sakura", 80, 3, [1]),
  w("carp", "child", "Carp streamers", "All my friends from the next village have carp streamers! Can we have {n} too?", "They swim in the wind! Mine is the red one.", "decor.koinobori", "koinobori|banner", 200, 2, [1]),
  w("tea", "elder", "A tea house", "There is so much to talk about, and nowhere to drink tea.", "The tea was hot, and the gossip even hotter.", "dining.1.tea", "^dining\\.1\\.tea$|teahouse", 600, 1, [1]),
  w("books", "youth", "Higher learning", "I have read every book in our school. Where can I study further?", "My teacher says I might become a scholar!", "building.academy", "academy", 1500, 1, [1]),
  w("theatre", "parent", "Evenings at the theatre", "We talk about the same three stories every evening. A theatre would be a blessing.", "I cried so much. It was wonderful!", "building.theatre", "theatre|building\\.sumo", 1400, 1, [1]),
  w("vending", "worker", "Vending machines", "After the late shift every shop is shut. A drink from a machine would be something!", "It even gave me two cans for one coin.", "decor.vending", "vending", 400, 1, [1]),
  w("fortune", "youth", "A board for wishes", "I have an exam next week. Where can I hang up a wish?", "I passed! I will hang up another one to say thanks.", "decor.ema", "\\.ema$|offering", 600, 1, [1]),
  w("scarecrow", "worker", "Scarecrows", "The crows eat more rice than we do! We need {n} scarecrows.", "The crows are gone. Only my aunt was frightened.", "decor.scarecrow", "scarecrow", 300, 2, [1]),
  // The magic world
  w("spellbooks", "child", "Books of spells", "My spell only makes frogs. I need {n} better books!", "Now I can make princes. And still frogs.", "decor.spellbook", "spellbook|building\\.(library|magicschool)", 300, 2, [2]),
  w("brooms", "youth", "A stand for brooms", "Everybody leaves the broom in the hedge. We need a proper stand!", "Parking has never been so easy.", "decor.brooms", "brooms", 300, 1, [2]),
  w("cauldron", "worker", "Cauldrons", "I brew potions in the soup pot, and the soup complains. Please, {n} real cauldrons!", "The first potion worked. Nobody can see my neighbour any more!", "decor.cauldron", "cauldron|potion|alchemy", 260, 2, [2]),
  w("tavern", "elder", "A tavern for heroes", "I once fought a dragon. In which tavern could I tell the story?", "By now it was three dragons, and nobody doubts it.", "building.tavern", "tavern", 700, 1, [2]),
  w("guildhall", "youth", "A guild to join", "I bought a sword! Who will take me along on adventures?", "First job: a cat in a tree. Everybody starts small.", "building.guild", "building\\.guild", 1200, 1, [2]),
  w("wishing", "parent", "A wishing well", "The children have so many wishes, and I have only two hands.", "They wished for a second wishing well.", "building.wishwell", "wishwell|wishbottle", 700, 1, [2]),
  w("mushrooms", "elder", "Glowing mushrooms", "Without the glow of mushrooms I cannot fall asleep. {n} caps by the door would do.", "I dreamt in seven colours.", "nature.glowcap", "glowcap|giantcap|puffball|fairyring", 90, 3, [2]),
  w("crystals", "worker", "Light from crystals", "Candles go out when a ghost sneezes. Give us {n} crystal lamps.", "The ghost now reads until midnight.", "light.crystal", "^light\\.(crystal|orb|star|mana|jar)|nature\\.crystal", 90, 2, [2]),
  w("fairyplace", "child", "A home for fairies", "A fairy sleeps in my shoe. Can she have a house of her own?", "She waves at me every morning!", "building.fairypavilion", "fairy|spiritshrine", 700, 1, [2]),
  // Above the clouds
  w("kites", "child", "Kites", "So much wind and not a single kite! Please put up a kite stand.", "Mine flies higher than the palace!", "decor.kitestand", "kitestand", 260, 1, [3]),
  w("cloudbeds", "elder", "Pillows for a nap", "A cloud without pillows is only fog. Would you lay out {n} piles?", "I lay down for a minute. That was on Tuesday.", "decor.pillowpile", "pillowpile|cloudbench", 160, 2, [3]),
  w("skyrail", "parent", "Fences at the edge", "My little one runs right up to the edge of the cloud! We need {n} fences.", "My heart beats slowly again.", "decor.cloudfence", "(cloud|gold|bow|star)fence|stormwall", 90, 4, [3]),
  w("stars", "youth", "A chart of the stars", "I want to find my way between the stars. A chart would do for a start.", "I found a new star and named it after you!", "decor.starchart", "starchart|starglobe|telescope|observatory", 500, 1, [3]),
  w("harp", "elder", "A harp for the wind", "The wind hums the same song every day. Give it a harp!", "It plays waltzes in the morning now.", "decor.windharp", "windharp|elfharp|chimes", 600, 1, [3]),
  w("vane", "worker", "A weathervane", "I hung up the washing, and it is over the sea by now. We need a weathervane.", "Not one sock lost all week!", "decor.weathervane", "weathervane", 320, 1, [3]),
  w("sunlamp", "worker", "Small suns", "Down there they have summer. Up here my nose is cold. {n} small suns, please!", "I am getting a tan!", "light.littlesun", "littlesun|sunstone|sundisc", 200, 2, [3]),
  w("sheep", "child", "A cloud sheep", "Is it true that clouds are really sheep? I want to stroke one!", "It is true! And they are very soft.", "animal.cloudsheep", "cloudsheep", 500, 1, [3]),
  w("bows", "youth", "A rainbow arch", "We are getting married! Under a rainbow, if that is possible.", "She said yes twice, because it was so beautiful.", "decor.bowarch", "bowarch|bowbridge", 700, 1, [3]),
  // On the floor of the sea
  w("airtanks", "parent", "Spare air", "What if the air runs out one night? {n} spare tanks would calm me down.", "I breathe easier already. In both ways.", "decor.airtank", "airtank|airspring|bubblecurtain", 160, 2, [4]),
  w("lanternfish", "child", "Lanterns against the dark", "Something with teeth lives in the dark outside. May we have {n} lamps?", "It was only a shy little fish!", "light.angler", "^light\\.(angler|plankton|searchlight|glowtunnel|seapost|pearlstring)", 90, 3, [4]),
  w("helmets", "youth", "Diving gear", "I want to see the shipwreck! But nobody lends me a helmet.", "There was a piano in the wreck. It still plays!", "decor.divehelmet", "divehelmet|divebell", 400, 1, [4]),
  w("aquarium", "child", "A bowl for a fish", "My fish swims around freely and never comes when I call. Can it have a bowl?", "It looks out at us, and we look in.", "decor.fishbowl", "fishbowl|tank$|aquarium", 400, 1, [4]),
  w("gauges", "worker", "Gauges for the pressure", "I tap on the wall and hope for the best. {n} real gauges would be safer.", "All in the green. Except for my uncle.", "decor.gauge", "gauge|ballast|bulkhead", 240, 2, [4]),
  w("kelp", "elder", "A garden of kelp", "I miss my trees. {n} kelp trees would sway so nicely in front of the window.", "It rustles without a sound. I like that.", "tree.kelptree", "kelptree|kelptopiary|fancoral|pearltree", 80, 3, [4]),
  w("bottle", "parent", "Post in a bottle", "How do I write to my mother up there? With a bottle, I thought.", "She answered! The letter was only a little damp.", "decor.bottlepost", "bottlepost", 360, 1, [4]),
  w("seabench", "elder", "Seats with a view", "I want to watch the whales go by. {n} benches at the glass, please.", "One of them winked at me.", "decor.clambench", "clambench", 200, 2, [4]),
  w("whales", "youth", "A fountain", "Water everywhere, and not a single fountain! That has to be a joke.", "Water in the water. I love it.", "decor.whalefountain", "fountain|tidepool", 600, 1, [4]),
];
const BY_ID = new Map(WISHES.map((q) => [q.id, q]));
const TESTS = new Map(WISHES.map((q) => [q.id, new RegExp(q.keys)]));
export const wishOf = (id: string | undefined) => (id === undefined ? undefined : BY_ID.get(id));
export const grants = (id: string, key: string) => TESTS.get(id)!.test(key);
export const itemFor = (q: Wish, realm: Realm) => q.item.replace("{r}", String(realm));

/** Names and faces of the people of each world. */
const SKY_NAMES = ["Seraphe", "Nimbo", "Altair", "Cirra", "Vega", "Zephyrin", "Lumi", "Orion", "Halo", "Breeza", "Solenne", "Cumulo"];
const SEA_NAMES = ["Marella", "Coralin", "Nerio", "Tidara", "Kelpo", "Ondine", "Finnick", "Pearla", "Moray", "Delphi", "Brine", "Nautia"];
export const namesOf = (realm: Realm): readonly string[] => [NAMES, MAGIC_NAMES, SKY_NAMES, SEA_NAMES][realm - 1];
const FACES: Record<Realm, Record<Who, SpriteKey[]>> = {
  1: { child: ["people.child"], parent: ["people.lady", "people.farmer"], worker: ["people.carpenter", "people.peddler", "people.farmer"], youth: ["people.maiden", "people.samurai"], elder: ["people.monk", "people.peddler"] },
  2: { child: ["people.fairy", "people.goblin"], parent: ["people.elf", "people.dwarf"], worker: ["people.dwarf", "people.alchemist", "people.golem"], youth: ["people.witch", "people.beast", "people.bard"], elder: ["people.mage", "people.druid"] },
  3: { child: ["people.cloudchild", "people.moonrabbit"], parent: ["people.angel", "people.weaver"], worker: ["people.baker", "people.cloudsailor", "people.waterer"], youth: ["people.ribbondancer", "people.kiteflyer"], elder: ["people.stargazer", "people.windmonk"] },
  4: { child: ["people.finchild"], parent: ["people.mermaid", "people.merman"], worker: ["people.engineer", "people.kelpfarmer", "people.welder"], youth: ["people.pearldiver", "people.coraldancer"], elder: ["people.captain", "people.tidepriest"] },
};
export const facesOf = (realm: Realm, who?: Who): SpriteKey[] => (who ? FACES[realm][who] : Object.values(FACES[realm]).flat());
export const ALL_FACES = new Set<SpriteKey>(([1, 2, 3, 4] as const).flatMap((r) => facesOf(r)));

/** Wishes that this town could grant now. */
export function wishesFor(t: Town): Wish[] {
  const realm = realmOf(t.city.place);
  return WISHES.filter((q) => {
    if (q.realms && !q.realms.includes(realm)) return false;
    const item = cityItem(itemFor(q, realm));
    return !!item && (t.city.sandbox || item.rank <= t.city.rank);
  });
}

export interface Lack { id: string; have: number; need: number }
/** What the whole town has too little of, the worst first. */
export function lacking(t: Town): Lack[] {
  if (t.pop < 25) return [];
  const list = wishesFor(t);
  const counts = new Map<string, number>();
  for (const o of t.world.objects) counts.set(o.key, (counts.get(o.key) ?? 0) + 1);
  const keys = [...counts];
  return list
    .map((q) => ({ id: q.id, have: keys.reduce((s, [key, n]) => s + (grants(q.id, key) ? n : 0), 0), need: Math.max(1, Math.ceil(t.pop / q.per)) }))
    .filter((q) => q.have < q.need)
    .sort((a, b) => a.have / a.need - b.have / b.need || (a.id < b.id ? -1 : 1));
}
