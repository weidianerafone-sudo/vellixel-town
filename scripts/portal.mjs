// Building freely after a town, and the magic gate and the rocket there: node scripts/portal.mjs laptop|phone [folder for pictures]   (BASE=url)
import { agree, launch, open, opened, problems } from "./_lib.mjs";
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
const shot = (n) => shots && page.screenshot({ path: `${shots}/portal-${size}-${n}.png` });
const state = (f) => page.evaluate((f) => window.vellixel.state.getState()[f], f);
const set = (s) => page.evaluate((s) => window.vellixel.state.getState().set(s), s);
const until = (f, arg) => page.waitForFunction(f, arg, { timeout: 30000 }).then(() => true, () => false);
const marks = () => page.evaluate(() => window.vellixel.game.ground.node.children.filter((c) => c.visible).length);
const count = (key) => page.evaluate((key) => window.vellixel.game.world.objects.filter((o) => !key || o.key === key).length, key);
const there = async () => {
  await until(() => !window.vellixel.state.getState().opening && !window.vellixel.state.getState().voyage);
  await opened(page);
  await page.waitForTimeout(400);
};

// A town whose zones and maps are on screen when the player leaves it.
await press(page.getByRole("button", { name: /Kota baru/ }));
await until(() => window.vellixel.state.getState().town);
await opened(page);
await page.evaluate(() => window.vellixel.state.getState().send({ do: "skip" }));
await set({ panel: "inventory", item: "zone.shop" });
await page.waitForTimeout(500);
check("the zones of a town show", (await marks()) > 0);
await press(page.locator('nav [data-opens="island"]'));
await press(page.getByRole("button", { name: "Mulai baru" }));
await press(page.getByRole("button", { name: /Membangun bebas/ }));
await until(() => window.vellixel.state.getState().mode === "free");
await there();
check("none of them stays on the free island", (await marks()) === 0, await marks());
check("and nothing of the town in the menus", (await state("town")) === null && (await state("layer")) === null);

// The inventory has a Japanese part, a magic one and one from the clouds, with equally many things. The gate has a kind of its own, with the rocket and the submarine.
await press(page.locator('nav [data-opens="inventory"]'));
const parts = await page.locator("[data-realm] small").allTextContents();
check("all four parts hold equally many things", parts.length === 4 && new Set(parts).size === 1 && +parts[0] >= 300, parts);
await shot("japanese");
// Slow: PART=way leaves the shelves out, PART=shelves stops after them.
for (const realm of process.env.PART === "way" ? ["Magic"] : ["Cloud", "Japanese", "Magic"]) {
  await press(page.locator(`[data-realm="${realm}"]`));
  if (process.env.PART === "way") break;
  for (const tab of await page.getByRole("tab").all()) {
    await press(tab);
    const full = await page.waitForFunction(() => { const all = [...document.querySelectorAll("#cards canvas")]; return all.length > 7 && all.every((c) => c.width > 3); }, null, { timeout: 8000 }).then(() => true, () => false);
    const name = await tab.textContent();
    check(`${realm} ${name}: every card has a picture`, full, await page.locator("#cards button").count());
    await shot(`${realm}-${name}`);
  }
}
if (process.env.PART === "shelves") {
  await browser.close();
  process.exit();
}
await press(page.getByRole("tab", { name: "Antar dunia" }));
const card = page.locator("#cards button").first();
check("the gate is in the inventory", /Gerbang sihir/i.test(await card.textContent()), await card.textContent());
await press(card);
await page.waitForTimeout(300);
// Somewhere flat and open, near the middle of the screen.
const place = await page.evaluate(() => {
  const { game } = window.vellixel;
  const n = game.world.size;
  const open = (x, y) => { for (let j = -5; j <= 1; j++) for (let i = -6; i <= 1; i++) { const k = (y + j) * n + x + i; if (game.world.mat[k] !== 1 && game.world.mat[k] !== game.world.mat[y * n + x] || game.world.level[k] !== game.world.level[y * n + x] || game.world.taken[k] || game.world.mat[k] === 0) return false; } return true; };
  const [cx, cy] = [Math.floor(n / 2), Math.floor(n / 2)];
  for (let r = 0; r < 90; r++) for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) if (Math.max(Math.abs(x - cx), Math.abs(y - cy)) === r && open(x, y)) return [x, y];
});
// The panel would lie over the spot.
await set({ zoom: 1, panel: null });
await page.waitForTimeout(200);
await set({ item: "building.moongate" });
await page.evaluate(([x, y]) => window.vellixel.game.goTo(y * window.vellixel.game.world.size + x), place);
await page.waitForTimeout(1500);
const onScreen = ([x, y]) => page.evaluate(([x, y]) => {
  const { cam, world, terrain } = window.vellixel.game;
  const s = cam.scale / devicePixelRatio;
  const wx = (x - y) * 16 + terrain.ox;
  const wy = (x + y) * 8 + terrain.oy - world.level[Math.floor(y) * world.size + Math.floor(x)] * 12;
  return [(wx - cam.left) * s, (wy - cam.top) * s];
}, [x, y]);
const tap = async (p) => (touch ? page.touchscreen.tap(...p) : page.mouse.click(...p));
await tap(await onScreen([place[0] - 2, place[1] - 2]));
await agree(page, touch);
await page.waitForTimeout(800);
check("the gate stands on the island", (await count("building.moongate")) === 1, [place, await onScreen(place), await state("notice"), await state("item")]);
await set({ item: null });
await set({ panel: null });
await page.waitForTimeout(400);
await shot("gate");
const mine = await count();
const gate = await page.evaluate(() => {
  const { game } = window.vellixel;
  const a = [...game.actors.values()].find((a) => a.o.key === "building.moongate");
  const s = game.cam.scale / devicePixelRatio;
  const e = a.worn.reach;
  // Some pixel of the gate that a click can hit.
  for (let y = e.y + e.h - 3; y > e.y; y -= 3) for (let x = e.x; x < e.x + e.w; x += 3) if (game.objectAt({ x: a.x + x, y: a.y - a.lift + y })?.key === "building.moongate") return [(a.x + x - game.cam.left) * s, (a.y - a.lift + y - game.cam.top) * s];
});
await tap(gate);
check("a click on it opens the way", await until(() => window.vellixel.state.getState().panel === "gate"));
await page.waitForTimeout(300);
await shot("panel");
await press(page.locator('[data-travel="moon"]'));
await until(() => window.vellixel.state.getState().realm === "moon");
await there();
check("the magic world is on screen, without a town", (await state("realm")) === "moon" && (await state("mode")) === "free");
check("with a gate and folk of its own", (await count("building.moongate")) === 1 && (await count("people.elf")) > 0);
await page.waitForTimeout(6000);
check("who walk about", await page.evaluate(() => [...window.vellixel.game.walkers.all.values()].some((w) => w.o.key.startsWith("people.") && w.run > 0)));
await shot("moon");

