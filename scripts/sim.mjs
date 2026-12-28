// Plays the town for years without a screen: node --no-warnings --experimental-transform-types --import ./scripts/hook.mjs scripts/sim.mjs [years] [seeds] [style]
// The player here is an ordinary one: follows the advice, builds in blocks along roads, keeps a little money back.
const src = (p) => new URL(`../src/${p}.ts`, import.meta.url).href;
const { makeIsland, shiftOf, SIZE } = await import(src("world/generate"));
const { foundTown } = await import(src("city/start"));
const { Town } = await import(src("city/town"));
const { RANKS, SERVICES, TIERS } = await import(src("city/rules"));
const { Mat } = await import(src("world/types"));
{ let s = 12345; Math.random = () => ((s = (s * 48271) % 2147483647) / 2147483647); }
const [years, seeds, style] = [Number(process.argv[2] ?? 20), Number(process.argv[3] ?? 5), process.argv[4] ?? "fair"];
const first = Number(process.argv[5] ?? 1);

/** Blocks of land between roads, nearest to the hamlet first. On the large island they go on to the east and the south. */
export function plan(size = SIZE) {
  const [sx, sy] = shiftOf(size);
  const list = [];
  for (let by = 0; by < 6; by++) for (let bx = 0; bx < 5; bx++) list.push({ x: 101 + bx * 9, y: 104 + by * 9 });
  for (let by = 0; by < 5; by++) for (let bx = 0; bx < 2; bx++) list.push({ x: 146 + bx * 9, y: 106 + by * 9 });
  if (sx) for (let by = 0; by < 11; by++) for (let bx = 0; bx < 13; bx++) if (by > 5 || bx > 6) list.push({ x: 101 + bx * 9, y: 104 + by * 9 });
  const far = (b) => Math.hypot(b.x + 4 - 124, b.y + 4 - 140);
  return list.sort((a, b) => far(a) - far(b)).map((b) => ({ x: b.x + sx, y: b.y + sy }));
}

