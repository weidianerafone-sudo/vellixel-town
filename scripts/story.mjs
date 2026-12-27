// The main story by hand: listening, goals, monuments, the dragon, the choice at the end, and the lofi songs.
// node scripts/story.mjs laptop|phone|small|side [folder for pictures]   (BASE=url)
import { mkdirSync } from "node:fs";
import { launch, live, open, opened, problems, SIZES } from "./_lib.mjs";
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
const shot = (n) => shots && page.screenshot({ path: `${shots}/story-${size}-${n}.png` });
const view = (f) => page.evaluate((f) => f.split(".").reduce((v, k) => v?.[k], window.vellixel.state.getState()), f);
const set = (s) => page.evaluate((s) => window.vellixel.state.getState().set(s), s);
/** Changes the town behind the back of the rules. */
const cheat = async (patch) => {
  await page.evaluate((patch) => {
    const { mayor } = window.vellixel.game;
    const { got, stock, ...rest } = patch;
    const { city } = mayor.town;
    for (const g of got ?? []) city.tale.got.add(g);
    Object.assign(city.gate.stock, stock);
    Object.assign(city, rest);
    mayor.touch();
  }, patch);
  await page.waitForTimeout(500);
};
const fits = async (name, where) => {
  const wrong = await page.evaluate(([where, w, h, touch]) => {
    const p = document.querySelector(where);
    const r = p.getBoundingClientRect();
    const out = [];
    if (r.left < -1 || r.right > w + 1 || r.top < -1 || r.bottom > h + 1) out.push(["box", r.left, r.top, r.right, r.bottom]);
    for (const b of p.querySelectorAll("button")) {
      const q = b.getBoundingClientRect();
      if (q.left < r.left - 1 || q.right > r.right + 1) out.push(["sticks out", b.textContent]);
      if (touch && (q.width < 40 || q.height < 40)) out.push(["small", b.textContent, q.width, q.height]);
      if (b.scrollWidth > b.clientWidth + 1) out.push(["cut", b.textContent]);
    }
    if (p.scrollWidth > p.clientWidth + 1) out.push(["wide", p.scrollWidth, p.clientWidth]);
    return out;
  }, [where, SIZES[size].width, SIZES[size].height, touch]);
  check(`${name} fits`, !wrong.length, wrong.slice(0, 5));
  await shot(name);
};
/** Presses "next" until the scene closes or asks something. */
const hear = async () => {
  for (let i = 0; i < 40 && (await page.locator("dialog[data-scene]").count()); i++) {
    if (await page.locator("[data-end]").count()) return;
    await press(page.locator("[data-next]"));
  }
  await page.waitForTimeout(500);
};
const quests = () => set({ panel: "story", item: null, selected: null });

await press(page.getByRole("button", { name: /Kota baru/ }));
await page.waitForFunction(() => window.vellixel.game.world?.city && window.vellixel.state.getState().town, null, { timeout: 40000 });
await opened(page);
await cheat({ guide: -1, disasters: false });
await set({ speed: 0, panel: null });
check("nobody calls in a hamlet", (await view("town.tale.stage")) === "locked");
await quests();
await page.waitForTimeout(300);
await fits("locked", "[data-open] section");
await cheat({ rank: 1 });
await set({ panel: null });
await page.waitForTimeout(400);
check("a village gets a visitor", await page.locator("[data-tale]").isVisible());
await shot("call");
await set({ speed: 3 });
await press(page.locator("[data-tale] [data-listen]"));
const day = await page.evaluate(() => window.vellixel.game.mayor.town.city.day);
await page.waitForTimeout(1600);
await fits("scene", "dialog[data-scene]");
check("the days wait for the story", (await page.evaluate(() => window.vellixel.game.mayor.town.city.day)) === day);
await page.keyboard.press("Escape");
await page.waitForTimeout(400);
check("Escape puts it off", (await view("town.tale.stage")) === "new");
await press(page.locator("[data-tale] [data-listen]"));
await hear();
check("then the chapter begins", (await view("town.tale.stage")) === "on");
await set({ speed: 0 });
await quests();
await page.waitForTimeout(300);
await fits("goals", "[data-open] section");
await press(page.locator('[data-goal="pray"] button'));
check("a goal shows its card", await page.locator('[data-item="decor.hokora"]').isVisible());
await press(page.locator("#tab-Story"));
await page.waitForTimeout(400);
check("the monuments wait for their chapter", (await page.locator("#cards [data-locked]:not([data-item^=\"keep.\"])").count()) === 12);
await shot("shelf");
await cheat({ got: ["pray", "folk"] });
await set({ panel: null });
await page.waitForTimeout(400);
const money = await view("town.money");
await press(page.locator("[data-tale] [data-listen]"));
// Each line writes itself first: a press before its end only finishes it.
for (let i = 0; i < 2; i++) {
  await page.waitForTimeout(2500);
  await press(page.locator("[data-next]"));
}
await page.waitForTimeout(2500);
await fits("gift", "dialog[data-scene]");
await hear();
check("the chapter pays", (await view("town.money")) === money + 400, [money, await view("town.money")]);
await set({ panel: "inventory" });
await page.waitForTimeout(400);
check("and opens its monument", (await page.locator("#cards [data-locked]:not([data-item^=\"keep.\"])").count()) === 11);