// It is still there after a reload, and the way back leads to the same island.
await page.evaluate(() => dispatchEvent(new Event("pagehide")));
await page.waitForTimeout(1500);
await page.reload();
await opened(page);
check("a reload stays in the magic world", (await state("realm")) === "moon");
await set({ panel: "gate" });
await press(page.locator('[data-travel="home"]'));
await until(() => window.vellixel.state.getState().realm === "home");
await there();
check("the island at home is as it was left", (await count()) === mine && (await count("building.moongate")) === 1, [mine, await count()]);

// A rocket base does the same for the land above the clouds.
await page.evaluate(() => {
  const { game, state } = window.vellixel;
  const o = game.world.objects.find((q) => q.key === "building.moongate");
  state.getState().set({ selected: null, item: null, panel: null });
  const rocket = { ...o, id: 1e6, key: "building.rocket", mine: true };
  game.commit({ tiles: [], add: [rocket], remove: [o] });
});
await page.waitForTimeout(600);
await set({ panel: "heaven" });
await press(page.locator('[data-travel="sky"]'));
await until(() => window.vellixel.state.getState().realm === "sky");
await there();
check("the land above the clouds is on screen, without a town", (await state("realm")) === "sky" && (await state("mode")) === "free");
check("with a rocket, folk and houses of its own", (await count("building.rocket")) === 1 && (await count("people.angel")) > 0 && (await count("kingdom.4.hut")) > 0);
await page.waitForTimeout(2500);
await shot("sky");
await press(page.locator('nav [data-opens="inventory"]'));
check("the inventory opens with the things of the clouds", (await page.locator('[data-realm="Cloud"]').getAttribute("aria-pressed")) === "true");
// A few of them on the island itself.
await set({ panel: null });
await page.evaluate(() => {
  const { game } = window.vellixel;
  const world = game.world;
  const c = world.size / 2;
  const keys = ["cloud.1.villa", "cloud.2.house", "cloud.3.cottage", "cloud.4.hut", "cloud.2.carousel", "people.skyqueen", "animal.sunlion", "tree.balloontree", "light.littlesun", "people.skyship3"];
  game.commit({ tiles: [], add: keys.map((key, i) => ({ id: 2e6 + i, key, variant: 0, facing: 0, x: c + (i % 4) * 5 - 8, y: c + Math.floor(i / 4) * 6 - 6, mine: true })), remove: [] });
});
await page.waitForTimeout(900);
check("things of the clouds stand on the island", (await count("cloud.1.villa")) === 1 && (await count("animal.sunlion")) === 1);
await shot("cloud-things");
await set({ panel: "heaven" });
await press(page.locator('[data-travel="home"]'));
await until(() => window.vellixel.state.getState().realm === "home");
await there();
check("and the rocket flies home", (await count("building.rocket")) === 1 && (await count("people.angel")) === 0);
check("nothing in the console", problems.length === 0, problems);
await browser.close();
process.exit(bad ? 1 : 0);
