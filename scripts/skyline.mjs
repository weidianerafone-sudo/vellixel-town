// Things that an age unlocks, and the towers of Reiwa and the future: node scripts/skyline.mjs <laptop|phone|small|side> [shots folder]   (BASE=url, FILES=folder with big.json)
import { launch, open, opened, problems } from "./_lib.mjs";
const [size = "laptop", shots] = process.argv.slice(2);
const browser = await launch();
let bad = 0;
const check = (name, ok, extra = "") => (ok || bad++, console.log(ok ? "ok  " : "FAIL", `${size}: ${name}`, ok ? "" : JSON.stringify(extra)));
const page = await open(browser, size, "&test");
const shot = (n) => shots && page.screenshot({ path: `${shots}/skyline-${size}-${n}.png` });
const wait = (ms = 400) => page.waitForTimeout(ms);
const set = (o) => page.evaluate((o) => window.vellixel.state.getState().set(o), o);
await page.locator('input[type="file"]').first().setInputFiles(`${process.env.FILES ?? "/tmp"}/big.json`);
await page.waitForFunction(() => window.vellixel.state.getState().town?.pop > 100, null, { timeout: 40000 });
await opened(page);
await set({ panel: null, welcome: false, speed: 0 });
const run = (f, a) => page.evaluate(new Function("a", `const { game, state } = window.vellixel; const { town } = game.mayor; return (${f})(town, game, state, a);`), a);
await run("(t, g) => { t.city.guide = -1; Object.assign(t.city, { money: 1e8, rank: 6, disasters: false }); g.mayor.touch(); }");
await wait(700);

// In Edo the skyline waits behind its locks.
await set({ panel: "inventory" });
await page.locator('[id="tab-Skyline"]').evaluate((b) => b.click());
await wait(1500);
const cards = page.locator("#cards [data-item]");
check("32 towers have their shelf", (await cards.count()) === 32, await cards.count());
check("all of them are locked in Edo", (await page.locator("#cards [data-item]:not([data-locked])").count()) === 0);
const names = await cards.evaluateAll((l) => [...new Set(l.map((c) => c.lastElementChild.textContent.trim()))]);
check("each lock names its age", ["Meiji", "Showa", "Heisei", "Reiwa", "Masa Depan"].every((n) => names.includes(n)), names);
const cut = await cards.evaluateAll((l) => l.filter((c) => c.scrollWidth > c.clientWidth + 1 || [...c.children].some((q) => q.scrollWidth > q.clientWidth + 1)).map((c) => c.dataset.item));
check("no text is larger than its card", !cut.length, cut);
await shot("locked");
await cards.first().evaluate((b) => b.click());
await wait(300);
check("a locked card is not taken in hand", await run("(t, g, s) => s.getState().item === null"));

// Every age opens its own.
for (const era of [1, 3, 5]) {
  await run("(t, g, s, era) => { t.city.eras = Array(era).fill(0); g.mayor.touch(); }", era);
  await wait(900);
  const open = await page.locator("#cards [data-item]:not([data-locked])").evaluateAll((l) => l.map((c) => c.dataset.item));
  const want = { 1: 3, 3: 12, 5: 32 }[era];
  check(`age ${era} opens ${want} towers`, open.length === want, open);
}
await shot("open");
await set({ panel: null });

// A quarter of towers, built by the rules of the town.
const spot = await run(`(town, game, state) => {
  const n = town.n;
  const [W, D] = [28, 26];
  let best = null;
  for (let y = 12; y < n - 12 - D; y++) for (let x = 12; x < n - 12 - W; x++) {
    let c = 0;
    for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) { const k = (y + j) * n + x + i; c += !town.full[k] && ![0, 3].includes(game.world.mat[k]) && game.world.level[k] === game.world.level[y * n + x] ? 1 : 0; }
    if (c > (best?.c ?? 0)) best = { x, y, c };
  }
  const { x, y } = best;
  const all = Array.from({ length: W * D }, (_, i) => (y + Math.floor(i / W)) * n + x + (i % W));
  const inside = new Set(all);
  town.buy(town.offerClear(game.world.objects.filter((o) => inside.has(town.tileOf(o))), all).deal);
  const flat = town.offerGround("ground.flatten", all, game.world.level[y * n + x]);
  if (flat.ok) town.buy(flat.deal);
  const why = [];
  const put = (id, i, j, w, d) => { const one = w > 1 || d > 1; const o = town.offerThing({ key: id, variant: (i + j) % 4, facing: 0, x: x + i + (one ? w : 0.5), y: y + j + (one ? d : 0.5), mine: true }); const e = o.ok ? town.buy(town.name(o.deal)) : o.why; if (e) why.push(id + ": " + e); };
  const towers = [["white", 3, 3], ["brown", 3, 3], ["round", 3, 3], ["glass", 3, 3], ["bank", 3, 3], ["steps", 4, 4], ["trio", 5, 4], ["forest", 4, 4], ["spiral", 4, 4], ["rings", 4, 4], ["pyramid", 6, 6], ["neon", 5, 5], ["isle", 5, 5], ["sail", 4, 4], ["eye", 5, 4], ["grove", 5, 5], ["lift", 4, 4], ["wave", 4, 4], ["pods", 3, 3]];
  let [i, j, row] = [0, 0, 0];
  for (const [id, w, d] of towers) { if (i + w > W) [i, j, row] = [0, j + row + 1, 0]; put("tower.1." + id, i, j, w, d); i += w + 1; row = Math.max(row, d); }
  ["screen", "bikes", "lockers"].forEach((id, q) => put("street.1." + id, q * 3, 25, 2, 1));
  ["charger", "courier", "floater", "watcher"].forEach((id, q) => put("street.1." + id, 10 + q * 2, 25, 1, 1));
  town.stale = true;
  state.getState().send({ do: "look", at: (y + 9) * n + x + 11 });
  return { why, fun: town.city.lots.size };
}`);
check("towers and street things are built", !spot.why.length, spot.why);
await set({ zoom: size === "laptop" ? 2 : 1 });
await wait(2500);
await shot("quarter");
await run("(t, g, s) => { s.getState().set({ zoom: 1, hour: 21 }); }");
await wait(1500);
await shot("far");

// In the future rows of cars fly between the towers.
await set({ speed: 1 });
check("cars fly between the towers", await page.waitForFunction(() => window.vellixel.game.parade.all.some((p) => p.air && p.key === "people.ride5"), null, { timeout: 25000 }).then(() => true, () => false));
await set({ speed: 0 });

// Free building holds nothing back.
await page.evaluate(() => { const s = window.vellixel.state.getState(); const p = JSON.parse(JSON.stringify(s.pack())); delete p.city; delete p.others; p.objects = p.objects.slice(0, 600); s.send({ do: "open", island: p }); });
await page.waitForFunction(() => window.vellixel.state.getState().mode === "free", null, { timeout: 30000 });
await wait(1500);
await set({ panel: "inventory", welcome: false });
await wait(500);
await page.locator('[id="tab-Homes"]').evaluate((b) => b.click());
await wait(900);
check("free building has the towers without locks", (await page.locator('[data-item^="tower.1."]').count()) >= 5 && !(await page.locator("[data-locked]").count()));
await shot("free");
check("no errors in the console", !problems.length, problems);
await browser.close();
console.log(bad ? `${bad} failed` : "all passed");
process.exit(bad ? 1 : 0);
