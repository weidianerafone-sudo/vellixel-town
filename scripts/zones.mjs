// Zones, the calendar buttons, houses that go up and the small map: node scripts/zones.mjs laptop|phone [folder for pictures]   (BASE=url)
import { agree, launch, live, lookAt, open, opened, problems, spot, sweep, town } from "./_lib.mjs";
const [size = "laptop", shots] = process.argv.slice(2);
const touch = size !== "laptop";
const browser = await launch();
let bad = 0;
const check = (name, ok, more = "") => {
  if (!ok) bad++;
  console.log(`${ok ? "ok  " : "FAIL"} ${size}: ${name} ${ok ? "" : JSON.stringify(more)}`);
};
const page = await open(browser, size, "&test");
const press = (l) => (touch ? l.tap() : l.click());
const shot = (n) => shots && page.screenshot({ path: `${shots}/zones-${size}-${n}.png` });
const state = (f) => page.evaluate((f) => window.vellixel.state.getState()[f], f);
const set = (s) => page.evaluate((s) => window.vellixel.state.getState().set(s), s);
await press(page.getByRole("button", { name: /Kota baru/ }));
await page.waitForFunction(() => window.vellixel.game.world?.city && window.vellixel.state.getState().town, null, { timeout: 30000 });
await opened(page);
await page.evaluate(() => window.vellixel.state.getState().send({ do: "skip" }));
await set({ speed: 0 });
await lookAt(page, 128, 138, touch ? 1 : 2);
await page.evaluate(() => window.vellixel.state.getState().set({ item: "ground.path" }));
await sweep(page, [131, 141], [131, 131], touch);

