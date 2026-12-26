import type { SpriteKey } from "../art/registry";
import { strength, unleash } from "./affairs";
import type { CityItem } from "./rules";
import { MOST_REP } from "./realm";
import type { Happening } from "./state";
import type { Town } from "./town";

/** The main story: how the town and the magic world find each other. Its state belongs to the player and goes along through the gate. */

export type Who = "kon" | "silwen" | "ozra" | "brumdar" | "raku" | "kagero";
export const CAST: Record<Who, { name: string; role: string }> = {
  kon: { name: "Kon", role: "Fox of the town" },
  silwen: { name: "Silwen", role: "Elf who lost her way" },
  ozra: { name: "Ozra", role: "Mage behind the mirror" },
  brumdar: { name: "Brumdar", role: "Dwarf without a fire" },
  raku: { name: "Raku", role: "Wolf of the adventurers" },
  kagero: { name: "Kagero", role: "Dragon of ash" },
};

export interface Say {
  who: Who;
  text: string;
}
export interface Goal {
  id: string;
  text: string;
  need: number;
  have: (t: Town) => number;
  /** Counts only in this world. */
  where?: "home" | "moon";
  /** Card that helps, or the panel where it is done. */
  item?: CityItem["id"];
  open?: "gate";
}
export interface Chapter {
  id: string;
  title: string;
  /** Rank that the town needs before it begins. */
  rank: number;
  /** Who asks for it. */
  who: Who;
  intro: Say[];
  goals: Goal[];
  outro: Say[];
  gift: number;
  /** Monument that can be built from then on. */
  prize: SpriteKey;
}

export type Ending = "friend" | "foe";
/** Where the player is in the story. */
export interface Tale {
  /** Chapters that are finished. */
  at: number;
  /** The next chapter has begun. */
  on: boolean;
  /** Goals of this chapter that were reached once. They stay reached. */
  got: Set<string>;
  /** Strength of the dragon in the last chapter. */
  hp: number;
  /** Day on which each move against the dragon can be made again, and until which it only listens. */
  ready: Record<Move, number>;
  calm: number;
  end: Ending | null;
}
export const newTale = (): Tale => ({ at: 0, on: false, got: new Set(), hp: 100, ready: { bolt: 0, heroes: 0, song: 0 }, calm: 0, end: null });

const things = (key: SpriteKey) => (t: Town) => t.world.objects.reduce((c, o) => c + (o.mine && o.key === key ? 1 : 0), 0);
/** Residents of the magic town, also while the player is away. */
const beyond = (t: Town) => (t.city.place === "moon" ? t.pop : t.city.sisters.find((s) => s.id === "moon")?.pop ?? 0);

