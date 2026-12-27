// What is put down waits for the green tick, in free building and in a town: node scripts/place.mjs <laptop|phone|small|side> [shots folder]   (BASE=url)
import { launch, lookAt, open, problems, SIZES, spot, sweep, town } from "./_lib.mjs";
const [size = "laptop", shots] = process.argv.slice(2);
const touch = size !== "laptop";
const browser = await launch();
let bad = 0;
const check = (name, ok, extra = "") => (ok || bad++, console.log(ok ? "ok  " : "FAIL", `${size}: ${name}`, ok ? "" : JSON.stringify(extra)));
const page = await open(browser, size, "&test");
const shot = (n) => shots && page.screenshot({ path: `${shots}/place-${size}-${n}.png` });
const press = (l) => (touch ? l.tap() : l.click());
const state = (k) => page.evaluate((k) => window.vellixel.state.getState()[k], k);
const set = (o) => page.evaluate((o) => window.vellixel.state.getState().set(o), o);
const wait = (ms = 250) => page.waitForTimeout(ms);
const act = (what) => page.locator(`[data-do="${what}"]`);
const cards = () => page.locator("#cards").isVisible();
const count = () => page.evaluate(() => window.vellixel.game.world.objects.length);
const at = async (x, y) => { const p = await spot(page, x, y); await (touch ? page.touchscreen.tap(p.x, p.y) : page.mouse.click(p.x, p.y)); await wait(); };
const inside = async () => {
  const b = await page.locator("[data-draft]").boundingBox();
  const { width, height } = SIZES[size];
  return b.x >= 0 && b.y >= 0 && b.x + b.width <= width && b.y + b.height <= height;
};
/** Nothing lies over the buttons. */
const bare = () => page.evaluate(() => [...document.querySelectorAll("[data-draft] button")].every((e) => { const r = e.getBoundingClientRect(); return e.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); }));
const cdp = await page.context().newCDPSession(page);
const down = (p) => (touch ? cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [p] }) : page.mouse.move(p.x, p.y).then(() => page.mouse.down()));
const move = (p) => (touch ? cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [p] }) : page.mouse.move(p.x, p.y));
const up = () => (touch ? cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }) : page.mouse.up());
const ground = () => page.evaluate(() => window.vellixel.game.world.mat.reduce((h, m) => (h * 31 + m) | 0, 7));

