import { cityItem } from "../city/rules";
import type { World } from "../world/types";
import type { Realm } from "./goods";

/** What people would like to have near the square before a festival begins. Every wish that comes true brings more guests, and more of them in costume. */
export interface Task {
  /** Cards that help, the best first. The last one is open to every hamlet. {r} is the number of the world. */
  items: string[];
  want: number;
  text: string;
}
const t = (items: string, want: number, text: string): Task => ({ items: items.split(" "), want, text });
const f = (name: string) => `festival.{r}.${name}`;

export const TASKS: Record<string, [Task, Task, Task]> = {
  hanami: [t("tree.sakura", 4, "No picnic without blossoms! Plant {n} cherry trees around the square."), t(`${f("food")} decor.flowerbed`, 2, "Rice dumplings taste best outdoors. We need food stalls, or at least flowers to sit beside."), t("decor.bench decor.flowerbed", 3, "Grandmother cannot sit on the ground all day. Put up {n} benches.")],
  lanterns: [t(`${f("launcher")} light.andon`, 2, "Where do we let our lanterns rise? We need a good place for it."), t("light.post light.andon", 4, "The way to the river has to glow. {n} lamps, please!"), t(`${f("drum")} decor.banner`, 1, "Without a drum nobody knows when to dance.")],
  harvest: [t(`${f("food")} decor.flowerbed`, 3, "The harvest is in! Give the cooks {n} places to show what they can do."), t("dining.{r}.bento decor.bench", 1, "Guests from three valleys come hungry. They want to sit down and eat."), t("decor.scarecrow decor.banner", 2, "Let us dress up {n} scarecrows and vote for the finest!")],
  cosplay: [t("building.park building.gazebo decor.flowerbed", 1, "The costume players look for a park where they can meet and take photos!"), t(`${f("stage")} decor.banner`, 1, "We have practised our entrance for months. All we need is a stage!"), t(`${f("photo")} decor.flowerbed`, 2, "My cape needs a good background. Set up {n} spots for photos!")],
  newyear: [t("decor.hokora decor.flowerbed", 1, "At midnight we ring in the year. We need a shrine near the square."), t(`${f("rockets")} light.andon`, 2, "Ten, nine, eight... and then? We need fireworks!"), t(`${f("food")} decor.bench`, 2, "Hot noodles at midnight bring luck. Where do we get them?")],
  solstice: [t("light.crystal light.orb light.post", 4, "Mana gathers where crystals shine. {n} of them would do."), t(`${f("launcher")} decor.spellbook`, 1, "The great spell needs a place where it can rise."), t("decor.cauldron decor.spellbook", 2, "Everybody brews something for the longest day. Bring {n} cauldrons!")],
  guildfair: [t("building.tavern decor.bench", 1, "Adventurers fight better after a good meal. Is there a tavern?"), t(`${f("tent")} decor.banner`, 2, "The guilds bring their own beds, but no tents. We need {n}."), t(`${f("stage")} decor.spellbook`, 1, "The tournament needs a ring that everybody can see.")],
  masks: [t("building.park building.gazebo nature.glowcap", 1, "Masked guests want a garden to stroll and whisper in."), t(`${f("mask")} decor.banner`, 2, "I came as myself. How embarrassing! Where can I get a mask?"), t(`${f("photo")} nature.glowcap`, 2, "Is that an elf or a goblin on stilts? We need pictures!")],
  wishes: [t("building.wishwell decor.fountain", 1, "Wishes need somewhere to be thrown into."), t("light.orb light.crystal light.post", 4, "Every light carries a wish. Put up {n}!"), t(`${f("arch")} decor.banner`, 1, "Couples want to walk through an arch of light.")],
  fairies: [t("decor.flowerbed nature.glowcap", 5, "Fairies only land where flowers grow. Plant {n} beds."), t(`${f("stage")} decor.bench`, 1, "The fairies dance, but who sees them down in the grass?"), t("nature.glowcap decor.flowerbed", 4, "{n} glowing mushrooms for the little guests to sit on.")],
  starshower: [t("decor.starchart decor.bench", 1, "Which star falls first? A star chart would settle our bet."), t("decor.pillowpile decor.cloudbench decor.bench", 3, "One looks up best lying down. {n} piles of pillows, please."), t(`${f("launcher")} light.littlesun light.post`, 1, "We want to send a star back up as thanks!")],
  regatta: [t(`${f("banner")} decor.banner`, 3, "The boats need to see where the finish line is. {n} banners!"), t(`${f("food")} decor.bench`, 2, "Cheering makes hungry. Where are the snacks?"), t("decor.weathervane decor.kitestand decor.banner", 1, "The captains ask which way the wind blows.")],
  homecoming: [t("light.littlesun light.post", 3, "Help the sun find its way home with {n} small suns."), t(`${f("drum")} decor.banner`, 1, "The sun only wakes up when the drum is loud enough."), t(`${f("rockets")} decor.flowerbed`, 2, "The first light of the year deserves fireworks.")],
  gala: [t("building.skypavilion decor.bowarch decor.cloudbench decor.bench", 1, "The four courts want to judge the costumes in style. Build them a fine place!"), t(`${f("stage")} decor.banner`, 1, "Wings, tails, capes, and no catwalk? We need a stage!"), t(`${f("photo")} decor.flowerbed`, 2, "I sewed 900 feathers onto this. Somebody has to take a picture!")],
  kites: [t("decor.kitestand decor.banner", 2, "Whoever wants to win needs a good kite. We need {n} stands."), t("decor.weathervane decor.bench", 1, "Is the wind from the east? A weathervane would know."), t(`${f("food")} decor.flowerbed`, 2, "The cakes here are so light that they float. Where do we buy them?")],
  pearltide: [t("light.angler light.plankton light.post", 4, "Pearls shimmer only by lamplight. {n} lamps around the square!"), t(`${f("arch")} decor.banner`, 1, "The pearl queen has to enter through an arch."), t("decor.clambench decor.bench", 3, "Opening oysters takes hours. {n} benches, please.")],
  jellies: [t(`${f("launcher")} light.plankton light.post`, 1, "The jelly lanterns need a place to float up from."), t("tree.kelptree decor.flowerbed", 4, "Let them drift through a little forest of {n} kelp trees."), t(`${f("food")} decor.bench`, 2, "Something sweet to nibble while we look up, please.")],
  treasure: [t(`${f("tent")} decor.banner`, 2, "I have a chest full of things and nowhere to sell them. {n} tents!"), t("decor.divehelmet decor.bench", 1, "Children want to try on a real diving helmet."), t(`${f("game")} decor.fishbowl decor.bench`, 2, "Whoever finds no treasure wants to win one at least.")],
  divemasks: [t("building.shellpavilion building.park decor.whalefountain decor.clambench decor.bench", 1, "The costume divers look for a lovely place to meet!"), t(`${f("stage")} decor.banner`, 1, "I am the terror of the seas! But without a stage nobody notices."), t(`${f("photo")} decor.fishbowl decor.flowerbed`, 2, "Hold your breath and smile! We need {n} photo spots.")],
  whalesong: [t("decor.clambench decor.bench", 4, "Whales sing all night long. We need {n} seats."), t(`${f("bonfire")} light.plankton light.post`, 1, "A warm light in the middle, so that nobody is afraid of the deep."), t("decor.gauge decor.fishbowl decor.bench", 1, "The children want to measure how deep the song goes.")],
};

