// The festival calendar, its three wishes and the guests in costume: node scripts/feast.mjs <laptop|phone|small|side> [shots folder]   (BASE=url, FILES=folder with big.json)
import { launch, open, opened, problems } from "./_lib.mjs";
const [size = "laptop", shots] = process.argv.slice(2);
const touch = size !== "laptop";
const browser = await launch();
let bad = 0;
const check = (name, ok, extra = "") => (ok || bad++, console.log(ok ? "ok  " : "FAIL", `${size}: ${name}`, ok ? "" : JSON.stringify(extra)));
const page = await open(browser, size, "&test");
const shot = (n) => shots && page.screenshot({ path: `${shots}/feast-${size}-${n}.png` });
const press = (l) => (touch ? l.tap() : l.click());
const wait = (ms = 400) => page.waitForTimeout(ms);
const state = (path) => page.evaluate((path) => path.split(".").reduce((o, k) => o?.[k], window.vellixel.state.getState()), path);
const set = (o) => page.evaluate((o) => window.vellixel.state.getState().set(o), o);
await page.locator('input[type="file"]').first().setInputFiles(`${process.env.FILES ?? "/tmp"}/big.json`);
await page.waitForFunction(() => window.vellixel.state.getState().town?.pop > 100, null, { timeout: 40000 });
await opened(page);
await page.evaluate(() => { const { mayor } = window.vellixel.game; mayor.town.city.guide = -1; mayor.town.city.money = 1e6; });
await set({ panel: null, welcome: false, speed: 0 });
// Twenty days before the costume street festival in November.
await page.evaluate(() => {
  const { game } = window.vellixel;
  game.mayor.town.city.day += game.fair.view().next.find((q) => q.id === "cosplay").days - 15;
  game.world.joy.plan = null;
  // The yearly beast comes in the same weeks. It has a test of its own.
  setInterval(() => { const s = window.vellixel.state.getState(); if (s.panel === "hunt") { game.world.joy.hunt = null; s.set({ panel: null, speed: s.speed || 1 }); } }, 60);
});
await set({ speed: 1 });
await page.waitForFunction(() => window.vellixel.state.getState().joy?.plan?.id === "cosplay", null, { timeout: 12000 }).catch(() => {});
await set({ speed: 0 });
const plan = await state("joy.plan");
check("people prepare the next festival", plan?.tasks.length === 3 && plan.days > 0 && plan.days <= 40, plan);
await wait(1200);
const plate = page.locator("[data-aim]");
if (touch && (await plate.getAttribute("data-aim")) === "shut") await press(plate);
check("the plate at the right shows the wishes", (await page.locator('[data-aim="open"] [data-tasks] li').count()) === 3);
const off = await page.locator("[data-aim]").evaluate((e) => { const b = e.getBoundingClientRect(); return b.left < 0 || b.right > innerWidth + 1 || b.bottom > innerHeight || e.scrollWidth > e.clientWidth + 1; });
check("and fits on the screen", !off);
await shot("plate");
// Long names push nothing together and nothing off the card.
const tight = await page.evaluate(() => {
  const { state } = window.vellixel;
  const { joy } = state.getState();
  const long = joy.plan.tasks.map((t, i) => ({ ...t, have: 0, done: false, item: ["festival.4.launcher", "festival.4.tower", "festival.4.drum"][i] ?? t.item }));
  state.getState().set({ joy: { ...joy, plan: { ...joy.plan, tasks: long } } });
  return new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => {
    const all = [...document.querySelectorAll("[data-tasks][data-brief] [data-task]")].map((b) => b.getBoundingClientRect());
    const card = document.querySelector('[data-aim="open"]').getBoundingClientRect();
    const round = [...document.querySelectorAll("[data-help], [data-photo], [data-spin], [data-clear], [data-foot]")].map((b) => b.getBoundingClientRect()).filter((b) => b.width && b.left < card.right && b.right > card.left);
    done({ gaps: all.slice(1).map((b, i) => Math.max(b.top - all[i].bottom, b.left - all[i].right)), room: round.length ? Math.min(...round.map((b) => b.top - card.bottom)) : 99 });
  })));
});
check("the plus buttons keep a distance", tight.gaps.length > 0 && tight.gaps.every((g) => g >= 6), tight);
check("the card stays above the round buttons and the bar", tight.room >= 0, tight);
await shot("long");
await press(page.locator('[data-aim="open"] [data-side="goal"]'));
check("it can be turned over to the goal", (await plate.getAttribute("data-side")) === "goal");
await press(page.locator('[data-aim="open"] button[data-side="feast"]'));
await press(page.locator("[data-aim] [data-task]").first());
await wait();
check("a wish puts the thing in hand", (await state("item")) === plan.tasks.find((q) => !q.done).item, await state("item"));
await set({ item: null });
await wait();
await press(page.locator('nav [data-opens="joy"]'));
await wait();
check("the calendar has twelve months and five festivals", (await page.locator("[data-month]").count()) === 12 && (await page.locator("[data-month] button").count()) === 5);
check("today is marked", (await page.locator("[data-today]").count()) === 1);
const wide = await page.locator("[data-month] small").evaluateAll((all) => all.filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent));
check("every name fits", !wide.length, wide);
await shot("calendar");
await press(page.locator("[data-month] button").last());
await wait();
check("a festival in the calendar is pointed out", (await page.locator("[data-revel][data-picked]").count()) === 1);
check("its wishes are listed", (await page.locator(`[data-revel="${plan.id}"] [data-tasks] li`).count()) === 3);
await page.locator(`[data-revel="${plan.id}"]`).scrollIntoViewIfNeeded();
await shot("wishes");
for (const w of [2, 3, 4]) {
  await press(page.locator(`[data-world="${w}"]`));
  check(`world ${w} has its calendar`, (await page.locator("[data-month] button").count()) === 5);
}
await set({ panel: null });
// The wishes come true, and it begins.
await page.evaluate(() => {
  const { game } = window.vellixel;
  const { plan } = window.vellixel.state.getState().joy;
  const n = game.world.size;
  for (const task of plan.tasks) for (let q = 0; q < task.want; q++) game.world.objects.push({ id: 900000 + game.world.objects.length, key: task.item, variant: 0, facing: 0, x: (plan.at % n) + 1, y: Math.floor(plan.at / n) + 1, mine: true });
});
await set({ speed: 2 });
await page.evaluate(() => { const { game } = window.vellixel; game.mayor.town.city.day += window.vellixel.state.getState().joy.plan.days - 3; });
await page.waitForFunction(() => window.vellixel.state.getState().joy?.revel, null, { timeout: 15000 }).catch(async () => console.log(await page.evaluate(() => { const s = window.vellixel.state.getState(); return JSON.stringify([s.speed, s.panel, s.promoted, s.dawn, !!s.scene, s.joy.plan, window.vellixel.game.mayor.town.city.day]); })));
await wait(300);
check("three wishes are granted", (await state("joy.plan.stars")) === 3, await state("joy.plan"));
check("the days slow down for it", (await state("speed")) === 1, await state("speed"));
await set({ panel: null, selected: null });
if (touch && (await plate.getAttribute("data-aim")) === "shut") await press(plate);
if (size !== "side") await press(page.locator("[data-aim-go]"));
await wait(12000);
const guests = await page.evaluate(() => { const { all } = window.vellixel.game.parade; const g = all.filter((p) => p.stay !== undefined); return [g.length, g.filter((p) => p.key.includes("cos") || p.key.includes("people.")).length, all.filter((p) => p.key.startsWith("festival.")).length]; });
check("guests and stalls are there", guests[0] >= 15 && guests[2] >= 4, guests);
await shot("party");
const left = await state("joy.revel.left");
check("there is time to look at it", left > 25, left);
await page.evaluate(() => { const { city } = window.vellixel.game.mayor.town; city.day += window.vellixel.state.getState().joy.revel.left - 1; });
await page.waitForFunction(() => !window.vellixel.state.getState().joy?.revel, null, { timeout: 15000 });
await wait(400);
const id = plan.id;
check("the stars are kept", (await state(`joy.stars.${id}`)) === 3, await state("joy.stars"));
check("no complaint in the console", !problems.length, problems.slice(0, 3));
console.log(bad ? `${bad} failed` : "all good");
await browser.close();
process.exit(bad ? 1 : 0);