export class Player {
  constructor(town, style = "fair") {
    this.town = town;
    this.style = style;
    this.n = town.world.size;
    this.shift = shiftOf(this.n);
    this.blocks = plan(this.n);
    this.used = 0;
    this.keep = 150;
    this.wait = 0;
    this.why = {};
    this.tried = {};
  }
  buy(offer, spare = this.keep) {
    if (!offer.ok || offer.cost + spare > this.town.city.money) return false;
    return this.town.buy(this.town.name(offer.deal)) === null;
  }
  rect(x, y, w, h) {
    const out = [];
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) out.push(j * this.n + i);
    return out;
  }
  /** A road around the next block, then one kind of zone or field inside. */
  block(id) {
    const b = this.blocks[this.used];
    if (!b) return false;
    const ring = [...this.rect(b.x - 1, b.y - 1, 10, 1), ...this.rect(b.x - 1, b.y + 8, 10, 1), ...this.rect(b.x - 1, b.y, 1, 8), ...this.rect(b.x + 8, b.y, 1, 8)];
    const road = this.town.offerGround("ground.path", ring, 1);
    if (road.ok && !this.buy(road)) return false;
    const inside = this.rect(b.x, b.y, 8, 8);
    const offer = id === "ground.paddy" ? this.town.offerGround(id, inside.slice(0, 40), 1) : this.town.offerZone(id, inside);
    if (offer.ok && !this.buy(offer)) return false;
    this.used++;
    return true;
  }
  /** Puts a service where most homes that miss it are. */
  service(key) {
    const { town } = this;
    // Where nothing fitted a moment ago, nothing will fit now.
    if (town.city.day < (this.tried[key] ?? 0)) return false;
    // A wish may ask for something pretty that is no service.
    if (!SERVICES[key]) { this.skipped = (this.skipped ?? new Set()).add(key); return false; }
    if (SERVICES[key].price + this.keep > town.city.money) return false;
    const done = this.place(key);
    if (!done) this.tried[key] = town.city.day + 60;
    return done;
  }
  place(key) {
    const s = SERVICES[key];
    const { town } = this;
    if (s.price + this.keep > town.city.money) return false;
    const lots = [...town.city.lots.values()].filter((l) => s.need !== "fun" && s.need !== "faith" || l.zone === 1).map((l) => town.tileOfId(l.id)).filter((k) => !s.range || !town.cover[s.need] || !town.covers(s.need, k));
    let best = null;
    // The castle needs a large plot and reaches nobody, so any free ground around the town will do.
    if (s.need === "castle") {
      const [sx, sy] = this.shift;
      for (let y = 100; y < 158; y++) for (let x = 84; x < 166; x++) {
        const o = town.offerThing({ key, variant: 0, facing: 0, x: x + sx, y: y + sy, mine: true });
        if (o.ok) return this.buy(o);
      }
      return false;
    }
    for (const b of [...this.blocks.slice(0, this.used), ...this.blocks.slice(this.used, this.used + 4)])
      for (let j = b.y; j < b.y + 8; j += 1) for (let i = b.x; i < b.x + 8; i += 1) {
        const near = lots.filter((k) => Math.hypot((k % this.n) - i, Math.floor(k / this.n) - j) <= s.range).length;
        if (best && near <= best.near) continue;
        const o = town.offerThing({ key, variant: 0, facing: 0, x: key.startsWith("decor") ? i + 0.5 : i, y: key.startsWith("decor") ? j + 0.5 : j, mine: true });
        if (o.ok) best = { near, o };
      }
    return best && (best.near > 0 || s.range === 0) ? this.buy(best.o) : false;
  }
  act() {
    const { town } = this;
    const { city } = town;
    const a = town.advice();
    this.why[a.text] = (this.why[a.text] ?? 0) + 1;
    for (const e of city.events) if (!e.handled && e.kind !== "festival" && town.fixPrice(e) < city.money * 0.3) town.fix(e.kind);
    if (city.money < 0) {
      town.setTax(city.tax + 2);
      if (city.money < -800) town.askHelp();
      return;
    }
    this.keep = 60 + city.rank * 150 + Math.max(0, -town.budget().net * 6);
    const net = town.budget().net;
    if (net < 0 && city.tax < 14) town.setTax(city.tax + 1);
    else if (net > 0 && town.happy < 60 && city.tax > 10) town.setTax(city.tax - 1);
    if (this.style === "greedy") town.setTax(Number(process.env.TAX ?? 18));
    if (this.style === "idle") return;
    if (city.rank === 3 && !town.count("building.castle") && city.money > SERVICES["building.castle"].price + this.keep && this.service("building.castle")) return;
    if (a.item === "ground.flag") {
      const hot = [...town.load.keys()].filter((k) => town.isRoadAt(k) && town.world.mat[k] === Mat.Path && town.roadUse(k) > 0.9).sort((p, q) => town.roadUse(q) - town.roadUse(p)).slice(0, Math.floor((city.money - this.keep) / 24));
      if (hot.length && city.rank > 0) this.buy(town.offerGround("ground.flag", hot, 1));
    } else if (a.item === "building.castle") {
      this.service(a.item);
      // While it saves for the castle, the town still grows where people ask for it.
      const z = [1, 2, 3, 4].filter((v) => town.demand[v] > 0.08 && !town.hasRoom(v)).sort((p, q) => town.demand[q] - town.demand[p])[0];
      if (z && this.used < 60) this.block(["", "zone.home", "zone.shop", "zone.work", "zone.farm"][z]);
    } else if (a.item?.startsWith("zone.") || a.item === "ground.paddy") this.block(a.item);
    else if (a.item === "building.gazebo" && city.money > 9000 && city.rank > 2) this.service("building.theatre");
    else if (a.item) this.service({ "decor.hokora": city.money > 6000 && city.rank > 2 ? "building.temple" : "decor.hokora", "building.gazebo": city.money > 4000 && city.rank > 1 ? "building.hotspring" : "building.gazebo", "decor.well": city.money > 2500 && city.rank > 0 ? "decor.well" : "decor.well" }[a.item] ?? a.item);
    else if (a.open === "gate" && this.used) {
      const o = town.world.objects.find((q) => q.key === "building.moongate");
      if (o) this.buy(town.offerThing({ key: "tree.pine", variant: 0, facing: 0, x: Math.floor(o.x) + 0.5 + Math.floor(Math.random() * 12 - 6), y: Math.floor(o.y) + 0.5 + Math.floor(Math.random() * 12 - 6), mine: true }));
    }
    else if (city.rank === 3 && city.money > 36000) this.service("building.castle");
    else if (city.rank > 0 && city.money > 1500 && town.granaryless !== true && town.count("building.granary") < city.rank) this.service("building.granary");
    if (city.money > town.feastPrice * 4) town.holdFeast();
    // With money to spare, people get a lower tax and a prettier town.
    if (city.money > 9000 && net > 200 && city.tax > 8) town.setTax(city.tax - 1);
    if (city.rank >= 4 && city.money > 20000 && !town.count("building.pagoda")) this.service("building.pagoda");
    else if (city.money > 1500 + city.rank * 1000 && (!town.nextRank()?.castle || city.money < 12000 || town.count("building.castle"))) {
      const b = this.blocks[Math.floor(Math.random() * this.used)];
      const [i, j] = [b.x + Math.floor(Math.random() * 8), b.y + Math.floor(Math.random() * 8)];
      this.buy(town.offerThing({ key: ["tree.sakura", "decor.lantern", "nature.azalea", "tree.pine"][Math.floor(Math.random() * 4)], variant: 0, facing: 0, x: i + 0.5, y: j + 0.5, mine: true }), 1000);
    }
  }
}

