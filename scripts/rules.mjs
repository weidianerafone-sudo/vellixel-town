// The rules of the town, checked without a browser: npm test
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
const src = (p) => new URL(`../src/${p}.ts`, import.meta.url).href;
const { makeIsland, shiftOf, SIZE } = await import(src("world/generate"));
const { pack, unpack } = await import(src("world/save"));
const { Mat } = await import(src("world/types"));
const { foundTown } = await import(src("city/start"));
const { Town } = await import(src("city/town"));
const { cityItem, RANKS, SERVICES, Zone } = await import(src("city/rules"));
const { travel, link, regionOf } = await import(src("city/region"));
const { COUNTRIES } = await import(src("city/realm"));
const { tradeOf } = await import(src("city/mana"));
const { fillOf } = await import(src("city/life"));
const { moodOf } = await import(src("city/voices"));
const { ASKING, accept, findPet, thank } = await import(src("city/favours"));
const { DISASTERS } = await import(src("city/affairs"));
const { ageOf, advance, lookOf, craftOf } = await import(src("city/eras"));
const { AGED, defOf } = await import(src("art/registry"));
const { play } = await import(new URL("./sim.mjs", import.meta.url).href);

const N = SIZE;
const [SX, SY] = shiftOf(N);
const island = pack(makeIsland());
const begin = (seed = 7) => {
  const world = unpack(structuredClone(island));
  foundTown(world, seed);
  return new Town(world);
};
const rect = (x0, y0, x1, y1) => {
  const out = [];
  for (let y = y0 + SY; y <= y1 + SY; y++) for (let x = x0 + SX; x <= x1 + SX; x++) out.push(y * N + x);
  return out;
};
const buy = (town, offer) => {
  assert.ok(offer.ok, offer.why);
  const deal = town.name(offer.deal);
  assert.equal(town.buy(deal), null);
  return deal;
};
const thing = (key, x, y) => ({ key, variant: 0, facing: 0, x: x + SX, y: y + SY, mine: true });
const live = (town, days) => {
  for (let i = 0; i < days; i++) town.step();
};
/** The road and the zones that the guide asks for. */
const settle = (town) => {
  const road = buy(town, town.offerGround("ground.path", rect(118, 124, 118, 141), 1));
  const homes = buy(town, town.offerZone("zone.home", rect(119, 125, 126, 134)));
  const shops = buy(town, town.offerZone("zone.shop", rect(112, 125, 117, 128)));
  const works = buy(town, town.offerZone("zone.work", rect(112, 129, 117, 133)));
  return { road, homes, shops, works };
};
const look = (town) => createHash("sha1").update(JSON.stringify({ mat: [...town.world.mat].join(""), zones: [...town.city.zones].join(""), things: town.world.objects.map((o) => `${o.key} ${o.x.toFixed(2)} ${o.y.toFixed(2)} ${o.variant}`).sort(), money: Math.round(town.city.money) })).digest("hex");

test("undo gives every mon back and redo takes it again", () => {
  const town = begin();
  const before = look(town);
  const { road, homes, shops, works } = settle(town);
  const well = buy(town, town.offerThing(thing("decor.well", 119.5, 135.5)));
  const wiped = buy(town, town.offerClear(town.world.objects.filter((o) => o.key === "building.market"), []));
  const after = look(town);
  const deals = [road, homes, shops, works, well, wiped];
  const undone = [];
  for (const d of [...deals].reverse()) {
    const r = town.undo(d);
    assert.ok(r?.whole);
    undone.push(r.deal);
  }
  assert.equal(look(town), before);
  for (const d of undone.reverse()) assert.equal(typeof town.redo(d), "object");
  assert.equal(look(town), after);
});

test("undo leaves grown buildings and their road alone", () => {
  const town = begin();
  const { road, homes } = settle(town);
  buy(town, town.offerThing(thing("decor.well", 119.5, 135.5)));
  live(town, 240);
  const lots = [...town.city.lots.keys()];
  assert.ok(lots.length > 8, `${lots.length} buildings`);
  const h = town.undo(homes);
  assert.ok(!h || !h.whole);
  const r = town.undo(road);
  assert.ok(!r || !r.whole);
  for (const id of lots) assert.ok(town.doorOf(town.objectOf(id)) >= 0, "building without a road");
  assert.deepEqual([...town.city.lots.keys()], lots);
});

test("zones only grow near a road on level ground", () => {
  const town = begin();
  buy(town, town.offerZone("zone.home", rect(124, 108, 131, 115)));
  const n = town.city.lots.size;
  live(town, 200);
  assert.equal(town.city.lots.size, n);
});

test("people leave a bad town and come back to a good one", () => {
  const town = begin();
  settle(town);
  live(town, 240);
  const full = town.pop;
  town.setTax(25);
  live(town, 240);
  assert.ok(town.pop < full * 0.7, `${full} then ${town.pop}`);
  town.setTax(8);
  live(town, 300);
  assert.ok(town.pop > full * 0.7, `${town.pop} came back`);
});

test("each week closes with a report that adds up", () => {
  const town = begin();
  settle(town);
  const start = town.city.money;
  live(town, 365);
  const { reports } = town.city;
  assert.equal(reports.length, 52);
  const sum = reports.reduce((s, r) => s + r.homes + r.shops + r.works + r.farms + r.jobs + r.trade - r.services - r.roads - r.fields - r.office, 0);
  assert.ok(Math.abs(town.city.money - start - sum) < 80, `${town.city.money - start} and ${sum}`);
});

test("debt is a warning with a way out, not the end", () => {
  const town = begin();
  settle(town);
  live(town, 100);
  town.city.money = -900;
  live(town, 60);
  assert.match(town.advice().text, /debt/);
  assert.ok(!town.offerThing(thing("decor.well", 119.5, 135.5)).ok || town.buy(town.offerThing(thing("decor.well", 119.5, 135.5)).deal) !== null);
  assert.equal(town.askHelp(), null);
  assert.ok(town.city.money > 0);
  live(town, 200);
  assert.ok(town.pop > 0);
});

test("a shut service costs less and stops helping", () => {
  const town = begin();
  const d = buy(town, town.offerThing(thing("decor.well", 119.5, 135.5)));
  const [cost, k] = [town.budget().services, (133 + SY) * N + 120 + SX];
  assert.ok(town.covers("water", k));
  town.toggle(d.add[0].id);
  assert.ok(!town.covers("water", k));
  assert.ok(town.budget().services < cost);
});

test("services grow in four steps: further, more, dearer, and saved", async () => {
  const { upgrade, upgradeOf, upgradesOf, grows } = await import(src("city/upgrades"));
  const { dumpRoom } = await import(src("city/life"));
  const town = begin();
  const id = buy(town, town.offerThing(thing("decor.well", 119.5, 135.5))).add[0].id;
  const o = town.objectOf(id);
  const far = (133 + SY) * N + 119 + SX + 14;
  assert.ok(!town.covers("water", far));
  const [money, cost, rate] = [town.city.money, upgradeOf(town, o).price, town.budget().services];
  assert.equal(upgrade(town, id), null);
  assert.equal(town.city.money, money - cost);
  assert.ok(town.budget().services > rate);
  town.city.money = 1;
  assert.equal(upgrade(town, id), "Not enough money");
  town.city.sandbox = true;
  for (let i = 0; i < 3; i++) assert.equal(upgrade(town, id), null);
  assert.equal(upgrade(town, id), "This is as good as it gets");
  assert.equal(town.reach(o), 18);
  assert.ok(town.covers("water", far));
  assert.equal(upgradesOf(town).find((u) => u.id === id).price, null);
  // What holds things holds three times as much at the end.
  const k = SX + 100;
  town.world.objects.push({ id: 8e6, key: "building.dump", variant: 0, facing: 0, x: k, y: k, mine: true });
  town.stale = true;
  const room = dumpRoom(town);
  for (let i = 0; i < 4; i++) upgrade(town, 8e6);
  assert.equal(dumpRoom(town), room * 3);
  assert.ok(!grows("building.castle") && !grows("building.house"));
  const again = unpack(JSON.parse(JSON.stringify(pack(town.world))));
  assert.deepEqual([...again.city.grades.values()].sort(), [4, 4]);
  const older = JSON.parse(JSON.stringify(pack(town.world)));
  delete older.city.grades;
  assert.equal(unpack(older).city.grades.size, 0);
});

test("a free island has days, ages and houses that follow at their own pace", async () => {
  const { AGE_DAYS, leapTo, lookNow, nextDay } = await import(src("world/time"));
  const world = unpack(structuredClone(island));
  const t = world.time;
  const house = { key: "building.house", variant: 2, facing: 0, x: 50, y: 60, born: 0 };
  assert.equal(lookNow(world, house), null);
  const seen = [];
  for (let d = 0; d < AGE_DAYS * 6; d++) if (nextDay(t, false)) seen.push(d + 1);
  assert.deepEqual(seen, [1, 2, 3, 4, 5].map((q) => q * AGE_DAYS));
  assert.equal(lookNow(world, house).key, "ages.5.house");
  // Something new starts in its first look and catches up step by step.
  const fresh = { ...house, born: t.aged };
  const steps = new Set();
  for (let d = 0; d < 240; d++) nextDay(t, false), steps.add(lookNow(world, fresh)?.key ?? "old");
  assert.deepEqual([...steps], ["old", "ages.1.house", "ages.2.house", "ages.3.house", "ages.4.house", "ages.5.house"]);
  t.change = false;
  const was = t.aged;
  nextDay(t, false);
  assert.equal(t.aged, was);
  leapTo(t, 0);
  assert.equal(lookNow(world, house), null);
  world.objects[0].born = 5;
  const again = unpack(JSON.parse(JSON.stringify(pack(world))));
  assert.deepEqual(again.time, t);
  assert.equal(again.objects[0].born, 5);
  // A broken calendar starts anew and never costs the island.
  const broken = JSON.parse(JSON.stringify(pack(world)));
  broken.time = { day: "x", born: 3 };
  assert.equal(unpack(broken).time.day, 0);
});