// A card is pulled from the menu onto the island.
const goTo = async (x, y) => {
  await page.evaluate(([x, y]) => window.vellixel.game.goTo((y + 52) * window.vellixel.game.world.size + x + 72), [x, y]);
  await page.waitForTimeout(1500);
};
const menu = async () => {
  await press(page.locator('nav [data-opens="inventory"]'));
  await press(page.locator("#tab-Zones"));
  await page.waitForTimeout(250);
};
const zonesOf = (z) => page.evaluate((z) => window.vellixel.game.world.city.zones.reduce((n, v) => n + (v === z ? 1 : 0), 0), z);
const cdp = await page.context().newCDPSession(page);
const down = (p) => (touch ? cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [p] }) : page.mouse.move(p.x, p.y).then(() => page.mouse.down()));
const move = (p) => (touch ? cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [p] }) : page.mouse.move(p.x, p.y));
const up = () => (touch ? cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }) : page.mouse.up());
await menu();
await goTo(126, touch ? 131 : 134);
const card = await page.locator('[data-item="zone.shop"]').boundingBox();
const from = { x: card.x + card.width / 2, y: card.y + card.height / 2 };
const to = await spot(page, 126, 134);
const shops = await zonesOf(2);
await down(from);
// A finger pulls the card up first, for sideways it scrolls the row.
if (touch) for (let i = 1; i <= 3; i++) await move({ x: from.x, y: from.y - i * 12 }), await page.waitForTimeout(30);
for (let i = 1; i <= 10; i++) await move({ x: from.x + ((to.x - from.x) * i) / 10, y: from.y + ((to.y - from.y) * i) / 10 }), await page.waitForTimeout(30);
await page.waitForTimeout(300);
await shot("card");
await up();
await page.waitForTimeout(300);
check("a dropped card waits for the green tick", (await zonesOf(2)) === shops && (await state("draft"))?.ok === true, await state("draft"));
await agree(page, touch);
check("a card that is dropped paints room for a building", (await zonesOf(2)) - shops === 4, (await zonesOf(2)) - shops);
check("the hand is empty then and the menu is back", (await state("item")) === null && (await page.locator("#cards").isVisible()), [await state("item"), await state("panel")]);
await press(page.locator('[data-item="zone.shop"]'));
await page.waitForTimeout(200);
check("a pressed card makes the menu go away", (await state("item")) === "zone.shop" && !(await page.locator("#cards").isVisible()));
await page.keyboard.press("Escape");
await page.waitForTimeout(300);
check("and Escape brings it back", await page.locator("#cards").isVisible());
await shot("menu");
const free = await page.evaluate(() => document.querySelector("[data-menu]").getBoundingClientRect().top - (document.querySelector("header").getBoundingClientRect().bottom));
check("there is ground left to build on", free >= 110, free);
if (!touch) {
  await page.hover('[data-item="zone.work"]');
  const [colour] = await page.evaluate(() => [getComputedStyle(document.querySelector('[data-item="zone.work"]')).backgroundColor]);
  check("a card under the mouse turns see-through orange", /rgba\(253, 146, 64, 0\.4/.test(colour) || /253.*0\.4/.test(colour), colour);
}
await press(page.getByRole("button", { name: "Tutup panel" }));

await goTo(128, 134);

// A thin drag still gives plots that a building fits on, and shows them before the finger is up.
const [a, b] = [await spot(page, 128, 131), await spot(page, 128, 138)];
await set({ item: "zone.home" });
const homes = await zonesOf(1);
await down(a);
for (let i = 1; i <= 8; i++) await move({ x: a.x + ((b.x - a.x) * i) / 8, y: a.y + ((b.y - a.y) * i) / 8 }), await page.waitForTimeout(40);
await page.waitForTimeout(500);
const q = await state("quote");
await shot("drag");
check("buildings are shown while dragging, with the price", q && q.builds > 0 && q.cost > 0 && !q.why, q);
check("the text says how many fit", /muat \d+ bangunan/.test(await page.locator("[class*=hint]").innerText()), await page.locator("[class*=hint]").innerText());
await up();
await agree(page, touch);
const grew = (await zonesOf(1)) - homes;
check("a thin drag is at least two tiles wide", grew >= 14, grew);
check("the zone tells what happens next", /Lahannya siap/.test(await page.locator("[class*=notice]").innerText().catch(() => "")));
await page.keyboard.press("Escape");

// Pause and pace.
const halt = page.locator('[data-speed="0"]');
const box = await halt.boundingBox();
check("the pause button is large", box.width >= 120 && box.height >= 46, box);
await press(halt);
check("one press starts the days", (await state("speed")) === 1, await state("speed"));
await press(page.locator('[data-speed="3"]'));
check("4x is chosen", (await state("speed")) === 3 && (await page.locator('[data-speed="3"]').getAttribute("aria-pressed")) === "true");
await press(halt);
check("and one press stops them", (await state("speed")) === 0);
await page.keyboard.press("Space");
check("the space bar goes on at the same pace", (await state("speed")) === 3, await state("speed"));
await page.waitForTimeout(300);
await page.keyboard.press("Space");
check("and stops again", (await state("speed")) === 0);
check("the calendar shows that it is paused, without a frame", (await page.locator("[data-paused]").count()) === 1 && (await page.locator("[class*=frozen]").count()) === 0);

// Paused days stop the people too, and the button for motion still starts them on its own.
await page.keyboard.press("Escape");
// Slow days, so that the first houses are still to come further down.
await set({ speed: 1 });
const people = () => page.evaluate(() => [...window.vellixel.game.passers.values()].filter((a) => a.node.visible).map((a) => [a.node.x, a.node.y]));
await page.waitForFunction(() => [...window.vellixel.game.passers.values()].filter((a) => a.node.visible).length >= 4, null, { timeout: 40000 }).catch(() => {});
const p0 = await people();
check("people are out between the houses", p0.length >= 4, p0.length);
const moved = async () => {
  const a = await page.evaluate(() => window.vellixel.game.crowd.all.reduce((n, p) => n + p.run, 0));
  await page.waitForTimeout(1500);
  return (await page.evaluate(() => window.vellixel.game.crowd.all.reduce((n, p) => n + p.run, 0))) !== a;
};
check("and they walk", await moved());
await page.keyboard.press("Space");
check("they stand still while the days are paused", (await state("speed")) === 0 && !(await moved()));
await shot("paused");
await press(page.getByRole("button", { name: "Gerakan", exact: true }));
check("motion can be turned on while the days are paused", (await moved()) && (await state("speed")) === 0);
await page.keyboard.press("Space");
check("they walk when the days go on", await moved());
await page.keyboard.press("Space");
check("and pausing again stops them", !(await moved()));
await press(page.getByRole("button", { name: "Gerakan", exact: true }));
await press(page.getByRole("button", { name: "Gerakan", exact: true }));
await page.waitForTimeout(200);
check("a button stops all motion", !(await moved()) && (await state("still")));
await shot("still");
await press(page.getByRole("button", { name: "Gerakan", exact: true }));
check("and starts it again", (await moved()) && !(await state("still")));

// A computer without animation effects still gets people, also one where an older version kept them away.
{
  const calm = await browser.newContext({ viewport: page.viewportSize(), reducedMotion: "reduce" });
  await calm.addInitScript(() => localStorage.getItem("vellixel.sky") ?? localStorage.setItem("vellixel.sky", '{"still":true}'));
  const other = await open(browser, size, "&test", calm);
  await other.getByText("Kota baru").first().click();
  const out = await other.waitForFunction(() => window.vellixel.game.crowd.all.filter((p) => p.run > 0).length >= 4, null, { timeout: 30000 }).then(() => true, () => false);
  check("people walk on a device that asks for less motion", out && !(await other.evaluate(() => window.vellixel.state.getState().still)));
  await calm.close();
}

// What the advice asks for is in hand with one press, with its card in the open menu.
const act = page.locator("[data-news] button").filter({ hasText: "Bangun" });
if (await act.count()) {
  await press(act.first());
  await page.waitForTimeout(700);
  const it = await state("item");
  check("the advice puts it in hand", !!it && !(await page.locator("#cards").isVisible()), it);
  await shot("advice");
  await page.keyboard.press("Escape");
  await page.waitForTimeout(300);
  const card = await page.locator(`[data-item="${it}"]`).boundingBox();
  check("its card is in the menu that comes back", card && card.x >= 0 && card.x + card.width <= page.viewportSize().width && (await page.locator('nav [data-opens="inventory"][aria-pressed="true"]').count()) <= 1, card);
  await press(page.getByRole("button", { name: "Tutup panel" }));
} else check("the advice has something to build", false);

// Houses go up behind poles and do not pop into view.
const jobs = () => page.evaluate(() => window.vellixel.game.works.jobs.size);
await set({ speed: 3 });
const seen = await page.waitForFunction(() => window.vellixel.game.works.jobs.size > 0, null, { timeout: 30000, polling: 50 }).then(() => true, () => false);
check("a new building goes up step by step", seen);
check("with builders beside it", await page.waitForFunction(() => window.vellixel.game.crowd.all.some((p) => p.site !== undefined && p.key === "people.carpenter"), null, { timeout: 6000, polling: 50 }).then(() => true, () => false));
await page.waitForTimeout(700);
await shot("works");
await set({ speed: 0 });
const lots = (await town(page)).lots;
await page.waitForFunction(() => window.vellixel.game.works.jobs.size === 0, null, { timeout: 30000 }).catch(() => {});
check("and is finished, also while the days stand still", (await jobs()) === 0 && lots > 4, [await jobs(), lots]);
check("the poles are gone then", await page.evaluate(() => window.vellixel.game.list.every((a) => a.worn.frames.includes(a.node.texture))));
await shot("built");

// The small map.
if (touch) await press(page.locator('nav [data-opens="layers"]'));
await page.waitForTimeout(500);
const map = await page.locator('[role=img][class*=chart]:visible').boundingBox();
const was = await page.evaluate(() => [window.vellixel.game.cam.x, window.vellixel.game.cam.y]);
const dot = { x: map.x + map.width * 0.3, y: map.y + map.height * 0.5 };
if (touch) await page.touchscreen.tap(dot.x, dot.y);
else await page.mouse.click(dot.x, dot.y);
await page.waitForTimeout(1500);
const now = await page.evaluate(() => [window.vellixel.game.cam.x, window.vellixel.game.cam.y, window.vellixel.game.terrain.w]);
check("the small map moves the view there", Math.abs(now[0] / now[2] - 0.3) < 0.03 && now[0] !== was[0], [was, now]);
await live(page, 5);
check("no errors in the console", !problems.length, problems.slice(0, 4));
await browser.close();
process.exit(bad ? 1 : 0);
