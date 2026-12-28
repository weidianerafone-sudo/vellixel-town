// Lessons of Kon and the missions for fun: node scripts/lessons.mjs <laptop|phone|small|side> [shots folder]   (BASE=url, FILES=folder with big.json)
import { launch, open, opened, problems } from "./_lib.mjs";
const [size = "laptop", shots] = process.argv.slice(2);
const touch = size !== "laptop";
const browser = await launch();
let bad = 0;
const check = (name, ok, extra = "") => (ok || bad++, console.log(ok ? "ok  " : "FAIL", `${size}: ${name}`, ok ? "" : JSON.stringify(extra)));
const page = await open(browser, size, "&test");
const shot = (n) => shots && page.screenshot({ path: `${shots}/lessons-${size}-${n}.png` });
const press = (l) => (touch ? l.tap() : l.click());
const wait = (ms = 400) => page.waitForTimeout(ms);
const state = (path) => page.evaluate((path) => path.split(".").reduce((o, k) => o?.[k], window.vellixel.state.getState()), path);
const set = (o) => page.evaluate((o) => window.vellixel.state.getState().set(o), o);
await page.locator('input[type="file"]').first().setInputFiles(`${process.env.FILES ?? "/tmp"}/big.json`);
/** Waits for something that a slow machine may take a while for. */
const until = async (f) => { for (let i = 0; i < 30 && !(await f()); i++) await wait(400); };
await page.waitForFunction(() => window.vellixel.state.getState().town?.pop > 100, null, { timeout: 40000 });
await opened(page);
await page.evaluate(() => { const { city } = window.vellixel.game.mayor.town; city.guide = -1; city.rank = 6; city.money = 1e6; city.eras = Array(5).fill(0); });
await set({ panel: null, welcome: false, speed: 0 });
await wait(900);
await press(page.locator('[data-opens="quests"]').first());
await wait();
const quests = await page.evaluate(() => window.vellixel.state.getState().town.quests.filter((q) => q.world === 1).length);
check("finished missions come first, then six open ones", await page.evaluate(() => { const l = window.vellixel.state.getState().town.quests.filter((q) => q.world === 1).map((q) => q.have >= q.need); return l.filter((d) => !d).length <= 6 && l.lastIndexOf(true) < (l.indexOf(false) + 1 || 999); }), quests);
await shot("missions");
await press(page.locator('[data-page="school"]'));
await wait();
const cards = await page.locator("[data-lesson-card]").count();
check("all lessons of this world", cards >= 15, cards);
const wide = await page.locator("[data-lesson-card] *").evaluateAll((all) => all.filter((e) => e.tagName !== "CANVAS" && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== "inline").map((e) => e.textContent));
check("everything fits", !wide.length, wide);
await shot("school");
for (const w of [2, 3, 4]) {
  await press(page.locator(`[data-world="${w}"]`));
  check(`world ${w} has lessons too`, (await page.locator("[data-lesson-card]").count()) >= 15);
}
await press(page.locator('[data-world="1"]'));
// The metro waits for its age.
await page.evaluate(() => { const { mayor } = window.vellixel.game; mayor.town.city.eras = []; mayor.touch(); });
await wait();
check("a lesson waits for its age", await page.locator('[data-begin="metro"]').isDisabled());
await shot("early");
await page.evaluate(() => { const { mayor } = window.vellixel.game; mayor.town.city.eras = Array(5).fill(0); mayor.touch(); });
await wait();
await press(page.locator('[data-begin="metro"]'));
await wait(900);
check("a lesson begins", (await state("town.lesson.id")) === "metro", await state("town.lesson"));
check("Kon explains it", await page.locator('[data-lesson="metro"]').isVisible());
await shot("lesson");
const line = await page.locator('[data-lesson="metro"]').evaluate((e) => { const b = e.getBoundingClientRect(); return [b.left >= 0, b.right <= innerWidth, e.scrollWidth <= e.clientWidth + 1]; });
check("the words fit on the screen", line.every(Boolean), line);
await press(page.locator("[data-teach]"));
await wait();
check("the thing is in the hand", (await state("item")) === "transit.1.metro", await state("item"));
await set({ item: null, panel: null });
// Two entrances and a tunnel, through the rules of the town.
await page.evaluate(() => {
  const { game } = window.vellixel;
  const { town } = game.mayor;
  const spots = [];
  for (let k = town.n * 20; k < town.n * (town.n - 20) && spots.length < 2; k++) {
    const [x, y] = [k % town.n, Math.floor(k / town.n)];
    if (x < 20 || x > town.n - 20 || (spots[0] && (y !== spots[0][1] || x < spots[0][0] + 6))) continue;
    const o = town.offerThing({ key: "transit.1.metro", variant: 0, facing: 0, x, y, mine: true });
    if (o.ok) { town.buy(town.name(o.deal)); spots.push([x, y]); }
  }
  window.spots = spots;
});
await until(async () => (await state("town.lesson.at")) === 1);
check("then the next step", (await state("town.lesson.at")) === 1, await state("town.lesson"));
await page.evaluate(() => { const { town } = window.vellixel.game.mayor; const [[a, y], [b]] = window.spots; for (let x = a - 1; x < b; x++) { const o = town.offerThing({ key: "rail.1.tube", variant: 0, facing: 0, x: x + 0.5, y: y - 0.5, mine: true }); if (o.ok) town.buy(town.name(o.deal)); } });
await until(async () => (await state("town.lesson")) === null);
check("and at the end it is learned", (await state("town.lesson")) === null && (await state("town.lessons")).includes("metro.1"), [await state("town.lesson"), await state("town.lessons")]);
check("Kon gives a gift", await page.locator("[data-prize]").isVisible());
await press(page.locator("[data-prize] button"));
await press(page.locator('[data-opens="quests"]').first());
await press(page.locator('[data-page="school"]'));
await press(page.locator('[data-begin="rail"]'));
await wait(600);
await press(page.locator('[data-lesson="rail"] button').last());
await wait();
check("a lesson can be ended", (await state("town.lesson")) === null);
check("no complaint in the console", !problems.length, problems.slice(0, 3));
console.log(bad ? `${bad} failed` : "all good");
await browser.close();
process.exit(bad ? 1 : 0);