test("each disaster comes, is told, and can be treated", () => {
  const seen = new Set();
  for (let seed = 1; seed <= 16 && !["fire", "typhoon", "harvest"].every((q) => seen.has(q)); seed++) {
    const town = begin(seed);
    settle(town);
    town.city.rank = 1;
    for (let i = 0; i < 360 * 8; i++) {
      town.step();
      for (const n of town.news.splice(0)) seen.add(n.text.split(" ")[1]);
      for (const e of town.city.events) {
        seen.add(e.kind);
        if (!e.handled && e.kind !== "festival") {
          town.city.money += 1000;
          assert.equal(town.fix(e.kind), null);
        }
      }
    }
  }
  for (const kind of ["fire", "typhoon", "harvest"]) assert.ok(seen.has(kind), `${kind} never came: ${[...seen]}`);
  const calm = begin(2);
  settle(calm);
  calm.city.disasters = false;
  for (let i = 0; i < 360 * 6; i++) {
    calm.step();
    assert.equal(calm.city.events.filter((e) => e.kind !== "protest").length, 0);
  }
  assert.equal(calm.holdFeast(), null);
  assert.equal(calm.city.events.at(-1).kind, "festival");
});

test("a saved town opens the same and lives on the same", () => {
  const town = begin();
  settle(town);
  live(town, 300);
  const again = new Town(unpack(JSON.parse(JSON.stringify(pack(town.world)))));
  assert.equal(look(again), look(town));
  assert.equal(again.city.lots.size, town.city.lots.size);
  for (const k of ["day", "tax", "rank", "guide", "disasters"]) assert.equal(again.city[k], town.city[k]);
  live(again, 60);
  assert.ok(again.pop > 0);
});

test("an old save without a town still opens, a damaged one is refused", () => {
  assert.equal(island.city, undefined);
  const world = unpack(structuredClone(island));
  assert.equal(world.city, undefined);
  assert.equal(world.objects.length, island.objects.length / 6);
  assert.throws(() => unpack({ version: 1 }));
  assert.throws(() => unpack("nonsense"));
  const broken = JSON.parse(JSON.stringify(pack(begin().world)));
  broken.city.money = "lots";
  broken.city.lots = [{ id: 99999999, zone: 9 }];
  try {
    const w = unpack(broken);
    live(new Town(w), 30);
    assert.ok(Number.isFinite(w.city?.money ?? 0));
  } catch (e) {
    assert.match(e.message, /damaged|newer/);
  }
});

test("bridges, services and locks", () => {
  const town = begin();
  assert.equal(town.offerThing(thing("building.belltower", 125, 130)).ok, false);
  assert.ok(Object.keys(SERVICES).length >= 9);
  const wet = [];
  for (let k = 0; k < N * N; k++) if (town.world.mat[k] === Mat.Fresh && wet.length < 3) wet.push(k);
  assert.ok(town.offerGround("ground.path", wet, town.world.level[wet[0]]).ok, "a road over water becomes a bridge");
});

test("a loan is paid back in rates or at once", () => {
  const town = begin();
  const before = town.city.money;
  assert.equal(town.borrow(0), null);
  assert.ok(town.city.money > before);
  assert.ok(town.budget().loans > 0);
  assert.notEqual(town.borrow(0), null);
  town.city.money = 1e5;
  assert.equal(town.repay(0), null);
  assert.equal(town.budget().loans, 0);
  assert.equal(town.borrow(0), null);
  live(town, 360 * 6);
  assert.equal(town.city.loans.length, 0);
});

test("rules of the town need a rank, have a limit and cost money", () => {
  const town = begin();
  settle(town);
  live(town, 90);
  assert.notEqual(town.decree("green"), null);
  town.city.rank = 1;
  assert.equal(town.decree("green"), null);
  assert.ok(town.budget().decrees > 0);
  for (let i = 0; i < 5; i++) town.decree(["drill", "store", "market", "curfew", "sweep"][i]);
  assert.ok(town.city.decrees.size <= town.decreeSlots);
  assert.equal(town.decree("green"), null);
  assert.ok(!town.rules("green"));
});

test("in the sandbox everything is open and free, and afterwards it is not", () => {
  const town = begin();
  town.city.sandbox = true;
  const { money } = town.city;
  let [n, x] = [0, 0];
  for (const key of ["building.temple", "building.hospital", "building.theatre"]) for (x = 100; x < 140; x++) {
    const o = town.offerThing(thing(key, x, 150));
    if (!o.ok) continue;
    buy(town, o);
    n++;
    break;
  }
  assert.ok(n > 1);
  assert.equal(town.city.money, money);
  live(town, 60);
  assert.equal(town.city.money, money);
  town.city.sandbox = false;
  assert.ok(!town.offerThing(thing("building.hospital", 130, 120)).ok);
});

/** A town with a magic gate, made in the sandbox. */
const gated = () => {
  const town = begin();
  settle(town);
  town.city.sandbox = true;
  live(town, 120);
  for (const key of ["building.moongate", "building.manaworks", "building.tavern", "building.magetower", "building.guild"])
    out: for (let y = 118; y < 150; y++) for (let x = 100; x < 119; x++) {
      const o = town.offerThing(thing(key, x, y));
      if (o.ok) { buy(town, o); break out; }
    }
  for (const key of ["building.moongate", "building.manaworks", "building.tavern"]) assert.equal(town.count(key), 1, key);
  town.city.sandbox = false;
  town.city.rank = 5;
  town.city.money = 90000;
  return town;
};

test("the magic gate trades, brings folk, and mana works give power", () => {
  const town = gated();
  live(town, 1);
  assert.ok(town.flow.mana[1] > 0);
  assert.ok(town.flow.power[1] > 0);
  town.city.gate.orders.crystal = 1;
  live(town, 180);
  assert.ok(tradeOf(town).earns > 0);
  assert.ok(town.city.gate.kin.dwarf > 0);
  assert.ok(town.city.gate.rep > 0);
});

test("the player goes to every country and back, with one purse", () => {
  let town = gated();
  const pop = town.pop;
  let money;
  // The land above the clouds needs a rocket. It has a test of its own.
  const lands = COUNTRIES.filter((c) => c.id !== "home" && c.id !== "sky");
  for (const { id, price } of lands) {
    money = town.city.money;
    town = new Town(travel(town, id, 5));
    assert.equal(town.city.place, id);
    assert.ok(Math.abs(town.city.money - (money - price)) < 1, id);
    assert.ok(town.world.objects.length > 100);
    live(town, 40);
    assert.ok(town.pop > 0, id);
    // What was saved there opens there.
    town = new Town(unpack(JSON.parse(JSON.stringify(pack(town.world)))));
    assert.equal(town.city.place, id);
    town = new Town(travel(town, "home", 5));
    assert.equal(town.city.place, "home");
    assert.ok(Math.abs(town.pop - pop) < 1);
    assert.equal(town.count("building.moongate"), 1);
  }
  assert.equal(town.city.sisters.length, 5);
  town.city.money = 90000;
  const before = town.budget().region;
  for (const { id, ways } of lands) for (const w of ways) if (w !== "gate" && w !== "sub") assert.equal(link(town, id, w), null, `${id} ${w}`);
  assert.ok(town.budget().region > before);
  assert.equal(regionOf(town, COUNTRIES.map((c) => c.id)).length, 7);
});

test("the main story is told from the first light to the last choice, also across the gate and a save", async () => {
  const { STORY, begin: open, finish, fight, stageOf, taleView } = await import(src("city/story"));
  const { PRIZES, cityItem } = await import(src("city/rules"));
  assert.deepEqual(STORY.map((c) => c.prize), PRIZES);
  for (const c of STORY) for (const g of c.goals) assert.ok(!g.item || cityItem(g.item), `${c.id} ${g.id}`);
  let town = gated();
  town.city.disasters = false;
  town.city.rank = 0;
  assert.equal(stageOf(town), "locked");
  town.city.rank = 3;
  const reopen = () => (town = new Town(unpack(JSON.parse(JSON.stringify(pack(town.world))))));
  const prize = (n) => town.offerThing(thing(PRIZES[n], 130, 100)).why === "The main story brings this";
  for (let n = 0; n < 5; n++) {
    assert.ok(prize(n), `${n} is still closed`);
    assert.equal(open(town), null);
    for (const g of STORY[n].goals) town.city.tale.got.add(g.id);
    reopen();
    assert.equal(stageOf(town), "done");
    const was = town.city.money;
    assert.equal(finish(town), null);
    assert.equal(town.city.money, was + STORY[n].gift);
    assert.ok(!prize(n), `${n} is open`);
  }
  // The rift is a real one, and adventurers close it.
  assert.equal(open(town), null);
  assert.equal(town.city.events.filter((e) => e.kind === "rift").length, 1);
  assert.ok(taleView(town).goals.find((g) => g.id === "rift").have === 0);
  town.city.money = 50000;
  live(town, 3);
  assert.equal(town.fix("rift"), null);
  live(town, 1);
  assert.ok(town.city.tale.got.has("rift"));
  town.city.tale.got.add("guild");
  assert.equal(finish(town), null);
  assert.equal(stageOf(town), "locked", "the dome waits for a castle town");
  town.city.rank = 4;
  open(town);
  STORY[6].goals.forEach((g) => town.city.tale.got.add(g.id));
  assert.equal(finish(town), null);
  // The dragon: gold does not send it away, it follows through the gate, and it falls in the end.
  assert.equal(open(town), null);
  live(town, 20);
  assert.equal(town.city.events.filter((e) => e.boss).length, 1);
  assert.notEqual(town.fix("dragon"), null);
  reopen();
  assert.equal(town.city.events.filter((e) => e.boss).length, 1);
  town.city.gate.stock.crystal = 200;
  assert.equal(fight(town, "bolt"), null);
  assert.notEqual(fight(town, "bolt"), null, "the cannon has to cool down");
  town = new Town(travel(town, "moon", 5));
  live(town, 1);
  assert.equal(town.city.events.filter((e) => e.boss).length, 1);
  let days = 0;
  for (; stageOf(town) === "on" && days < 400; days++) {
    for (const m of ["bolt", "heroes", "song"]) fight(town, m);
    live(town, 1);
  }
  assert.ok(days > 8 && days < 90, `${days} days`);
  assert.ok(!town.city.events.some((e) => e.kind === "dragon"));
  assert.notEqual(finish(town), null, "the end needs a choice");
  assert.equal(finish(town, "friend"), null);
  reopen();
  assert.equal(stageOf(town), "over");
  assert.equal(town.city.tale.end, "friend");
  live(town, 30);
});