export const STORY: Chapter[] = [
  {
    id: "light", title: "A light in the hills", rank: 1, who: "silwen", gift: 400, prize: "building.elflight",
    intro: [
      { who: "kon", text: "Did you see it? A crack of light opened behind the hills last night, and somebody fell out of it!" },
      { who: "silwen", text: "Please do not be afraid of my ears. I am Silwen. Where I come from, two moons stand in the sky." },
      { who: "silwen", text: "The crack has closed behind me. Until I find a way home, may I stay in your village?" },
      { who: "kon", text: "Of course she may! Let us give her a quiet place to pray, and a village with enough neighbours." },
    ],
    goals: [
      { id: "pray", text: "Build a wayside shrine", need: 1, have: things("decor.hokora"), item: "decor.hokora" },
      { id: "folk", text: "Welcome {n} residents", need: 120, have: (t) => t.everyone, item: "zone.home" },
    ],
    outro: [
      { who: "silwen", text: "Children bring me rice cakes, and nobody stares any more. Your people are kind." },
      { who: "silwen", text: "Take this. At home we hang such lights in the trees, so that travellers find their way." },
      { who: "kon", text: "It hums a little. I like it!" },
    ],
  },
  {
    id: "mirror", title: "A letter in the mirror", rank: 2, who: "ozra", gift: 800, prize: "building.konstatue",
    intro: [
      { who: "kon", text: "The mirror in the teahouse is talking. No, I did not drink anything!" },
      { who: "ozra", text: "Hm? Is this thing on? Ah, a town! I am Ozra, keeper of the gates. I am looking for an elf who falls through things." },
      { who: "silwen", text: "Ozra! I am here! Can you bring me home?" },
      { who: "ozra", text: "The old gate can be built again, but only by people who can read my plans and move heavy stones. Show me that you can." },
    ],
    goals: [
      { id: "read", text: "Build a school", need: 1, have: things("building.school"), item: "building.school" },
      { id: "road", text: "Have {n} tiles of stone road", need: 40, have: (t) => t.paved, item: "ground.flag" },
    ],
    outro: [
      { who: "ozra", text: "Your pupils have already found two mistakes in my plans. I am impressed, and a little offended." },
      { who: "kon", text: "The masons made a statue of me from what was left over. I did not ask for it. Not very loudly." },
      { who: "ozra", text: "Grow a little more. A gate draws curious guests, and a small place could not feed them." },
    ],
  },
  {
    id: "gate", title: "The gate opens", rank: 3, who: "silwen", gift: 2500, prize: "building.storystone",
    intro: [
      { who: "ozra", text: "It is time. The stars of both worlds stand in one line. Raise the gate!" },
      { who: "silwen", text: "I can hear the wind of home already. Will you come with me? I would like to show you where I live." },
      { who: "kon", text: "We will need money for tents over there. And sandwiches. I will take care of the sandwiches." },
    ],
    goals: [
      { id: "gate", text: "Build a magic gate", need: 1, have: things("building.moongate"), item: "building.moongate" },
      { id: "visit", text: "Step through the gate to the magic world", need: 1, have: (t) => (t.city.place === "moon" || t.city.sisters.some((s) => s.id === "moon") ? 1 : 0), open: "gate" },
    ],
    outro: [
      { who: "silwen", text: "Home! But it is so quiet. Where are all the lights? Where is everybody?" },
      { who: "ozra", text: "I did not want to say it through a mirror. Something burns in the mountains, and most folk have fled." },
      { who: "silwen", text: "Then we will bring them back. You know how a village begins. Will you help us?" },
    ],
  },
  {
    id: "village", title: "The village of two moons", rank: 3, who: "silwen", gift: 2000, prize: "building.elfharp",
    intro: [
      { who: "silwen", text: "The elves hide in the deep woods. They will come out when they see lit windows and trees that somebody cares for." },
      { who: "kon", text: "This works like it does at home: a road, homes beside it, and a well. Only the mushrooms are bigger." },
    ],
    goals: [
      { id: "people", text: "Welcome {n} residents", need: 60, have: beyond, where: "moon", item: "zone.home" },
      { id: "grove", text: "Build an elf grove", need: 1, have: things("building.grove"), where: "moon", item: "building.grove" },
    ],
    outro: [
      { who: "silwen", text: "Listen! They are singing again. That is my sister, she never hits the high note." },
      { who: "silwen", text: "They have brought you a harp. The wind plays it. It is only out of tune when it rains." },
      { who: "raku", text: "Hey! You with the fox! There is an angry dwarf at the gate, and he is kicking my foot." },
    ],
  },
  {
    id: "forge", title: "The cold forge", rank: 3, who: "brumdar", gift: 2500, prize: "building.runeanvil",
    intro: [
      { who: "brumdar", text: "So you are the one who builds. Brumdar, smith of the deep halls. My forge went cold for the first time in 900 years." },
      { who: "brumdar", text: "A dragon drank the fire out of it. Kagero is his name, and he leaves nothing but ash." },
      { who: "brumdar", text: "Give my people a warm tavern and a store of magic steel. Then we will forge something that he cannot burn." },
    ],
    goals: [
      { id: "tavern", text: "Build a dwarf tavern", need: 1, have: things("building.tavern"), item: "building.tavern" },
      { id: "steel", text: "Keep {n} magic steel in store", need: 50, have: (t) => t.city.gate.stock.ore, open: "gate" },
    ],
    outro: [
      { who: "brumdar", text: "Good beer, good steel. I take back half of what I said about people with short beards." },
      { who: "kon", text: "What did he say about foxes?" },
      { who: "brumdar", text: "Put this anvil where everybody can see it. A town with an anvil is not afraid of anything." },
    ],
  },
  {
    id: "rift", title: "The great rift", rank: 3, who: "raku", gift: 3000, prize: "building.heroes",
    intro: [
      { who: "raku", text: "Everybody out of the way! I am Raku, and I smell monsters. The ground is tearing open!" },
      { who: "ozra", text: "Kagero has burnt a hole between the worlds. If it stays open, things will crawl out that nobody has a name for." },
      { who: "raku", text: "Build us a guild, and my friends will jump right in. Or pay the mages, if you cannot wait." },
    ],
    goals: [
      { id: "guild", text: "Build an adventurers' guild", need: 1, have: things("building.guild"), item: "building.guild" },
      { id: "rift", text: "Close the great rift", need: 1, have: () => 0 },
    ],
    outro: [
      { who: "raku", text: "Closed! I bit something with eleven legs. It tasted like old socks." },
      { who: "raku", text: "Not all of us came back unhurt. Set up a stone for them, will you? So that people remember." },
      { who: "ozra", text: "Down there I found scales, still warm. Kagero is on his way to this town." },
    ],
  },
  {
    id: "dome", title: "The dome of light", rank: 4, who: "ozra", gift: 4000, prize: "building.manaprism",
    intro: [
      { who: "ozra", text: "Dragon fire melts stone, but it slides off pure mana. We need a dome over the roofs." },
      { who: "brumdar", text: "My steel makes the pylon, her magic makes the light. Never tell anybody that I worked with a mage." },
      { who: "ozra", text: "The works make mana from crystals, and conduits carry it to the pylon. It has to glow, or it is only an ugly tower." },
    ],
    goals: [
      { id: "works", text: "Build mana works", need: 1, have: things("building.manaworks"), item: "building.manaworks" },
      { id: "pylon", text: "Light a barrier pylon with mana", need: 1, have: (t) => (t.live("building.pylon") ? 1 : 0), item: "building.pylon" },
    ],
    outro: [
      { who: "ozra", text: "Beautiful. In all my 300 years I have never seen a dome over a town of two peoples." },
      { who: "silwen", text: "The birds have stopped singing. Look at the sky in the north. It is red." },
      { who: "ozra", text: "Fill your stores with crystals and rest once more. He will be here soon." },
    ],
  },
  {
    id: "dragon", title: "The dragon of ash", rank: 4, who: "kagero", gift: 6000, prize: "building.worldbell",
    intro: [
      { who: "kagero", text: "SMALL LIGHTS. SO MANY SMALL LIGHTS. THEY HURT MY EYES." },
      { who: "raku", text: "He is even bigger than in the stories! Adventurers, to me! You there, load the mana cannon!" },
      { who: "silwen", text: "Wait. Listen to his voice. That is not only anger. I will sing for him, and perhaps he will stop for a while." },
      { who: "kon", text: "You decide what we do. The moves are in the missions, right below the story. I will be under the table." },
    ],
    goals: [{ id: "dragon", text: "Wear Kagero down", need: 100, have: (t) => 100 - t.city.tale.hp }],
    outro: [
      { who: "kagero", text: "ENOUGH. I AM TIRED. THE THORN BURNS, AND I CANNOT REACH IT." },
      { who: "silwen", text: "There, under his wing! A splinter of the old gate. He carried it since the day I fell through." },
      { who: "ozra", text: "So the gate wounded him, and the pain made him burn everything. This was our doing too." },
      { who: "raku", text: "He is too weak to fly. We could chase him away for good and keep his gold. Or we help him. It is your town." },
    ],
  },
];
/** What follows the last choice. */
export const ENDINGS: Record<Ending, { choice: string; about: string; gift: number; lines: Say[] }> = {
  friend: {
    choice: "Pull out the thorn", about: "Kagero becomes a friend: wild dragons never attack again", gift: 2000,
    lines: [
      { who: "kagero", text: "THE FIRE IN MY WING IS OUT. LITTLE BUILDER, NO DRAGON WILL EVER BURN YOUR ROOFS AGAIN. THIS I SWEAR." },
      { who: "brumdar", text: "He lit my forge again. With one sneeze. Do not look at me, I have soot in my eye." },
      { who: "silwen", text: "I wanted to find the way home. Now I have two homes, and the gate stands open between them." },
      { who: "kon", text: "Hang up the bell and let both worlds hear it. And then: sandwiches for everybody!" },
    ],
  },
  foe: {
    choice: "Chase him away", about: "The town keeps his gold: 12000 mon", gift: 12000,
    lines: [
      { who: "raku", text: "Run, you old lizard! And look at this pile of gold. We will still be counting next year." },
      { who: "brumdar", text: "My forge burns again, with good honest coal. It will do." },
      { who: "silwen", text: "The town is safe, and that is what counts. Still, I will leave a light in the window for him." },
      { who: "kon", text: "Hang up the bell and let both worlds hear it. And then: sandwiches for everybody!" },
    ],
  },
};

