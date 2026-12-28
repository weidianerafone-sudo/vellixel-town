// The platform on water: its card, laying it, and what stands on it.
// node scripts/deck.mjs laptop|phone [folder for pictures]   (BASE=url, FILES=folder of big.json)
import { mkdirSync } from "node:fs";
import { launch, lookAt, open, opened, problems, sweep } from "./_lib.mjs";
const [size = "laptop", shots] = process.argv.slice(2);
if (shots) mkdirSync(shots, { recursive: true });
const browser = await launch();
let bad = 0;
const check = (name, ok, more = "") => {
  if (!ok) bad++;
  console.log(`${ok ? "ok  " : "FAIL"} ${size}: ${name} ${ok ? "" : JSON.stringify(more)}`);
};
const page = await open(browser, size, "&test");
const shot = (n) => shots && page.screenshot({ path: `${shots}/deck-${size}-${n}.png` });
await page.locator('input[type="file"]').first().setInputFiles(`${process.env.FILES ?? "/tmp"}/big.json`);
await page.waitForFunction(() => window.vellixel.game.world?.city && window.vellixel.state.getState().town?.pop > 100, null, { timeout: 40000 });
await opened(page);
await page.evaluate(() => window.vellixel.state.getState().set({ panel: null, welcome: false, speed: 1, zoom: 2 }));
const done = await page.evaluate(() => {
  const { game } = window.vellixel;
  const t = game.mayor.town;
  Object.assign(t.city, { guide: -1, disasters: false, money: 900000, rank: 6 });
  const { mat, size: n } = t.world;
  const wet = (k) => mat[k] === 0 || mat[k] === t.world.mat[5 * n + 5];
  // Open sea next to a road.
  const road = [...mat.keys()].filter((k) => t.isRoadAt(k));
  let best = null;
  for (let y = 10; y < n - 26; y += 2)
    for (let x = 10; x < n - 26; x += 2) {
      let ok = true;
      for (let b = 0; b < 14 && ok; b++) for (let a = 0; a < 16 && ok; a++) ok = wet((y + b) * n + x + a);
      if (!ok) continue;
      const far = Math.min(...road.map((k) => Math.hypot((k % n) - x - 8, Math.floor(k / n) - y - 7)));
      if (!best || far < best[2]) best = [x, y, far];
    }
  const [x0, y0] = best;
  const box = (a0, b0, a1, b1) => { const o = []; for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) o.push((y0 + b) * n + x0 + a); return o; };
  const said = [];
  const buy = (what, o) => said.push([what, o.ok ? (t.buy(t.name(o.deal)) ?? "") : o.why]);
  const thing = (key, x, y) => buy(key, t.offerThing({ key, variant: 0, facing: 0, x: x0 + x, y: y0 + y, mine: true }));
  buy("deck", t.offerGround("ground.deck", box(1, 1, 14, 12), 0));
  buy("road", t.offerGround("ground.path", box(1, 6, 14, 6), 0));
  buy("zone", t.offerZone("zone.home", box(1, 7, 7, 9)));
  thing("building.clinic", 4, 6); thing("building.school", 9, 6); thing("decor.well", 9.5, 7.5); thing("tree.sakura", 10.5, 8.5); thing("light.street", 12.5, 10.5);
  game.mayor.touch(); game.visit(x0 + 8, y0 + 7, 20);
  return { said, at: [x0, y0], decks: box(1, 1, 14, 12).filter((k) => !wet(k)).length };
});
console.log(JSON.stringify(done));
check("the platform lies on the sea", done.decks === 168, done);
check("everything could be put on it", done.said.every(([, w]) => !w), done.said);
await page.waitForTimeout(2500);
await shot("things");
const press = async (l) => { await (size === "laptop" ? l.click() : l.tap()); await page.waitForTimeout(400); };
await press(page.locator('nav [data-opens="inventory"]').first());
await press(page.locator("#tab-Roads"));
const card = page.locator('#cards [data-item="ground.deck"]');
check("the card is in the shelf of roads", (await card.count()) > 0);
await card.scrollIntoViewIfNeeded();
await page.waitForTimeout(700);
await shot("card");
await press(card);
check("a press picks it", (await page.evaluate(() => JSON.stringify(window.vellixel.state.getState()))).includes('"ground.deck"'));
// A drag over the sea spreads it as a rectangle.
const [X, Y] = [done.at[0] - 72, done.at[1] - 52];
await lookAt(page, X + 5, Y - 4, 1);
await sweep(page, [X + 3, Y - 6], [X + 6, Y - 4], size !== "laptop");
await page.waitForTimeout(900);
await shot("drag");
const laid = await page.evaluate(([x, y]) => { const w = window.vellixel.game.world; const deck = w.mat[(y + 11) * w.size + x + 9]; let c = 0; for (let b = -9; b < 0; b++) for (let a = 0; a < 10; a++) c += w.mat[(y + b) * w.size + x + a] === deck ? 1 : 0; return c; }, done.at);
check("a drag lays a rectangle", laid === 12, laid);
// A ferry pier held over open water goes to the edge of the platform; far out it is refused.
await page.evaluate(() => window.vellixel.state.getState().set({ item: "tide.1.ferry", panel: null, zoom: 2 }));
const put = async (x, y) => {
  await lookAt(page, X + x, Y + y, 2);
  const p = { x: (await page.viewportSize()).width / 2, y: (await page.viewportSize()).height / 2 };
  if (size === "laptop") { await page.mouse.move(p.x - 3, p.y); await page.mouse.move(p.x, p.y); await page.mouse.click(p.x, p.y); } else await page.touchscreen.tap(p.x, p.y);
  await page.waitForTimeout(600);
  await shot(`ferry-${x}`);
  return page.evaluate(() => { const s = window.vellixel.state.getState(); return JSON.stringify({ draft: s.draft, hint: document.body.innerText.includes("Harus menempel ke daratan") }); });
};
const out = await put(18, -136);
check("far out it says why not", out.includes('"hint":true'), out);
await page.evaluate(() => window.vellixel.state.getState().set({ item: null, draft: null }));
await page.evaluate(() => window.vellixel.state.getState().set({ item: "tide.1.ferry" }));
const close = await put(17, 5);
check("near the platform it moors", !close.includes('"hint":true'), close);
check("no errors", !problems.length, problems);
await browser.close();
process.exit(bad ? 1 : 0);