test("every disaster can be called down, passes, and leaves a town that works", () => {
  const town = gated();
  town.city.disasters = false;
  for (const { kind } of DISASTERS) {
    const why = town.unleash(kind);
    assert.ok(why === null || /close|happening|keep/.test(why), `${kind}: ${why}`);
    live(town, 130);
    assert.ok(!town.city.events.some((e) => e.kind === kind && e.until < town.city.day - 2), `${kind} never ends`);
    town.city.money = 90000;
  }
  assert.ok(town.pop > 0);
  assert.ok(unpack(JSON.parse(JSON.stringify(pack(town.world)))).city);
});

/** Puts a building on the first free ground below the hamlet. */
const near = (town, key) => {
  for (let y = 136; y < 160; y++)
    for (let x = 114; x < 140; x++) {
      const offer = town.offerThing(thing(key, x, y));
      if (offer.ok) return buy(town, offer);
    }
  assert.fail(`no room for ${key}`);
};

test("bins fill and are emptied, the dead find a grave, schools teach, and all of it is saved", () => {
  const town = begin();
  settle(town);
  town.city.money = 90000;
  town.city.rank = 2;
  town.city.disasters = false;
  buy(town, town.offerThing(thing("decor.trashbin", 117.5, 134.5)));
  const bin = town.world.objects.find((o) => o.key === "decor.trashbin");
  town.city.life.bins.set(bin.id, 0);
  live(town, 260);
  const { life } = town.city;
  assert.ok((life.bins.get(bin.id) ?? 0) > 20, "rubbish in the bin");
  life.bins.set(bin.id, 100);
  buy(town, town.offerGround("ground.path", rect(119, 141, 130, 141), 1));
  near(town, "building.dump");
  live(town, 6);
  assert.ok(life.bins.get(bin.id) < 60, "the bin was emptied");
  assert.ok(life.dump > 0 && life.hauled > 0);
  assert.equal(fillOf(town, "decor.trashbin", bin.id), life.bins.get(bin.id) < 12 ? 0 : 1);
  life.dead = 5;
  const sad = town.happy;
  live(town, 30);
  assert.ok(life.dead >= 5, "nobody is buried without a graveyard");
  assert.ok(town.happy < sad);
  near(town, "building.graveyard");
  live(town, 30);
  assert.ok(life.dead < 2 && life.graves > 4, `${life.dead} ${life.graves}`);
  assert.equal(life.wits, 0);
  near(town, "building.school");
  live(town, 120);
  assert.ok(life.wits > 3);
  const copy = new Town(unpack(JSON.parse(JSON.stringify(pack(town.world)))));
  for (const k of ["dead", "died", "hauled"]) assert.equal(copy.city.life[k], life[k], k);
  assert.ok(Math.abs(copy.city.life.wits - life.wits) < 0.1);
  assert.equal(copy.city.life.bins.size, life.bins.size);
});

test("people feel what is so, and ask for favours that can be done", () => {
  const town = begin();
  settle(town);
  town.city.guide = -1;
  town.city.disasters = false;
  town.city.money = 90000;
  town.city.rank = 1;
  live(town, 200);
  const m = moodOf(town);
  assert.ok(m.wishes.some((w) => w.id === "water"));
  assert.ok(m.said.length === 3);
  buy(town, town.offerThing(thing("decor.well", 122.5, 124.5)));
  assert.ok(!moodOf(town).wishes.some((w) => w.id === "water" && w.n > town.pop / 2));
  const seen = new Set();
  for (let q = 0; q < 160 && seen.size < Object.keys(ASKING).length; q++) {
    town.city.rice = 80;
    town.city.favours.rest = 0;
    live(town, 3);
    for (const f of [...town.city.favours.list]) {
      seen.add(f.kind);
      assert.equal(typeof ASKING[f.kind].text, "string");
      if (f.kind === "pet") {
        assert.equal(accept(town, f.id), null);
        assert.ok(findPet(town, f.at));
      } else if (["rice", "loan", "tale"].includes(f.kind)) assert.equal(accept(town, f.id), null);
      else if (f.kind === "feast") town.feast(20);
      else f.done = true;
      const before = town.city.money;
      assert.equal(thank(town, f.id), null);
      assert.ok(town.city.money >= before);
    }
  }
  assert.ok(seen.size >= 10, [...seen].join());
  assert.ok(town.city.favours.helped > 9);
  assert.ok(unpack(JSON.parse(JSON.stringify(pack(town.world)))).city.favours.helped > 9);
});

for (const seed of [1, 2, 3].slice(0, Number(process.env.SEEDS ?? 3)))
  test(`an ordinary player builds the castle (seed ${seed})`, () => {
    const r = play(seed * 7919, 9, "fair");
    assert.ok(r.town.city.rank >= 4, `ranks ${r.ranks}`);
    assert.equal(r.debt, 0);
    assert.ok(r.town.city.money < 90000, `money ${r.town.city.money}`);
    for (let i = 2; i < r.ranks.length; i++) assert.ok(r.ranks[i] >= r.ranks[i - 1]);
  });

test("all four parts of the inventory are equally large, and every design can be drawn", async () => {
  const { shelf, CATEGORIES } = await import(src("art/catalog"));
  const { defOf } = await import(src("art/registry"));
  for (const c of CATEGORIES) {
    for (const r of ["Magic", "Cloud"]) assert.equal(shelf(r, c).length, shelf("Japanese", c).length, `${r} ${c}`);
    for (const i of [...shelf("Magic", c), ...shelf("Cloud", c)]) {
      if ("ground" in i) continue;
      const def = defOf(i.id);
      for (let variant = 0; variant < Math.min(def.variants, 7); variant++)
        for (let facing = 0; facing < def.facings; facing++) {
          const s = def.make({ variant, facing });
          for (const f of s.frames) assert.ok(f.px.filter(Boolean).length > 15, `${i.id} ${variant}`);
          // Nothing may be cut off at the top of its picture.
          assert.ok(s.frames.every((f) => f.px.subarray(0, f.w).every((q) => !q)), `${i.id} ${variant} touches the top`);
        }
    }
  }
});

test("ground of the magic world is saved, and old numbers keep their meaning", () => {
  const world = makeIsland();
  const n = world.size;
  for (let m = 0; m < 65; m++) (world.mat[n * 50 + m] = m), (world.level[n * 50 + m] = m % 5);
  const back = unpack(JSON.parse(JSON.stringify(pack(world))));
  assert.deepEqual(back.mat, world.mat);
  assert.deepEqual(back.level, world.level);
});

test("the town goes from age to age, and everything follows but what is locked", async () => {
  const town = begin();
  settle(town);
  const { city } = town;
  city.guide = -1;
  city.disasters = false;
  live(town, 30);
  assert.equal(ageOf(city), 0);
  assert.equal(typeof advance(town), "string");
  city.sandbox = true;
  const home = { key: "building.house", variant: 3, facing: 0, x: 50, y: 60 };
  assert.equal(lookOf(city, home), null);
  assert.equal(advance(town), null);
  assert.equal(ageOf(city), 1);
  live(town, 30 * 12);
  assert.equal(lookOf(city, home).key, "ages.1.house");
  assert.equal(advance(town), null);
  live(town, 30 * 12);
  assert.equal(lookOf(city, home).key, "ages.2.house");
  // Every lot follows, and only what the player keeps stays.
  const old = new Set();
  let id = 9e6;
  for (let x = 0; x < 400; x++) {
    city.lots.set(++id, { id, zone: 1, tier: 1, pop: 0, happy: 0, age: 1, empty: 0, burn: 0, hurt: 0 });
    old.add(lookOf(city, { ...home, id, x })?.key ?? "old");
    if (x === 5) city.lots.get(id).keep = true, assert.equal(lookOf(city, { ...home, id, x }), null);
    city.lots.delete(id);
  }
  assert.deepEqual([...old], ["ages.2.house"]);
  // Every look stands on the same ground as what it takes the place of.
  for (const k of Object.keys(AGED)) for (const age of [1, 2, 3, 4, 5]) assert.deepEqual(defOf(`ages.${age}.${k}`).size, defOf(k === "rack" ? "decor.rack" : `building.${k}`).size);
  const { RENEWED } = await import(src("art/sprites/renew"));
  const { getSprite, SPRITES } = await import(src("art/registry"));
  for (const k of Object.keys(RENEWED)) {
    const base = [`building.${k}`, `decor.${k}`].find((q) => SPRITES[q]);
    for (const age of [1, 2, 3, 4, 5]) {
      assert.deepEqual(defOf(`renew.${age}.${k}`).size, defOf(base).size, k);
      for (const facing of [0, 1]) assert.ok(getSprite(`renew.${age}.${k}`, 1, facing).frames[0].px.some((v) => v), k);
    }
  }
  for (const key of ["building.castle", "building.temple", "decor.well", "decor.fence", "light.street", "people.samurai"]) assert.match(lookOf(city, { ...home, key, variant: 0 }).key, /^(ages|renew)\.2\.|^people\.(clerk|office|youth)/);
  city.life.wits = 90;
  live(town, 30 * 30);
  assert.ok(city.finds.size > 3);
  const again = unpack(JSON.parse(JSON.stringify(pack(town.world))));
  assert.deepEqual(again.city.eras, city.eras);
  assert.deepEqual([...again.city.finds], [...city.finds]);
  assert.ok(craftOf(city) > 1.12);
});

