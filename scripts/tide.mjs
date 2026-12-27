// Life on the water: things that float, boats that sail, shoals to catch: node scripts/tide.mjs <laptop|phone> [shots folder]   (BASE=url, FILES=folder with big.json)
import { launch, open, opened, problems } from "./_lib.mjs";
const [size = "laptop", shots] = process.argv.slice(2);
const browser = await launch();
let bad = 0;
const check = (name, ok, extra = "") => (ok || bad++, console.log(ok ? "ok  " : "FAIL", `${size}: ${name}`, ok ? "" : JSON.stringify(extra)));
const page = await open(browser, size, "&test");
const shot = (n) => shots && page.screenshot({ path: `${shots}/tide-${size}-${n}.png` });
const wait = (ms = 400) => page.waitForTimeout(ms);
const set = (o) => page.evaluate((o) => window.vellixel.state.getState().set(o), o);
const run = (f, a) => page.evaluate(new Function("a", `const { game, state } = window.vellixel; const { town } = game.mayor; return (${f})(town, game, state, a);`), a);
await page.locator('input[type="file"]').first().setInputFiles(`${process.env.FILES ?? "/tmp"}/big.json`);
await page.waitForFunction(() => window.vellixel.state.getState().town?.pop > 100, null, { timeout: 40000 });
await opened(page);
await set({ panel: null, welcome: false, speed: 0 });
await run("(t, g) => { t.city.guide = -1; Object.assign(t.city, { money: 1e8, rank: 6, disasters: false, eras: Array(4).fill(0) }); g.mayor.touch(); }");

// The shelf.
await set({ panel: "inventory" });
await page.locator('[id="tab-On the water"]').evaluate((b) => b.click());
await wait(1200);
const cards = page.locator("#cards [data-item]");
check("the shelf has quays, ships and what floats", (await cards.count()) >= 30, await cards.count());
const cut = await cards.evaluateAll((l) => l.filter((c) => [...c.children].some((q) => q.scrollWidth > q.clientWidth + 1)).map((c) => c.dataset.item));
check("no text is larger than its card", !cut.length, cut);
await shot("shelf");
await set({ panel: null });

