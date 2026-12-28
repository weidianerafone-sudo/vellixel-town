// Workplaces, airfields, bridges, services to the maximum, the money book and Kon's gift: node scripts/works.mjs <laptop|phone> [shots folder]   (BASE=url, FILES=folder with big.json)
import { launch, open, opened, problems } from "./_lib.mjs";
const [size = "laptop", shots] = process.argv.slice(2);
const browser = await launch();
let bad = 0;
const check = (name, ok, extra = "") => (ok || bad++, console.log(ok ? "ok  " : "FAIL", `${size}: ${name}`, ok ? "" : JSON.stringify(extra)));
const page = await open(browser, size, "&test");
const shot = (n) => shots && page.screenshot({ path: `${shots}/works-${size}-${n}.png` });
const wait = (ms = 400) => page.waitForTimeout(ms);
const set = (o) => page.evaluate((o) => window.vellixel.state.getState().set(o), o);
const run = (f, a) => page.evaluate(new Function("a", `const { game, state } = window.vellixel; const { town } = game.mayor; return (${f})(town, game, state, a);`), a);
await page.locator('input[type="file"]').first().setInputFiles(`${process.env.FILES ?? "/tmp"}/big.json`);
await page.waitForFunction(() => window.vellixel.state.getState().town?.pop > 100, null, { timeout: 40000 });
await opened(page);
await set({ panel: null, welcome: false, speed: 0 });
await run("(t, g) => { t.city.guide = -1; Object.assign(t.city, { money: 1e8, rank: 6, disasters: false, eras: Array(5).fill(0) }); g.mayor.touch(); }");

// The shelf.
for (const [tab, key, least] of [["Zones", "job.1.", 12], ["Services", "care.1.", 11], ["Traffic", "air.1.", 8], ["Roads", "ground.bridge", 1], ["Traffic", "line.1.train", 1]]) {
  await set({ panel: "inventory" });
  await page.locator(`[id="tab-${tab}"]`).evaluate((b) => b.click());
  await wait(500);
  const cards = page.locator(`#cards [data-item^="${key}"]`);
  check(`${tab} has ${key}`, (await cards.count()) >= least, await cards.count());
  const cut = await cards.evaluateAll((l) => l.filter((c) => [...c.children].some((q) => q.scrollWidth > q.clientWidth + 1)).map((c) => c.dataset.item));
  check(`texts fit in ${key}`, !cut.length, cut);
  if (key === "job.1.") await shot("shelf");
}
await set({ panel: null });

// Each kind finds a free place by itself.
const built = await run(`(t, g, s) => {
  const home = t.objects.get([...t.city.lots.values()][0].id);
  const near = t.tileOf(home), why = [], at = {};
  for (const id of ["air.1.airport", "air.1.strip", "air.1.skyport", "air.1.heliport", "air.1.tower", "air.1.hangar", "air.1.balloon", "air.1.kites", "job.1.office", "job.1.bank", "job.1.taxi", "job.1.callhall", "job.1.arcade", "job.1.studio", "job.1.depot", "care.1.hall", "care.1.firehouse", "care.1.watertower"]) {
    const spot = t.siteFor(id, near);
    const o = spot && t.offerThing({ key: id, variant: 0, facing: spot.facing, x: spot.x, y: spot.y, mine: true });
    if (!o?.ok) { why.push(id + " " + (o?.why ?? "no place")); continue; }
    t.buy(t.name(o.deal)); t.stale = true; t.fresh(); at[id] = [spot.x, spot.y];
  }
  return { why, at };
}`);
check("offices and airfields find a place", !built.why.length, built.why);

// A bridge, over the water next to the shore, and elevated track beside it.
const sea = await run(`(t, g) => {
  const n = t.n, w = g.world, wet = (k) => w.mat[k] === w.mat[6 * n + 6] && !t.full[k];
  const mid = t.tileOf(t.objects.get([...t.city.lots.values()][0].id));
  let best = null;
  for (let y = 8; y < n - 8; y++) for (let x = 8; x < n - 30; x++) {
    const k = y * n + x;
    if (wet(k) || t.full[k]) continue;
    let run = 0;
    while (run < 14 && wet(k + run + 1) && wet(k + run + 1 + n * 3)) run++;
    if (run < 12) continue;
    const d = Math.hypot(x - mid % n, y - Math.floor(mid / n));
    if (!best || d < best.d) best = { d, k };
  }
  const list = Array.from({ length: 12 }, (_, i) => best.k + 1 + i);
  const o = t.offerGround("ground.bridge", list, 1);
  const no = o.ok ? t.buy(t.name(o.deal)) : o.why;
  const laid = [];
  for (const k of list) { const q = t.offerThing({ key: "rail.1", variant: 0, facing: 0, x: k % n, y: Math.floor(k / n) + 3, mine: true }); laid.push(q.ok ? t.buy(t.name(q.deal)) : q.why); }
  t.stale = true; t.fresh();
  return { no, laid: laid.filter(Boolean), bridged: t.bridged, at: best.k + 6 };
}`);
check("a bridge crosses the water", !sea.no && sea.bridged >= 12, sea);
check("elevated track crosses the water", !sea.laid.length, sea.laid);
await run("(t, g) => g.mayor.touch()");
await run("(t, g, s, at) => s.getState().send({ do: 'look', at })", sea.at);
await set({ zoom: size === "laptop" ? 3 : 2 });
await wait(2500);
await shot("bridge");

