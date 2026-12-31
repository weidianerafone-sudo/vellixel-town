import { unrestView } from "../city/unrest";
import { woesOf } from "../city/woes";
import { annalsView, nameSign, NAME_LENGTH, paste } from "../city/annals";
import { circleView, invite } from "../city/circle";
import { marketView, vend } from "../city/market";
import { bedsOf, wayOf } from "../city/procession";
import { GUIDE, QUESTS } from "../city/guide";
import { BEATS, DAYS, DAY_SECONDS, FEAST_PACE, PACES, RICE, SERVICES, WEEK } from "../city/rules";
import { strength, threat } from "../city/affairs";
import { tradeOf } from "../city/mana";
import { COUNTRIES, MANA_USE } from "../city/realm";
import { appetite, now as seasonNow, priceNow, seasonOf } from "../city/seasons";
import { civicView, decide } from "../city/civic";
import { alarmsOf, CARER, stationOf, guestPrice, rescue, strike, tick as watch } from "../city/desk";
import { barred, link, regionOf } from "../city/region";
import { accept, favourView, thank } from "../city/favours";
import { advance, eraView, lookOf } from "../city/eras";
import { abyssView, dive, LAYERS, PARTS, PEARL, seal, sealPrice, sellPearls, strengthen, warm } from "../city/abyss";
import { grant, heavenView, kindle } from "../city/heaven";
import { duty, lifeView, stateOf } from "../city/life";
import { moodOf, type Mood } from "../city/voices";
import { begin, check, fight, finish, taleView } from "../city/story";
import type { Town } from "../city/town";
import { afarOf, closeAfar, upgradeAfar } from "../city/afar";
import { uplift, upgrade, upgradeOf, upgradesOf } from "../city/upgrades";
import { zoneOfBuilding } from "../city/zones";
import { number, tr } from "../i18n";
import { SUNRISE, useIsland, type Command, type LotView, type TownView, type Weather } from "../state/store";

/** Reasons that name a rank carry it in their text. */
export const whyText = (why: string) => {
  const rank = /^Opens at (.+)$/.exec(why)?.[1];
  return rank ? tr("Opens at {rank}", { rank }) : tr(why);
};

/** Milliseconds of work for the town in one frame. */
const SLICE = 4;

/** Runs the calendar of the town and tells the interface about it. */
export class Mayor {
  private since = 0;
  private shownAt = 0;
  private stale = true;
  private storm: { until: number; before: Weather } | null = null;
  private month = -1;
  private week = -1;

  /** Days in a second right now, which grows gently towards the speed that was asked for. */
  private pace = 0;
  private beat = 0;

  constructor(readonly town: Town, private look: (tile: number) => void, private payday: () => void, private take: (art: boolean) => string | null, private middle: () => { x: number; y: number; road: boolean }) {
    useIsland.getState().set({ look: (id) => this.lotView(id) });
  }

  /** Something changed that the interface shows. */
  touch(): void {
    this.stale = true;
  }

  private mood: { day: number; is: Mood } | null = null;
  /** Asking everybody takes a while, so it is not done every day. */
  /** What the town has too few of, for the talk on the street. */
  lacks = () => this.moods().lacks;
  private moods(): Mood {
    const { day } = this.town.city;
    if (!this.mood || day < this.mood.day || day - this.mood.day > 3 || !this.stale) this.mood = { day, is: moodOf(this.town) };
    return this.mood.is;
  }

  /** A page for the album: what is on the screen now. */
  private picture(page: { kind: "rank" | "art"; rank?: number }): void {
    const img = this.take(page.kind === "art");
    if (img) paste(this.town.city, { ...page, img, day: this.town.city.day });
  }

  private lotView(id: number): LotView | null {
    const o = this.town.objectOf(id);
    if (!o) return null;
    const s = SERVICES[o.key];
    return { key: o.key, move: this.town.movable(o) ? this.town.movePrice(o.key) : null, look: lookOf(this.town.city, o)?.key, check: this.town.checkup(id), service: s && s.need !== "castle" && o.key !== "decor.trashbin" ? { shut: this.town.city.closed.has(id), ...(MANA_USE[o.key] ? { mana: this.town.flow.live.has(id) } : {}) } : null, upgrade: upgradeOf(this.town, o), zone: zoneOfBuilding(this.town, o), duty: this.town.city.lots.has(id) ? stateOf(this.town, id) : duty(this.town, id), given: this.town.city.names.get(id) };
  }

