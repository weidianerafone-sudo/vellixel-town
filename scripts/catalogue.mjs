// Workshops, trade ships, people of note, the chronicle with its album and names, keepsakes, and moving a building.
// node scripts/catalogue.mjs laptop|phone|small|side [folder for pictures]   (BASE=url, FILES=folder of big.json)
import { mkdirSync } from "node:fs";
import { launch, open, opened, problems, SIZES } from "./_lib.mjs";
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
const shot = (n) => shots && page.screenshot({ path: `${shots}/catalogue-${size}-${n}.png` });
const set = (s) => page.evaluate((s) => window.vellixel.state.getState().set(s), s);
const view = (f) => page.evaluate((f) => f.split(".").reduce((v, k) => v?.[k], window.vellixel.state.getState()), f);
const town = (f, arg) => page.evaluate(new Function("a", `const { game } = window.vellixel; return (${f})(game.mayor.town, a, game);`), arg);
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

await page.locator('input[type="file"]').first().setInputFiles(`${process.env.FILES ?? "/tmp"}/big.json`);
await page.waitForFunction(() => window.vellixel.game.world?.city && window.vellixel.state.getState().town?.pop > 100, null, { timeout: 40000 });
await opened(page);
await town("(t) => { t.city.guide = -1; t.city.disasters = false; t.city.money = 90000; t.city.rank = 6; t.city.events = []; t.city.day = 360 + 30 * 2 + 9; t.city.market.rest = 1e6; window.vellixel.game.mayor.touch(); }");
await set({ panel: null, welcome: false, promoted: null, speed: 1, zoom: 2, hour: 11, flow: false, scene: null });
await page.waitForTimeout(700);

// A row of workshops on open ground.
const at = await town(`(t, a, game) => {
  const n = t.n;
  const from = t.trips[0][t.trips[0].length >> 1];
  let best = -1, far = 1e9;
  for (let k = n * 8; k < n * (n - 20); k++) {
    let ok = true;
    for (let b = 0; b < 11 && ok; b++) for (let c = 0; c < 17 && ok; c++) { const q = k + c + b * n; ok = t.canWalk(q) && !t.isWayAt(q) && !t.full[q] && t.world.level[q] === t.world.level[k]; }
    const d = Math.hypot((k % n) - (from % n), Math.floor(k / n) - Math.floor(from / n));
    if (ok && d < far) [best, far] = [k, d];
  }
  const [x, y] = [best % n, Math.floor(best / n)];
  const add = ["lumber", "quarry", "kiln", "tea", "smith", "brew"].map((q, i) => ({ id: 1e6 + i, key: "craft.1." + q, variant: 0, facing: 0, x: x + 5 + (i % 3) * 5, y: y + 5 + Math.floor(i / 3) * 5, mine: true }));
  t.commit({ tiles: [], add, remove: [] });
  t.stale = true;
  t.fresh();
  game.goTo(best + 8 + n * 5);
  return best;
}`);
check("open ground for the workshops", at > 0);
await page.waitForTimeout(1500);
await shot("workshops");
await town("(t) => { for (const q of ['timber', 'stone', 'tea', 'pottery']) t.city.market.stock[q] = 30; }");
await set({ selected: { id: 1000000, label: "" } });
await page.waitForTimeout(500);
check("the card tells what is made", (await page.locator("[data-duty]").allInnerTexts()).some((q) => /Membuat \d+ Kayu/i.test(q)), await page.locator("[data-duty]").allInnerTexts());
await fits("workshop-card");

// Moving it: take it up, put it down two tiles further, press the tick.
const was = await town("(t) => { const o = t.world.objects.find((q) => q.id === 1000000); return [o.x, o.y]; }");
await town("(t) => t.city.names.set(1000000, 'Hutan')");
await press(page.locator("[data-move]"));
check("the bar with the tick shows", await page.locator('[data-do="yes"]').isVisible());
check("nothing more of the same can follow", (await page.locator('[data-do="again"]').count()) === 0);
const spot = await page.evaluate(([x, y]) => { const { game } = window.vellixel; const p = game.cornerAt(x, y - 0.6); const k = game.cam.scale / devicePixelRatio; return [(p.x - game.cam.left) * k, (p.y - game.cam.top) * k]; }, [was[0] - 1, was[1] + 0]);
const goal = await page.evaluate(([x, y]) => { const { game } = window.vellixel; const p = game.cornerAt(x, y); const k = game.cam.scale / devicePixelRatio; return [(p.x - game.cam.left) * k, (p.y - game.cam.top) * k]; }, [was[0] - 5, was[1] + 1]);
if (touch) await page.touchscreen.tap(...goal);
else await page.mouse.click(...goal);
await page.waitForTimeout(400);
await shot("moving");
const can = !(await page.locator('[data-do="yes"]').isDisabled());
if (!can) await town("(t, a, game) => { const b = game.editor; const p = game.cornerAt(...a); b.at = p; b.refresh(); }", [was[0], was[1]]);
await press(page.locator('[data-do="yes"]'));
const now = await town("(t) => { const o = t.world.objects.filter((q) => q.key === 'craft.1.lumber'); return [o.length, o[0]?.x, o[0]?.y, t.city.names.get(o[0]?.id)]; }");
check("it stands somewhere else and kept its name", now[0] === 1 && (now[1] !== was[0] || now[2] !== was[1]) && now[3] === "Hutan", { was, now, spot });
check("the hand is empty again", (await view("item")) === null);
await page.evaluate(() => window.vellixel.state.getState().send({ do: "undo" }));
await page.waitForTimeout(400);
check("undo brings it back", (await town("(t) => t.world.objects.find((q) => q.key === 'craft.1.lumber').x")) === was[0]);