export type Move = "bolt" | "heroes" | "song";
export const MOVES: Record<Move, { name: string; about: string; rest: number }> = {
  bolt: { name: "Fire the mana cannon", about: "Takes 12 strength. Costs 10 crystals", rest: 4 },
  heroes: { name: "Send the adventurers", about: "Takes 7 strength, or 11 with a guild. Costs 600 mon", rest: 6 },
  song: { name: "Silwen sings", about: "Takes 5 strength, and Kagero spares the houses for 10 days", rest: 14 },
};
const HEROES = 600;
const CRYSTALS = 10;

const DRAGON = STORY.length - 1;
/** Days between two attacks of the dragon. */
const STRIKE = 5;
export const strikes = (t: Town, age: number) => age > 2 && age % STRIKE === 0 && t.city.day >= t.city.tale.calm;

/** "locked": waits for a rank. "new": somebody wants to tell something. "done": every goal is reached. "over": the story is told. */
export type Stage = "locked" | "new" | "on" | "done" | "over";
export function stageOf(t: Town): Stage {
  const { tale } = t.city;
  const c = STORY[tale.at];
  if (!c) return "over";
  if (tale.on) return c.goals.every((g) => tale.got.has(g.id)) ? "done" : "on";
  return t.allows(c.rank) ? "new" : "locked";
}