  /** True when a day went by. */
  private due = false;
  /** Parts of the day that have gone by. */
  private part = 0;
  tick(dt: number): boolean {
    const { town } = this;
    const s = useIsland.getState();
    // The town waits while the page asks something.
    const goal = s.welcome || s.promoted !== null || s.dawn !== null || s.scene || s.panel === "hunt" ? 0 : PACES[s.speed] / (DAY_SECONDS * (s.joy?.revel ? FEAST_PACE : 1));
    // Pausing is immediate, going faster takes a moment.
    // The clocks of the emergency desk run in seconds of the player, at every speed.
    if (goal > 0) watch(town, Math.min(dt, 0.25), !!s.joy?.hunt || town.city.events.some((e) => e.boss));
    this.desk(s);
    this.pace = goal < this.pace ? goal : this.pace + (goal - this.pace) * Math.min(1, dt * 3);
    this.since += dt * this.pace;
    let days = 0;
    // A few milliseconds in each frame, so that no picture waits long for a large town.
    if (!this.todo.length) {
      const part = Math.floor(Math.min(0.999, this.since) * BEATS);
      if (this.since >= 1) {
        this.since--;
        this.part = 0;
        this.night = true;
        this.todo = [...town.morning(), ...town.evening()];
      } else if (part > this.part) {
        this.part = part;
        this.todo = town.hour();
      }
    }
    if (this.todo.length) {
      const until = performance.now() + SLICE;
      do this.todo.shift()!();
      while (this.todo.length && performance.now() < until);
      if (!this.todo.length) {
        if (this.night) days = 1;
        else this.due = true;
        this.night = false;
      }
    }
    if (this.since > 1) this.since = 0;
    if (days || this.stale) this.season();
    if (!s.welcome && this.beat++ % 6 === 0) {
      const step = GUIDE[town.city.guide]?.id;
      if (step === "fast" && s.speed > 1) town.seen.fast = true;
      if (step === "pause" && !s.speed) town.seen.paused = true;
      town.guideStep();
      if (town.city.lesson) town.teach();
    }
    this.tell();
    const now = performance.now();
    // The numbers follow one frame after the day, which had enough to do.
    const due = this.due;
    this.due = days > 0 && now - this.shownAt > 240;
    if (this.stale) {
      // The player did something and wants to see it at once.
      this.known.clear();
      this.asked = [];
      this.show(now);
    } else if (due && !this.asked.length) this.asked = [...this.known.keys(), ""];
    else if (this.asked.length) {
      const until = performance.now() + SLICE;
      do {
        const next = this.asked.shift()!;
        if (next) this.known.set(next, this.dear[next as keyof Mayor["dear"]]());
        else this.show(now);
      } while (this.asked.length && performance.now() < until);
    }
    return days > 0;
  }

  /** What is left of a day or an hour that has begun. */
  private todo: (() => void)[] = [];
  private night = false;

  /** Numbers that take a while to find. After a day they are found one after another, and then all of them are shown. */
  private dear = {
    quests: () => this.quests(), upgrades: () => upgradesOf(this.town), advice: () => this.town.advice(), favours: () => favourView(this.town), life: () => lifeView(this.town), mood: () => this.moods(), era: () => eraView(this.town),
    region: () => regionOf(this.town, COUNTRIES.map((c) => c.id)), budget: () => this.town.budget(),
  };
  private known = new Map<string, unknown>();
  private asked: string[] = [];
  private find<K extends keyof Mayor["dear"]>(k: K): ReturnType<Mayor["dear"][K]> {
    if (!this.known.has(k)) this.known.set(k, this.dear[k]());
    return this.known.get(k) as ReturnType<Mayor["dear"][K]>;
  }
  private show(now: number): void {
    this.stale = false;
    this.shownAt = now;
    useIsland.getState().set({ town: this.view() });
  }
  private told = "";
  private desk(s: ReturnType<typeof useIsland.getState>): void {
    const list = alarmsOf(this.town);
    const on = list.some((a) => a.state === "coming");
    const now = list.map((a) => `${a.id}${a.state}${a.left}${a.eta ?? ""}`).join() + on;
    if (now === this.told) return;
    this.told = now;
    s.set({ alarms: list, siren: on ? (this.town.city.place === "home" && !this.town.city.eras.length ? "bell" : "wail") : null });
  }

