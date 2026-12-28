import type { SpriteKey } from "../art/registry";
import { realmOf } from "../joy/goods";
import { bare, coin, strike, trust } from "./desk";
import { ageOf } from "./eras";
import { namesOf } from "./person";
import type { Town } from "./town";
import { facesOf } from "./wishes";

/** What a town is like when it is run by people: trust, odd files on the desk of the mayor, votes, prices, talk in the street, and those who fill the gaps that nobody else does. Nobody in here is anybody real. */

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

interface Choice {
  say: string;
  /** What happens then, in one line. */
  then: string;
  /** In coins of the size of the town, below 0 it costs. */
  coin?: number;
  trust?: number;
  /** Things that may come to light one day. */
  greed?: number;
  /** Days for which people are cross. */
  sour?: number;
  /** Votes, in percent. Only for the election. */
  vote?: number;
  hole?: boolean;
}
export interface File {
  who: string;
  title: string;
  text: string;
  choices: Choice[];
  /** The first age that knows it. */
  age?: number;
}

export const FILES: File[] = [
  { who: "A contractor", title: "The most expensive road in the world", text: "\"Three tiles of road for the price of thirty. Do not ask about the rest, and look what fell out of my pocket: an envelope with your name on it.\"", choices: [
    { say: "Take the envelope", then: "The road is as thin as paper, and so is your good name.", coin: 2.2, trust: -6, greed: 30, hole: true }, { say: "Send the contractor away", then: "The contractor leaves, very surprised. That never happened before.", trust: 6 } ] },
  { who: "The council", title: "A study trip to the beach", text: "\"We must learn how other towns handle sand. Forty people, five days, and the families come along. The report will have two pages, with large pictures.\"", choices: [
    { say: "Pay for the trip", then: "The report says: the sand was warm.", coin: -1.4, trust: -5 }, { say: "Show them our own sand", then: "The council studied one hour behind the harbour. It was enough.", trust: 5 } ] },
  { who: "The council", title: "Higher pay for the council", text: "\"We work so hard that we fall asleep at every meeting. More pay would surely wake us up.\"", choices: [
    { say: "More pay for everybody in the hall", then: "They still sleep, but on better cushions.", coin: -1.6, trust: -8 }, { say: "Coffee instead", then: "For the first time a meeting ended before lunch.", coin: -0.1, trust: 6 } ] },
  { who: "The school", title: "Free lunch for every child", text: "\"The money is there for rice, fish, vegetables and milk. The kitchen suggests one cracker and a photo of a fish. The rest would be saved, so to speak.\"", choices: [
    { say: "A real meal, and I taste it myself", then: "The children ask for more. So does the mayor.", coin: -1.5, trust: 9 }, { say: "The cracker is fine", then: "The photo of the fish goes round the whole town.", coin: 1.3, trust: -9, greed: 18 } ] },
  { who: "Your nephew", title: "Just the right man", text: "\"Uncle, I am young and full of ideas, and I have never worked. Head of the water office would suit me. It has the big chair.\"", choices: [
    { say: "Family is family", then: "The nephew asks which tap the river has.", trust: -7, greed: 14 }, { say: "There is an exam, like for everybody", then: "He failed, but he found the room by himself.", trust: 5 } ] },
  { who: "The road office", title: "A high guest comes tomorrow", text: "\"There is one street that he will see. We could mend it tonight and paint the grass green. The other streets have waited three years, they can wait on.\"", choices: [
    { say: "Only the one street", then: "The guest praised the road. The paint came off on his shoes.", coin: -0.4, trust: -5, hole: true }, { say: "Show him the holes, and ask for help", then: "He fell into one, and signed the money for all of them.", coin: 0.9, trust: 5 } ] },
  { who: "A man with forty phones", title: "Love, wholesale", text: "\"I can make forty thousand people love you by tomorrow. Some have the same picture, but who looks so closely?\"", age: 3, choices: [
    { say: "Order love for a month", then: "\"Best mayor ever\", writes user8261, forty times.", coin: -0.9, trust: 5, greed: 22 }, { say: "I would rather mend a road", then: "Three real people liked that. One was your mother.", trust: 3 } ] },
  { who: "The office for data", title: "The password was 1234", text: "\"All names, addresses and shoe sizes of the town are for sale on the market. Do not worry, we have already said that it is not our fault.\"", age: 3, choices: [
    { say: "Say sorry and pay for a real lock", then: "The new password has five digits.", coin: -1.3, trust: 5 }, { say: "\"It is only old data\"", then: "People get calls from strangers who know their shoe size.", trust: -9 } ] },
  { who: "Twenty-seven offices", title: "One more app", text: "\"Every office has an app of its own now. To report a hole in the road you need four of them, a photo of your face, and a stamp.\"", age: 3, choices: [
    { say: "One window for everything", then: "The queue is gone. So are twenty-six launch parties.", coin: -0.8, trust: 7 }, { say: "Launch number twenty-eight", then: "It opens the other twenty-seven, and then it closes.", coin: -0.6, trust: -4 } ] },
  { who: "The council", title: "A committee for committees", text: "\"We have so many committees that we need one to count them. It has a chair, a flag, a song and no telephone.\"", choices: [
    { say: "Found it with a feast", then: "It has met twice to choose the biscuits.", coin: -0.7, trust: -4 }, { say: "Close half of them", then: "Nobody noticed. Really nobody.", coin: 0.6, trust: 4 } ] },
  { who: "The market women", title: "Money for safety", text: "\"Every morning somebody asks us for a coin for safety. When we ask safety from whom, he says: from me.\"", choices: [
    { say: "Send the police every morning", then: "The market is loud and happy again.", coin: -0.5, trust: 8 }, { say: "Ask for a share", then: "The coin is now called a fee, and it has a receipt.", coin: 1.2, trust: -10, greed: 28 } ] },
  { who: "The rice sellers", title: "Rice is dear again", text: "\"The price of rice has gone up because of the weather. Last time it was the moon. Somewhere a storehouse is full to the roof, but we do not know whose.\"", choices: [
    { say: "Open the storehouses", then: "The owner of the storehouse is suddenly very generous.", coin: -0.9, trust: 8 }, { say: "\"Eat something else then\"", then: "That sentence is on every wall by the evening.", trust: -11, sour: 6 } ] },
  { who: "The sculptor", title: "You, in gold", text: "\"Twelve metres high, on a horse, with a kind look towards the poor quarter. The horse alone is a bargain.\"", choices: [
    { say: "Make the horse smile too", then: "Birds love it. Only birds.", coin: -2, trust: -9 }, { say: "Build benches for that money", then: "People sit there and say nice things about you.", coin: -0.6, trust: 6 } ] },
  { who: "The office for trees", title: "A thousand trees, one photo", text: "\"We plant a thousand trees on Monday, with music and cameras. On Tuesday the same field becomes a parking lot. Both have been approved.\"", choices: [
    { say: "Plant them, and cancel the parking lot", then: "The trees are still there on Wednesday. A record.", coin: -0.6, trust: 7 }, { say: "The photo is what counts", then: "It is a very good photo.", coin: 0.8, trust: -6, greed: 8 } ] },
  { who: "The clerk at window 3", title: "The form for the form", text: "\"To get the form you need the form. The stamp is at window 7, window 7 is at lunch, and lunch ends when the form is ready.\"", choices: [
    { say: "Throw half of the forms away", then: "Somebody got a permit within a day, and cried.", coin: -0.3, trust: 7 }, { say: "Add window 8, for complaints", then: "Window 8 needs a form as well.", coin: -0.4, trust: -4 } ] },
  { who: "A singer", title: "The loudest party in town", text: "\"A company wants to turn the park into a hall for concerts. The mayor gets the front row for life. The trees get a mention in the opening speech.\"", choices: [
    { say: "The park stays a park", then: "The trees did not say anything, but they looked pleased.", trust: 6 }, { say: "Front row, please", then: "You hear nothing since then. Neither do you hear the complaints.", coin: 1.6, trust: -8, greed: 12 } ] },
];

