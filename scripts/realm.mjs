// The town hall and what lies behind it, by hand: loans, rules, statistics, the sandbox, disasters, the magic gate and other towns.
// node scripts/realm.mjs laptop|phone|small|side [folder for pictures]   (BASE=url)
import { agree, mkdirSync } from "node:fs";
import { launch, open, opened, problems, spot, SIZES } from "./_lib.mjs";
const [size = "laptop", shots] = process.argv.slice(2);
if (shots) mkdirSync(shots, { recursive: true });
const touch = size !== "laptop";
const browser = await launch();
let bad = 0;
const check = (name, ok, more = "") => {
  if (!ok) bad++;
  console.log(`${ok ? "ok  " : "FAIL"} ${size}: ${name} ${ok ? "" : JSON.stringify(more)}`);
};
const page = await open(browser, size, "&test");
const press = async (l) => {
  await l.scrollIntoViewIfNeeded();
  await (touch ? l.tap() : l.click());
  await page.waitForTimeout(250);
};
const shot = (n) => shots && page.screenshot({ path: `${shots}/realm-${size}-${n}.png` });
const view = (f) => page.evaluate((f) => f.split(".").reduce((v, k) => v?.[k], window.vellixel.state.getState()), f);
const set = (s) => page.evaluate((s) => window.vellixel.state.getState().set(s), s);
/** Nothing sticks out of the screen, no button is too small for a thumb, no text is cut. */
const fits = async (name) => {
  const wrong = await page.evaluate(([w, h, touch]) => {
    const p = document.querySelector("[data-open] section, section[aria-label]:has(h2)") ?? document.body;
    const r = p.getBoundingClientRect();
    const out = [];
    if (r.left < -1 || r.right > w + 1 || r.top < -1 || r.bottom > h + 1) out.push(["panel", r.left, r.top, r.right, r.bottom]);
    for (const b of p.querySelectorAll("button")) {
      const q = b.getBoundingClientRect();
      if (q.left < r.left - 1 || q.right > r.right + 1) out.push(["sticks out", b.textContent, q.left, q.right]);
      if (touch && (q.width < 40 || q.height < 40)) out.push(["small", b.textContent, q.width, q.height]);
      if (b.scrollWidth > b.clientWidth + 1) out.push(["cut", b.textContent, b.scrollWidth, b.clientWidth]);
    }
    if (p.scrollWidth > p.clientWidth + 1) out.push(["wide", p.scrollWidth, p.clientWidth]);
    return out;
  }, [SIZES[size].width, SIZES[size].height, touch]);
  check(`${name} fits`, !wrong.length, wrong.slice(0, 5));
  await shot(name);
};
const room = async (id) => {
  if ((await view("panel")) !== "hall") await press(page.locator('nav [data-opens="hall"]'));
  if ((await view("panel")) !== "hall") await press(page.locator('nav [data-opens="hall"]'));
  await press(page.locator(`[data-room="${id}"]`));
  check(`the town hall leads to ${id}`, (await view("panel")) === id, await view("panel"));
};
await press(page.getByRole("button", { name: /Kota baru/ }));
await page.waitForFunction(() => window.vellixel.game.world?.city && window.vellixel.state.getState().town, null, { timeout: 40000 });
await opened(page);
await page.evaluate(() => window.vellixel.state.getState().send({ do: "skip" }));
await set({ speed: 0 });
await page.waitForTimeout(500);

await press(page.locator('nav [data-opens="hall"]'));
await fits("hall");
await room("money");
const money = await view("town.money");
await press(page.locator('[data-loan="0"]'));
check("a loan brings money", (await view("town.money")) > money, await view("town.money"));
await fits("money");
await room("stats");
await fits("stats");
await room("rules");
await fits("rules");
await room("region");
await fits("region");
await room("trouble");
await fits("trouble");
await press(page.locator("[data-sandbox]"));
check("the sandbox opens", (await view("town.sandbox")) === true);
const events = await view("town.events.length");
await press(page.locator('[data-woe="quake"]'));
check("a disaster asks first", (await view("town.events.length")) === events);
await press(page.locator('[data-woe="quake"]'));
await page.waitForTimeout(500);
check("then it comes and the panel makes way", (await view("panel")) === null, [await view("panel")]);
await shot("quake");

