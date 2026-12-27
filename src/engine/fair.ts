import type { Town } from "../city/town";
import { DAYS } from "../city/rules";
import { tr } from "../i18n";
import { goodOf, GOODS, SOURCES, type Good, type Realm, type Rider, type Source } from "../joy/goods";
import { award, callRevel, comingUp, cook, dayOf, gain, guestsOf, hasMedal, joyOf, luckOf, MEDALS, monthsAt, moodOf, mount, pick, prowl, revelNow, sell, settleHunt, sourcesOf, stabled, use, wake, worldRealm, yearAt, yieldOf, type Hunt } from "../joy/joy";
import { tasksOf, type TaskView } from "../joy/plans";
import { AHEAD, type Revel } from "../joy/revels";
import { useIsland, type Command } from "../state/store";
import { isWay, type Placed, type World } from "../world/types";
import type { SpriteKey } from "../art/registry";
import type { Parade } from "./parade";

/** What the interface shows of the collection, the festivals and the beast. */
export interface JoyView {
  realm: Realm;
  goods: Record<string, number>;
  found: string[];
  boosts: { good: string; days: number }[];
  mounts: Partial<Record<Rider, SpriteKey>>;
  revel: { id: string; left: number } | null;
  /** Tile in the middle of the festival, or -1 where no road leads past a building. */
  square: number;
  next: { id: string; days: number }[];
  /** What is prepared now. `days` until it begins, 0 while it is held. */
  plan: { id: string; at: number; days: number; stars: number; tasks: TaskView[] } | null;
  /** Most stars of each festival. */
  stars: Record<string, number>;
  /** Day of the year, from 0, for the calendar. */
  today: number;
  wins: Record<Realm, number>;
  hunt: (Hunt & { days: number }) | null;
  medals: { id: string; name: string; about: string; have: number; need: number; done: boolean }[];
  sources: Record<Source, number>;
  stable: boolean;
  year: number;
  mood: number;
  guests: number;
  luck: number;
  /** What it costs a town to call a festival. */
  fee: number;
  /** Something new for the badge of the button. */
  fresh: number;
}

/** Most gifts that lie on the roads at once. */
const LYING = 6;

/** Runs the collection, the festivals and the yearly beast, on every island and with or without a town. */
export class Fair {
  private day: number;
  private on: string | null = null;
  private shownAt = 0;
  private stale = true;
  private fresh = 0;

  constructor(private world: World, private town: Town | null, private parade: Parade, private note: (text: string, o: Placed) => void) {
    joyOf(world);
    this.day = dayOf(world);
    this.on = this.revel()?.id ?? null;
  }

  revel(): Revel | null {
    return revelNow(this.world.joy, worldRealm(this.world), dayOf(this.world))?.revel ?? null;
  }

  tick(): void {
    const day = dayOf(this.world);
    for (let n = 0; this.day < day && n < 4; n++) this.pass(++this.day);
    this.day = day;
    const now = performance.now();
    if (this.stale || now - this.shownAt > 900) {
      this.stale = false;
      this.shownAt = now;
      useIsland.getState().set({ joy: this.view() });
    }
  }

  private cheer(kind: "good" | "bad"): void {
    useIsland.getState().set({ cue: { kind, at: performance.now() } });
  }

  /** One day of collecting, celebrating and watching the hills. */
  private pass(day: number): void {
    const { world, town } = this;
    const joy = joyOf(world);
    const realm = worldRealm(world);
    const s = useIsland.getState();
    for (const { good, at } of yieldOf(world, day, Math.random)) {
      const o = world.objects[at];
      if (o) this.note(`+1 ${tr(good.name)}`, o);
    }
    const now = revelNow(joy, realm, day);
    const id = now?.revel.id ?? null;
    if (id !== this.on) {
      if (now) {
        this.open(now.revel);
      } else {
        joy.gifts = [];
        this.close();
      }
      this.on = id;
    }
    this.prepare(day);
    if (now && joy.gifts.length < LYING && Math.random() < 0.55) {
      const k = this.parade.giftSpot();
      const good = pick("festival", realm, Math.random());
      if (k >= 0 && good && !joy.gifts.some(([q]) => q === k)) joy.gifts.push([k, good.id]);
    }
    const beast = prowl(world, day, town ? town.city.disasters && town.pop > 20 : world.objects.length > 40);
    if (beast === "comes") {
      s.say(tr(joy.hunt!.great ? "A great beast has come! It is stronger than any before." : "The yearly beast has come out of hiding. Face it before it leaves!"));
      s.set({ panel: s.panel || s.item ? s.panel : "hunt" });
      this.cheer("bad");
    } else if (beast === "leaves") this.rampage();
    for (const m of award(world)) {
      this.fresh++;
      s.say(tr("New medal: {name}!", { name: tr(m.name) }));
      this.cheer("good");
    }
    this.stale = true;
  }

