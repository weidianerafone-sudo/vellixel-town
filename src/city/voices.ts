import type { SpriteKey } from "../art/registry";
import { Zone, type Need } from "./rules";
import { stingOf } from "./unrest";
import { facesOf, lacking, type Lack } from "./wishes";
import { realmOf } from "../joy/goods";
import { namesOf } from "./person";
import type { Lot } from "./state";
import type { Town } from "./town";

/** What people feel, wish and say. Every line belongs to something that is really so in the town. */

export type Feeling =
  | "road" | "water" | "rice" | "work" | "faith" | "fire" | "fun" | "clean" | "health" | "learn" | "safety"
  | "trash" | "ill" | "grave" | "crowd" | "tax" | "raise" | "dirt" | "hurt" | "storm"
  | "joy" | "love" | "feast" | "green" | "clever" | "rich" | "proud" | "new" | "calm";

export interface Voice {
  /** Picture in the bubble, counted as in the sprite. */
  sign: number;
  /** Below 0 it hurts, above 0 it is good. */
  mood: number;
  /** For the list: what they wish for or are glad about. */
  title: string;
  lines: string[];
  /** Card that helps. */
  item?: string;
}

export const VOICES: Record<Feeling, Voice> = {
  road: { sign: 9, mood: -3, title: "No road to their door", item: "ground.path", lines: ["How do I get home without a road?", "The mud is up to my knees!"] },
  water: { sign: 0, mood: -3, title: "Water", item: "decor.well", lines: ["I walk so far for a bucket of water.", "A well nearby would be a dream.", "I am so thirsty..."] },
  rice: { sign: 10, mood: -3, title: "More food", item: "ground.paddy", lines: ["My bowl is empty again.", "The children are hungry.", "We need more fields!"] },
  work: { sign: 8, mood: -2, title: "Work", item: "zone.work", lines: ["I have been looking for work for weeks.", "Does anybody need two strong hands?", "Without work the days are long."] },
  faith: { sign: 2, mood: -1, title: "A place to pray", item: "decor.hokora", lines: ["Where can I pray here?", "I want to thank the gods, but there is no shrine.", "A small shrine would calm my heart."] },
  fire: { sign: 1, mood: -1, title: "A fire watch", item: "building.bell", lines: ["What if a fire breaks out?", "Nobody watches for fires here. I sleep badly.", "We need a bell tower!"] },
  fun: { sign: 3, mood: -1, title: "Something to do", item: "building.gazebo", lines: ["I am so bored.", "Nothing ever happens in this street.", "Can we have a place to rest and laugh?"] },
  clean: { sign: 7, mood: -1, title: "Clean streets", item: "building.wasteyard", lines: ["It smells here.", "Somebody should sweep this street.", "I hold my nose on the way home."] },
  health: { sign: 5, mood: -2, title: "A doctor", item: "building.clinic", lines: ["If I fall ill, who will help me?", "The nearest doctor is far too far.", "Please build a doctor's house!"] },
  learn: { sign: 4, mood: -1, title: "A school", item: "building.school", lines: ["I want to learn to read!", "My children need a school.", "I could be a scholar, if there was a school."] },
  safety: { sign: 6, mood: -1, title: "A night watch", item: "building.watchhouse", lines: ["I lock the door twice at night.", "I heard steps behind me yesterday.", "Where are the guards?"] },
  trash: { sign: 11, mood: -2, title: "A trash bin", item: "decor.trashbin", lines: ["The rubbish is piling up at my door!", "Where do I throw this away?", "A bin nearby would help a lot."] },
  ill: { sign: 17, mood: -3, title: "Somebody is ill at home", item: "building.clinic", lines: ["*cough* ... I do not feel well.", "My mother has a fever.", "I need medicine..."] },
  grave: { sign: 12, mood: -3, title: "A last rest for their dead", item: "building.graveyard", lines: ["Grandfather has no grave yet.", "I miss her so much.", "Where can we say goodbye?"] },
  crowd: { sign: 9, mood: -2, title: "Calmer roads", item: "ground.flag", lines: ["I stood still for an hour today!", "So many carts on one road!", "We need a wider road."] },
  tax: { sign: 19, mood: -2, title: "Lower taxes", lines: ["The tax takes half of my rice!", "I work only for the tax man.", "Please lower the tax.", "First the tax, then dinner. If anything is left.", "My purse is so light that it floats."] },
  raise: { sign: 16, mood: -4, title: "The tax went up", lines: ["They raised the tax again!", "More tax? For what, please?", "If this goes on, we will move away!", "My neighbour already packs his things.", "Down with the tax!"] },
  dirt: { sign: 16, mood: -2, title: "Clean air", item: "tree.cedar", lines: ["The smoke makes my eyes burn.", "My washing turns black.", "Workshops should not stand so close."] },
  hurt: { sign: 22, mood: -3, title: "Repairs", lines: ["The roof is broken!", "The rain comes in.", "Who helps us to rebuild?"] },
  storm: { sign: 22, mood: -2, title: "Safety in bad times", lines: ["Run!", "What is going on up there?", "I am scared..."] },
  joy: { sign: 14, mood: 2, title: "A good life", lines: ["What a lovely day!", "I like it here.", "Good morning, neighbour!", "Life is good in this town."] },
  love: { sign: 13, mood: 3, title: "Love", lines: ["We are getting married in spring!", "I think I am in love.", "Our baby laughed today!"] },
  feast: { sign: 18, mood: 3, title: "The festival", lines: ["The festival! Let us dance!", "Did you see the lanterns?", "One more song!"] },
  green: { sign: 13, mood: 2, title: "Trees and gardens", lines: ["The trees smell so good.", "I sit under this tree every day.", "Look how green it is here!"] },
  clever: { sign: 4, mood: 2, title: "Their school", lines: ["I can write my name now!", "Today we learnt about the stars.", "I read a whole book!"] },
  rich: { sign: 19, mood: 2, title: "Good pay", lines: ["Business is good!", "I bought silk today.", "I am saving up for a bigger house."] },
  proud: { sign: 22, mood: 2, title: "Their town", lines: ["People far away talk about our town!", "I was here when this was only a hamlet.", "What will be built next?"] },
  new: { sign: 14, mood: 2, title: "A new home", lines: ["We have just moved in!", "Our own house at last!", "It still smells of fresh wood."] },
  calm: { sign: 20, mood: 1, title: "A quiet evening", lines: ["Time for tea.", "Listen, how quiet it is.", "I will sleep well tonight."] },
};
/** The exclamation mark and the star share a picture with nothing else. */
VOICES.hurt.sign = VOICES.storm.sign = 21;