for (const mode of ["free", "city"]) {
  const free = mode === "free";
  const tag = free ? "free" : "town";
  await page.evaluate((mode) => window.vellixel.state.getState().send({ do: "open", island: null, mode, terrain: "plain" }), mode);
  await page.waitForFunction((m) => { const s = window.vellixel.state.getState(); return s.mode === m && s.ready && !s.opening && !s.curtain; }, mode, { timeout: 60000 });
  await set({ welcome: false });
  await wait(800);
  if (!free) await page.evaluate(() => { const { game, state } = window.vellixel; game.world.city.guide = -1; game.world.city.money = 50000; game.mayor.touch(); state.getState().set({ speed: 0 }); });
  await lookAt(page, 126, 146, touch ? 1 : 2);
  const [thing, area, tab, tab2] = free ? ["decor.well", "ground.path", "Decor", "Paths"] : ["decor.well", "ground.path", "Services", "Roads"];
  const card = (id) => (free ? page.locator("#cards button").nth({ "decor.well": 3, "ground.path": 0 }[id]) : page.locator(`[data-item="${id}"]`));
  await press(page.locator('nav [data-opens="inventory"]'));
  await press(page.locator(`#tab-${tab}`));
  await wait();
  await card(thing).scrollIntoViewIfNeeded();
  await press(card(thing));
  await wait();
  check(`${tag}: a card in hand hides the inventory`, (await state("item")) === thing && !(await cards()), await state("item"));
  await shot(`${tag}-hand`);
  let n = await count();
  await at(126, 146);
  check(`${tag}: a click only shows where it will stand`, (await count()) === n && !!(await state("draft")), await state("draft"));
  await wait();
  check(`${tag}: the buttons are on screen and bare`, (await inside()) && (await bare()), await page.locator("[data-draft]").boundingBox());
  await shot(`${tag}-ask`);
  // The thing is dragged a little further.
  const pin = () => page.evaluate(() => { const p = window.vellixel.game.editor.pin(); return p && [Math.round(p.x), Math.round(p.y)]; });
  const p0 = await pin();
  const cam0 = await page.evaluate(() => window.vellixel.game.cam.x);
  const from = await page.evaluate(() => { const { game } = window.vellixel; const p = game.editor.pin(); const k = game.cam.scale / devicePixelRatio; return { x: (p.x - game.cam.left) * k, y: (p.y - game.cam.top) * k - 8 }; });
  await down(from);
  for (let i = 1; i <= 6; i++) await move({ x: from.x + i * 10, y: from.y - i * 5 });
  await up();
  await wait();
  const p1 = await pin();
  check(`${tag}: a drag moves the thing and not the island`, p1 && p1[0] > p0[0] && (await page.evaluate(() => window.vellixel.game.cam.x)) === cam0, [p0, p1]);
  await press(act("no"));
  await wait();
  check(`${tag}: the red cross puts everything away`, (await count()) === n && (await state("item")) === null && (await cards()) && !(await state("draft")));
  await press(card(thing));
  await at(126, 146);
  await press(act("again"));
  await wait();
  check(`${tag}: Another builds and keeps it in hand`, (await count()) === n + 1 && (await state("item")) === thing && !(await state("draft")), [n, await count()]);
  await at(126, 146);
  check(`${tag}: a place that is taken cannot be ticked`, (await state("draft"))?.ok === false && (await act("yes").isDisabled()) && !!(await state("draft")).why, await state("draft"));
  await shot(`${tag}-taken`);
  // Up the screen, where the buttons of the last place do not lie.
  await at(129, 140);
  await press(act("yes"));
  await wait();
  check(`${tag}: the green tick builds and brings the inventory back`, (await count()) === n + 2 && (await state("item")) === null && (await cards()), [n, await count()]);
  // Roads.
  await press(page.locator(`#tab-${tab2}`));
  await wait();
  await press(card(area));
  const g0 = await ground();
  const m0 = free ? 0 : (await town(page)).money;
  await sweep(page, [122, 143], [122, 149], touch, false);
  await sweep(page, [122, 149], [125, 149], touch, false);
  await wait();
  check(`${tag}: two drags wait together`, !!(await state("draft")) && (free || ((await ground()) === g0 && (await town(page)).money === m0)), await state("draft"));
  check(`${tag}: their buttons are on screen`, (await inside()) && (await bare()));
  await shot(`${tag}-road`);
  await press(act("no"));
  await wait();
  check(`${tag}: the cross takes both back`, (await ground()) === g0 && (await cards()) && (await state("item")) === null);
  await press(card(area));
  await sweep(page, [122, 143], [122, 149], touch, false);
  await sweep(page, [122, 149], [125, 149], touch, false);
  if (touch) await press(act("yes"));
  else await page.keyboard.press("Enter");
  await wait();
  const g1 = await ground();
  check(`${tag}: the tick keeps both`, g1 !== g0 && (await cards()) && (await state("item")) === null && (free || (await town(page)).money < m0));
  await set({ panel: null });
  await page.evaluate(() => window.vellixel.state.getState().send({ do: "undo" }));
  await wait();
  check(`${tag}: undo still works`, (await ground()) !== g1);
  if (free) {
    // A drag only draws squares. The island changes when the pointer lets go, and nothing smokes.
    const seen = () => page.evaluate(() => { const { game } = window.vellixel; return { marks: game.marks.children.filter((c) => c.visible).length, puffs: game.works.puffs.length, tracks: game.world.objects.filter((o) => o.key.startsWith("rail.")).length }; });
    const rail = "rail.1";
    for (const [what, o] of [["paving", { item: "ground.path", erasing: false }], ["tracks", { item: rail, erasing: false }], ["the eraser", { item: null, erasing: true }]]) {
      await set({ item: null, erasing: false });
      await set({ panel: null, brush: 1, ...o });
      await wait();
      const was = [await ground(), await count()];
      const [p, q] = [await spot(page, 122, 151), await spot(page, 128, 151)];
      await down(p);
      for (let i = 1; i <= 8; i++) await move({ x: p.x + ((q.x - p.x) * i) / 8, y: p.y + ((q.y - p.y) * i) / 8 }), await wait(30);
      const mid = await seen();
      const same = (await ground()) === was[0] && (await count()) === was[1];
      await shot(`squares-${what.replace("the ", "")}`);
      await up();
      await wait(60);
      const after = await seen();
      check(`free: ${what} show squares while they are dragged`, same && mid.marks >= 6 && !mid.puffs, [same, mid]);
      check(`free: and ${what} are done when let go`, (await ground()) !== was[0] || (await count()) !== was[1], after);
      if (what !== "the eraser") await page.keyboard.press("Enter");
      await wait();
    }
    await set({ item: null, erasing: false });
  }
  // Dragging a card out of the inventory.
  await press(page.locator('nav [data-opens="inventory"]'));
  await press(page.locator(`#tab-${tab}`));
  await wait(400);
  await card(thing).scrollIntoViewIfNeeded();
  const b = await card(thing).boundingBox();
  n = await count();
  const a = { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  const to = { x: SIZES[size].width / 2, y: SIZES[size].height / 2 - 20 };
  await down(a);
  for (let i = 1; i <= 4; i++) await move({ x: a.x, y: a.y - i * 8 }), await wait(30);
  const gone = !(await cards());
  for (let i = 1; i <= 8; i++) await move({ x: a.x + ((to.x - a.x) * i) / 8, y: a.y - 32 + ((to.y - a.y + 32) * i) / 8 }), await wait(30);
  await shot(`${tag}-drag`);
  await up();
  await wait();
  check(`${tag}: the inventory goes away while a card is dragged`, gone);
  check(`${tag}: and the thing waits where it was let go`, (await count()) === n && !!(await state("draft")), await state("draft"));
  await press(act("no"));
  await wait();
  check(`${tag}: then the inventory is back`, await cards());
  // Without the question it goes as before.
  await page.evaluate(() => window.vellixel.options.setState({ confirm: false }));
  await press(card(thing));
  await at(119, 146);
  check(`${tag}: without asking it is built at once`, (await count()) === n + 1 && (await state("item")) === thing, [n, await count()]);
  await page.evaluate(() => window.vellixel.options.setState({ confirm: true }));
  await set({ item: null, panel: null });
  if (free) {
    await press(page.locator('nav [data-opens="worlds"]'));
    await wait(500);
    check("four worlds are listed", (await page.locator("[data-travel]").count()) === 4 && (await page.locator('[data-travel="home"]').isDisabled()));
    await shot("worlds");
    for (const to of ["sky", "deep", "moon", "home"]) {
      if (to !== "sky") await press(page.locator('nav [data-opens="worlds"]'));
      await press(page.locator(`[data-travel="${to}"]`));
      const there = await page.waitForFunction((to) => { const s = window.vellixel.state.getState(); return s.realm === to && !s.curtain && !s.opening; }, to, { timeout: 45000 }).then(() => true, () => false);
      check(`one press leads to ${to}`, there);
      await wait(600);
    }
  } else check("the way to the clouds is always at hand", (await page.locator('nav [data-opens="worlds"]').count()) === 1);
}
check("nothing in the console", !problems.length, problems.slice(0, 4));
await browser.close();
process.exit(bad ? 1 : 0);