  private season(): void {
    const { town } = this;
    const s = useIsland.getState();
    const week = Math.floor(town.city.day / WEEK);
    if (this.week !== week) {
      // Every week is written into the save.
      if (this.week >= 0) {
        s.set({ revision: s.revision + 1, months: s.months + 1 });
        this.payday();
      }
      this.week = week;
    }
    if (this.month !== town.month) {
      this.month = town.month;
      const season = seasonOf(town.city.place, town.monthOfYear);
      if (season !== s.season) s.set({ season });
    }
    if (this.storm && town.city.day >= this.storm.until) {
      s.set({ weather: this.storm.before });
      this.storm = null;
    }
  }

  private tell(): void {
    const { city } = this.town;
    if (this.town.sitting) {
      this.town.sitting = false;
      this.picture({ kind: "art" });
    }
    const news = this.town.hear();
    if (!news.length) return;
    const s = useIsland.getState();
    for (const n of news) {
      if (n.kind === "step") {
        s.set({ cue: { kind: "good", at: performance.now() } });
        continue;
      }
      if (n.sun) s.set({ dawn: SUNRISE, panel: null });
      else if (n.age !== undefined) s.set({ dawn: n.age, panel: null });
      else if (n.rank !== undefined) {
        s.set({ promoted: n.rank });
        this.picture({ kind: "rank", rank: n.rank });
      }
      else s.say(tr(n.text, n.with));
      if (n.kind !== "info") s.set({ cue: { kind: n.kind, at: performance.now() } });
      if (/typhoon|water rose|mana storm/.test(n.text) && !this.storm) {
        this.storm = { until: city.day + 9, before: s.weather };
        s.set({ weather: "rain" });
      }
    }
    this.due = true;
  }

  /** Counting for every quest takes a while, so it is done when the day or the town changed. */
  private counted: { at: string; list: ReturnType<Town["quests"]> } = { at: "", list: [] };
  private quests(): ReturnType<Town["quests"]> {
    const { city, world } = this.town;
    const at = [city.day, world.objects.length, world.objects.at(-1)?.id, city.quests.size, city.place, city.rank, useIsland.getState().panel].join();
    if (at !== this.counted.at) this.counted = { at, list: this.town.quests() };
    return this.counted.list;
  }