export function play(seed, years, style, each = () => {}, size = SIZE) {
  const world = makeIsland(size);
  foundTown(world, seed);
  const town = new Town(world);
  const p = new Player(town, style);
  const ranks = [0];
  let [debt, fires] = [0, 0];
  // One of these years is 90 days of 10 seconds, a quarter of an hour of play.
  for (let d = 0; d < years * 90; d++) {
    p.act();
    // A town with a full purse builds at more than one place at a time.
    if (d % 2 && town.city.rank > 2 && town.city.money > 4000) p.act();
    for (let i = 0; i < 3; i++) town.beat();
    town.step();
    for (const n of town.news.splice(0)) {
      if (n.rank) ranks[n.rank] = +(d / 90).toFixed(1);
      if (/burnt/.test(n.text)) fires++;
    }
    if (d % 7 === 0 && town.city.money < 0) debt++;
    each(town, d, p);
  }
  return { town, p, ranks, debt, fires };
}

if (process.argv[1].endsWith("sim.mjs")) {
  const start = Date.now();
  for (let seed = first; seed < first + seeds; seed++) {
    const lines = [];
    const { town, p, ranks, debt, fires } = play(seed * 7919, years, style, (t, d, p) => {
      if (seed === first && d % 90 === 89) {
        const b = t.budget();
        const c = [1, 2, 3, 4].map((z) => [1, 2, 3, 4].map((q) => [...t.city.lots.values()].filter((l) => l.zone === z && l.tier === q).length).join("/"));
        lines.push(`y${String((d + 1) / 90).padStart(2)} ${RANKS[t.city.rank].name.padEnd(13)} pop ${String(Math.round(t.pop)).padStart(5)} happy ${Math.round(t.happy)} money ${String(Math.round(t.city.money)).padStart(6)} net ${String(Math.round(b.net)).padStart(5)} (homes ${Math.round(b.homes)} shops ${Math.round(b.shops)} works ${Math.round(b.works)} | serv ${Math.round(b.services)} road ${Math.round(b.roads)} field ${Math.round(b.fields)} office ${b.office}) tax ${t.city.tax} jobs ${t.employed.toFixed(2)} fed ${t.fed.toFixed(2)} crowd ${t.crowded.toFixed(2)} D ${t.demand.slice(1).map((v) => v.toFixed(1))} lots ${c.join(" ")} blocks ${p.used} ${t.advice().text}`);
      }
    });
    if (lines.length) console.log(lines.join("\n"));
    console.log(`seed ${seed}: ranks at year ${ranks.slice(1).join(", ") || "-"} | pop ${Math.round(town.pop)} money ${Math.round(town.city.money)} | months in debt ${debt}, burnt ${fires}, blocks ${p.used}/${p.blocks.length}`);
    if (seed === first) { const w = {}; for (const l of town.city.lots.values()) { const q = l.tier + " " + ["", "home", "shop", "work", "farm"][l.zone] + ": " + (town.waits(l)?.text + " " + JSON.stringify(town.waits(l)?.with ?? "")); w[q] = (w[q] ?? 0) + 1; } if (process.env.WHY) console.log(w); }
    if (seed === first && process.env.WHY) console.log(Object.entries(p.why).sort((a, b) => b[1] - a[1]).map(([k, v]) => `  ${v} ${k}`).join("\n"));
  }
  console.log(`${Date.now() - start} ms`);
}
