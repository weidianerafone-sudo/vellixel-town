import { footprintOf } from "../art/registry";
import { clamp } from "./life";
import { LEVY_NAMES, TAX, Zone } from "./rules";
import type { City } from "./state";
import type { Town } from "./town";

/**
 * How angry the town is, and why. A tax that rises hurts at once and heals slowly, for people get used to things.
 * What else is missing adds to it. From grumbling it grows to anger, then a crowd stands in the square, and at last nobody works.
 */

export type Cause = "tax" | "rice" | "water" | "work" | "trash" | "crowd" | "gloom";
export const STAGES = ["Peaceful", "Grumbling", "Angry", "Protest", "Strike"] as const;

export interface Unrest {
  /** 0 to 100. */
  heat: number;
  stage: number;
  /** Taxes on homes, shops and workshops that people are used to, and those they were last told about. */
  used: number[];
  told: number[];
  /** Day until which the people keep quiet, for they were heard. */
  quiet: number;
}
export const newUnrest = (): Unrest => ({ heat: 0, stage: 0, used: Array(5).fill(TAX.start), told: Array(5).fill(TAX.start), quiet: 0 });

/** On homes, shops, workshops and farms, and what the others pay on average. */
export const ratesOf = (c: Pick<City, "tax" | "shopTax" | "workTax" | "rates">): number[] => {
  const others = LEVY_NAMES.filter((q) => q !== "Farms");
  return [c.tax, c.shopTax, c.workTax, c.rates.Farms, Math.round(others.reduce((s, q) => s + c.rates[q], 0) / others.length)];
};
export const taxesOf = (t: Town): number[] => ratesOf(t.city);
/** How much more is taken than people are used to. Homes feel all of it, shops and workshops pass a part on. */
export const stingOf = (t: Town): number => {
  const { used } = t.city.unrest;
  return taxesOf(t).reduce((s, v, i) => s + Math.max(0, v - used[i]) * [1, 0.35, 0.25, 0.15, 0.35][i], 0);
};
/** Points of happiness that a rise takes from a home. The poor feel it most. */
export const smart = (t: Town, tier: number): number => Math.min(14, stingOf(t) * (tier === 1 ? 1.2 : tier === 2 ? 1 : 0.8));

/** What drives the anger now, in points, the strongest first. */
export function causesOf(t: Town): { id: Cause; points: number }[] {
  const { city } = t;
  let [people, dry, dirty, stuck, sad] = [0, 0, 0, 0, 0];
  for (const l of city.lots.values()) {
    const o = l.zone === Zone.Home && l.pop >= 0.5 ? t.objects.get(l.id) : undefined;
    if (!o) continue;
    people += l.pop;
    if (!t.cover.water[t.tileOf(o)]) dry += l.pop;
    if ((city.life.trash.get(l.id) ?? 0) > 45) dirty += l.pop;
    if (t.crowdAt(l.id) > 0.15) stuck += l.pop;
    if (l.happy < 38) sad += l.pop;
  }
  if (!people) return [];
  const over = Math.max(0, city.tax - 11);
  const out: [Cause, number][] = [
    ["tax", over * 3.2 + stingOf(t) * 6], ["rice", (1 - t.fed) * 110], ["water", (dry / people) * 45], ["work", Math.max(0, 0.85 - t.employed) * 90],
    ["trash", (dirty / people) * 26], ["crowd", (stuck / people) * 35], ["gloom", (sad / people) * 50],
  ];
  return out.filter(([, p]) => p >= 3).map(([id, p]) => ({ id, points: Math.min(80, Math.round(p)) })).sort((a, b) => b.points - a.points);
}

/** What the news says when it gets worse, for each cause. */
export const ANGER: Record<Cause, { title: string; angry: string; crowd: string }> = {
  tax: { title: "The tax is too high", angry: "The people are angry about the tax: {n}% on homes!", crowd: "A crowd has gathered! They want a lower tax than {n}%." },
  rice: { title: "There is too little rice", angry: "The people are angry: there is not enough rice for everyone.", crowd: "A crowd has gathered! They bang on empty bowls and want rice." },
  water: { title: "Many homes have no water", angry: "The people are angry: many homes still have no water.", crowd: "A crowd has gathered with dry buckets! They want wells." },
  work: { title: "There is too little work", angry: "The people are angry: too many of them find no work.", crowd: "A crowd has gathered! They want work." },
  trash: { title: "Rubbish lies in the streets", angry: "The people are angry: the rubbish piles up at their doors.", crowd: "A crowd has gathered! They want clean streets." },
  crowd: { title: "The roads are jammed", angry: "The people are angry: they are stuck on crowded roads every day.", crowd: "A crowd has gathered! They want better roads." },
  gloom: { title: "Life here is dreary", angry: "The people are angry: too much is missing in their streets.", crowd: "A crowd has gathered! They say that nobody looks after them." },
};

