// People: bubbles, the buttons at the left, feelings, favours, bins, illness and funerals.
// node scripts/folk.mjs laptop|phone|small|side [folder for pictures]   (BASE=url, FILES=folder of big.json)
import { mkdirSync } from "node:fs";
import { launch, open, opened, problems, SIZES, reach } from "./_lib.mjs";
const [size = "laptop", shots] = process.argv.slice(2);
if (shots) mkdirSync(shots, { recursive: true });
const touch = size !== "laptop";
const browser = await launch();
let bad = 0;
const check = (name, ok, more = "") => {
  if (!ok) bad++;
  console.log(`${ok ? "ok  " : "FAIL"} ${size}: ${name} ${ok ? "" : JSON.stringify(more)}`);
};
const page = await open(browser, size, "&test");
const press = async (l) => {
  await l.scrollIntoViewIfNeeded();
  await (touch ? l.tap() : l.click());
  await page.waitForTimeout(250);
};
const shot = (n) => shots && page.screenshot({ path: `${shots}/folk-${size}-${n}.png` });
const view = (f) => page.evaluate((f) => f.split(".").reduce((v, k) => v?.[k], window.vellixel.state.getState()), f);
const set = (s) => page.evaluate((s) => window.vellixel.state.getState().set(s), s);
const fits = async (name) => {
  const wrong = await page.evaluate(([w, h, touch]) => {
    const p = document.querySelector("[data-open] section");
    if (!p) return ["no panel"];
    const r = p.getBoundingClientRect();
    const out = [];
    if (r.left < -1 || r.right > w + 1 || r.top < -1 || r.bottom > h + 1) out.push(["panel", r.left, r.top, r.right, r.bottom]);
    for (const b of p.querySelectorAll("button")) {
      const q = b.getBoundingClientRect();
      if (q.left < r.left - 1 || q.right > r.right + 1) out.push(["sticks out", b.textContent]);
      if (touch && (q.width < 40 || q.height < 40)) out.push(["small", b.textContent, q.width, q.height]);
      if (b.scrollWidth > b.clientWidth + 1) out.push(["cut", b.textContent]);
    }
    if (p.scrollWidth > p.clientWidth + 1) out.push(["wide", p.scrollWidth, p.clientWidth]);
    return out;
  }, [SIZES[size].width, SIZES[size].height, touch]);
  check(`${name} fits`, !wrong.length, wrong.slice(0, 5));
  await shot(name);
};
const life = (f, arg) => page.evaluate(new Function("a", `const { game } = window.vellixel; const town = game.mayor.town; return (${f})(town, a, game);`), arg);

await page.locator('input[type="file"]').first().setInputFiles(`${process.env.FILES ?? "/tmp"}/big.json`);
await page.waitForFunction(() => window.vellixel.game.world?.city && window.vellixel.state.getState().town?.pop > 100, null, { timeout: 40000 });
await opened(page);
await set({ panel: null, welcome: false, speed: 1, zoom: 2 });
await life("(t) => { t.city.guide = -1; t.city.disasters = false; t.city.money = 90000; window.vellixel.game.mayor.touch(); }");
await page.waitForTimeout(600);

// The column at the left.
const side = page.locator('nav[aria-label="Warga dan misi"]');
check("the buttons at the left", (await side.locator("button").count()) === (size === "laptop" ? 10 : 2), await side.locator("button").count());
const place = await page.evaluate(() => {
  const s = document.querySelector('nav[aria-label="Warga dan misi"]').getBoundingClientRect();
  const hit = [...document.querySelectorAll("header, [data-news] > *")].map((e) => e.getBoundingClientRect()).filter((r) => r.width && r.left < s.right - 1 && r.right > s.left + 1 && r.top < s.bottom - 1 && r.bottom > s.top + 1);
  return { left: s.left, top: s.top, bottom: s.bottom, hit: hit.map((r) => [r.left, r.top, r.right, r.bottom]) };
});
check("at the left, high up, and over nothing", place.left < 40 && place.top < innerHeightOf() * 0.35 && !place.hit.length && place.bottom < innerHeightOf(), place);
function innerHeightOf() {
  return SIZES[size].height;
}

