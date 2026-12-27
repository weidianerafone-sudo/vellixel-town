// A new player follows the guide from the first step to the last with the mouse or a finger, then takes a mission: node scripts/guide.mjs [size ...]   (BASE=url)
import { launch, open, problems, SIZES, spot as spotOf, sweep, town } from "./_lib.mjs";
const browser = await launch();
let bad = 0;
const check = (name, ok, extra = "") => (ok || bad++, console.log(ok ? "PASS" : "FAIL", name, extra));
const sizes = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(SIZES);
for (const size of sizes) {
  const touch = size !== "laptop";
  const page = await open(browser, size, "&test");
  const press = (l) => (touch ? l.tap() : l.click());
  const shot = (n) => page.screenshot({ path: `shots/guide-${size}-${n}.png` });
  const step = () => page.evaluate(() => window.vellixel.game.mayor.town.city.guide);
  const at = async (n, name) => {
    const ok = await page.waitForFunction((n) => window.vellixel.game.mayor.town.city.guide === n, n, { timeout: 20000 }).then(() => true, () => false);
    check(`${size}: ${name}`, ok, ok ? "" : `at step ${await step()}`);
  };
  await press(page.getByRole("button", { name: /Kota baru/ }));
  await page.waitForSelector("[data-loading]", { state: "detached", timeout: 60000 }).catch(() => {});
  await page.waitForFunction(() => window.vellixel.game.mayor && !window.vellixel.state.getState().curtain, null, { timeout: 60000 });
  await page.locator("[data-step=look]").waitFor();
  // Every button that the arrow points at gets pressed, as a new player would.
  const pointed = async () => {
    const p = page.locator("div[class*=pointer]");
    await p.waitFor({ timeout: 8000 });
    await page.waitForTimeout(250);
    const r = await p.boundingBox();
    const [x, y] = [r.x + r.width / 2, r.y + r.height / 2];
    if (touch) await page.touchscreen.tap(x, y);
    else await page.mouse.click(x, y);
    await page.waitForTimeout(250);
  };
  const take = async (id) => {
    for (let i = 0; i < 4 && (await page.evaluate(() => window.vellixel.state.getState().item)) !== id; i++) await pointed();
    check(`${size}: the arrow leads to ${id}`, (await page.evaluate(() => window.vellixel.state.getState().item)) === id);
    check(`${size}: the menu makes way`, (await page.locator("#cards").count()) === 1 && !(await page.locator("#cards").isVisible()));
  };
  const follow = async (n) => {
    await page.waitForTimeout(900);
    const spot = await page.evaluate(() => {
      const { game } = window.vellixel;
      const s = game.mayor.town.guideSpot();
      const n = game.world.size;
      const off = n > 192 ? [72, 52] : [0, 0];
      return s && [s.from, s.to].map((k) => [(k % n) - off[0], Math.floor(k / n) - off[1]]);
    });
    if (n) await shot(n);
    const bare = [];
    for (const [x, y] of spot) {
      const p = await spotOf(page, x, y);
      bare.push(await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.tagName === "CANVAS" || !!document.elementFromPoint(x, y)?.closest("[role=img]"), p));
    }
    check(`${size}: nothing covers the glowing ground`, bare.every(Boolean), bare.join());
    await sweep(page, spot[0], spot[1], touch, false);
    if (n) await shot(`${n}-ask`);
    // The arrow leads to the green tick.
    await pointed();
    check(`${size}: the menu is back and the hand is empty`, (await page.locator("#cards").isVisible()) && (await page.evaluate(() => window.vellixel.state.getState().item)) === null);
  };
  if (touch) {
    const cdp = await page.context().newCDPSession(page);
    const w = SIZES[size].width / 2;
    const h = SIZES[size].height / 2 + 30;
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: w, y: h }] });
    for (let i = 1; i < 6; i++) await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: w + i * 5, y: h + i * 2 }] });
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  } else {
    await page.mouse.move(700, 450);
    await page.mouse.down();
    await page.mouse.move(740, 470, { steps: 5 });
    await page.mouse.up();
  }
  await at(1, "looking around");
  await page.waitForTimeout(400);
  await take("ground.path");
  await follow("road");
  await at(2, "the first road");
  await take("zone.home");
  await follow("home");
  await at(3, "the first homes");
  check(`${size}: a home goes up at once`, await page.waitForFunction(() => window.vellixel.game.world.city.lots.size > 4, null, { timeout: 15000 }).then(() => true, () => false));
  await pointed();
  await at(4, "faster days");
  await take("decor.well");
  await follow("well");
  await at(5, "the well");
  await pointed();
  await at(6, "a pause");
  check(`${size}: the calendar says so`, await page.locator("[data-paused]", { hasText: "Dijeda" }).first().isVisible());
  await take("zone.shop");
  await follow("shop");
  await at(7, "the shop zone");
  await pointed();
  await page.waitForTimeout(400);
  await shot("tax");
  const slider = page.locator('input[type="range"]').first();
  await slider.focus();
  await page.keyboard.press("ArrowRight");
  await at(-1, "the tax ends the guide");
  await page.waitForTimeout(500);
  await page.evaluate(() => window.vellixel.state.getState().set({ panel: null }));
  await page.evaluate(() => document.activeElement?.blur());
  await page.locator('[data-speed="0"]').first().waitFor();
  await press(page.locator('[data-speed="0"]').first());
  check(`${size}: one press goes on`, await page.evaluate(() => window.vellixel.state.getState().speed > 0));
  await page.keyboard.press("Space");
  check(`${size}: the space bar stops`, await page.evaluate(() => window.vellixel.state.getState().speed === 0));
  await press(page.locator("[data-opens=quests]"));
  await page.waitForTimeout(400);
  await shot("quests");
  const gift = page.getByRole("button", { name: "Ambil hadiah" }).first();
  if (await gift.count()) {
    const before = (await town(page)).money;
    await press(gift);
    await page.waitForTimeout(300);
    check(`${size}: a mission pays`, (await town(page)).money > before);
  } else check(`${size}: missions are listed`, (await page.locator("section li").count()) === 3);
  await page.close();
}
check("console", !problems.length, problems.slice(0, 4).join(" | "));
await browser.close();
console.log(bad ? `${bad} failed` : "all passed");
process.exit(bad ? 1 : 0);