test("the land above the clouds: the way there, stars, wishes, the sun and constellations", async () => {
  const { barred, travel, crossFree } = await import(src("city/region"));
  const { ALTAR, askOf, boon, gather, grant, heavenView, kindle, newHeaven } = await import(src("city/heaven"));
  const town = begin();
  settle(town);
  town.city.sandbox = true;
  town.city.disasters = false;
  assert.equal(barred(town, "sky"), "Build a rocket base first");
  const offer = town.offerThing({ key: "building.rocket", variant: 0, facing: 0, x: 60, y: 70 });
  const spots = [];
  for (let y = 40; y < 150 && !spots.length; y += 3) for (let x = 40; x < 150; x += 3) if (town.offerThing({ key: "building.rocket", variant: 0, facing: 0, x, y }).ok) { spots.push([x, y]); break; }
  const [[x, y]] = spots;
  assert.equal(town.buy((offer.ok ? offer : town.offerThing({ key: "building.rocket", variant: 0, facing: 0, x, y })).deal), null);
  live(town, 2);
  assert.equal(barred(town, "sky"), null);
  const sky = new Town(travel(town, "sky", 7), () => {});
  assert.equal(sky.city.place, "sky");
  assert.equal(barred(sky, "home"), null);
  assert.equal(barred(sky, "bay"), "Go home first");
  assert.ok(lookOf(sky.city, { key: "building.hut", variant: 0, x: 3, y: 4 }).key.startsWith("kingdom.4."));
  // Stars fall and can be picked up.
  for (let d = 0; d < 200 && !sky.city.heaven.stars.length; d++) sky.step();
  const [[at]] = sky.city.heaven.stars;
  assert.ok(gather(sky, at % sky.n, Math.floor(at / sky.n)) > 0);
  assert.equal(gather(sky, 1, 1), 0);
  // A wish that is not fulfilled is not granted.
  assert.equal(grant(sky, 1), "Something is still missing");
  const { heaven } = sky.city;
  for (const k of [1, 2, 3, 4]) heaven.courts[k] = 3;
  assert.ok(sky.offerThing({ key: ALTAR, variant: 0, facing: 0, x: 90, y: 90 }).ok || sky.city.sandbox);
  sky.city.sandbox = false;
  assert.equal(sky.offerThing({ key: ALTAR, variant: 0, facing: 0, x: 90, y: 90 }).why, "Still locked");
  sky.city.rank = 5;
  assert.equal(sky.offerThing({ key: ALTAR, variant: 0, facing: 0, x: 90, y: 90 }).why, "Needs all four pieces of the sun");
  heaven.dust = 40;
  assert.equal(grant(sky, 3), null);
  assert.equal(heaven.dust, 0);
  assert.equal(askOf(heaven, 3), null);
  for (const k of [1, 2, 4]) heaven.courts[k] = 4;
  sky.world.objects.push({ id: 1e6, key: ALTAR, variant: 0, facing: 0, x: 90, y: 90, mine: true });
  sky.stale = true;
  sky.step();
  assert.ok(heaven.sun && heaven.dust >= 60);
  assert.ok(askOf(heaven, 3) && askOf({ ...newHeaven(), courts: { 1: 400, 2: 0, 3: 0, 4: 0 }, sun: true }, 1).want.n > 1000);
  assert.equal(kindle(sky, "crane"), null);
  assert.equal(boon(sky.city, "crane"), 4);
  assert.equal(heavenView(sky, null).signs[0].level, 1);
  // It all survives a save, and the way home.
  const back = unpack(JSON.parse(JSON.stringify(pack(sky.world))));
  assert.deepEqual(back.city.heaven, heaven);
  const home = new Town(travel(sky, "home", 1), () => {});
  assert.equal(home.city.place, "home");
  assert.equal(boon(home.city, "crane"), 4);
  assert.deepEqual(home.city.links.sky, ["rocket"]);
  // The same trip on a free island.
  const free = makeIsland();
  const up = crossFree(free, "sky");
  assert.equal(up.place, "sky");
  const saved = unpack(JSON.parse(JSON.stringify(pack(up))));
  assert.equal(saved.place, "sky");
  assert.equal(crossFree(saved, "home").place, undefined);
});

test("every ready-made quarter fits, any way round, on a free island and in a town", async () => {
  const { PLANS } = await import("../src/world/plans.ts");
  const { cityItem } = await import(src("city/rules"));
  const { cornerOf, lay, quarterOf } = await import("../src/world/quarter.ts");
  const { canPlace, applyEdit } = await import("../src/world/edit.ts");
  const n = 60;
  for (const p of PLANS)
    for (const town of p.free ? [false] : [false, true])
      for (let turn = 0; turn < 4; turn++) {
        const q = quarterOf(p, town, turn);
        const world = { size: n, mat: new Uint8Array(n * n).fill(Mat.Grass), level: new Uint8Array(n * n).fill(1), taken: new Uint8Array(n * n), objects: [] };
        const laid = lay(world, q, ...cornerOf(q, n, 30, 30));
        assert.equal(laid.why, null);
        applyEdit(world, { ...laid.edit, add: [] });
        laid.edit.add.forEach((o, id) => {
          const v = canPlace(world, o);
          assert.ok(v.ok && !v.clears.length, `${p.id} ${turn} ${o.key} ${v.why}`);
          if (town) assert.ok(cityItem(o.key), `${p.id} ${o.key} is not for towns`);
          applyEdit(world, { tiles: [], remove: [], add: [{ ...o, id }] });
        });
      }
  // Nothing goes over a building or into the sea, and nothing changes by asking.
  const q = quarterOf(PLANS[0], false);
  const world = { size: n, mat: new Uint8Array(n * n).fill(Mat.Water), level: new Uint8Array(n * n), taken: new Uint8Array(n * n), objects: [] };
  assert.equal(lay(world, q, 10, 10).why, "Needs dry land");
  world.mat.fill(Mat.Grass);
  world.objects.push({ id: 1, key: "building.hut", variant: 0, facing: 0, x: 14, y: 14, mine: true });
  const busy = lay(world, q, 10, 10);
  assert.equal(busy.why, "Something is already here");
  assert.equal(busy.bad.length, 4);
});

test("a new island can begin in ten shapes, and a town finds its place on each", async () => {
  const { TERRAINS } = await import(src("world/terrain"));
  const looks = new Set();
  for (const { id } of TERRAINS.slice(1)) {
    const world = makeIsland(undefined, id);
    looks.add(createHash("sha1").update(world.mat).update(world.level).digest("hex"));
    assert.equal(world.level.every((l) => l === 0), ["meadow", "plain", "dunes"].includes(id), id);
    if (id === "plain") continue;
    foundTown(world, 3);
    const town = new Town(world);
    buy(town, town.offerGround("ground.path", rect(118, 134, 118, 141), 1));
    live(town, 10);
    assert.ok(town.pop > 0, `${id} has people`);
    assert.ok([...world.mat].filter((m) => m === Mat.Grass || m === Mat.Sand).length > 40000, `${id} has land`);
  }
  assert.equal(looks.size, TERRAINS.length - 1);
});

test("festivals, goods, mounts and the yearly beast work in every world and outlast a save", async () => {
  const { GOODS, MOUNT_STATS, mountRealm } = await import(src("joy/goods"));
  const { REVELS } = await import(src("joy/revels"));
  const J = await import(src("joy/joy"));
  for (const r of [1, 2, 3, 4]) {
    assert.equal(REVELS.filter((q) => q.realm === r).length, 5);
    assert.ok(GOODS.some((g) => g.realm === r));
  }
  // A year of 360 days sees each of the five festivals of its world.
  const seen = new Set();
  for (let d = 0; d < 360; d++) seen.add(J.revelNow(undefined, 1, d)?.revel.id);
  seen.delete(undefined);
  assert.equal(seen.size, 5);
  const world = makeIsland();
  const joy = J.joyOf(world);
  const add = (key, x) => world.objects.push({ id: 90000 + x, key, variant: 0, facing: 0, x, y: 200, mine: true });
  assert.ok(J.mount(world, "courier", "people.mount1horse"), "no barn yet");
  add("ranch.1.stable", 180); add("zoo.1.pen1", 184); add("fishing.1.pier", 188); add("waterpark.1.pool", 192);
  const own = Object.keys(MOUNT_STATS).find((k) => mountRealm(k) === 1) ?? Object.keys(MOUNT_STATS).find((k) => mountRealm(k) === null);
  const other = Object.keys(MOUNT_STATS).find((k) => mountRealm(k) === 2);
  assert.equal(J.mount(world, "courier", own), null);
  assert.ok(J.mount(world, "guest", other), "bound to the magic world");
  let n = 5;
  const dice = () => ((n = (n * 16807) % 2147483647) / 2147483647);
  for (let d = 0; d < 300; d++) for (const f of J.yieldOf(world, d, dice)) J.gain(joy, f.good.id);
  assert.ok(Object.keys(joy.goods).length > 4, Object.keys(joy.goods).join());
  const meal = GOODS.find((g) => g.recipe && g.realm === null);
  for (const [id, k] of meal.recipe) J.gain(joy, id, k);
  assert.equal(J.cook(world, meal.id), "Build a restaurant first");
  add("dining.1.ramen", 196);
  assert.equal(J.cook(world, meal.id), null);
  assert.equal(J.use(world, meal.id), null);
  assert.ok(joy.boosts.length === 1);
  const bound = GOODS.find((g) => g.realm === 2 && g.boost);
  J.gain(joy, bound.id);
  assert.ok(J.use(world, bound.id), "magic goods do nothing in Japan");
  J.wake(world, 0);
  assert.ok(joy.hunt.tries === 3);
  assert.ok(J.settleHunt(world, true, true).length > 0);
  assert.equal(joy.wins[1], 1);
  assert.ok(J.challenge(9, false).zone < J.challenge(0, false).zone && J.challenge(9, false).pace > J.challenge(0, false).pace, "it gets harder");
  const again = unpack(JSON.parse(JSON.stringify(pack(world)))).joy;
  assert.deepEqual([again.goods, again.wins, again.mounts, [...again.found].sort()], [joy.goods, joy.wins, joy.mounts, [...joy.found].sort()]);
  // Nonsense in a file does no harm.
  J.unpackJoy({ goods: { nothing: 9, token: "x" }, found: 4, wins: null }, 100);
});