const here = (t: Town, g: Goal) => !g.where || (g.where === "moon") === (t.city.place === "moon");
/** Remembers the goals that are reached now. */
export function check(t: Town): void {
  const { tale } = t.city;
  if (!tale.on) return;
  for (const g of STORY[tale.at].goals) if (!tale.got.has(g.id) && (here(t, g) || g.id === "people") && g.have(t) >= g.need) tale.got.add(g.id);
}

const boss = (t: Town): Happening | undefined => t.city.events.find((e) => e.boss);
/** The dragon comes to wherever the player is. */
function summon(t: Town): void {
  const { city } = t;
  const lots = [...city.lots.keys()];
  const at = lots.length ? t.tileOfId(lots[Math.floor(t.random() * lots.length)]) : undefined;
  city.events = city.events.filter((e) => e.kind !== "dragon");
  city.events.push({ kind: "dragon", boss: true, from: city.day, until: city.day + 30, lots: [], at: at ?? Math.floor(t.n / 2) * (t.n + 1) });
}

export function begin(t: Town): string | null {
  const { tale } = t.city;
  if (stageOf(t) !== "new") return "The story is not that far yet";
  tale.on = true;
  tale.got = new Set();
  if (tale.at === DRAGON) {
    Object.assign(tale, { hp: 100, ready: { bolt: 0, heroes: 0, song: 0 }, calm: 0 });
    summon(t);
  }
  tend(t);
  check(t);
  return null;
}

/** Ends the chapter, with its gifts. The last one needs a decision. */
export function finish(t: Town, end?: Ending): string | null {
  const { tale, gate } = t.city;
  if (stageOf(t) !== "done") return "The story is not that far yet";
  const c = STORY[tale.at];
  let { gift } = c;
  if (tale.at === DRAGON) {
    if (!end) return "The story is not that far yet";
    tale.end = end;
    gift += ENDINGS[end].gift;
  }
  tale.at++;
  tale.on = false;
  tale.got = new Set();
  gate.rep = Math.min(MOST_REP, gate.rep + 15);
  t.pay(-gift);
  t.news.push({ kind: "good", text: "Chapter {c} is done! {n} mon, and something new to build in the tab Story.", with: { c: tale.at, n: gift } });
  return null;
}

/** Why a move cannot be made now, or null. */
export function moveBarred(t: Town, m: Move): string | null {
  const { tale, gate, day } = t.city;
  if (!tale.on || tale.at !== DRAGON || tale.hp <= 0) return "The dragon is not here";
  if (day < tale.ready[m]) return "They have to rest first";
  if (m === "bolt" && gate.stock.crystal < CRYSTALS && !t.city.sandbox) return "Not enough crystals. Order some at the gate";
  return m === "heroes" && !t.affords(HEROES) ? "Not enough money" : null;
}