/** Said by whoever stands on an island without a town. */
export const IDLE: Record<"people" | "animal" | "magic" | "deep", { sign: number; lines: string[] }[]> = {
  people: [
    { sign: 14, lines: ["What a lovely day!", "Nice to meet you!", "Did you build all of this?", "I like this place."] },
    { sign: 18, lines: ["La la la...", "I know a song about this island."] },
    { sign: 13, lines: ["I could stay here forever.", "It is so pretty here!"] },
    { sign: 20, lines: ["*yawn*", "Time for a nap."] },
    { sign: 10, lines: ["Is it time for lunch?", "I smell rice cakes."] },
    { sign: 15, lines: ["I miss my family a little.", "A bit more company would be nice."] },
    { sign: 4, lines: ["I wonder what lies behind the sea.", "Have you ever counted the stars?"] },
  ],
  animal: [
    { sign: 13, lines: [] }, { sign: 14, lines: [] }, { sign: 20, lines: [] }, { sign: 10, lines: [] }, { sign: 21, lines: [] },
  ],
  magic: [
    { sign: 22, lines: ["The crystals hum today.", "I can feel the mana.", "Watch this spell!"] },
    { sign: 14, lines: ["Welcome to our world!", "A visitor! How exciting!", "The mushrooms grow well this year."] },
    { sign: 13, lines: ["The two moons are beautiful tonight.", "A wisp followed me home!"] },
    { sign: 20, lines: ["I slept for a hundred years.", "Dream with me..."] },
    { sign: 15, lines: ["My wand is broken again.", "I lost my hat in the woods."] },
  ],
  deep: [
    { sign: 14, lines: ["Mind the airlock behind you!", "Welcome to the bottom of the sea!", "The glass hardly leaks at all."] },
    { sign: 13, lines: ["A whale looked in at my window this morning.", "The jellyfish glow so nicely tonight."] },
    { sign: 18, lines: ["Do you hear it? The whales are singing.", "Blub, blub, blub..."] },
    { sign: 4, lines: ["How far down does the trench go?", "I found a map in a bottle."] },
    { sign: 15, lines: ["My socks have been wet for a week.", "I miss the sun a little."] },
    { sign: 20, lines: ["It is always dark enough for a nap here."] },
  ],
};