test("the domes hold the water out, if somebody looks after them", async () => {
  const A = await import(src("city/abyss"));
  const world = travel(gated(), "deep", 5);
  const town = new Town(world);
  assert.equal(town.city.place, "deep");
  assert.equal(A.dive(town, 2), "The hull is not strong enough for this depth");
  town.city.abyss.pearls = 5000;
  town.city.money = 1e6;
  while (A.strengthen(town, "hull") === null);
  assert.equal(town.city.abyss.hull, A.PARTS.hull.most);
  assert.equal(A.dive(town, 3), null);
  assert.ok(A.harvestOf(town) > 0);
  const calm = A.seaMood(town.city, town.pop);
  town.city.abyss.breaches.push([town.tileOfId([...town.city.lots.keys()][0]), town.city.day]);
  assert.ok(A.seaMood(town.city, town.pop) < calm);
  town.city.disasters = false;
  live(town, 16);
  assert.equal(town.city.abyss.breaches.length, 0, "the team needs two weeks at most");
  const again = new Town(unpack(JSON.parse(JSON.stringify(pack(town.world)))));
  assert.deepEqual([again.city.abyss.hull, again.city.abyss.depth], [A.PARTS.hull.most, 3]);
});

test("the seasons change planting, thirst, harvest, tax and hunger", async () => {
  const { appetite, farmTax, fieldsNow, homeTax, priceNow, thirst } = await import("../src/city/seasons.ts");
  const { DAYS, FIRST_MONTH } = await import("../src/city/rules.ts");
  const town = begin();
  settle(town);
  const at = (month) => {
    town.city.day = ((month - FIRST_MONTH + 12) % 12) * DAYS;
    town.stale = true;
    town.fresh();
    return { plant: priceNow(town, "ground.paddy", 10), fields: fieldsNow(town), eats: appetite(town), home: homeTax(town), farm: farmTax(town), thirst: thirst(town) };
  };
  const [spring, summer, autumn, winter] = [3, 6, 9, 0].map(at);
  assert.equal(spring.plant, 5);
  assert.equal(summer.plant, 10);
  assert.ok(summer.thirst > 0 && !spring.thirst);
  assert.ok(summer.fields <= 1);
  assert.ok(autumn.fields > 1.3 && autumn.farm > 1 && autumn.home > 1);
  assert.ok(winter.eats > 1.1 && spring.eats === 1);
});

test("dikes keep the mud off the fields, and mud is dug out again", async () => {
  const { drown, restore } = await import("../src/city/dikes.ts");
  const { Mat } = await import("../src/world/types.ts");
  const make = (dike) => {
    const town = begin();
    settle(town);
    town.city.money = 90000;
    const n = town.world.size;
    let k = -1;
    const free = (q) => town.canWalk(q) && !town.isWayAt(q) && town.world.level[q] === 1;
    for (let q = 0; q < n * n && k < 0; q++) {
      let ok = true;
      for (let b = -1; b < 5 && ok; b++) for (let a = 0; a < 4 && ok; a++) ok = free(q + a + b * n);
      if (ok) k = q;
    }
    assert.ok(k > 0, "open ground");
    const tiles = [];
    for (let b = 0; b < 4; b++) for (let a = 0; a < 4; a++) tiles.push([k + a + b * n, town.world.mat[k + a + b * n], 1, Mat.Paddy, 1]);
    town.commit({ tiles, add: dike ? [{ id: 90001, key: "decor.dike", variant: 0, facing: 0, x: (k % n) + 1.5, y: Math.floor(k / n) - 0.5, mine: true }] : [], remove: [] });
    town.stale = true;
    town.fresh();
    return { town, field: (q) => tiles.some(([p]) => p === q) };
  };
  const open = make(false);
  const e = { kind: "flood", until: 0, lots: [], fields: drown(open.town, 1, open.field) };
  assert.equal(e.fields.length, 16);
  assert.ok(e.fields.every((q) => open.town.world.mat[q] === Mat.Dry));
  restore(open.town, e);
  open.town.fresh();
  assert.equal(open.town.paddyTiles.filter(open.field).length, 16);
  const safe = make(true);
  assert.equal(drown(safe.town, 1, safe.field).length, 0);
});

test("a great guest stays where there are beds, passes by where there are none, and both outlast a save", async () => {
  const { bedsOf, wantOf } = await import("../src/city/procession.ts");
  const visit = (inn) => {
    const town = begin();
    settle(town);
    town.city.money = 90000;
    town.city.rank = 2;
    town.city.disasters = false;
    if (inn) near(town, "craft.1.inn");
    town.fresh();
    assert.equal(bedsOf(town) >= wantOf(town), inn);
    assert.equal(town.unleash("lord"), null);
    live(town, 5);
    const again = unpack(JSON.parse(JSON.stringify(pack(town.world))));
    const e = again.city.events.find((q) => q.kind === "lord");
    assert.ok(e && e.need > 0, "saved");
    assert.equal(again.city.lord, town.city.lord);
    const said = [];
    for (let d = 0; d < 40; d++) {
      live(town, 1);
      said.push(...town.news.splice(0).map((q) => q.text));
    }
    assert.ok(!town.hasEvent("lord"));
    return said;
  };
  assert.ok(visit(true).some((q) => /travels on/.test(q)));
  assert.ok(visit(false).some((q) => /passed by/.test(q)));
});

test("everybody on the street has a name, a trade and something on their mind", async () => {
  const { residentOf, strangerOf } = await import("../src/city/person.ts");
  const town = begin();
  settle(town);
  live(town, 40);
  const lot = [...town.city.lots.values()].find((l) => l.pop > 0.5);
  assert.ok(lot);
  const k = town.tileOf(town.objects.get(lot.id));
  for (const key of ["people.lady", "people.planter", "people.night1", "people.temari", "people.samurai"]) {
    const p = residentOf(town, key, 0, k, 1234);
    assert.ok(p.name && p.job && p.line && p.home && p.mood >= 0, key);
    assert.deepEqual(residentOf(town, key, 0, k + 50, 1234, p.homeId).name, p.name);
  }
  for (const realm of [1, 2, 3, 4]) assert.ok(strangerOf(realm, "people.child", 0, 77).name);
});

test("workshops need what they work with, fill the store, and ships buy what they ask for", async () => {
  const { arrive, CARGO, marketView, roomOf, vend, workOf } = await import("../src/city/market.ts");
  const town = begin();
  settle(town);
  town.city.money = 900000;
  town.city.rank = 3;
  town.city.disasters = false;
  near(town, "craft.1.smith");
  town.fresh();
  const smith = town.world.objects.find((o) => o.key === "craft.1.smith");
  assert.equal(workOf(town, smith).why, "Needs {what}");
  for (const q of ["lumber", "quarry", "kiln", "tea"]) near(town, `craft.1.${q}`);
  live(town, 120);
  const { market } = town.city;
  for (const id of ["timber", "stone", "pottery", "tea", "tools"]) assert.ok(market.stock[id] > 0, id);
  assert.ok(CARGO.every((c) => market.stock[c.id] >= 0 && market.stock[c.id] <= roomOf(town)));
  assert.ok(marketView(town).works.length === 5);
  market.ship = null;
  arrive(town);
  const [want] = market.ship.wants;
  market.stock[want.cargo] = 500;
  const before = town.city.money;
  const sum = vend(town, want.cargo, 1000);
  assert.equal(sum, want.all * want.price);
  assert.equal(town.city.money, before + sum);
  assert.equal(vend(town, want.cargo, 10), 0, "it has enough of it");
  assert.ok(vend(town, want.cargo, 10, true) < 10 * want.price, "the market in town pays less");
  const again = unpack(JSON.parse(JSON.stringify(pack(town.world)))).city.market;
  assert.equal(again.ship.wants.length, 3);
  assert.equal(again.served, market.served);
  live(town, 40);
  assert.equal(market.ship, null, "it sails on");
});

test("only a few people of note work at once, and each of them helps", async () => {
  const { circlePay, invite, serve } = await import("../src/city/circle.ts");
  const { joyOf } = await import("../src/joy/joy.ts");
  const town = begin();
  settle(town);
  assert.equal(invite(town, "chief"), "Still locked");
  town.city.rank = 2;
  town.city.money = 90000;
  near(town, "building.bell");
  town.fresh();
  const bell = town.world.objects.find((o) => o.key === "building.bell" && o.mine);
  const [reach, services] = [town.reach(bell), town.budget().services];
  assert.equal(invite(town, "chief"), null);
  assert.ok(town.reach(bell) > reach);
  assert.ok(town.budget().services > services);
  assert.equal(invite(town, "pedlar"), null);
  assert.equal(invite(town, "monk"), "Say goodbye to somebody first");
  serve(town);
  assert.equal(joyOf(town.world).found.size, 1);
  assert.equal(invite(town, "chief"), null);
  assert.equal(town.reach(bell), reach);
  assert.equal(circlePay(town.city), 45);
  assert.deepEqual(unpack(JSON.parse(JSON.stringify(pack(town.world)))).city.circle, ["pedlar"]);
});

test("a building moves with its name and level, and undo brings it back", () => {
  const town = begin();
  settle(town);
  town.city.money = 90000;
  near(town, "decor.well");
  town.fresh();
  const o = town.world.objects.filter((q) => q.key === "decor.well" && q.mine).pop();
  town.city.grades.set(o.id, 2);
  town.city.names.set(o.id, "Old well");
  const money = town.city.money;
  let offer;
  for (let d = 2; d < 14 && !offer?.ok; d++) offer = town.offerMove(o, { ...o, x: o.x + d });
  assert.ok(offer.ok, offer.why);
  const deal = town.name(offer.deal);
  assert.equal(town.buy(deal), null);
  const now = town.world.objects.filter((q) => q.key === "decor.well" && q.mine).pop();
  assert.ok(now.x > o.x);
  assert.equal(town.city.grades.get(now.id), 2);
  assert.equal(town.city.names.get(now.id), "Old well");
  assert.ok(!town.world.objects.some((q) => q.id === o.id));
  assert.ok(money - town.city.money > 0 && money - town.city.money < 30);
  assert.ok(town.undo(deal).whole);
  assert.equal(town.city.names.get(o.id), "Old well");
  assert.equal(town.city.money, money);
  const lot = [...town.city.lots.keys()][0];
  assert.equal(town.offerMove(town.objectOf(lot), { ...o }).ok, false, "homes stay on their plots");
});

