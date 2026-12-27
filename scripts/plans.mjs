// Ready-made quarters and the zones of services: the gallery, moving, turning, tick and cross, undo, and the picture of a zone.
// node scripts/plans.mjs laptop|phone|small|side [folder for pictures] [free|town]   (BASE=url, FILES=folder of big.json)
import { mkdirSync } from "node:fs";
import { launch, open, opened, problems, SIZES } from "./_lib.mjs";
const [size = "laptop", shots, part] = process.argv.slice(2);
if (shots) mkdirSync(shots, { recursive: true });
const touch = size !== "laptop";
const browser = await launch();
let bad = 0;
let v;
const check = (name, ok, more = "") => {
  if (!ok) bad++;
  console.log(`${ok ? "ok  " : "FAIL"} ${size}: ${name} ${ok ? "" : JSON.stringify(more)}`);
};
const page = await open(browser, size, "&test");
const press = async (l) => {
  await l.scrollIntoViewIfNeeded();
  await (touch ? l.tap() : l.click());
  await page.waitForTimeout(300);
};
const shot = (n) => shots && page.screenshot({ path: `${shots}/plans-${size}-${n}.png` });
const set = (s) => page.evaluate((s) => window.vellixel.state.getState().set(s), s);
const view = () => page.evaluate(() => {
  const s = window.vellixel.state.getState();
  const { world } = window.vellixel.game;
  return { item: s.item, panel: s.panel, draft: s.draft, zoning: s.zoning, selected: s.selected?.id, objects: world.objects.length, mine: world.objects.filter((o) => o.mine).length, money: s.town?.money, undo: s.canUndo, notice: s.notice?.text, ground: world.mat.reduce((a, m, i) => (a + m * (i % 9973)) % 1e9, 0) };
});
const send = (c) => page.evaluate((c) => window.vellixel.state.getState().send(c), c);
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
const drawn = () => page.waitForFunction(() => [...document.querySelectorAll("[data-plans] canvas")].every((c) => c.width > 50), null, { timeout: 60000 });
/** Looks for a place where the quarter in hand fits, the way a player drags it about. */
const settle = async () => {
  const at = await page.evaluate(() => {
    const { game } = window.vellixel;
    const { layout } = game.editor;
    const q = layout.held;
    const n = game.world.size;
    for (let y = 6; y < n - q.d - 6; y += 3) for (let x = 6; x < n - q.w - 6; x += 3) {
      layout.corner = [x, y];
      game.editor.refresh();
      if (window.vellixel.state.getState().draft?.ok) return y * n + x + (q.d >> 1) * n + (q.w >> 1);
    }
    return -1;
  });
  if (at >= 0) await page.evaluate((k) => window.vellixel.game.goTo(k), at);
  await page.waitForTimeout(900);
  return at;
};

