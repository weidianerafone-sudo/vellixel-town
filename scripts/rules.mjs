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
const { RANKS, SERVICES } = await import(src("city/rules"));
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

test("each month closes with a report that adds up", () => {
  const town = begin();
  settle(town);
  const start = town.city.money;
  live(town, 365);
  const { reports } = town.city;
  assert.equal(reports.length, 12);
  const sum = reports.reduce((s, r) => s + r.homes + r.shops + r.works - r.services - r.roads - r.fields - r.office, 0);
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

test("each disaster comes, is told, and can be treated", () => {
  const seen = new Set();
  for (let seed = 1; seed <= 3; seed++) {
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
    assert.equal(calm.city.events.length, 0);
  }
  assert.equal(calm.holdFeast(), null);
  assert.equal(calm.city.events[0].kind, "festival");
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

for (const seed of [1, 2, 3].slice(0, Number(process.env.SEEDS ?? 3)))
  test(`an ordinary player builds the castle (seed ${seed})`, () => {
    const r = play(seed * 7919, 9, "fair");
    assert.ok(r.town.city.rank >= 4, `ranks ${r.ranks}`);
    assert.equal(r.debt, 0);
    assert.ok(r.town.city.money < 90000, `money ${r.town.city.money}`);
    for (let i = 2; i < r.ranks.length; i++) assert.ok(r.ranks[i] >= r.ranks[i - 1]);
  });