  private open(revel: Revel): void {
    const joy = joyOf(this.world);
    const s = useIsland.getState();
    joy.been.add(revel.id);
    if (joy.plan?.id !== revel.id) joy.plan = { id: revel.id, at: Math.max(0, this.parade.plaza()), done: [], told: true };
    const stars = joy.plan.done.length;
    s.say(tr(stars ? "{name} begins! {n} wishes are granted, and the first guests in costume are on their way." : "{name} begins! {about}.", { name: tr(revel.name), about: tr(revel.about), n: stars }));
    // Nobody should miss it: the days slow down to the usual pace.
    if (s.speed > 1) s.set({ speed: 1 });
    this.parade.crowdIn = 6 + stars * 8;
    this.cheer("good");
  }

  /** The last guests go home, and the town gets what it has earned. */
  private close(): void {
    const { world, town } = this;
    const joy = joyOf(world);
    const { plan } = joy;
    const s = useIsland.getState();
    joy.plan = null;
    if (!plan) return s.say(tr("The festival is over. The stalls are packed up."));
    const stars = plan.done.length;
    joy.held[plan.id] = (joy.held[plan.id] ?? 0) + 1;
    joy.stars[plan.id] = Math.max(joy.stars[plan.id] ?? 0, stars);
    if (!stars) return s.say(tr("The festival is over. The stalls are packed up."));
    gain(joy, "ticket", stars);
    const tips = town ? Math.round((stars * (90 + town.pop * 0.6)) / 10) * 10 : 0;
    town?.pay(-tips);
    s.say(tr(town ? "The festival was a success: {n} of 3 stars! The guests left {m} mon and {n} tickets." : "The festival was a success: {n} of 3 stars! You keep {n} tickets.", { n: stars, m: tips }));
    this.cheer("good");
  }

  /** People get ready for the next festival, and say what they would like to have for it. */
  private prepare(day: number): void {
    const { world, town } = this;
    const joy = joyOf(world);
    const realm = worldRealm(world);
    const s = useIsland.getState();
    const now = this.revel();
    // A festival that is far away again needs no plan.
    if (!now && joy.plan && (comingUp(realm, day).find((q) => q.revel.id === joy.plan!.id)?.days ?? 999) > AHEAD) joy.plan = null;
    if (!now && !joy.plan && day >= 8 && (!town || town.city.guide < 0 || town.city.guide > 7)) {
      const [first] = comingUp(realm, day);
      if (first && first.days <= AHEAD) {
        const at = this.parade.plaza();
        if (at >= 0) {
          joy.plan = { id: first.revel.id, at, done: [], told: true };
          s.say(tr("{name} begins in {n} days! People have three wishes for it.", { name: tr(first.revel.name), n: first.days }));
          this.cheer("good");
        }
      }
    }
    if (now && !joy.plan) joy.plan = { id: now.id, at: Math.max(0, this.parade.plaza()), done: [], told: true };
    const { plan } = joy;
    if (!plan) return;
    // The road there was taken away, or there was none yet.
    if (!isWay(world.mat[plan.at])) plan.at = Math.max(0, this.parade.plaza());
    tasksOf(world, realm, plan, joy.held[plan.id] ?? 0).forEach((task, i) => {
      if (task.done || task.have < task.want) return;
      plan.done.push(i);
      this.parade.crowdIn += now ? 16 : 0;
      s.say(tr(now ? "A wish for the festival came true! A whole group in costume is coming to town." : "A wish for the festival came true! {n} of 3 are ready.", { n: plan.done.length }));
      this.cheer("good");
    });
  }

  /** Nobody stopped it, so a town pays for the roofs. */
  private rampage(): void {
    const { town } = this;
    const s = useIsland.getState();
    if (!town) return s.say(tr("The beast got bored and went back to sleep until next year."));
    if (town.city.place === "deep" && town.city.lots.size) {
      const k = town.tileOfId([...town.city.lots.keys()][0]);
      if (k !== undefined) town.city.abyss.breaches.push([k, town.city.day]);
    }
    const cost = Math.round(Math.min(4000, Math.max(0, town.city.money) * 0.06));
    town.pay(cost);
    s.say(tr("The beast went home over the roofs. Repairs cost {n} mon.", { n: cost }));
    this.cheer("bad");
  }

  private get fee(): number {
    const { town } = this;
    return !town || town.city.sandbox ? 0 : Math.round(300 + town.pop * 1.6);
  }