  view(): TownView {
    const { town } = this;
    check(town);
    const { city } = town;
    if (town.prize) {
      const { prize } = town;
      town.prize = null;
      queueMicrotask(() => useIsland.getState().set({ prize, cue: { kind: "good", at: performance.now() } }));
    }
    return {
      upgrades: this.find("upgrades"), afar: useIsland.getState().panel === "services" ? afarOf(town) : (closeAfar(), {}), money: city.money, budget: this.find("budget"), reports: [...city.reports], tax: city.tax, pop: Math.round(town.pop), happy: Math.round(town.happy), employed: town.employed, work: { jobs: Math.round(town.jobs.shop + town.jobs.work + town.jobs.farm + town.extra.jobs), taken: Math.round(town.staff.shop + town.staff.work + town.staff.farm + town.extra.staff), brake: town.brake }, fed: town.fed, season: seasonNow(town), eats: Math.round(town.pop * appetite(town)), paddyPrice: priceNow(town, "ground.paddy", RICE.price), dryPaddies: town.dryPaddies, paddies: town.paddies, crowded: town.crowded, beds: bedsOf(town), rice: city.rice,
      demand: town.demand, rank: city.rank, next: town.nextRank(), day: (city.day % DAYS) + 1, month: town.monthOfYear, year: town.year, advice: this.find("advice"), guide: city.guide, quests: this.find("quests"), lesson: town.lesson(), lessons: [...city.lessons], questsDone: QUESTS.filter((q) => city.quests.has(q.id)).length,
      events: city.events.map((e) => ({ home: stationOf(town, CARER[e.kind], e.at ?? 0), kind: e.kind, price: town.fixPrice(e), handled: !!e.handled, boss: !!e.boss, days: Math.max(0, e.until - city.day), lots: e.lots.length, fields: e.fields?.length, ...(e.kind === "lord" ? { need: e.need, way: e.stays ? 0 : wayOf(town, e) } : {}), at: e.at ?? (e.lots.length ? town.tileOfId(e.lots[e.lots.length - 1]) : undefined) })),
      feastPrice: town.feastPrice, feastIn: Math.max(0, 2 - (town.month - city.feast)), disasters: city.disasters,
      taxes: [city.tax, city.shopTax, city.workTax], rates: { ...city.rates }, loans: city.loans.map((l) => ({ ...l, rest: town.loanRest(l.id) })), decrees: [...city.decrees], decreeSlots: town.decreeSlots, sandbox: city.sandbox, place: city.place, everyone: Math.round(town.everyone),
      classes: town.classes, jobs: town.jobs, staff: town.staff, harvest: town.harvest, riders: town.riders, mana: town.flow.mana, grid: town.flow.grid, trade: tradeOf(town), gate: structuredClone(city.gate), guard: [strength(town), threat(town)],
      region: this.find("region"), tale: taleView(town), life: this.find("life"), mood: this.find("mood"), civic: civicView(town), shut: city.events.some((e) => e.shut), era: this.find("era"), favours: this.find("favours"), woes: woesOf(town), unrest: unrestView(town), market: marketView(town), circle: circleView(town), annals: annalsView(town), abyss: abyssView(town, barred(town, city.place === "deep" ? "home" : "deep")), heaven: heavenView(town, barred(town, city.place === "sky" ? "home" : "sky")), magic: city.place === "moon" || town.open("building.moongate") > 0,
    };
  }