// In the sandbox the gate can be built at once.
await room("gate");
await fits("gate-before");
await press(page.getByRole("button", { name: "Tunjukkan" }));
check("the gate's card is on its shelf", await page.locator('[data-item="building.moongate"]').isVisible());
await press(page.locator('[data-item="building.moongate"]'));
await set({ panel: null, item: "building.moongate" });
await page.waitForTimeout(400);
const put = async () => {
  for (const [x, y] of [[126, 136], [124, 133], [128, 132], [122, 137], [130, 137], [126, 130], [118, 134], [132, 133]]) {
    const p = await spot(page, x, y);
    if (touch) await page.touchscreen.tap(p.x, p.y);
    else await page.mouse.click(p.x, p.y);
    await page.waitForTimeout(300);
    await agree(page, touch);
    await page.waitForTimeout(300);
    if (await view("town.magic")) return true;
  }
  return false;
};
check("a click builds the gate", await put(), [await view("notice")]);
await set({ item: null });
await page.waitForTimeout(500);
await room("gate");
await fits("gate");
await press(page.locator('[data-good="cloth"]'));
check("a good is taken off the list", !(await view("town.gate.out")).includes("cloth"), await view("town.gate.out"));
await press(page.locator('[data-order="crystal-2"]'));
check("an order is placed", (await view("town.gate.orders.crystal")) === 2);
await press(page.locator('[data-travel="moon"]'));
await page.waitForTimeout(600);
check("the way through the gate is shown", (await page.locator("[data-loading]").count()) === 1);
await shot("way");
await page.waitForFunction(() => window.vellixel.state.getState().town?.place === "moon", null, { timeout: 30000 });
await opened(page);
await page.waitForTimeout(1500);
check("the player stands in the magic world", (await view("town.place")) === "moon" && (await view("voyage")) === null);
check("the gate there is in view", await page.evaluate(() => {
  const { game } = window.vellixel;
  const o = game.world.objects.find((q) => q.key === "building.moongate");
  const t = game.tileAt(game.cam.toWorld(innerWidth / 2, innerHeight / 2));
  return Math.hypot(t.x - o.x, t.y - o.y) < 14;
}));
await shot("moon");
await set({ zoom: 1 });
await room("region");
await press(page.locator('[data-land="home"]'));
await fits("region-moon");
await press(page.locator('[data-travel="home"]'));
await page.waitForFunction(() => window.vellixel.state.getState().town?.place === "home", null, { timeout: 30000 });
await opened(page);
await room("region");
await press(page.locator('[data-land="bay"]'));
await press(page.locator('[data-travel="bay"]'));
await page.waitForFunction(() => window.vellixel.state.getState().town?.place === "bay", null, { timeout: 30000 });
await opened(page);
await room("region");
await press(page.locator('[data-land="home"]'));
await press(page.locator('[data-travel="home"]'));
await page.waitForFunction(() => window.vellixel.state.getState().town?.place === "home", null, { timeout: 30000 });
await opened(page);
await room("region");
await press(page.locator('[data-land="bay"]'));
await press(page.locator('[data-link="sea"]'));
check("a sea route joins two towns", (await view("town.region")).find((r) => r.id === "bay").links.includes("sea"));
await fits("region-linked");

// A building and its card.
await set({ panel: null });
await page.waitForTimeout(300);
const id = await page.evaluate(() => {
  const { game, state } = window.vellixel;
  const l = [...game.world.city.lots.keys()][0];
  state.getState().set({ selected: { id: l } });
  return l;
});
await page.waitForTimeout(400);
await fits("lot");
await press(page.getByRole("button", { name: "Beri nama" }));
await page.keyboard.type("Rumah Dwi");
await page.keyboard.press("Enter");
await page.waitForTimeout(400);
check("a building gets a name", (await page.getByRole("heading", { name: "Rumah Dwi" }).count()) === 1);
const was = await page.evaluate((id) => window.vellixel.game.world.objects.find((o) => o.id === id).variant, id);
await press(page.locator("[data-redesign]"));
check("and another design", (await page.evaluate((id) => window.vellixel.game.world.objects.find((o) => o.id === id)?.variant, id)) !== was);
await set({ selected: null });

// All of it is still there after a reload.
await page.waitForTimeout(1500);
await page.reload();
await opened(page);
await page.waitForFunction(() => window.vellixel.state.getState().town, null, { timeout: 30000 });
check("everything is there after a reload", (await view("town.region")).filter((r) => r.town).length === 3 && (await view("town.magic")) && (await view("town.sandbox")), await view("town.region"));
check("no errors in the console", !problems.length, problems);
await browser.close();
process.exit(bad ? 1 : 0);