/** Every so often the town votes. It is kept apart from the files. */
export const VOTE: File = { who: "Mister Promise", title: "The town votes!", text: "\"Free rice, free trains, a sea view for everybody, and a raise for whoever votes for me! How? We will see about that afterwards.\" The people look at you. What do you say?", choices: [
  { say: "Tell them honestly what works and what does not", then: "It was the shortest speech in history.", vote: 4 },
  { say: "Hand out rice at dawn", then: "They took the rice, and voted as they liked.", coin: -1.6, vote: 9, trust: -4, greed: 24 },
  { say: "Promise even more: the moon!", then: "Somebody already asks for the delivery date.", vote: 7, trust: -8 },
] };
const VOTING = 99;

export const fileOf = (t: Town): File | null => (t.city.life.file === VOTING ? VOTE : (FILES[t.city.life.file - 1] ?? null));

/** The mayor has decided. Returns what came of it. */
export function decide(t: Town, n: number): string | null {
  const f = fileOf(t);
  const c = f?.choices[n];
  if (!f || !c) return null;
  const { life } = t.city;
  if (c.coin) t.pay(-coin(t, c.coin));
  trust(t, c.trust ?? 0);
  life.greed = clamp(life.greed + (c.greed ?? 0), 0, 100);
  if (c.sour) t.city.shame = Math.max(t.city.shame, t.city.day + c.sour);
  if (c.hole) t.desk.rest = Math.min(t.desk.rest, 25);
  life.file = 0;
  life.due = t.city.day + 14 + Math.floor(t.chance() * 10);
  if (f === VOTE) {
    const share = Math.round(clamp(12 + life.trust * 0.45 + t.happy * 0.3 + (c.vote ?? 0) - life.greed * 0.1, 4, 96));
    life.vote = t.city.day + 100;
    if (share >= 50) {
      t.pay(-coin(t, 2));
      trust(t, 4);
      t.news.push({ kind: "good", text: "You won the vote with {n} percent! Mister Promise says the counting was unfair.", with: { n: share } });
    } else {
      t.pay(coin(t, 2));
      trust(t, 12);
      t.city.shame = Math.max(t.city.shame, t.city.day + 14);
      t.news.push({ kind: "bad", text: "Only {n} percent! Mister Promise ruled for one week, found no money for the moon, and gave you the chair back. The till is lighter now.", with: { n: share } });
    }
  }
  chat(t, c.then, { who: tellers(t)[0] });
  return c.then;
}