/** What people on an errand show and say: picture, words. */
export const ON_DUTY: Partial<Record<SpriteKey, [number, string]>> = {
  "people.trashcart": [11, "Make way! The rubbish has to go."], "people.healer": [5, "Somebody is ill. I am on my way!"], "people.fireman": [1, "Fire! Bring water!"],
  "people.herald1": [22, "Bow your heads! His lordship is coming."], "people.lord1": [22, "Bow your heads! His lordship is coming."], "people.palanquin": [22, "Bow your heads! His lordship is coming."], "people.samurai": [6, "We guard the road for his lordship."],
  "people.herald2": [22, "Make way for the queen!"], "people.herald3": [22, "Make way for the queen!"], "people.herald4": [22, "Make way for the king!"],
  "people.monk": [15, "May they rest in peace."], "people.coffin": [15, "Quiet, please. We carry a good friend."], "people.mourner": [15, "We will never forget you."],
};

const NEEDS_SAID: Need[] = ["water", "faith", "fire", "fun", "safety", "clean", "health", "learn"];

/** Everything that somebody in a building feels, the strongest first. */
export function feelingsOf(t: Town, l: Lot): Feeling[] {
  const o = t.objects.get(l.id);
  if (!o) return [];
  const { city, cover } = t;
  const { life } = city;
  const at = t.tileOf(o);
  const bad: Feeling[] = [];
  const good: Feeling[] = [];
  if (t.doorOf(o) < 0) bad.push("road");
  if (l.hurt || l.burn) bad.push("hurt");
  if (city.events.some((e) => !e.handled && ["dragon", "rift", "typhoon", "quake", "flood"].includes(e.kind) && city.day - (e.from ?? 0) < 12)) bad.push("storm");
  if (l.zone !== Zone.Home) {
    if ((life.trash.get(l.id) ?? 0) > 45) bad.push("trash");
    if (t.pop > 5 && l.pop / Math.max(1, t.capOf(l)) > 0.7) good.push("rich");
    good.push(t.hasEvent("festival") ? "feast" : "joy");
    return [...bad, ...good];
  }
  if ((life.ill.get(l.id) ?? 0) >= 1) bad.push("ill");
  if (!cover.water[at]) bad.push("water");
  if (t.fed < 0.95) bad.push("rice");
  if (t.jobOf(l.id) < 0.6) bad.push("work");
  if (life.dead > 2) bad.push("grave");
  if ((life.trash.get(l.id) ?? 0) > 45) bad.push("trash");
  if (t.crowdAt(l.id) > 0.15) bad.push("crowd");
  if (t.dirt[at] * (cover.clean[at] ? 0.15 : 1) > 3) bad.push("dirt");
  // Some bear more than others.
  if (stingOf(t) >= 2) bad.unshift("raise");
  else if (city.tax > 11 + (l.id % 5)) bad.push("tax");
  // Small houses ask for simple things first.
  const asks = new Set(t.asks(Zone.Home, Math.max(1, l.tier)));
  for (const q of NEEDS_SAID) if (q !== "water" && !cover[q][at] && (asks.has(q) || (city.rank >= 1 && l.tier > 1))) bad.push(q);
  if (t.hasEvent("festival")) good.push("feast");
  if (l.age < 25) good.push("new");
  if (cover.learn[at]) good.push("clever");
  if (t.nearby(t.charm, at, 4) > 4) good.push("green");
  if (l.tier > 2) good.push("rich");
  if (l.happy > 74) good.push("love", "proud");
  if (l.happy > 50) good.push("joy");
  good.push("calm");
  return [...bad, ...good];
}