// Planes.
const [ax, ay] = built.at["air.1.airport"];
await run("(t, g, s, at) => s.getState().send({ do: 'look', at })", await run("(t, g, s, a) => a[1] * t.n + a[0]", [Math.floor(ax) - 4, Math.floor(ay) - 3]));
await set({ zoom: size === "laptop" ? 2 : 1, speed: 1 });
check("planes take off and land", await page.waitForFunction(() => window.vellixel.game.parade.flyers.report.planes.length >= 2, null, { timeout: 40000 }).then(() => true, () => false), await run("(t, g) => g.parade.flyers.report"));
await wait(2500);
await shot("airport");
await wait(9000);
await set({ speed: 0 });

// Every finished mission in one go.
await set({ panel: "quests" });
await page.locator('[data-page="quests"]').evaluate((b) => b.click());
await wait(600);
const purse = await run("(t) => t.city.money");
await shot("missions");
await page.locator("[data-claim-all]").evaluate((b) => b.click());
await wait(600);
check("all finished missions pay at once", (await run("(t) => t.city.money")) > purse + 1000 && (await run("(t) => t.city.quests.size")) > 10);

// The money book.
await set({ panel: "money" });
await wait(900);
const book = page.locator("[data-sources] li");
check("the money book names many sources", (await book.count()) >= 6, await book.allTextContents());
check("people work outside the zones", await run("(t) => t.extra.staff > 20 && t.budget().jobs > 0"), await run("(t) => [t.extra, t.budget().jobs, t.pop]"));
// Every kind of work has a tax of its own.
check("a tax for everybody who earns", (await page.locator('input[id^="tax-"]').count()) === 13, await page.locator('input[id^="tax-"]').count());
const had = await run("(t) => [t.city.rates['Offices and shops'], t.city.shopTax, t.budget().paths.find((q) => q.name === 'Offices and shops')?.sum]");
await page.locator("#tax-offices-and-shops").evaluate((e) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(e, "14"); e.dispatchEvent(new Event("input", { bubbles: true })); });
await wait(600);
const has = await run("(t) => [t.city.rates['Offices and shops'], t.city.shopTax, t.budget().paths.find((q) => q.name === 'Offices and shops')?.sum]");
check("the one for restaurants changes nothing else", has[0] === 14 && has[1] === had[1] && has[2] > had[2], [had, has]);
await page.locator("#tax-offices-and-shops").scrollIntoViewIfNeeded();
await shot("taxes");
check("nothing in it is cut off", await page.locator("[data-sources]").evaluate((e) => { const p = e.parentElement; return p.scrollWidth <= p.clientWidth + 1; }));
await shot("book");

// Services to the maximum.
await set({ panel: "services" });
await wait(900);
const most = page.locator("[data-max]");
check("each kind has a button for the maximum", (await most.count()) >= 3, await most.count());
await shot("services");
const sum = () => run("(t) => [...t.city.grades.values()].reduce((a, b) => a + b, 0)");
const was = await sum();
await page.locator('[data-max]:not([data-max="all"])').first().evaluate((b) => b.click());
await wait(500);
const one = await sum();
check("one kind goes up", one > was, [was, one]);
await page.locator('[data-max="all"]').evaluate((b) => b.click());
await wait(800);
check("then everything", (await sum()) > one && (await page.locator("[data-max]").count()) === 0, await page.locator("[data-max]").allTextContents());
await set({ panel: null });
await run("(t, g, s, at) => s.getState().send({ do: 'look', at })", await run("(t, g, s, a) => (Math.floor(a[1]) - 2) * t.n + Math.floor(a[0]) - 2", built.at["job.1.office"]));
await set({ zoom: size === "laptop" ? 3 : 2 });
await wait(2500);
await shot("graded");

// A finished lesson brings a gift that can be seen.
await run("(t) => { t.prize = null; t.city.lessons.clear(); t.learn('treats'); for (const q of ['cart', 'icecream', 'bento']) t.world.objects.push({ id: 95000 + q.length, key: 'dining.1.' + q, variant: 0, facing: 0, x: 200, y: 200, mine: true }); t.stale = true; t.teach(); }");
await run("(t, g) => g.mayor.touch()");
await set({ speed: 1 });
const gift = page.locator("[data-prize]");
check("Kon's gift is shown", await gift.waitFor({ timeout: 15000 }).then(() => true, () => false), await run("(t) => [t.lesson(), t.prize]"));
await shot("gift");
if (await gift.count()) await gift.locator("button").click();
await wait(300);
check("and goes away", (await gift.count()) === 0);
check("no errors", !problems.length, problems.slice(0, 4));
await browser.close();
process.exit(bad ? 1 : 0);
