// The right side: the goal of the moment, the camera and the jump to trouble: node scripts/aim.mjs <laptop|phone|small|side> [shots folder]   (BASE=url, FILES=folder with big.json)
import { launch, open, opened, problems } from "./_lib.mjs";
const [size = "laptop", shots] = process.argv.slice(2);
const touch = size !== "laptop";
const browser = await launch();
let bad = 0;
const check = (name, ok, extra = "") => (ok || bad++, console.log(ok ? "ok  " : "FAIL", `${size}: ${name}`, ok ? "" : JSON.stringify(extra)));
const page = await open(browser, size, "&test");
const shot = (n) => shots && page.screenshot({ path: `${shots}/aim-${size}-${n}.png` });
const press = (l) => (touch ? l.tap() : l.click());
const wait = (ms = 400) => page.waitForTimeout(ms);
const set = (o) => page.evaluate((o) => window.vellixel.state.getState().set(o), o);
/** Things of the right side that lie on one another or leave the screen. */
const clash = () => page.evaluate(() => {
  const box = (q) => [...document.querySelectorAll(q)].filter((e) => e.checkVisibility()).map((e) => [q, e.getBoundingClientRect()]);
  const all = [...box("[data-aim]"), ...box("[data-help]"), ...box("[data-photo]"), ...box("[data-spin]"), ...box("[data-clear]"), ...box("header"), ...box("[data-foot]"), ...box("[data-news] > div"), ...box("nav:not([data-foot]) > [data-opens]")];
  const out = all.filter(([, r]) => r.left < 0 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1).map(([q]) => `${q} is off the screen`);
  all.forEach(([p, a], i) => all.slice(i + 1).forEach(([q, b]) => { if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) out.push(`${p} x ${q}`); }));
  return [...new Set(out)];
});
await page.locator('input[type="file"]').first().setInputFiles(`${process.env.FILES ?? "/tmp"}/big.json`);
await page.waitForFunction(() => window.vellixel.state.getState().town?.pop > 100, null, { timeout: 40000 });
await opened(page);
await page.evaluate(() => { window.vellixel.game.world.city.guide = -1; });
await set({ panel: null, welcome: false, speed: 0 });
await wait(800);
const plate = page.locator("[data-aim]");
check("the plate begins as it should", (await plate.getAttribute("data-aim")) === (touch ? "shut" : "open"));
check("nothing lies on anything", !(await clash()).length, await clash());
await shot("start");
if (touch) await press(plate);
const goal = await plate.innerText();
check("it names a goal and how far it is", /\d[\d.,]*\/[\d.,]+/.test(goal), goal);
check("nothing lies on the open plate", !(await clash()).length, await clash());
await shot("open");
await press(page.locator('[data-aim="open"] button').first());
check("it folds up", (await plate.getAttribute("data-aim")) === "shut");
if (!touch) await press(plate);
await set({ item: "zone.home" });
await wait();
check("it folds up while something is painted", (await plate.getAttribute("data-aim")) === "shut");
await set({ item: null });
await wait();
if (touch) await press(plate);
await press(page.locator("[data-aim-go]"));
await wait();
check("its button does something", (await page.evaluate(() => window.vellixel.state.getState().panel)) || (await page.locator('[data-aim="open"]').innerText()) !== goal);
if (touch) await page.locator('[data-aim="open"] button[aria-expanded]').tap({ timeout: 4000 }).catch(() => {});
await set({ panel: null, item: null });
await wait();
// Trouble: rubbish, then no water, then nothing.
const trouble = (kind) => page.evaluate((kind) => {
  const { town } = window.vellixel.game.mayor;
  const { city } = town;
  town.fresh();
  const homes = [...city.lots.values()].filter((l) => l.zone === 1 && town.objects.has(l.id));
  city.life.trash.clear();
  for (const l of city.lots.values()) l.burn = 0;
  town.cover.water.fill(1);
  if (kind === "trash") city.life.trash.set(homes[3].id, 90);
  if (kind === "water") town.cover.water[town.tileOf(town.objects.get(homes[5].id))] = 0;
  if (kind === "fire") homes[7].burn = 3;
  window.vellixel.state.getState().set({ town: window.vellixel.game.mayor.view() });
  const o = town.objects.get(homes[{ trash: 3, water: 5, fire: 7 }[kind] ?? 0].id);
  return [o.x, o.y];
}, kind);
const help = page.locator("[data-help]");
const marks = page.locator("[data-call]");
const hush = async () => { if ((await help.getAttribute("aria-pressed")) === "true") { await press(help); await wait(150); } };
check("nothing lies on the round buttons", !(await clash()).length, await clash());
for (const kind of ["trash", "water", "fire"]) {
  await trouble(kind);
  await wait();
  await press(help);
  await wait(1500);
  check(`${kind}: marks stand on the island`, (await marks.count()) >= 1);
  const word = { trash: /Sampah menumpuk/, water: /air/i, fire: /Kebakaran/ }[kind];
  const mark = marks.filter({ hasText: word }).first();
  check(`${kind}: one says what is missing`, (await mark.count()) === 1, await marks.allInnerTexts());
  if (kind === "water") {
    await shot("marks");
    for (let i = 0; i < 12 && !(await mark.evaluate((e) => { const r = e.getBoundingClientRect(); return r.left > 60 && r.right < innerWidth - 60 && r.top > 90 && r.bottom < innerHeight - 90; }).catch(() => true)); i++) { await press(page.locator("[data-help-next]")); await wait(700); }
    await mark.evaluate((e) => e.click());
    await wait(1200);
    const draft = await page.evaluate(() => window.vellixel.state.getState().draft);
    check("a mark puts a well where it helps, ready to build", draft?.ok === true, draft);
    await shot("mark-pressed");
    const wells = () => page.evaluate(() => window.vellixel.game.world.objects.filter((o) => o.key === "decor.well").length);
    const before = await wells();
    await press(page.locator('[data-do="yes"]'));
    await wait();
    check("the green tick builds it", (await wells()) === before + 1);
    await set({ item: null });
  }
  await hush();
  await wait();
  check(`${kind}: one press on the X hides the marks`, (await marks.count()) === 0);
}
await trouble("none");
if (touch) await page.evaluate(() => { navigator.canShare = () => true; navigator.share = async (d) => void (window.shared = d.files[0].size); });
const file = touch ? null : page.waitForEvent("download", { timeout: 20000 });
if (!(await page.locator("[data-photo]").count())) await press(page.locator('nav [data-opens="menu"]')), await wait(300);
await press(page.locator("[data-photo]"));
if (touch) { await wait(2500); check("the photo goes to the apps of the phone", (await page.evaluate(() => window.shared)) > 10000); }
else check("the photo is saved", (await file).suggestedFilename() === "vellixel-town.png");
check("no errors", !problems.length, problems);
await browser.close();
console.log(bad ? `${bad} failed` : "all good");
process.exit(bad ? 1 : 0);
