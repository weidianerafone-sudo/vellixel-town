// Free building with a calendar: days, ages, houses that change, and what the save keeps.
// node scripts/years.mjs laptop|phone|small|side [folder for pictures]   (BASE=url)
import { launch, open, problems, lookAt } from "./_lib.mjs";
const [size = "laptop", shots] = process.argv.slice(2);
const touch = size !== "laptop";
const browser = await launch();
let bad = 0;
const check = (name, ok, more = "") => {
  if (!ok) bad++;
  console.log(`${ok ? "ok  " : "FAIL"} ${size}: ${name} ${ok ? "" : JSON.stringify(more)}`);
};
const page = await open(browser, size, "&test");
const shot = (n) => shots && page.screenshot({ path: `${shots}/years-${size}-${n}.png` });
const press = async (l) => {
  await (touch ? l.tap() : l.click());
  await page.waitForTimeout(250);
};
const run = (f, arg) => page.evaluate(new Function("a", `const { game, state } = window.vellixel; const s = state.getState(); return (${f})(game, s, a);`), arg);
await run("(g, s) => s.send({ do: 'open', island: null, mode: 'free' })");
await page.waitForFunction(() => window.vellixel.state.getState().mode === "free" && window.vellixel.state.getState().time, null, { timeout: 40000 });
await run("(g, s) => s.set({ welcome: false, panel: null, speed: 3 })");
/** Waits until so many days went by, however slow the machine is. */
const days = async (n) => {
  const from = await run("(g) => g.world.time.day");
  await page.waitForFunction((d) => window.vellixel.game.world.time.day >= d, from + n, { timeout: 70000 });
  await page.waitForTimeout(200);
};
const time = () => run("(g, s) => ({ ...s.time, aged: g.world.time.aged })");
const a = await time();
await days(3);
const b = await time();
check("the days run", b.aged > a.aged + 2, [a, b]);
await press(page.locator('[data-speed="0"]'));
const c = await time();
await page.waitForTimeout(900);
check("a pause stops them", (await time()).aged === c.aged);
// Four houses of the hamlet's kind, and a well, on level ground.
const placed = await run(`(g) => { const n = g.world.size; const out = []; let id = Math.max(...g.world.objects.map((o) => o.id)) + 1; const c = g.landOf ? null : null; const free = (x, y) => { for (let j = y - 4; j <= y; j++) for (let i = x - 4; i <= x; i++) { const k = j * n + i; if (g.world.mat[k] !== 2 || g.world.taken[k] || g.world.level[k] !== g.world.level[y * n + x]) return false; } return true; }; const m = n >> 1; const add = []; const keys = ['building.house', 'building.castle', 'building.temple', 'decor.well', 'building.townhouse', 'people.samurai']; for (let r = 0; r < 90 && add.length < keys.length; r += 7) for (let a = -r; a <= r && add.length < keys.length; a += 7) if (free(m + a, m + r) && !add.some((q) => Math.abs(q.x - m - a) < 7 && Math.abs(q.y - m - r) < 7)) add.push({ id: id++, key: keys[add.length], variant: 0, facing: 0, x: m + a + (/decor|people/.test(keys[add.length]) ? 0.5 : 0), y: m + r + (/decor|people/.test(keys[add.length]) ? 0.5 : 0), mine: true }); g.commit({ tiles: [], add, remove: [] }); return add.map((o) => o.id); }`);
check("there is room for the things of the test", placed.length === 6, placed);
const looks = () => run("(g, s, ids) => ids.map((id) => { const a = g.actors.get(id); return a.look.key; })", placed);
check("what is new looks as it was placed", (await looks()).every((k) => /^(building|decor|people)/.test(k)), await looks());
check("and knows its day", await run("(g, s, ids) => g.world.objects.filter((o) => ids.includes(o.id)).every((o) => o.born === g.world.time.aged)", placed));
await press(page.locator('header [data-opens="eras"]'));
await page.waitForTimeout(300);
await shot("panel");
const wide = await page.evaluate(() => { const p = document.querySelector("[data-eras]").getBoundingClientRect(); return [p.left, p.right, innerWidth, [...document.querySelectorAll("[data-eras] button")].filter((b) => b.scrollWidth > b.clientWidth + 1).length]; });
check("the panel fits", wide[0] >= 0 && wide[1] <= wide[2] && !wide[3], wide);
await press(page.locator('[data-era="3"]'));
await run("(g, s) => s.set({ speed: 3, panel: null })");
await days(10);
const later = await looks();
check("after a leap everything is from today's age", later.every((k) => /^(ages|renew)\.3\.|^people\.(office|youth|clerk)/.test(k)), later);
await run("(g, s) => s.set({ zoom: 2 })");
await run("(g, s, id) => { const o = g.world.objects.find((q) => q.id === id); g.goTo(Math.floor(o.y) * g.world.size + Math.floor(o.x)); }", placed[1]);
await page.waitForTimeout(1600);
await shot("modern");
// The lock: ages stand still while the days go on.
await run("(g, s) => s.send({ do: 'aging', on: false })");
await page.waitForTimeout(400);
const d = await time();
await days(3);
const e = await time();
check("locked, the days go on and nothing ages", e.aged === d.aged && (e.day !== d.day || e.month !== d.month), [d, e]);
const kept = await run("(g, s) => { const p = JSON.parse(JSON.stringify(s.pack())); return p.time; }");
check("the save keeps the calendar", kept.age === 3 && kept.change === false && kept.born.length === 12, kept);
await run("(g, s) => { const p = JSON.parse(JSON.stringify(s.pack())); s.send({ do: 'open', island: p }); }");
await page.waitForTimeout(2500);
check("and opens with it", await run("(g) => g.world.time.age === 3 && !g.world.time.change && g.world.objects.filter((o) => o.born).length === 6"));
await run("(g, s) => { const p = JSON.parse(JSON.stringify(s.pack())); delete p.time; s.send({ do: 'open', island: p }); }");
await page.waitForTimeout(2500);
check("an older save starts in Edo", await run("(g) => g.world.time.age === 0 && g.world.time.day < 12"));
await run("(g, s) => { g.world.time.change = true; g.world.time.aged = g.world.time.since + 239; s.set({ speed: 1 }); }");
await days(2);
check("an age begins by itself", (await time()).age === 1, await time());
await run("(g, s) => s.send({ do: 'travel', to: 'sky' })");
await page.waitForFunction(() => window.vellixel.state.getState().time?.elsewhere, null, { timeout: 30000 });
await page.waitForTimeout(1500);
await run("(g, s) => { g.world.time.aged = 260; s.set({ speed: 3, panel: null }); }");
await days(3);
check("houses above the clouds are done up", await run("(g) => [...g.actors.values()].filter((a) => a.look.grade).length > 0"));
await shot("clouds");
check("nothing in the console", !problems.length, problems.slice(0, 4));
console.log(bad ? `${bad} failed` : "all good");
await browser.close();
process.exit(bad ? 1 : 0);