// Bubbles.
const talk = () => page.evaluate(() => [...document.querySelectorAll(".vellixel-talk > div")].map((d) => ({ text: d.textContent, mood: d.dataset.mood })));
const seen = [];
for (let i = 0; i < 14; i++) {
  await page.waitForTimeout(500);
  seen.push(...(await talk()));
}
check("bubbles come up by themselves", seen.length > 5, seen.length);
check("some of them speak", seen.some((s) => s.text.length > 8), seen.slice(0, 4));
await shot("street");
// Somebody who is tapped answers.
const at = await page.evaluate(() => {
  const { game } = window.vellixel;
  window.vellixel.state.getState().set({ still: true });
  const z = game.cam.scale / devicePixelRatio;
  for (const [p, a] of game.passers) {
    if (!a.node.visible || p.gait !== "walk") continue;
    const w = { x: a.node.x + a.node.width / 2, y: a.node.y + a.node.height * 0.6 };
    const q = { x: (w.x - game.cam.left) * z, y: (w.y - game.cam.top) * z };
    if (q.x < 100 || q.x > innerWidth - 100 || q.y < innerHeight * 0.35 || q.y > innerHeight * 0.7) continue;
    if (document.elementFromPoint(q.x, q.y)?.hasAttribute("data-island") && game.objectAt(w) === undefined) return q;
  }
  return null;
});
if (at) {
  await page.evaluate(() => window.vellixel.game.talk.clear());
  await (touch ? page.touchscreen.tap(at.x, at.y) : page.mouse.click(at.x, at.y));
  await page.waitForTimeout(200);
  check("a tap on somebody makes them speak", (await talk()).some((s) => s.text.length > 8), await talk());
} else console.log("note: nobody stood free to be tapped");
await set({ still: false });

// Feelings.
const openSide = async (id) => {
  await set({ panel: null, selected: null, item: null });
  await page.waitForTimeout(150);
  await press(await reach(page, id));
};
await openSide("mood");
await fits("mood");
check("wishes with what helps", (await page.locator("[data-wish]").count()) > 0);
const wish = page.locator("[data-wish]").filter({ has: page.getByRole("button", { name: "Bangun" }) }).first();
if (await wish.count()) {
  await press(wish.getByRole("button", { name: "Bangun" }));
  check("the wish puts the thing in hand", (await view("panel")) === "inventory" && !!(await view("item")), await view("item"));
}
await openSide("story");
await fits("story");
await openSide("quests");
await fits("quests");

// A lost pet, from the request to the thanks.
await life(`(t) => {
  const l = [...t.city.lots.values()].find((l) => l.zone === 1 && l.pop > 1);
  const at = t.tileOf(t.objects.get(l.id));
  t.city.favours.list = ["pet", "trees", "tale"].map((kind, i) => ({ id: 900 + i, kind, name: "Hana", face: "people.child", lot: l.id, at, from: 0, want: kind === "trees" ? 4 : 1, gift: 200, until: t.city.day + 150, on: false }));
}`);
await page.waitForTimeout(700);
await openSide("favours");
await fits("favours");
await press(page.locator('[data-favour="pet"] [data-accept]'));
await page.waitForTimeout(1500);
const pet = await life("(t, a, game) => { const f = t.city.favours.list.find((f) => f.kind === 'pet'); game.goTo(f.at); return f; }");
check("the pet hides on the island", pet.on && !pet.done);
// The view glides there; on a slow machine that takes a while.
for (let was = "", i = 0; i < 30; i++) {
  await page.waitForTimeout(400);
  const is = await life("(t, a, game) => [game.cam.x, game.cam.y].map(Math.round).join()");
  if (is === was) break;
  was = is;
}
// On a small screen the news lie over the middle.
await life("(t, a, game) => { game.cam.y -= game.cam.h * 0.18; }");
await page.waitForTimeout(300);
const petAt = await life(`(t, a, game) => {
  const e = [...game.passers].find(([p]) => p.gait === "pet");
  if (!e) return null;
  const z = game.cam.scale / devicePixelRatio;
  return { x: (e[1].node.x + 5 - game.cam.left) * z, y: (e[1].node.y + 5 - game.cam.top) * z };
}`);
check("and can be seen", !!petAt);
await shot("pet");
if (petAt) {
  await (touch ? page.touchscreen.tap(petAt.x, petAt.y) : page.mouse.click(petAt.x, petAt.y));
  await page.waitForTimeout(500);
}
check("a click finds it", await life("(t) => t.city.favours.list.some((f) => f.kind === 'pet' && f.done)"), petAt);
await openSide("favours");
const was = await life("(t) => t.city.favours.helped");
await press(page.locator('[data-favour="pet"] [data-thank]'));
check("thanks are taken", (await life("(t) => t.city.favours.helped")) === was + 1);