// Trade.
await town("(t) => { t.city.market.rest = 0; t.city.market.ship = null; }");
await set({ speed: 3 });
await page.waitForFunction(() => window.vellixel.state.getState().town.market.ship, null, { timeout: 9000 }).catch(() => {});
await set({ speed: 0 });
check("a ship comes", !!(await view("town.market.ship")));
await town("(t) => { for (const w of t.city.market.ship.wants) t.city.market.stock[w.cargo] = 20; window.vellixel.game.mayor.touch(); }");
await page.waitForTimeout(500);
await shot("trader");
await press(page.locator("[data-trader] button"));
await fits("market");
const money = await view("town.money");
await press(page.locator("[data-ship-sell]").first());
await page.waitForTimeout(500);
check("selling to the ship pays", (await view("town.money")) > money);
const less = await view("town.money");
await press(page.locator("[data-local]:not([disabled])").first());
await page.waitForTimeout(500);
check("selling in town pays", (await view("town.money")) > less);
await press(page.locator("[data-auto]"));
await page.waitForTimeout(400);
check("it can sell by itself", (await view("town.market.auto")) === true);

// The hall leads to all of them.
await set({ panel: "hall" });
await fits("hall");
await press(page.locator('[data-room="circle"]'));
await fits("circle");
for (const id of ["artist", "chief", "pedlar"]) await press(page.locator(`[data-notable="${id}"] button`));
await page.waitForTimeout(500);
check("three people of note work here", (await view("town.circle.active.length")) === 3);
check("the fourth has to wait", await page.locator('[data-notable="monk"] button').isDisabled());
await set({ panel: null, speed: 1 });
await town("(t) => { t.sitting = true; t.news.push({ kind: 'good', rank: 3, text: 'This is now a {rank}! A gift of {n} mon and new buildings.', with: { rank: 'Merchant town', n: 3500 } }); }");
await page.waitForTimeout(900);
await set({ promoted: null });
await set({ panel: "annals" });
await page.waitForTimeout(400);
await press(page.locator('[data-part="history"]'));
check("history has the new rank", (await page.locator("[data-chronicle] ol li").count()) >= 2);
await fits("history");
await press(page.locator('[data-part="album"]'));
check("a photo and a print are in the album", (await page.locator('[data-page="rank"]').count()) >= 1 && (await page.locator('[data-page="art"]').count()) >= 1, await view("town.annals.album.length"));
await press(page.locator('[data-page="art"]').first());
await fits("album");
const size2 = await town("(t) => t.city.annals.album.map((p) => p.img.length)");
check("pictures are light", size2.every((q) => q < 16000 && q > 800), size2);
await press(page.locator('[data-part="names"]'));
await page.locator("[data-chronicle] form input").nth(1).fill("Asakusa");
await press(page.locator("[data-chronicle] form button").nth(1));
await page.locator("[data-chronicle] form input").nth(0).fill("Edo Baru");
await press(page.locator("[data-chronicle] form button").nth(0));
await page.waitForTimeout(500);
check("a place and the town have a name", (await view("town.annals.signs.0.name")) === "Asakusa" && (await view("town.annals.title")) === "Edo Baru");
await fits("names");
await press(page.locator('[data-part="keeps"]'));
await fits("keeps");
check("keepsakes that were not won stay locked", (await page.locator('[data-keep="koi"] button').isDisabled()));
await town("(t) => { t.city.quests.add('village'); }");
await set({ speed: 3, panel: null });
await page.waitForFunction(() => window.vellixel.state.getState().town.annals.keeps.includes("flag"), null, { timeout: 9000 }).catch(() => {});
await set({ speed: 1, panel: "annals", promoted: null });
await page.waitForTimeout(300);
await press(page.locator('[data-keep="flag"] button'));
check("a keepsake that was won can be built", (await view("item")) === "keep.1.flag", await view("item"));
await set({ item: null, panel: null });
await page.waitForTimeout(600);
check("the name stands on the island", (await page.locator("[data-sign]").count()) === 1);
await shot("sign");
await set({ panel: "stats" });
await fits("stats");
await set({ panel: null });

// The same panels in the dress of the other worlds.
for (const place of ["moon", "sky", "deep"]) {
  await town(`(t) => { t.city.place = "${place}"; window.vellixel.game.mayor.touch(); }`);
  for (const p of ["market", "circle", "annals"]) {
    await set({ panel: p, speed: 0 });
    await page.waitForTimeout(350);
    await fits(`${place}-${p}`);
  }
}
check("no complaints from the browser", !problems.length, problems.slice(0, 4));
await browser.close();
process.exit(bad ? 1 : 0);