// On to the last chapter.
await page.evaluate(() => (window.vellixel.game.mayor.town.city.tale.at = 7));
await cheat({ rank: 4, money: 50000, stock: { crystal: 200 } });
await live(page, 60);
await set({ panel: null });
await page.waitForTimeout(400);
await press(page.locator("[data-tale] [data-listen]"));
await page.waitForTimeout(1500);
await shot("dragon");
await press(page.locator("[data-skip]"));
await page.waitForTimeout(600);
check("the dragon comes", await page.locator("[data-boss]").isVisible());
await page.waitForTimeout(1500);
await shot("sky");
await press(page.locator("[data-boss] button").first());
await page.waitForTimeout(300);
await fits("fight", "[data-open] section");
for (const m of ["bolt", "heroes", "song"]) await press(page.locator(`[data-move="${m}"]`));
check("three moves hurt it", (await view("town.tale.hp")) <= 77, await view("town.tale.hp"));
check("and then they rest", await page.locator('[data-move="bolt"]').isDisabled());

await page.waitForTimeout(1500);
await page.reload();
await opened(page);
await page.waitForFunction(() => window.vellixel.state.getState().town, null, { timeout: 30000 });
check("the fight goes on after a reload", (await view("town.tale.fighting")) && (await view("town.tale.hp")) <= 77 && (await view("town.events")).some((e) => e.boss));
await set({ speed: 0 });
await page.evaluate(() => (window.vellixel.game.mayor.town.city.tale.hp = 1));
await cheat({ stock: { crystal: 200 } });
await live(page, 6);
await quests();
await page.waitForTimeout(400);
await press(page.locator('[data-move="bolt"]'));
await set({ panel: null });
await page.waitForTimeout(600);
check("the dragon gives up", (await view("town.tale.stage")) === "done", await view("town.tale"));
await press(page.locator("[data-tale] [data-listen]"));
await hear();
await page.waitForTimeout(1200);
await fits("choice", "dialog[data-scene]");
check("the end asks for a choice", (await page.locator("[data-end]").count()) === 2);
await press(page.locator('[data-end="friend"]'));
await hear();
check("the story is over", (await view("town.tale.stage")) === "over" && (await view("town.tale.end")) === "friend", await view("town.tale"));
await quests();
await page.waitForTimeout(300);
await press(page.locator("[aria-expanded]").last());
await fits("again", "[data-open] section");
await press(page.locator("[data-open] section section li button").last());
check("old chapters can be read again", (await view("scene.again")) === true);
await page.keyboard.press("Escape");
await page.waitForTimeout(300);

// Lofi.
await set({ panel: "sound" });
await page.waitForTimeout(300);
await press(page.getByRole("button", { name: "Musik", exact: true }));
await page.waitForTimeout(600);
const song = () => page.locator("[data-next-song]").locator("xpath=preceding-sibling::span").textContent();
const first = await song();
await press(page.locator("[data-next-song]"));
check("another song starts", (await song()) !== first, first);
await page.waitForTimeout(1500);
await fits("music", "[data-open] section");
check("no errors in the console", !problems.length, problems);
await browser.close();
process.exit(bad ? 1 : 0);