/** What the crowd calls. */
export const SLOGANS: Record<Cause, string[]> = {
  tax: ["Down with the tax!", "We are no money trees!", "Give us back our rice!", "Tax the lord, not us!"], rice: ["We are hungry!", "Rice for everyone!", "My bowl is empty!"], water: ["Water! Water!", "Dig us a well!", "Dust is no drink!"],
  work: ["We want to work!", "Give us something to do!", "Two hands, no work!"], trash: ["It stinks!", "Take the rubbish away!", "Rats live better than we do!"], crowd: ["Widen the roads!", "I have stood here since noon!", "Let us through!"],
  gloom: ["Look after us!", "We are people too!", "Come out and listen!"],
};

/** Tells about taxes that changed since yesterday, and lets the homes feel it. */
function answer(t: Town): void {
  const { city } = t;
  const u = city.unrest;
  const now = taxesOf(t);
  const was = u.told;
  if (now.every((v, i) => v === was[i])) return;
  const diff = now.map((v, i) => v - was[i]);
  u.told = now;
  if (t.pop < 20) return;
  const i = diff.indexOf(diff.reduce((a, b) => (Math.abs(b) > Math.abs(a) ? b : a)));
  const with_ = { a: was[i], b: now[i] };
  const d = diff[i];
  // Coming back to what was usual is no gift and no insult.
  const known = d > 0 ? now[i] <= Math.max(u.used[i], TAX.start) : now[i] >= Math.min(u.used[i], TAX.start) + 2;
  for (const l of city.lots.values()) {
    if (l.zone !== [Zone.Home, Zone.Shop, Zone.Work, Zone.Farm][i]) continue;
    if (d > 0 && !known) l.happy = clamp(l.happy - Math.min(12, d * (l.tier === 1 ? 1.5 : 1.2)), 0, 100);
    else if (d < 0) l.happy = clamp(l.happy + Math.min(8, -d * 1.2), 0, 100);
  }
  if (d > 0 && !known) {
    const loud = d >= 3 || now[i] > 14;
    const text = [
      loud ? "The people are furious: the tax on homes went from {a}% to {b}%!" : "People grumble: the tax on homes went from {a}% to {b}%.",
      loud ? "The shopkeepers are furious: their tax went from {a}% to {b}%!" : "Shopkeepers grumble: their tax went from {a}% to {b}%.",
      loud ? "The workshops are furious: their tax went from {a}% to {b}%!" : "The workshops grumble: their tax went from {a}% to {b}%.",
      loud ? "The farmers are furious: their tax went from {a}% to {b}%!" : "The farmers grumble: their tax went from {a}% to {b}%.",
      loud ? "Offices, restaurants and guests are furious: they pay {b}% now, and it was {a}%!" : "Offices, restaurants and guests grumble: they pay {b}% now, and it was {a}%.",
    ][i];
    t.news.push({ kind: loud ? "bad" : "info", text, with: with_ });
    u.heat = Math.min(100, u.heat + d * [2.4, 1, 1, 1, 1][i]);
  } else if (d < 0) {
    t.news.push({ kind: "good", text: ["The people cheer: the tax on homes fell from {a}% to {b}%.", "The shopkeepers cheer: their tax fell from {a}% to {b}%.", "The workshops cheer: their tax fell from {a}% to {b}%.", "The farmers cheer: their tax fell from {a}% to {b}%.", "Offices, restaurants and guests cheer: they pay {b}% now, and it was {a}%."][i], with: with_ });
    u.heat = Math.max(0, u.heat + d * 2);
  }
}

const UP = [0, 18, 36, 56, 80];
/** The square in front of the town office, or the road at the saddest home. */
function square(t: Town): number {
  const office = t.world.objects.find((o) => /^building\.(magistrate|castle)$/.test(o.key)) ?? t.world.objects.find((o) => /^building\.(relay|watchhouse|shrine|temple|school)$/.test(o.key) && t.doorOf(o) >= 0);
  if (office) {
    // In front of it, where the building does not hide the crowd.
    const [w, d] = footprintOf(office.key, office.facing);
    let best = [-1, 11];
    for (let y = -2; y <= d + 5; y++)
      for (let x = -2; x <= w + 5; x++) {
        const k = Math.floor(office.x - w / 2) + x + (Math.floor(office.y - d / 2) + y) * t.n;
        if (x + y < Math.max(w, d) + 1 || !t.canWalk(k)) continue;
        let open = 0;
        for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) open += +t.canWalk(k + a + b * t.n);
        if (open > best[1]) best = [k, open];
      }
    if (best[0] >= 0) return best[0];
  }
  const door = office ? t.doorOf(office) : -1;
  if (door >= 0) return door;
  const home = [...t.city.lots.values()].filter((l) => l.zone === Zone.Home && l.pop >= 1 && t.objects.has(l.id)).sort((a, b) => a.happy - b.happy)[0];
  const o = home && t.objects.get(home.id);
  return o ? Math.max(0, t.doorOf(o)) : 0;
}