// Talk

export interface Said {
  id: number;
  name: string;
  face: SpriteKey;
  text: string;
  n?: number;
  day: number;
  bad?: boolean;
  /** Where it happens, for those who want to go there. */
  at?: number;
}
const LONG = 40;
const tellers = (t: Town) => namesOf(realmOf(t.city.place));
let lines = 1;
const any = <T,>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];

export function chat(t: Town, text: string, more: { who?: string; n?: number; bad?: boolean; at?: number } = {}): void {
  const id = lines++;
  t.chat.push({ id, name: more.who ?? any(tellers(t)), face: any(facesOf(realmOf(t.city.place))), text, day: t.city.day, ...(more.n === undefined ? {} : { n: more.n }), ...(more.bad ? { bad: true } : {}), ...(more.at === undefined ? {} : { at: more.at }) });
  if (t.chat.length > LONG) t.chat.splice(0, t.chat.length - LONG);
}

export const PLAGUE = ["Ouch, my head... is it only me?", "Everybody in our house is coughing.", "My whole street is ill. What is going on?", "Do not come near me, I have a fever.", "The queue at the doctor goes round the corner.", "I cannot taste my soup any more.", "Grandmother has not got up for two days."];
const SHUT = ["Day three at home. I have named the spoons.", "The streets are so quiet that I hear my own beard grow.", "Who took all the toilet paper?"];
export const CULT = ["My neighbour wears a hood now. It is thirty degrees.", "They knocked again and asked for my purse \"for the light\".", "Do you hear the humming at night?", "My brother gave them his house. He got a candle for it.", "Nobody has a place to pray here, so people pray to a candle."];
const PRICE = ["Has anybody seen the price of eggs? I sat down.", "The noodles cost the same, but the bowl has shrunk.", "My pay is a visitor. It comes, says hello, and goes."];
const IDLE_WORK = ["Wanted: 20 years old, 10 years of work behind him. Sure.", "I sent forty letters. One came back, for the postage."];
const LOW = ["The town hall is so clean because nobody ever finds the way in.", "They cut a ribbon for the road again. The road itself comes later.", "I voted for the moon and got a street lamp.", "A new banner hangs over the hole in the road. It says: progress."];
const HIGH = ["The hole in our street was closed in one day. I took a picture of it.", "I called the town hall and somebody picked up. I was not ready for that.", "Say what you like, but the bins are emptied."];
const HOAX = ["My uncle writes: boiled stones cure everything. Pass it on to ten people!", "Is it true that the moon will be sold? It says so in the group.", "Somebody in the group says the well makes you taller. I drank six buckets."];
const EVERYDAY = ["Who parks a cart in front of my gate every single day?", "Whoever borrowed my ladder in spring: it is winter now.", "Lost: one cat. It answers to nothing.", "Meeting at seven. So we start at nine.", "Good morning, everybody! (I send this every day.)", "Whose rooster is this, and can he read a clock?", "The wedding is on the main road again. Go round by the river.", "Seven guards for the parking lot, and still a coin for each of them.", "Please turn the music down. It is karaoke since Tuesday."];