test("the chronicle remembers, names places, hands out keepsakes and survives a damaged save", async () => {
  const { MOST_SIGNS, nameSign, paste, remember, reward } = await import("../src/city/annals.ts");
  const town = begin();
  settle(town);
  const { city } = town;
  remember(city, { kind: "good", rank: 1, text: "This is now a {rank}! A gift of {n} mon and new buildings.", with: { rank: "Village", n: 600 } });
  remember(city, { kind: "info", text: "A building is burning." });
  assert.equal(city.annals.list.length, 1);
  assert.equal(nameSign(city, { x: 50, y: 50, name: "  " }), "Type a name first");
  assert.equal(nameSign(city, { x: 50, y: 50, name: "Asakusa" }), null);
  assert.equal(nameSign(city, { x: 51, y: 50, name: "Ginza" }), null);
  assert.deepEqual(city.annals.signs.map((s) => s.name), ["Ginza"]);
  for (let i = 0; i < 40; i++) nameSign(city, { x: 10 + i * 5, y: 90, name: `n${i}` });
  assert.equal(city.annals.signs.length, MOST_SIGNS);
  for (let i = 0; i < 20; i++) paste(city, { day: i, kind: i % 5 ? "art" : "rank", rank: 1, img: "data:image/webp;base64,AAAA" });
  assert.equal(city.annals.album.length, 14);
  assert.equal(city.annals.album.filter((p) => p.kind === "rank").length, 4);
  city.quests.add("village");
  reward(town);
  assert.ok(city.keeps.has("flag") && city.keeps.size === 1);
  assert.equal(town.barred ? town.offerThing({ key: "keep.1.bell", variant: 0, facing: 0, x: 60, y: 60, mine: true }).ok : false, false);
  const file = JSON.parse(JSON.stringify(pack(town.world)));
  assert.equal(unpack(file).city.annals.signs.length, MOST_SIGNS);
  file.city.annals.album.push({ day: 1, kind: "art", img: "javascript:alert(1)" });
  file.city.annals.list.push({ day: 1, text: 5 }, null);
  assert.equal(unpack(file).city.annals.album.length, 13, "what is no picture is left out");
  delete file.city.annals;
  delete file.city.market;
  delete file.city.circle;
  assert.equal(unpack(file).city.annals.list.length, 0);
});

test("a tax that rises makes people angry, a crowd gathers, and listening helps", async () => {
  const { hear, stingOf } = await import("../src/city/unrest.ts");
  const town = begin();
  settle(town);
  const { city } = town;
  city.disasters = false;
  city.money = 90000;
  for (let d = 0; d < 400 && town.pop < 70; d++) town.step();
  assert.ok(town.pop >= 60, `only ${town.pop} people`);
  city.unrest.heat = 0;
  city.unrest.stage = 0;
  town.news.length = 0;
  const was = town.happy;
  town.setTax(17, Zone.Home);
  town.step();
  const said = town.news.find((q) => /furious/.test(q.text));
  assert.deepEqual(said?.with, { a: 10, b: 17 }, "the news name the tax and both numbers");
  assert.ok(town.happy < was - 5, `${was} to ${town.happy}`);
  for (let d = 0; d < 60 && city.unrest.stage < 3; d++) town.step();
  assert.ok(city.unrest.stage >= 3, `heat ${city.unrest.heat}`);
  const crowd = city.events.find((e) => e.kind === "protest");
  assert.ok(crowd?.at > 0);
  const file = JSON.parse(JSON.stringify(pack(town.world)));
  assert.equal(unpack(file).city.unrest.stage, city.unrest.stage);
  delete file.city.unrest;
  assert.equal(stingOf({ city: unpack(file).city }), 0, "an older town is used to its tax");
  assert.equal(town.fix("protest"), null);
  assert.ok(city.unrest.heat < 56);
  town.setTax(8, Zone.Home);
  town.step();
  assert.ok(town.news.some((q) => /cheer/.test(q.text)));
  for (let d = 0; d < 60; d++) town.step();
  assert.ok(city.unrest.stage < 3 && !city.events.some((e) => e.kind === "protest"));
  void hear;
});

test("everyday wishes: every world has its own, they can be granted, and they do not repeat", async () => {
  const { grants, itemFor, lacking, WISHES, wishesFor } = await import("../src/city/wishes.ts");
  const { accept, progress, thank, tellOf } = await import("../src/city/favours.ts");
  const { lineOf, stopOf } = await import("../src/world/route.ts");
  for (const r of [1, 2, 3, 4]) {
    const own = WISHES.filter((q) => q.realms?.includes(r));
    assert.ok(own.length >= 8, `world ${r} has ${own.length}`);
    for (const q of WISHES.filter((w) => !w.realms || w.realms.includes(r))) {
      const item = itemFor(q, r);
      assert.ok(cityItem(item) && grants(q.id, item.startsWith("line.") ? stopOf(lineOf(item)) : item), `${q.id} in world ${r}`);
    }
  }
  const town = begin();
  settle(town);
  const { city } = town;
  city.disasters = false;
  city.money = 90000;
  city.guide = -1;
  const seen = [];
  for (let d = 0; d < 700; d++) {
    town.step();
    for (const f of city.favours.list) if (f.wish && !seen.includes(f)) seen.push(f);
    if (d % 90 === 89) city.favours.list = [];
  }
  assert.ok(new Set(seen.map((f) => f.wish)).size >= 5, seen.map((f) => f.wish).join());
  assert.ok(lacking(town).length > 0 && wishesFor(town).length > 5);
  const f = { ...seen[0], done: false, from: 0, until: city.day + 100, id: 9999, wish: "flowers", want: 2 };
  city.favours.list = [f];
  const o = town.world.objects.find((q) => q.id === f.lot) ?? town.world.objects[0];
  f.at = town.tileOf(o);
  f.want = 99;
  f.from = progress(town, f);
  f.want = 2;
  assert.equal(progress(town, f), 0);
  for (let i = 0; i < 2; i++) town.world.objects.push({ id: 900000 + i, key: "decor.flowerbed", variant: 0, facing: 0, x: o.x + 2 + i, y: o.y + 3, mine: true });
  assert.equal(progress(town, f), 2);
  assert.equal(unpack(JSON.parse(JSON.stringify(pack(town.world)))).city.favours.list[0]?.wish, "flowers");
  assert.ok(tellOf(f).text.includes("flowers"));
  assert.equal(thank(town, 9999), null);
  void accept;
});

test("every festival has three wishes that any town can grant, and a plan outlasts a save", async () => {
  const { TASKS, tasksOf, itemsOf } = await import(src("joy/plans"));
  const { REVELS } = await import(src("joy/revels"));
  const { cityItem } = await import(src("city/rules"));
  const J = await import(src("joy/joy"));
  for (const r of REVELS) {
    assert.equal(TASKS[r.id]?.length, 3, r.id);
    for (const task of TASKS[r.id]) for (const rank of [0, 1, 3, 6]) {
      const items = itemsOf(task, r.realm, rank);
      for (const id of items) assert.ok(cityItem(id), `${r.id}: ${id}`);
      const card = cityItem(items.at(-1));
      assert.ok(card.rank <= rank && (!card.realm || card.realm === r.realm), `${r.id}: ${card.id} at rank ${rank}`);
    }
  }
  const world = makeIsland();
  const joy = J.joyOf(world);
  const at = 200 * world.size + 200;
  joy.plan = { id: "cosplay", at, done: [], told: true };
  assert.ok(tasksOf(world, 1, joy.plan, 0).every((q) => !q.done && q.have < q.want));
  world.objects.push({ id: 91000, key: "building.park", variant: 0, facing: 0, x: 204, y: 204, mine: true });
  const [park] = tasksOf(world, 1, joy.plan, 0);
  assert.equal(park.have, park.want);
  Object.assign(joy.plan, { done: [0] });
  joy.stars.cosplay = 2;
  const again = unpack(JSON.parse(JSON.stringify(pack(world)))).joy;
  assert.deepEqual([again.plan, again.stars], [joy.plan, joy.stars]);
});

test("tracks climb over houses, tunnels join metros, and neither takes a tile away", async () => {
  const { canPlace } = await import(src("world/edit"));
  const R = await import(src("world/rails"));
  const world = makeIsland();
  const n = world.size;
  const { Mat } = await import(src("world/types"));
  world.mat.fill(Mat.Grass);
  world.level.fill(1);
  const [x, y] = [100, 100];
  world.objects = [];
  let id = 1;
  const put = (key, a, b) => { const o = { key, variant: 0, facing: 0, x: a, y: b }; const v = canPlace(world, o); if (v.ok) world.objects.push({ ...o, id: id++, mine: true }); return v.ok; };
  assert.ok(put("dining.1.ramen", x + 8, y + 3));
  for (let i = 0; i < 14; i++) assert.ok(put(i < 2 || i > 11 ? "rail.1" : "rail.1.span", x + i + 0.5, y + 1.5), `tile ${i}`);
  assert.ok(!put("rail.1.span", x + 7.5, y + 1.5), "not twice");
  const tracks = R.tracksOf(world);
  const steps = Array.from({ length: 14 }, (_, i) => tracks.get((y + 1) * n + x + i));
  assert.deepEqual(steps, [0, 0, 1, 2, 3, 3, 3, 3, 3, 3, 2, 1, 0, 0]);
  const heights = Array.from({ length: 13 * 4 }, (_, i) => R.railAt(tracks, (y + 1) * n + x + Math.floor(i / 4), (y + 1) * n + x + Math.floor(i / 4) + 1, (i % 4) / 4));
  heights.slice(1).forEach((h, i) => assert.ok(Math.abs(h - heights[i]) < 6, "no jumps"));
  // A house may still be built below the track, but nothing taller.
  assert.ok(put("decor.lantern", x + 3.5, y + 1.5));
  assert.equal(R.linkedMetros(world).size, 0);
  assert.ok(put("transit.1.metro", x + 2, y + 5 - 1) && put("transit.1.metro", x + 13, y + 4));
  assert.equal(R.linkedMetros(world).size, 0);
  for (let i = 1; i < 12; i++) assert.ok(put("rail.1.tube", x + i + 0.5, y + 3.5));
  assert.equal(R.linkedMetros(world).size, 2);
  const again = unpack(JSON.parse(JSON.stringify(pack(world))));
  assert.equal(R.linkedMetros(again).size, 2);
  assert.deepEqual([...R.tracksOf(again)].sort(), [...tracks].sort());
});