  /** Commands of the collection. False when it is not one of them. */
  run(c: Command): boolean {
    const { world, town } = this;
    const joy = joyOf(world);
    const s = useIsland.getState();
    const answer = (why: string | null, done?: string) => {
      if (why) s.say(tr(why));
      else if (done) s.say(done);
    };
    switch (c.do) {
      case "sell": {
        const got = sell(joy, c.good, c.n);
        if (town && got) {
          town.pay(-got);
          s.say(tr("Sold for {n} mon.", { n: got }));
        }
        break;
      }
      case "cook":
        answer(cook(world, c.good), tr("{name} is ready to be served.", { name: tr(goodOf(c.good)?.name ?? "") }));
        break;
      case "serve":
        answer(use(world, c.good), tr("{name} works for {n} days.", { name: tr(goodOf(c.good)?.name ?? ""), n: goodOf(c.good)?.boost?.days ?? 0 }));
        break;
      case "mount":
        answer(mount(world, c.rider, c.key));
        break;
      case "revel": {
        if (this.revel()) answer("One festival at a time");
        else if (town && !town.affords(this.fee)) answer("Not enough money");
        else {
          const { fee } = this;
          const why = callRevel(joy, worldRealm(world), dayOf(world), c.id);
          if (!why) {
            town?.pay(fee);
            this.on = c.id;
            const revel = this.revel();
            if (revel) this.open(revel);
            this.prepare(dayOf(world));
          }
          answer(why);
        }
        break;
      }
      case "wake":
        if (!joy.hunt) wake(world, dayOf(world));
        break;
      case "settle": {
        const { hunt } = joy;
        const got = settleHunt(world, c.won, c.clean);
        if (c.won) {
          if (town && hunt) town.pay(-(600 + hunt.level * 450) * (hunt.great ? 3 : 1));
          s.say(tr("The beast gives up! You won {list}.", { list: got.map(([id, n]) => `${n} ${tr(goodOf(id)!.name)}`).join(", ") }));
          this.cheer("good");
        } else if (hunt && !joy.hunt) this.rampage();
        break;
      }
      case "pluck": {
        const i = joy.gifts.findIndex(([k]) => k === c.at);
        if (i < 0) break;
        const [[, id]] = joy.gifts.splice(i, 1);
        gain(joy, id, luckOf(joy, worldRealm(world), dayOf(world)) > 2 ? 2 : 1);
        s.say(tr("You found: {name}", { name: tr(goodOf(id)!.name) }));
        this.cheer("good");
        break;
      }
      case "net": {
        // A shoal: fish for the collection, and in a town also for the market.
        if (!this.parade.sailors.haul(c.at)) break;
        const realm = worldRealm(world);
        const good = pick("fishing", realm, Math.random());
        if (good) gain(joy, good.id, luckOf(joy, realm, dayOf(world)) > 2 ? 2 : 1);
        joy.caught = Math.min(99999, joy.caught + 1);
        const pay = town ? 40 + town.city.rank * 45 : 0;
        if (town) town.pay(-pay);
        s.say(tr(pay ? "A good catch: {name} and {n} mon!" : "A good catch: {name}!", { name: tr(good?.name ?? "River fish"), n: pay }));
        this.cheer("good");
        break;
      }
      case "seen":
        this.fresh = 0;
        break;
      default:
        return false;
    }
    for (const m of award(world)) {
      this.fresh++;
      s.say(tr("New medal: {name}!", { name: tr(m.name) }));
    }
    this.stale = true;
    const now = useIsland.getState();
    now.set({ revision: now.revision + 1 });
    return true;
  }

  view(): JoyView {
    const { world } = this;
    const joy = joyOf(world);
    const realm = worldRealm(world);
    const day = dayOf(world);
    const now = revelNow(joy, realm, day);
    const at = sourcesOf(world);
    return {
      realm, goods: { ...joy.goods }, found: [...joy.found], boosts: joy.boosts.map((b) => ({ good: b.good, days: b.until - day })), mounts: { ...joy.mounts }, revel: now && { id: now.revel.id, left: now.left },
      next: comingUp(realm, day).map(({ revel, days }) => ({ id: revel.id, days })), wins: { ...joy.wins }, square: this.parade.square, stars: { ...joy.stars }, today: (monthsAt(day) % 12) * DAYS + (day % DAYS),
      plan: joy.plan && { id: joy.plan.id, at: joy.plan.at, days: now ? 0 : comingUp(realm, day).find((q) => q.revel.id === joy.plan!.id)?.days ?? 0, stars: joy.plan.done.length, tasks: tasksOf(world, realm, joy.plan, joy.held[joy.plan.id] ?? 0) }, hunt: joy.hunt && { ...joy.hunt, days: Math.max(0, joy.hunt.until - day) },
      medals: MEDALS.map((m) => {
        const [have, need] = m.at(joy, world);
        return { id: m.id, name: m.name, about: m.about, have: Math.min(have, need), need, done: hasMedal(joy, m.id) };
      }),
      sources: Object.fromEntries(SOURCES.map(({ id }) => [id, at[id].length])) as Record<Source, number>, stable: stabled(world), year: yearAt(day), mood: moodOf(world, day), guests: guestsOf(world, day), luck: luckOf(joy, realm, day), fee: this.fee,
      fresh: this.fresh,
    };
  }

  destroy(): void {
    useIsland.getState().set({ joy: null });
  }
}
/** Kinds of goods that a world knows. */
export const goodsOf = (realm: Realm): Good[] => GOODS.filter((g) => g.realm === null || g.realm === realm);