/** What people say about the state of the town right now, with a picture for the bubble, or nothing in particular. */
export function rumour(t: Town): { sign: number; text: string } | null {
  const { life } = t.city;
  const dice = Math.random();
  if (t.hasEvent("sick")) return dice < 0.75 ? { sign: 17, text: any(t.city.events.some((e) => e.shut) && dice < 0.3 ? SHUT : PLAGUE) } : null;
  const list: [boolean, number, string[]][] = [
    [life.cult > 30, 16, CULT], [life.price > 112, 19, PRICE], [t.employed < 0.8, 8, IDLE_WORK], [life.trust < 38, 16, LOW], [life.trust > 72, 14, HIGH],
  ];
  const real = list.filter(([on]) => on);
  if (real.length && dice < 0.3) { const [, sign, words] = any(real); return { sign, text: any(words) }; }
  return null;
}

/** The group of the neighbourhood: mostly nothing, and all at once a lot. */
export function gossip(t: Town): void {
  const { life } = t.city;
  const sick = t.hasEvent("sick");
  if (t.pop < 15 || Math.random() > (sick ? 0.95 : 0.7)) return;
  const said = rumour(t);
  if (said) return chat(t, said.text, { bad: said.sign !== 14 });
  if (t.pop > 80 && Math.random() < bare(t, "learn") * 0.4) return chat(t, any(HOAX));
  const pool = life.trust < 38 ? [...EVERYDAY, ...LOW] : EVERYDAY;
  const last = new Set(t.chat.slice(-12).map((q) => q.text));
  const fresh = pool.filter((q) => !last.has(q));
  if (fresh.length) chat(t, any(fresh));
}

// Day by day

/** Where nobody has a place to pray, somebody else offers one. */
function candle(t: Town): void {
  const { life, rank, day } = t.city;
  const gap = t.pop > 80 && rank >= 1 ? bare(t, "faith") : 0;
  const was = life.cult;
  life.cult = clamp(life.cult + (gap > 0.5 ? (gap - 0.4) * 2.2 : -(0.6 - gap) * 2.6), 0, 100);
  if (was < 30 && life.cult >= 30) t.news.push({ kind: "bad", text: "People in hoods walk through the streets. They call themselves the Black Candle. Nobody else gives these homes a place to pray." });
  if (was >= 30 && life.cult < 30) t.news.push({ kind: "good", text: "The hoods are gone from the streets. People have found other places to pray." });
  if (t.desk.on && life.cult >= 55 && day % 9 === 0 && !t.desk.alarms.some((a) => a.sort === "rite")) strike(t, "rite");
}