test("a line joins all its stops in one go, cuts corners and stands on few pillars", async () => {
  const R = await import(src("world/rails"));
  const { lineOf, layLine } = await import(src("world/route"));
  const { Mat } = await import(src("world/types"));
  for (const kind of ["train", "ground"]) {
    const world = makeIsland();
    const n = world.size;
    world.mat.fill(Mat.Grass);
    world.level.fill(1);
    world.objects = [];
    const laid = layLine(world, lineOf(`line.1.${kind}`), [[80, 80], [110, 95], [140, 80]].map(([x, y]) => y * n + x), () => false);
    assert.ok(!laid.why, `${kind}: ${laid.why}`);
    assert.equal(laid.add.filter((o) => /station|halt/.test(o.key)).length, 3, kind);
    laid.add.forEach((o, i) => world.objects.push({ ...o, id: i + 1, mine: true }));
    const tracks = R.tracksOf(world);
    const looks = world.objects.filter((o) => /^rail/.test(o.key)).map((o) => R.trackLook(world, tracks, new Set(), o));
    if (kind !== "ground") assert.ok(looks.filter((v) => (v & 16) !== 0).length <= tracks.size / 6 + 8, `${kind}: too many pillars`);
    // Every tile of the line hangs together.
    const seen = new Set([[...tracks.keys()][0]]);
    for (const k of seen) for (const d of [1, -1, n, -n]) if (tracks.has(k + d)) seen.add(k + d);
    assert.equal(seen.size, tracks.size, `${kind}: in one piece`);
    assert.ok(tracks.size < 140, `${kind}: ${tracks.size} tiles`);
  }
});

test("every kind of work has a tax of its own, and older towns keep what they had", async () => {
  const { LEVY_NAMES, yieldOf, CITY_ITEMS, cityItem } = await import(src("city/rules"));
  const { town } = { town: begin() };
  settle(town);
  town.city.shopTax = 12;
  town.city.workTax = 8;
  town.setTax(17, "Restaurants");
  assert.deepEqual([town.city.rates.Restaurants, town.city.rates.Farms, town.city.shopTax], [17, 10, 12]);
  const file = JSON.parse(JSON.stringify(pack(town.world)));
  assert.equal(unpack(file).city.rates.Restaurants, 17);
  delete file.city.rates;
  const old = unpack(file).city.rates;
  assert.deepEqual([old.Restaurants, old.Farms, old["Harbours, tolls and visitors"]], [12, 8, 10]);
  file.city.rates = { Restaurants: 9e9, Farms: "x" };
  assert.doesNotThrow(() => { try { const r = unpack(file).city.rates; assert.ok(r.Restaurants <= 25); } catch (e) { if (e.name === "AssertionError") throw e; } });
  town.setTax(6);
  assert.ok(LEVY_NAMES.every((q) => town.city.rates[q] === 6) && town.city.tax === 6);
  assert.equal(yieldOf(10), 1);
  assert.ok(yieldOf(15) > yieldOf(10) && yieldOf(25) < yieldOf(15) && yieldOf(0) === 0);
  assert.ok(!CITY_ITEMS.some((i) => /^line\.\d\.fast$/.test(i.id)) && cityItem("rail.1.fast").old, "the fast train is off the shelves");
});

test("a card shows what will stand there in this age, and a dirt road stays one", async () => {
  const { cardNow } = await import(src("city/eras"));
  assert.equal(cardNow("ground.path", 4).label, undefined);
  assert.ok(cardNow("ground.flag", 4).label);
  assert.notDeepEqual(cardNow("decor.well", 4), cardNow("decor.well", 0));
});

test("every lesson and mission asks for things that exist, in every world", async () => {
  const { LESSONS, lessonsOf, forWorld } = await import(src("city/lessons"));
  const { QUESTS } = await import(src("city/guide"));
  const { cityItem } = await import(src("city/rules"));
  assert.equal(new Set(QUESTS.map((q) => q.id)).size, QUESTS.length);
  for (const r of [1, 2, 3, 4]) {
    assert.ok(lessonsOf(r).length >= 15);
    assert.ok(QUESTS.filter((q) => q.fun && q.world === r).length >= 20);
    for (const l of lessonsOf(r)) for (const s of l.steps) {
      if (!s.item) { assert.ok(s.open, l.id); continue; }
      const card = cityItem(forWorld(s.item, r));
      assert.ok(card && card.rank <= l.rank && (!card.realm || card.realm === r), `${l.id}: ${s.item}`);
    }
  }
  for (const q of QUESTS) if (q.item && q.fun) assert.equal(cityItem(q.item)?.realm ?? q.world, q.world, q.id);
  const t = begin();
  for (const q of QUESTS) assert.ok(q.have(t) >= 0, q.id);
  t.city.rank = 2;
  for (const l of LESSONS) for (const s of l.steps) assert.ok(s.have(t, 1) >= 0, l.id);
  t.learn("treats");
  t.world.objects.push({ id: 95000, key: "dining.1.cart", variant: 0, facing: 0, x: 200, y: 200, mine: true });
  t.stale = true;
  t.teach();
  assert.equal(t.lesson().at, 1);
  t.world.objects.push({ id: 95001, key: "dining.1.icecream", variant: 0, facing: 0, x: 204, y: 200, mine: true }, { id: 95002, key: "dining.1.bento", variant: 0, facing: 0, x: 208, y: 200, mine: true });
  const { money } = t.city;
  t.stale = true;
  t.teach();
  assert.ok(t.city.lessons.has("treats.1") && !t.city.lesson && t.city.money === money + 400 && t.prize.goods.length === 3);
});

test("crops are sown like a zone, feed the town, and a great zoo is one place with many animals", async () => {
  const { shelf } = await import("../src/art/catalog.ts");
  const { beasts } = await import("../src/city/lessons.ts");
  const { WISHES } = await import("../src/city/wishes.ts");
  assert.equal(new Set(WISHES.map((q) => q.id)).size, WISHES.length);
  assert.ok(!shelf("Japanese", "Zoo").some((i) => /pen\d/.test(i.id)) && cityItem("zoo.1.pen1"), "old pens still work but are on no shelf");
  const town = begin();
  const { city, world, n } = town;
  city.money = 90000;
  city.rank = 6;
  const at = (x, y, w, d) => Array.from({ length: w * d }, (_, i) => (y + Math.floor(i / w)) * n + x + (i % w));
  const flat = (w, d) => {
    for (let y = 8; y < n - 8 - d; y++) for (let x = 8; x < n - 8 - w; x++) {
      const t = at(x, y, w, d);
      if (town.offerField("crop.1.carrot", t).deal?.add.length === t.length && t.every((k) => world.level[k] === world.level[t[0]])) return [x, y];
    }
  };
  const [x, y] = flat(6, 5);
  const field = at(x, y, 6, 5);
  const before = town.usual;
  const o = town.offerField("crop.1.carrot", field);
  assert.equal(o.cost, 30 * cityItem("crop.1.carrot").price);
  assert.equal(town.buy(town.name(o.deal)), null);
  town.census(1);
  assert.equal(town.beds, 30);
  assert.ok(town.usual > before + 80, `${before} ${town.usual}`);
  assert.equal(town.offerField("crop.1.carrot", field).ok, false);
  // Another crop takes the place of the first, and a second kind makes all beds give more.
  assert.equal(town.buy(town.name(town.offerField("crop.1.melon", at(x, y, 6, 1)).deal)), null);
  town.census(1);
  assert.deepEqual([town.beds, town.crops], [30, 2]);
  assert.ok(town.greens > 120);
  assert.equal(town.offerField("crop.2.melon", at(x, y, 2, 2)).ok, false);
  const back = unpack(JSON.parse(JSON.stringify(pack(world))));
  assert.equal(back.objects.filter((q) => q.key.startsWith("crop.")).length, 30);
  assert.equal(town.buy(town.offerClear(world.objects.filter((q) => q.key.startsWith("crop.")), field).deal), null);
  const [zx, zy] = flat(14, 12) ?? [];
  if (zx) {
    // A safari park comes with Showa.
    const early = town.offerThing({ key: "zoo.1.safari", variant: 0, facing: 0, x: zx + 14, y: zy + 12, mine: true });
    assert.deepEqual([early.ok, early.why], [false, "A later age brings this"]);
    city.eras = [0, 0];
    const z = town.offerThing({ key: "zoo.1.safari", variant: 0, facing: 0, x: zx + 14, y: zy + 12, mine: true });
    assert.ok(z.ok, z.why);
    assert.equal(town.buy(town.name(z.deal)), null);
    assert.equal(beasts(town, 1), 8);
    // Nothing fits into the far corner of it any more.
    assert.equal(town.offerThing({ key: "decor.bench", variant: 0, facing: 0, x: zx + 0.5, y: zy + 0.5, mine: true }).ok, false);
    assert.equal(town.offerThing({ key: "zoo.1.zoo", variant: 0, facing: 0, x: zx + 14 + 7, y: zy + 12, mine: true }).ok, false);
  } else assert.fail("no room for a safari park");
});