/** What stands around the square counts, so that it all belongs together. */
export const AROUND = 26;
/** Open in every hamlet, whatever its rank. */
const SIMPLE = "decor.flowerbed";
/** Cards that count for a task: the one that this town can build, and everything finer than it. */
export function itemsOf(task: Task, realm: Realm, rank: number): string[] {
  const all = task.items.map((q) => q.replace("{r}", String(realm)));
  const i = all.findIndex((q) => (cityItem(q)?.rank ?? 99) <= rank);
  return i < 0 ? [...all, SIMPLE] : all.slice(0, i + 1);
}
/** Each time it is held, people hope for a little more. */
export const wantOf = (task: Task, held: number) => task.want + Math.min(3, Math.floor(held * (task.want > 1 ? 1 : 0.5)));

/** How many of these things stand around a tile. */
export function countAround(w: World, at: number, keys: string[]): number {
  const n = w.size;
  const [x, y] = [at % n, Math.floor(at / n)];
  return w.objects.reduce((c, o) => c + (Math.abs(o.x - x) <= AROUND && Math.abs(o.y - y) <= AROUND && keys.includes(o.key) ? 1 : 0), 0);
}

/** A festival that is being prepared or held on the island on screen. */
export interface Plan {
  id: string;
  /** Tile of the square. */
  at: number;
  /** Tasks that are done, by their number. */
  done: number[];
  /** People were told. */
  told: boolean;
}
export interface TaskView { item: string; text: string; have: number; want: number; done: boolean }
export function tasksOf(w: World, realm: Realm, plan: Plan, held: number): TaskView[] {
  // Without a town everything can be built.
  const rank = w.city && !w.city.sandbox ? w.city.rank : 99;
  return TASKS[plan.id].map((task, i) => {
    const items = itemsOf(task, realm, rank);
    const want = wantOf(task, held);
    const done = plan.done.includes(i);
    return { item: items[items.length - 1], text: task.text, have: done ? want : Math.min(want, countAround(w, plan.at, items)), want, done };
  });
}