export function civic(t: Town): void {
  const { city } = t;
  const { life } = city;
  candle(t);
  if (!t.desk.on) return;
  if (city.guide >= 0 || t.pop < 60) return;
  if (!life.vote && city.rank >= 2) life.vote = city.day + 45;
  if (life.file) {
    // What lies on the desk for too long is an answer as well. A vote waits.
    if (life.file !== VOTING && city.day > life.due + 12) {
      life.file = 0;
      life.due = city.day + 14;
      trust(t, -2);
      t.news.push({ kind: "info", text: "The file on your desk has gathered dust, and nobody asks about it any more." });
    }
    return;
  }
  if (city.day < life.due) return;
  if (!life.due) return void (life.due = city.day + 6);
  life.due = city.day;
  if (life.vote && city.day >= life.vote) life.file = VOTING;
  else {
    const age = city.place === "home" ? ageOf(city) : 5;
    const list = FILES.flatMap((f, i) => ((f.age ?? 0) <= age ? [i + 1] : []));
    life.file = list[Math.floor(t.chance() * list.length)];
  }
}

/** Every week: prices, and what grows where a town leaves a gap. */
export function weekly(t: Town): void {
  const { city } = t;
  const { life } = city;
  const shut = city.events.some((e) => e.kind === "sick" && e.shut);
  const goal = 100 + (t.fed < 1 ? 14 : 0) + (shut ? 8 : 0) + life.greed * 0.12 + (t.chance() - 0.5) * 8;
  life.price = clamp(life.price + clamp(goal - life.price, -3, 3), 92, 130);
  life.trust = clamp(life.trust + clamp((t.happy - life.trust) * 0.04, -1, 1), 0, 100);
  if (life.cult > 35 && city.money > 0) t.pay(Math.min(city.money * 0.03, coin(t, life.cult / 300)));
  if (!t.desk.on || t.pop < 120) return;
  if (life.greed > 10 && t.chance() < life.greed / 160) {
    const n = Math.round(coin(t, 1 + life.greed / 25));
    t.pay(n);
    trust(t, -16);
    life.greed = 0;
    t.news.push({ kind: "bad", text: "Scandal! The envelopes have come to light, and the inspectors take {n} mon. The whole town talks about it.", with: { n } });
    chat(t, "So the envelope was real! And I paid the fee for safety like a fool.", { bad: true });
    return;
  }
  const dice = t.chance();
  if (dice < 0.12 && bare(t, "safety") > 0.6 && city.money > 0) {
    const n = Math.round(Math.min(city.money * 0.05, coin(t, 0.6)));
    t.pay(n);
    t.news.push({ kind: "bad", text: "Thugs ask shops for money \"for safety\" and took {n} mon. No watch house is near.", with: { n } });
  } else if (dice > 0.12 && dice < 0.22 && bare(t, "learn") > 0.6) {
    trust(t, -3);
    t.news.push({ kind: "bad", text: "A wild rumour runs through the town, and people believe it. A school would help." });
    chat(t, any(HOAX));
  } else if (dice > 0.22 && dice < 0.32 && bare(t, "health") > 0.6) {
    t.news.push({ kind: "bad", text: "A false healer sells coloured water to the ill. There is no doctor nearby." });
    const homes = [...life.ill.keys()].slice(0, 3);
    for (const id of homes) life.ill.set(id, (life.ill.get(id) ?? 0) + 1);
  }
}

/** Trust and hoods in the mood of a home, in points. */
export const temper = (t: Town, prays: boolean): number => clamp((t.city.life.trust - 50) * 0.08, -4, 4) - (prays ? 0 : t.city.life.cult * 0.05) - Math.max(0, t.city.life.price - 106) * 0.2;

export const civicView = (t: Town) => {
  const { life, day } = t.city;
  const f = fileOf(t);
  return { trust: Math.round(life.trust), cult: Math.round(life.cult), price: Math.round(life.price), vote: life.vote ? Math.max(0, life.vote - day) : null, file: f && { who: f.who, title: f.title, text: f.text, vote: f === VOTE, choices: f.choices.map((c) => ({ say: c.say, coin: c.coin ? coin(t, c.coin) : 0 })) }, chat: [...t.chat] };
};