export function fight(t: Town, m: Move): string | null {
  const why = moveBarred(t, m);
  if (why) return why;
  const { city } = t;
  const { tale, gate } = city;
  tale.ready[m] = city.day + MOVES[m].rest;
  if (m === "bolt") {
    if (!city.sandbox) gate.stock.crystal -= CRYSTALS;
    hurt(t, 12);
    t.news.push({ kind: "good", text: "The mana cannon hit Kagero right in the chest!" });
  } else if (m === "heroes") {
    t.pay(HEROES);
    hurt(t, t.open("building.guild") ? 11 : 7);
    t.news.push({ kind: "good", text: "The adventurers have climbed onto his back!" });
  } else {
    tale.calm = city.day + 10;
    hurt(t, 5);
    t.news.push({ kind: "good", text: "Silwen sings, and Kagero listens. He spares the houses for 10 days." });
  }
  check(t);
  return null;
}

function hurt(t: Town, by: number): void {
  const { tale } = t.city;
  tale.hp = Math.min(100, Math.max(0, tale.hp - by));
  if (tale.hp > 0) return;
  const e = boss(t);
  if (e) Object.assign(e, { handled: true, until: t.city.day });
  t.news.push({ kind: "good", text: "Kagero sinks to the ground. He wants to say something." });
}

/** What the town does to the dragon in a day without being told. */
export const guard = (t: Town) => Math.min(2.5, strength(t) * 0.2 + (t.live("building.pylon") ? 0.6 : 0) + (t.live("building.dragonpad") ? 0.6 : 0));

/** Every day: keeps the rift and the dragon of the story going. */
export function tend(t: Town): void {
  const { city } = t;
  const { tale } = city;
  const c = STORY[tale.at];
  if (!tale.on || !c) return;
  if (c.id === "rift" && !tale.got.has("rift") && !city.events.some((e) => e.kind === "rift" && !e.handled)) unleash(t, "rift");
  if (c.id === "dragon" && tale.hp > 0) {
    if (!boss(t)) summon(t);
    // It stays until it is beaten.
    boss(t)!.until = city.day + 30;
    // A little of its strength comes back.
    hurt(t, guard(t) - 0.3);
  }
  check(t);
}

/** What the interface shows. */
export interface TaleView {
  at: number;
  stage: Stage;
  goals: { id: string; text: string; need: number; have: number; where?: "home" | "moon"; item?: string; open?: "gate" }[];
  hp: number;
  /** Days until each move, and why it cannot be made. */
  moves: { id: Move; days: number; why: string | null }[];
  fighting: boolean;
  end: Ending | null;
}
export function taleView(t: Town): TaleView {
  const { tale, day } = t.city;
  const c = STORY[tale.at];
  const fighting = tale.on && tale.at === DRAGON && tale.hp > 0;
  return {
    at: tale.at, stage: stageOf(t), hp: Math.ceil(tale.hp), fighting, end: tale.end,
    goals: tale.on && c ? c.goals.map(({ id, text, need, have, where, item, open }) => ({ id, text, need, where, item, open, have: tale.got.has(id) ? need : here(t, { id, text, need, have, where }) || id === "people" ? Math.min(need, Math.floor(have(t))) : 0 })) : [],
    moves: fighting ? (Object.keys(MOVES) as Move[]).map((id) => ({ id, days: Math.max(0, tale.ready[id] - day), why: moveBarred(t, id) })) : [],
  };
}

/** The story as plain JSON, and back. */
export interface TaleData {
  at: number;
  on: boolean;
  got: string[];
  hp: number;
  ready: Record<Move, number>;
  calm: number;
  end: Ending | null;
}
export const packTale = (t: Tale): TaleData => ({ ...t, got: [...t.got], hp: Math.round(t.hp * 10) / 10, ready: { ...t.ready } });
export function unpackTale(d: Partial<TaleData>, num: (v: unknown, lo: number, hi: number, whole?: boolean) => number): Tale {
  const t = newTale();
  t.at = num(d.at, 0, STORY.length, true);
  t.on = d.on === true && t.at < STORY.length;
  if (t.on && Array.isArray(d.got)) for (const g of STORY[t.at].goals) if (d.got.includes(g.id)) t.got.add(g.id);
  t.hp = num(d.hp, 0, 100);
  for (const m of Object.keys(MOVES) as Move[]) t.ready[m] = num(d.ready?.[m], 0, 1e7, true);
  t.calm = num(d.calm, 0, 1e7, true);
  t.end = d.end === "friend" || d.end === "foe" ? d.end : null;
  return t;
}