if (part !== "town") {
// A free island.
await page.evaluate(() => new Promise((then) => window.vellixel.state.getState().send({ do: "open", island: null, mode: "free", terrain: "plain", then })));
await opened(page);
await set({ welcome: false, panel: null, still: false });
await page.waitForTimeout(500);
if (size === "laptop") await press(page.locator('nav [data-opens="plans"]'));
else {
  await press(page.locator('nav [data-opens="inventory"]'));
  await press(page.locator("[data-open] section button", { hasText: "Template" }).first());
}
check("the gallery opens", (await page.locator("[data-plans] [data-plan]").count()) >= 8);
await drawn();
await fits("gallery");
for (const r of ["Magic", "Cloud"]) {
  await press(page.locator(`[data-plans] [data-realm="${r}"]`));
  await drawn();
  await shot(r);
}
await press(page.locator('[data-plans] [data-realm="Japanese"]'));
await press(page.locator('[data-plan="castle"] button'));
v = await view();
check("the quarter lies on the island at once", v.item === "plan.castle" && !!v.draft && v.draft.turns, v);
check("a place is found", (await settle()) >= 0);
await shot("draft");
const start = await view();
await send({ do: "turn" });
await page.waitForTimeout(200);
const turned = await page.evaluate(() => [window.vellixel.game.editor.layout.held.w, window.vellixel.game.editor.layout.held.d]);
check("it turns", turned[0] === 24 && turned[1] === 22, turned);
await settle();
// A drag on it moves it.
const box = await page.locator("[data-draft]").boundingBox();
const where = () => page.evaluate(() => [...window.vellixel.game.editor.layout.corner]);
const from = await where();
if (!touch) {
  const [cx, cy] = [SIZES[size].width / 2, SIZES[size].height / 2 - 60];
  await page.mouse.move(cx, cy);
  await page.mouse.down();
  await page.mouse.move(cx + 90, cy + 20, { steps: 6 });
  await page.mouse.up();
  await page.waitForTimeout(200);
  const to = await where();
  check("a drag moves it", from.join() !== to.join(), [from, to]);
  await settle();
}
check("the buttons are on the screen", box && box.x >= 0 && box.y >= 0 && box.x + box.width <= SIZES[size].width + 1 && box.y + box.height <= SIZES[size].height + 1, box);
await press(page.locator('[data-draft] [data-do="yes"]'));
await page.waitForTimeout(900);
const built = await view();
check("the green tick builds everything", built.mine > start.mine + 40 && !built.item && !built.draft, [start, built]);
await shot("built");
await send({ do: "undo" });
await page.waitForTimeout(500);
const back = await view();
check("one undo takes it all back", back.mine === start.mine && back.ground === start.ground && back.objects === start.objects, [start, back]);
await set({ item: "plan.neon" });
await page.waitForTimeout(400);
await press(page.locator('[data-draft] [data-do="no"]'));
v = await view();
check("the red cross puts it away", !v.item && !v.draft && v.mine === start.mine, v);
const ghosts = await page.evaluate(() => window.vellixel.game.plans.filter((p) => p.visible).length);
check("nothing of it is left on the island", ghosts === 0, ghosts);

}
if (part !== "free") {
// A town.
if (part !== "town") await set({ panel: "island" });
await page.locator('input[type="file"]').first().setInputFiles(`${process.env.FILES ?? "/tmp"}/big.json`);
await page.waitForFunction(() => window.vellixel.game.world?.city && window.vellixel.state.getState().town?.pop > 100, null, { timeout: 40000 });
await opened(page);
await page.evaluate(() => { const t = window.vellixel.game.mayor.town; t.city.guide = -1; t.city.disasters = false; t.city.money = 30000; window.vellixel.game.mayor.touch(); });
await set({ panel: "plans", welcome: false, speed: 0, zoom: 1 });
await page.waitForTimeout(500);
await drawn();
await fits("town-gallery");
check("no quarter without a use in a town", (await page.locator('[data-plan="neon"]').count()) === 0);
await press(page.locator('[data-plan="market"] button'));
check("a place in the town is found", (await settle()) >= 0);
await shot("town-draft");
const before = await view();
const price = before.draft?.cost;
await press(page.locator('[data-draft] [data-do="yes"]'));
await page.waitForTimeout(700);
const after = await view();
check("the town pays what the bar said", price > 500 && Math.abs(before.money - after.money - price) < 2, [price, before.money, after.money]);
await set({ speed: 3 });
const lots = () => page.evaluate(() => window.vellixel.game.mayor.town.city.lots.size);
const had = await lots();
await page.waitForFunction((had) => window.vellixel.game.mayor.town.city.lots.size > had, had, { timeout: 60000 }).catch(() => {});
check("people build in its zones", (await lots()) > had, had);
await set({ speed: 0 });

// Zones of services.
await press(page.locator('nav[aria-label="Warga dan misi"] [data-opens="services"]'));
await press(page.locator("[data-services] [data-see]").first());
await page.waitForTimeout(900);
v = await view();
check("the panel shows the zone of a service", !!v.zoning && v.selected !== undefined && !v.panel, v);
await fits("zone");
const reach = () => page.evaluate(() => { const z = window.vellixel.game.zone; return [z.shown?.range, z.shown?.ahead, z.strength]; });
const now = await reach();
const best = page.locator("[data-zone] [data-level]").last();
await press(best);
await page.waitForTimeout(500);
const ahead = await reach();
check("a higher star shows a larger zone", ahead[1] > now[1] && ahead[0] === now[0] && ahead[2] === 1, [now, ahead]);
await fits("zone-ahead");
await press(page.locator("[data-zone] button", { hasText: "Bangunan" }).last());
check("the card of the building is back", (await page.locator("[data-zone]").count()) === 0 && (await page.locator("[data-open] section [data-see]").count()) === 1);
await fits("card");
await set({ selected: null });
await page.waitForFunction(() => window.vellixel.game.zone.strength === 0, null, { timeout: 6000 }).catch(() => {});
check("the zone fades when nothing is picked", (await reach())[2] === 0, await reach());
}
check("nothing in the console", !problems.length, problems.slice(0, 4));
console.log(bad ? `${bad} failed` : "all good");
await browser.close();
process.exit(bad ? 1 : 0);