test("every age unlocks things, older saves keep their future, and the towers of all worlds are drawn", async () => {
  const { eraOf } = await import(src("city/rules"));
  const { EPOCHS, LAST } = await import(src("city/eras"));
  const { CITY_ITEMS } = await import(src("city/rules"));
  const { getSprite, defOf } = await import(src("art/registry"));
  assert.equal(EPOCHS.length, LAST + 1);
  assert.deepEqual([EPOCHS[4].name, EPOCHS[4].years, EPOCHS[5].name], ["Reiwa", "2019 to 2026", "The Future"]);
  for (let era = 1; era <= LAST; era++) assert.ok(CITY_ITEMS.filter((i) => i.era === era).length >= 10, `age ${era}`);
  // Only Japan knows ages.
  assert.ok(CITY_ITEMS.every((i) => !i.era || !i.realm || i.realm === 1));
  assert.equal(eraOf("tower.1.needle"), 5);
  const town = begin();
  Object.assign(town.city, { rank: 7, money: 1e7 });
  for (const era of [0, 1, 2, 3, 4, 5]) {
    town.city.eras = Array(era).fill(0);
    for (const i of CITY_ITEMS) if (i.era) assert.equal(town.reached(i.id), i.era <= era, i.id);
    assert.ok(town.quests().every((q) => town.reached(q.item)));
  }
  const old = pack(unpack(structuredClone(island)));
  delete old.ages;
  old.keys.push("ages.4.house", "people.ride4", "ages.3.house");
  const q = old.keys.length;
  old.objects.push(q - 3, 0, 0, 6000, 6000, 1, q - 2, 0, 0, 6550, 6550, 1, q - 1, 0, 0, 7000, 7000, 1);
  assert.deepEqual(unpack(structuredClone(old)).objects.slice(-3).map((o) => o.key), ["ages.5.house", "people.ride5", "ages.3.house"]);
  assert.deepEqual(unpack({ ...old, ages: 5 }).objects.slice(-3).map((o) => o.key), ["ages.4.house", "people.ride4", "ages.3.house"]);
  for (const i of CITY_ITEMS) if (/^(tower|street)\./.test(i.id)) {
    const d = defOf(i.id);
    const s = getSprite(i.id, 1, 1);
    const f = s.frames[0];
    assert.ok(f.w > 8 && f.h > 12, i.id);
    assert.ok(d.size[0] * d.size[1] >= 1);
  }
});

test("offices, drivers and airfields give work and tax, count for missions, and can be made better in one go", async () => {
  const { siteFor } = { siteFor: (t, k, at) => t.siteFor(k, at) };
  const { uplift, upgradesOf, restPrice } = await import("../src/city/upgrades.ts");
  const { workOf, SERVICES } = await import("../src/city/rules.ts");
  const town = begin();
  settle(town);
  const { city } = town;
  city.disasters = false;
  city.rank = 6;
  city.eras = Array(5).fill(0);
  city.money = 900000;
  for (const r of [1, 2, 3, 4]) for (const k of ["job", "care", "air"]) assert.ok(Object.keys(SERVICES).filter((q) => q.startsWith(`${k}.${r}.`)).length >= 8, `${k} ${r}`);
  assert.ok(workOf("job.1.office").n > 10 && workOf("dining.1.sushi").n > 0);
  live(town, 40);
  const before = town.budget().jobs;
  const from = town.tileOf(town.world.objects.find((o) => city.lots.has(o.id)));
  for (const key of ["job.1.office", "job.1.taxi", "dining.1.ramen", "air.1.kites"]) {
    const spot = siteFor(town, key, from);
    assert.ok(spot, `${key} finds a free place`);
    const offer = town.offerThing({ key, variant: 0, facing: 0, x: spot.x, y: spot.y, mine: true });
    assert.ok(offer.ok, `${key}: ${offer.why}`);
    assert.equal(town.buy(town.name(offer.deal)), null);
  }
  live(town, 20);
  const b = town.budget();
  assert.ok(b.jobs > before && b.paths.length > 0, `jobs ${b.jobs}`);
  const mine = upgradesOf(town).filter((u) => u.key === "job.1.office");
  const [was, price] = [city.money, restPrice(mine)];
  assert.deepEqual(uplift(town, mine.map((u) => u.id)), { steps: 4, sum: price });
  assert.equal(city.money, was - price);
});

test("no two cards of a shelf look the same or share a name, in any age", async () => {
  const { cardNow } = await import(src("city/eras"));
  const { CITY_ITEMS } = await import(src("city/rules"));
  for (let age = 0; age < 6; age++) {
    const seen = new Map();
    for (const i of CITY_ITEMS) {
      if (i.old || (i.realm && i.realm !== 1)) continue;
      const card = cardNow(i.id, age);
      // A wide street is paved like a narrow one.
      for (const mark of [...(i.id.startsWith("ground.") ? [] : [`${i.tab}/${card.face}`]), `${i.tab}/${card.label ?? i.label}`]) {
        assert.ok(!seen.has(mark), `age ${age}: ${i.id} and ${seen.get(mark)} are both ${mark}`);
        seen.set(mark, i.id);
      }
    }
  }
});

test("a platform lies on water, carries roads, zones and buildings, and gives the water back", () => {
  const town = begin();
  town.city.money = 1e6;
  town.city.rank = 6;
  const { mat, level } = town.world;
  // The nearest open water to the first road, 12 by 9 tiles.
  const [cx, cy] = [118 + SX, 132 + SY];
  let spot = null;
  for (let y = 8; y < N - 20; y++)
    for (let x = 8; x < N - 20; x++) {
      const far = Math.hypot(x - cx, y - cy);
      if (spot && far >= spot[2]) continue;
      let wet = true;
      for (let b = 0; b < 9 && wet; b++) for (let a = 0; a < 12 && wet; a++) wet = [Mat.Water, Mat.Fresh].includes(mat[(y + b) * N + x + a]);
      if (wet) spot = [x, y, far];
    }
  assert.ok(spot);
  const [x0, y0] = spot;
  const box = (a0, b0, a1, b1) => rect(x0 + a0 - SX, y0 + b0 - SY, x0 + a1 - SX, y0 + b1 - SY);
  const all = box(1, 1, 10, 7);
  const before = all.map((k) => [mat[k], level[k]]);
  assert.equal(town.offerGround("ground.deck", rect(119, 125, 121, 127), 1).why, "Needs water");
  const deck = buy(town, town.offerGround("ground.deck", all, 0));
  assert.ok(all.every((k) => mat[k] === Mat.Deck));
  assert.equal(deck.tiles.length, 70);
  // A road across it is one of planks, and goes away again without a hole.
  buy(town, town.offerGround("ground.path", box(1, 4, 10, 4), 0));
  assert.ok(box(1, 4, 10, 4).every((k) => mat[k] === Mat.Board));
  buy(town, town.offerZone("zone.home", box(1, 1, 5, 3)));
  buy(town, town.offerThing({ key: "building.clinic", variant: 0, facing: 0, x: x0 + 9, y: y0 + 4, mine: true }));
  buy(town, town.offerThing({ key: "decor.well", variant: 0, facing: 0, x: x0 + 3.5, y: y0 + 5.5, mine: true }));
  assert.equal(town.offerGround("ground.grass", box(1, 7, 10, 7), 0).ok, false);
  live(town, 20);
  // Saved and opened again it is the same.
  const again = unpack(pack(town.world));
  assert.ok(all.every((k) => again.mat[k] === mat[k]));
  buy(town, town.offerClear([], box(1, 4, 10, 4)));
  assert.ok(box(2, 4, 9, 4).every((k) => mat[k] === Mat.Deck));
  const things = town.world.objects.filter((o) => o.x > x0 && o.x < x0 + 12 && o.y > y0 && o.y < y0 + 9 && !o.key.startsWith("people."));
  assert.ok(things.length >= 2);
  buy(town, town.offerClear(things, []));
  buy(town, town.offerClear([], all));
  assert.deepEqual(all.map((k) => [mat[k], level[k]]), before);
  assert.ok(all.every((k) => !town.city.zones[k]));
});

test("piers, harbours and bridges begin at land, and floating things need not", async () => {
  const { canPlace, applyEdit, shapeGround, tilesUnder } = await import(src("world/edit"));
  const { fromShore, touchesLand } = await import(src("world/ashore"));
  const { berth } = await import(src("world/pier"));
  const { ITEMS } = await import(src("art/catalog"));
  const n = 64;
  const world = { size: n, mat: new Uint8Array(n * n).fill(Mat.Water), level: new Uint8Array(n * n), objects: [], taken: new Uint8Array(n * n) };
  const deck = [];
  for (let y = 30; y < 36; y++) for (let x = 20; x < 32; x++) deck.push(y * n + x);
  applyEdit(world, shapeGround(world, { op: "paint", mat: Mat.Deck }, deck, 0));
  const keys = ITEMS.filter((i) => ["any", "water"].includes(i.footing) && fromShore(i.id)).map((i) => i.id);
  assert.ok(keys.length >= 40);
  for (const key of keys) {
    const far = { key, variant: 0, facing: 0, x: 50.5 | 0, y: 50 };
    assert.equal(canPlace(world, far).why, "Has to touch land, a platform or a bridge", key);
    // Near the edge of the platform the pointer pulls it there.
    const spot = berth(world, { key, variant: 0, facing: 0, x: 28, y: 42 }, 26.5, 39.5, (s) => canPlace(world, s));
    assert.ok(canPlace(world, spot).ok, key);
    assert.ok(touchesLand(world, tilesUnder(world, spot)), key);
  }
  for (const key of ["decor.boat", "tide.1.buoy", "tide.1.trader", "nature.lotus"]) assert.ok(canPlace(world, { key, variant: 0, facing: 0, x: 50, y: 50 }).ok, key);
  // Planks go on from planks, and the ground they hang on cannot be taken away.
  const jetty = { id: 1, ...berth(world, { key: "building.jetty", variant: 0, facing: 0, x: 28, y: 40 }, 26.5, 38.5, (s) => canPlace(world, s)) };
  world.objects.push(jetty);
  const wipe = shapeGround(world, { op: "water" }, deck, 0);
  assert.ok(wipe.tiles.length > 0 && wipe.tiles.length < deck.length);
  applyEdit(world, wipe);
  assert.ok(touchesLand(world, tilesUnder(world, jetty)));
});