/** Every day. */
export function simmer(t: Town): void {
  const { city } = t;
  const u = city.unrest;
  answer(t);
  taxesOf(t).forEach((v, i) => (u.used[i] += clamp(v - u.used[i], -0.25, 0.07)));
  const causes = causesOf(t);
  const goal = city.day < u.quiet ? 0 : Math.min(100, causes.reduce((s, c, i) => s + c.points / (i + 1), 0));
  u.heat = clamp(u.heat + clamp((goal - u.heat) * 0.12, -1.4, 4), 0, 100);
  // A few families can grumble, but they make no crowd.
  const most = t.pop < 20 ? 0 : t.pop < 40 ? 2 : 4;
  let stage = u.stage;
  while (stage < 4 && u.heat >= UP[stage + 1]) stage++;
  while (stage > 0 && u.heat < UP[stage] - 9) stage--;
  stage = Math.min(stage, most);
  const was = u.stage;
  u.stage = stage;
  const crowd = city.events.find((e) => e.kind === "protest");
  if (stage >= 3) {
    if (crowd) crowd.until = city.day + 3;
    else city.events.push({ kind: "protest", until: city.day + 3, from: city.day, lots: [], at: square(t) });
  } else if (crowd) {
    crowd.until = city.day;
    t.news.push({ kind: "good", text: "The crowd goes home. The square is quiet again." });
  }
  const top = causes[0]?.id ?? "gloom";
  if (stage <= was) return;
  const at = city.events.find((e) => e.kind === "protest")?.at;
  if (stage === 4) t.news.push({ kind: "bad", text: "Strike! Shops and workshops only do half of their work until the people are heard.", at });
  else if (stage === 3) t.news.push({ kind: "bad", text: ANGER[top].crowd, with: { n: city.tax }, at });
  else if (stage === 2) t.news.push({ kind: "bad", text: ANGER[top].angry, with: { n: city.tax } });
}

/** What the anger leaves of the income. */
export const willing = (t: Town, zone: Zone): number => (t.city.unrest.stage === 4 ? (zone === Zone.Home ? 0.8 : 0.5) : t.city.unrest.stage === 3 ? (zone === Zone.Home ? 0.95 : 0.8) : 1);

/** Rice and tea for the crowd, and an open ear. It helps for a while; the cause has to go as well. */
export const hearPrice = (t: Town): number => Math.round((60 + t.pop * 0.9) / 10) * 10;
export function hear(t: Town): void {
  const u = t.city.unrest;
  u.heat = Math.max(0, u.heat - 45);
  u.quiet = t.city.day + 45;
  u.used = u.used.map((v, i) => v + Math.max(0, taxesOf(t)[i] - v) * 0.6);
  for (const l of t.city.lots.values()) if (l.zone === Zone.Home) l.happy = Math.min(100, l.happy + 6);
}

export interface UnrestView { heat: number; stage: number; causes: { id: Cause; points: number }[]; used: number[]; at?: number; price: number; pop: boolean }
export const unrestView = (t: Town): UnrestView => ({ heat: Math.round(t.city.unrest.heat), stage: t.city.unrest.stage, causes: causesOf(t).slice(0, 4), used: t.city.unrest.used.map((v) => Math.round(v)), at: t.city.events.find((e) => e.kind === "protest")?.at, price: hearPrice(t), pop: t.pop >= 20 });

export function unpackUnrest(d: unknown, num: (v: unknown, lo: number, hi: number, whole?: boolean) => number, taxes: number[]): Unrest {
  const v = d as Partial<Unrest> | undefined;
  // Older towns are used to the tax they have.
  const three = (q: unknown) => taxes.map((x, i) => num((q as number[] | undefined)?.[i] ?? x, 0, 100));
  if (!v || typeof v !== "object") return { ...newUnrest(), used: three(null), told: three(null) };
  return { heat: num(v.heat ?? 0, 0, 100), stage: num(v.stage ?? 0, 0, 4, true), used: three(v.used), told: three(v.told), quiet: num(v.quiet ?? 0, 0, 1e7) };
}