  /** Commands of the money book and the cards. False when it is not one of them. */
  run(c: Command): boolean {
    const { town } = this;
    const { city } = town;
    const s = useIsland.getState();
    const answer = (why: string | null, done?: string) => (why ? s.say(tr(why)) : done && s.say(done));
    switch (c.do) {
      case "tax":
        town.setTax(c.to, c.levy ?? c.zone);
        town.seen.tax = true;
        break;
      case "borrow":
        answer(town.borrow(c.id));
        break;
      case "advance":
        answer(advance(town));
        break;
      case "grant":
        answer(grant(town, c.court));
        break;
      case "dive":
        answer(dive(town, c.depth));
        break;
      case "strengthen":
        answer(strengthen(town, c.part), tr("{part} is stronger now.", { part: tr(PARTS[c.part].name) }));
        break;
      case "warm":
        warm(town, c.heat);
        break;
      case "seal": {
        const price = sealPrice(town.city.abyss);
        answer(seal(town), tr("The wall is tight again. It cost {n} mon.", { n: number(price) }));
        break;
      }
      case "pearls": {
        const n = Math.floor(town.city.abyss.pearls);
        answer(sellPearls(town), tr("Sold for {n} mon.", { n: number(n * PEARL) }));
        break;
      }
      case "kindle":
        answer(kindle(town, c.sign));
        break;
      case "repay":
        answer(town.repay(c.id));
        break;
      case "decree":
        answer(town.decree(c.id));
        break;
      case "unleash":
        answer(town.unleash(c.what, true));
        break;
      case "drill":
        answer(strike(town, c.what));
        break;
      case "rescue": {
        const before = town.desk.cars.length;
        const why = rescue(town, c.id);
        const far = town.desk.cars.slice(before).filter((q) => q.guest).length;
        answer(why, far ? tr("Nobody of your own is near. Help comes from the next town for {n} mon.", { n: number(far * guestPrice(town)) }) : tr("Help is on its way!"));
        if (!why) s.set({ cue: { kind: "place", at: performance.now() } });
        break;
      }
      case "stayhome": {
        const e = city.events.find((q) => q.kind === "sick");
        if (e) e.shut = c.on;
        s.say(tr(c.on ? "Everybody stays at home. Shops earn less, but fewer people fall ill." : "People may go out again."));
        break;
      }
      case "decide": {
        const then = decide(town, c.n);
        if (then) s.say(tr(then));
        break;
      }
      case "sandbox":
        city.sandbox = c.on;
        s.say(tr(c.on ? "Sandbox: everything is open and costs nothing." : "The rules of money are back."));
        break;
      case "name":
        town.nameBuilding(c.id, c.name);
        break;
      case "keep":
        town.protect(c.id);
        break;
      case "redesign": {
        town.redesign(c.id);
        const now = useIsland.getState();
        if (now.selected?.id === c.id || !now.selected) {
          const o = town.objectOf(town.changed);
          if (o) now.set({ selected: { id: o.id, label: "" }, panel: null });
        }
        break;
      }
      case "export": {
        const { out } = city.gate;
        if (out.includes(c.good)) city.gate.out = out.filter((g) => g !== c.good);
        else if (out.length >= tradeOf(town).slots) answer("Every place for goods is taken. Stop one first, or build a caravan yard.");
        else out.push(c.good);
        break;
      }
      case "order":
        city.gate.orders[c.ware] = c.step;
        break;
      case "link":
        answer(link(town, c.to, c.way));
        break;
      case "travel": {
        const why = barred(town, c.to);
        if (!why) return false;
        s.say(whyText(why));
        break;
      }
      case "vend": {
        const sum = vend(town, c.cargo, c.n, c.local);
        if (sum) s.set({ cue: { kind: "good", at: performance.now() } });
        answer(sum ? null : "There is nothing to sell yet", sum ? tr("Sold for {n} mon.", { n: number(sum) }) : undefined);
        break;
      }
      case "auto":
        city.market.auto = c.on;
        break;
      case "invite":
        answer(invite(town, c.who));
        break;
      case "sign": {
        const { x, y, road } = this.middle();
        answer(nameSign(city, { x, y, name: c.name, ...(road ? { road } : {}) }), tr("The sign stands. You see it on the island."));
        break;
      }
      case "unsign":
        city.annals.signs.splice(c.at, 1);
        break;
      case "title":
        city.annals.title = c.name.trim().slice(0, NAME_LENGTH);
        break;
      case "feast":
        answer(town.holdFeast());
        break;
      case "help":
        answer(town.askHelp());
        break;
      case "skip":
        city.guide = -1;
        break;
      case "learn":
        answer(town.learn(c.id));
        town.teach();
        break;
      case "claim":
        answer(town.claim(c.id));
        break;
      case "accept":
        answer(accept(town, c.id));
        break;
      case "thank":
        answer(thank(town, c.id));
        break;
      case "begin":
        answer(begin(town));
        break;
      case "finish":
        answer(finish(town, c.end));
        break;
      case "fight":
        answer(fight(town, c.move));
        break;
      case "guide":
        // Once more from the start: what was learnt before does not count.
        Object.assign(town.seen, { moved: false, fast: false, paused: false, tax: false });
        town.roadsBuilt = 0;
        city.guide = 0;
        break;
      case "fix":
        answer(town.fix(c.what));
        break;
      case "upgrade":
        answer(c.land && c.land !== city.place ? upgradeAfar(town, c.land, c.id) : upgrade(town, c.id));
        break;
      case "uplift": {
        const { steps, sum } = uplift(town, c.ids);
        if (steps) s.set({ cue: { kind: "good", at: performance.now() } });
        answer(steps ? null : "Not enough money", tr(town.city.sandbox ? "{n} steps up!" : "{n} steps up for {m} mon!", { n: number(steps), m: number(sum) }));
        break;
      }
      case "shut":
        town.toggle(c.id);
        break;
      case "disasters":
        city.disasters = c.on;
        break;
      case "survey":
        this.stale = true;
        return true;
      case "look":
        this.look(c.at);
        return true;
      default:
        return false;
    }
    this.stale = true;
    const now = useIsland.getState();
    now.set({ revision: now.revision + 1 });
    return true;
  }

  destroy(): void {
    if (this.storm) useIsland.getState().set({ weather: this.storm.before });
    useIsland.getState().set({ town: null, alarms: [], siren: null, look: null, layer: null, promoted: null, dawn: null, scene: null, quote: null });
  }
}