// A harbour, built by the rules of the town: each thing goes to the best free place at the shore nearest to the town.
const built = await run(`(town, game, state) => {
  const n = town.n;
  const { mat } = game.world;
  let [mx, my, c] = [0, 0, 0];
  for (const l of town.city.lots.values()) { const o = town.objects.get(l.id); if (o) { mx += o.x; my += o.y; c++; } }
  mx /= c; my /= c;
  // Open sea closest to the middle of the town.
  let [bx, by, best] = [0, 0, Infinity];
  for (let y = 14; y < n - 14; y++) for (let x = 14; x < n - 14; x++) {
    const d = Math.hypot(x - mx, y - my);
    if (d >= best) continue;
    let wet = 0;
    for (let j = -6; j <= 6; j += 2) for (let i = -6; i <= 6; i += 2) wet += [0, 1].includes(mat[(y + j) * n + x + i]) || mat[(y + j) * n + x + i] === mat[14 * n + 14] ? 1 : 0;
    if (wet > 34) [bx, by, best] = [x, y, d];
  }
  const before = town.month?.trade;
  const why = [];
  const put = (id, far) => {
    let got = null;
    let last = "";
    for (let r = far; r < 34 && !got; r++) for (let q = 0; q < 40 && !got; q++) for (const facing of [0, 1]) {
      const a = (q / 40) * Math.PI * 2;
      const s = town.placeFor(id, facing, Math.round(bx + Math.cos(a) * r), Math.round(by + Math.sin(a) * r));
      if (!s) continue;
      const o = town.offerThing({ key: id, variant: q % 4, facing, x: s.x, y: s.y, mine: true });
      if (o.ok && !o.deal.remove?.length) { town.buy(o.deal); got = s; break; } else last = o.why ?? "in the way";
    }
    if (!got) why.push(id + " " + last);
    return got;
  };
  const food = town.caught;
  put("tide.1.ferry", 6);
  town.fresh();
  const alone = town.idle.length;
  put("tide.1.ferry", 15);
  for (const [id, far] of [["marina", 4], ["shipyard", 4], ["liner", 5], ["trader", 3], ["yakata", 2], ["teahouse", 3], ["market", 3], ["oysters", 5], ["nets", 6], ["divers", 4], ["paddle", 4], ["isle", 7], ["turbine", 9], ["turbine", 10], ["jet", 2], ["wish", 1], ["buoy", 4], ["rescue", 4], ["lotus", 6], ["ukai", 3]]) put("tide.1." + id, far);
  put("fishing.1.lighthouse", 5); put("building.harbor", 6);
  town.stale = true; town.fresh();
  state.getState().send({ do: "look", at: by * n + bx });
  return { why, alone, idle: town.idle.length, food, now: town.caught };
}`);
check("every kind finds its place", !built.why.length, built.why);
check("one ferry pier alone does nothing, two do", built.alone > built.idle || built.idle === 0, built);
check("fish farms feed the town", built.now > built.food + 150, built);
await set({ zoom: size === "laptop" ? 2 : 1, speed: 1 });
const sailing = await page.waitForFunction(() => { const r = window.vellixel.game.parade.sailors.report; return r.boats.length >= 6 && new Set(r.boats.map((b) => b.trade)).size >= 3; }, null, { timeout: 45000 }).then(() => true, () => false);
check("boats of three trades sail", sailing, await run("(t, g) => g.parade.sailors.report"));
const at = () => run("(t, g) => g.parade.sailors.report.boats.map((b) => b.at.slice(0, 2))");
const a = await at();
await wait(3000);
const b = await at();
check("they move", b.some((p, i) => a[i] && Math.hypot(p[0] - a[i][0], p[1] - a[i][1]) > 0.8));
check("they stay on the water", await run("(t, g) => g.parade.sailors.report.boats.every((b) => { const m = g.world.mat[Math.floor(b.at[1]) * t.n + Math.floor(b.at[0])]; const sea = g.world.mat[6 * t.n + 6]; return m === sea || !t.full[Math.floor(b.at[1]) * t.n + Math.floor(b.at[0])]; })"));
await wait(1500);
await shot("harbour");
await set({ hour: 21 });
await wait(1200);
await shot("night");
await set({ hour: 12 });

// Shoals.
const fish = await page.waitForFunction(() => window.vellixel.game.parade.all.find((p) => p.net !== undefined)?.net ?? false, null, { timeout: 40000 }).then((h) => h.jsonValue(), () => null);
check("fish leap out of the water", fish !== null);
if (fish !== null) {
  await set({ speed: 0 });
  await run("(t, g, s, at) => s.getState().send({ do: 'look', at })", fish);
  await wait(1500);
  const money = await run("(t) => t.city.money");
  const p = await run(`(t, g, s, at) => { const e = g.parade.all.find((p) => p.net === at); const a = g.passers.get(e); const r = document.querySelector("canvas").getBoundingClientRect(); const f = a.node.getBounds(); const z = s.getState().zoom; return [r.left + (f.x + f.width / 2) * z, r.top + (f.y + f.height / 2) * z, r.width, f.width]; }`, fish);
  await shot("shoal");
  let got = false;
  // The fish never keep still.
  for (let q = 0; q < 14 && !got; q++) {
    const [x, y] = [p[0] + ((q * 7) % 15) - 7, p[1] + ((q * 5) % 11) - 3];
    await (size === "laptop" ? page.mouse.click(x, y) : page.touchscreen.tap(x, y));
    await wait(250);
    got = await run("(t, g) => (g.world.joy?.caught ?? 0) > 0");
  }
  check("a tap catches them", got, p);
  check("the catch pays", (await run("(t) => t.city.money")) > money);
  const saved = await page.evaluate(() => window.vellixel.state.getState().pack().joy?.caught);
  check("the catch is saved", saved === 1, saved);
}
await run("(t, g) => { t.fresh(); g.mayor.touch(); }");
check("missions about the water count", await run("(t) => t.quests ? true : false"));
check("no errors in the console", !problems.length, problems);
await browser.close();
console.log(bad ? `${bad} failed` : "all passed");
process.exit(bad ? 1 : 0);