// Bins, a dump, a graveyard, and what goes on between them.
await set({ panel: null, speed: 3 });
const made = await life(`(t) => {
  const ids = {};
  t.city.rank = Math.max(t.city.rank, 3);
  const n = t.n;
  for (const [key, w, d] of [["building.dump", 4, 4], ["building.graveyard", 4, 4], ["building.funeral", 4, 3], ["building.clinic", 4, 4], ["building.school", 4, 4], ["decor.trashbin", 1, 1]]) {
    let left = key === "decor.trashbin" ? 8 : 1;
    const lots = [...t.city.lots.values()].map((l) => t.tileOf(t.objects.get(l.id)));
    look: for (const q of lots) for (let r = 2; r < 22; r += 2) for (let a = 0; a < 12; a++) {
      const x = (q % n) + Math.round(Math.cos(a) * r), y = Math.floor(q / n) + Math.round(Math.sin(a) * r);
      const spot = { key, variant: 0, facing: 0, x: w > 1 ? x + w / 2 + (w % 2 ? 0 : 0) : x + 0.5, y: d > 1 ? y + d / 2 : y + 0.5, mine: true };
      const o = t.offerThing(spot);
      if (!o.ok) continue;
      if (t.buy(t.name(o.deal)) !== null) continue;
      (ids[key] ??= []).push(t.world.objects.at(-1).id);
      if (--left) continue look;
      break look;
    }
  }
  t.fresh();
  for (const id of ids["decor.trashbin"] ?? []) t.city.life.bins.set(id, 100);
  t.city.life.dead = 6;
  for (const l of [...t.city.lots.values()].filter((l) => l.zone === 1).slice(0, 6)) { t.farewells.push(t.tileOf(t.objects.get(l.id))); t.city.life.ill.set(l.id, 3); t.city.life.trash.set(l.id, 90); }
  return ids;
}`);
check("everything found its place", Object.keys(made).length === 6, made);
const worn = await life("(t, ids, game) => game.actors.get(ids['decor.trashbin'][0]).worn === game.art.get({ key: 'decor.trashbin', variant: 0, facing: 0 })", made);
await life("(t, ids, game) => game.goTo(t.tileOf(t.objects.get(ids['building.dump'][0])))", made);
const kinds = new Set();
for (let i = 0; i < 24; i++) {
  await page.waitForTimeout(400);
  for (const k of await life("(t, a, game) => game.crowd.all.filter((p) => p.gait === 'errand').map((p) => p.key)")) kinds.add(k);
  if (i === 10) await shot("dump");
}
check("carts, doctors or mourners are on the roads", kinds.size > 0, [...kinds]);
const l = await life("(t) => ({ ...t.city.life, bins: 0, ill: 0, trash: 0 })");
check("rubbish was carried to the dump", l.hauled > 0 && l.dump > 0, l);
check("the dead were buried", l.graves > 0 && l.dead < 6, l);
check("the full bin looks different", !worn || (await life("(t, ids) => t.city.life.bins.get(ids['decor.trashbin'][0])", made)) < 60);
await life("(t, ids, game) => game.goTo(t.tileOf(t.objects.get(ids['building.graveyard'][0])))", made);
await page.waitForTimeout(1200);
await shot("graveyard");
for (const key of ["building.school", "building.clinic", "building.dump", "building.graveyard"]) {
  await page.evaluate((id) => window.vellixel.state.getState().set({ selected: { id, label: "" }, panel: null }), made[key][0]);
  await page.waitForTimeout(250);
  check(`${key} says what it does`, (await page.locator("[data-duty]").count()) > 0);
  await fits(key.slice(9));
}
const work = await life("(t) => [...t.city.lots.values()].find((l) => l.zone === 2 && l.pop > 1)?.id");
await page.evaluate((id) => window.vellixel.state.getState().set({ selected: { id, label: "" }, panel: null }), work);
await page.waitForTimeout(300);
check("a shop shows the pay", /upah \d+ mon/.test(await page.locator("[data-duty]").first().textContent()));
check("no complaints from the console", !problems.length, problems.slice(0, 5));
await browser.close();
console.log(bad ? `${bad} failed` : "all passed");
process.exit(bad ? 1 : 0);