/** What somebody from this building says now. Unhappy people talk about what they miss, happy ones seldom do. */
export function feel(t: Town, l: Lot, dice = Math.random()): Feeling {
  const all = feelingsOf(t, l);
  const bad = all.filter((f) => VOICES[f].mood < 0);
  const good = all.filter((f) => VOICES[f].mood > 0);
  const gloomy = l.zone === Zone.Home ? Math.max(0.25, Math.min(0.92, 1.25 - l.happy / 80)) : 0.5;
  const list = bad.length && (dice < gloomy || !good.length) ? bad.slice(0, 3) : good;
  return list[Math.floor(Math.random() * list.length)] ?? "calm";
}

export interface Mood {
  /** Homes from furious to delighted. */
  faces: [number, number, number, number, number];
  wishes: { id: Feeling; n: number; at: number }[];
  joys: { id: Feeling; n: number }[];
  /** Things that the town has too few of. */
  lacks: Lack[];
  /** A few voices from the street. */
  said: { name: string; id: Feeling; line: number; at: number; key: string; variant: number }[];
}

/** The mood of the whole town. */
export function moodOf(t: Town): Mood {
  t.fresh();
  const faces: Mood["faces"] = [0, 0, 0, 0, 0];
  const wishes = new Map<Feeling, { n: number; at: number }>();
  const joys = new Map<Feeling, number>();
  const homes = [...t.city.lots.values()].filter((l) => l.zone === Zone.Home && l.pop >= 0.5 && t.objects.has(l.id));
  for (const l of homes) {
    faces[Math.min(4, Math.floor(l.happy / 20))] += Math.round(l.pop);
    for (const f of feelingsOf(t, l)) {
      if (VOICES[f].mood < 0) {
        const w = wishes.get(f) ?? { n: 0, at: t.tileOf(t.objects.get(l.id)!) };
        wishes.set(f, { ...w, n: w.n + Math.round(l.pop) });
      } else if (f !== "calm") joys.set(f, (joys.get(f) ?? 0) + Math.round(l.pop));
    }
  }
  // The same few people for ten days, so that the list can be read.
  const turn = Math.floor(t.city.day / 10);
  const names = namesOf(realmOf(t.city.place));
  const looks = facesOf(realmOf(t.city.place));
  const said: Mood["said"] = homes.length
    ? [0, 1, 2].map((i) => {
        const l = homes[(turn * 7 + i * 13) % homes.length];
        const all = feelingsOf(t, l);
        const id = (l.happy < 60 ? all.find((f) => VOICES[f].mood < 0) : undefined) ?? all[(turn + i) % all.length] ?? "calm";
        return { name: names[(l.id + i) % names.length], id, line: (turn + i) % VOICES[id].lines.length, at: t.tileOf(t.objects.get(l.id)!), key: looks[(l.id + i) % looks.length], variant: 0 };
      })
    : [];
  return { faces, lacks: lacking(t).slice(0, 12), wishes: [...wishes].map(([id, w]) => ({ id, ...w })).sort((a, b) => b.n * -VOICES[b.id].mood - a.n * -VOICES[a.id].mood), joys: [...joys].map(([id, n]) => ({ id, n })).sort((a, b) => b.n - a.n), said };
}
