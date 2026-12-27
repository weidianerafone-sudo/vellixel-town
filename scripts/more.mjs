// Free building, old saves, languages, pinching and every panel on every screen: node scripts/more.mjs part [folder for pictures]
// part is free, look-laptop, look-phone, look-small or look-side. Needs a running game, and town.json / old.json in $FILES.
import { mkdirSync } from "node:fs";
import { agree, launch, live, lookAt, open, opened, problems, sweep, town } from "./_lib.mjs";

const part = process.argv[2] ?? "free";
const shots = process.argv[3];
if (shots) mkdirSync(shots, { recursive: true });
const files = process.env.FILES ?? "/tmp";
const browser = await launch();
let bad = 0;
const check = (name, ok, more = "") => {
  if (!ok) bad++;
  console.log(`${ok ? "ok  " : "FAIL"} ${part}: ${name} ${ok ? "" : more}`);
};
const load = async (page, name, city) => {
  await page.evaluate(() => window.vellixel.state.getState().welcome || window.vellixel.state.getState().set({ panel: "island" }));
  await page.locator('input[type="file"]').first().setInputFiles(`${files}/${name}`);
  await page.waitForFunction((city) => !!window.vellixel.game.world?.city === city && !window.vellixel.state.getState().welcome, city, { timeout: 20000 });
  await opened(page);
  await page.evaluate(() => window.vellixel.state.getState().set({ panel: null }));
  await page.waitForTimeout(1200);
};
/** Buttons and texts that leave the screen, are cut off, or lie under something else. */
const faults = (page) =>
  page.evaluate(() => {
    const out = [];
    const shown = (e) => e.checkVisibility({ visibilityProperty: true, opacityProperty: true });
    const scrolls = (e) => {
      for (let p = e.parentElement; p; p = p.parentElement) if (/(auto|scroll)/.test(getComputedStyle(p).overflow)) return true;
      return false;
    };
    const name = (e) => `${e.tagName.toLowerCase()} "${(e.getAttribute("aria-label") ?? e.textContent).slice(0, 40)}"`;
    const top = document.querySelector("dialog[open]") ?? document.body;
    for (const e of top.querySelectorAll("button, h1, h2, p, output, th, td, label, li, [role=status] span")) {
      if (!shown(e) || e.closest("[class*=hidden]")) continue;
      const r = e.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) continue;
      if (e.scrollWidth > e.clientWidth + 2 && e.clientWidth && getComputedStyle(e).display !== "inline") out.push(`text too wide: ${name(e)}`);
      if (scrolls(e)) continue;
      if (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) out.push(`off screen: ${name(e)}`);
      else if (e.tagName === "BUTTON") {
        const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        if (hit && !e.contains(hit) && !hit.contains(e)) out.push(`covered: ${name(e)} by ${name(hit)}`);
        if (r.width < 30 || r.height < 30) out.push(`too small to touch: ${name(e)}`);
      }
    }
    return [...new Set(out)];
  });

if (part === "free") {
  const page = await open(browser, "laptop", "&test");
  await page.getByRole("button", { name: /Membangun bebas/ }).click();
  await page.waitForFunction(() => !window.vellixel.state.getState().welcome, null, { timeout: 20000 });
  await opened(page);
  await page.waitForTimeout(1500);
  check("free building has no town", (await town(page)) === null);
  await page.evaluate(() => window.vellixel.state.getState().set({ panel: "inventory" }));
  await page.waitForTimeout(500);
  await page.getByRole("tab").first().waitFor();
  check("the old inventory is there", (await page.getByRole("tab").count()) >= 10);
  await page.keyboard.press("Escape");
  const undo = () => page.evaluate(() => window.vellixel.state.getState().canUndo);
  await page.evaluate(() => window.vellixel.state.getState().set({ item: "tree.sakura" }));
  await lookAt(page, 124, 110, 2);
  const count = () => page.evaluate(() => window.vellixel.game.world.objects.length);
  const n = await count();
  await page.mouse.click(683, 384);
  await agree(page);
  await page.waitForTimeout(300);
  check("a tree can be put down for nothing", (await count()) >= n && (await undo()), `${n} to ${await count()}`);
  await page.keyboard.press("Escape");
  if (shots) await page.screenshot({ path: `${shots}/free.png` });
  await load(page, "old.json", false);
  check("an island saved by the old game opens", (await count()) > 2000);
  await load(page, "oldtown.json", true);
  const was = await town(page);
  check("a town of the first version opens with its own small island", (await page.evaluate(() => window.vellixel.game.world.size)) === 192 && was.pop > 300, JSON.stringify(was));
  await live(page, 40);
  check("and goes on living", (await town(page)).day === was.day + 40 || (await town(page)).day > was.day + 39);
  await load(page, "big.json", true);
  const t = await town(page);
  check("a town opens from there", t.rank >= 4 && t.pop > 1000);
  await page.locator('nav [data-opens="island"]').click();
  await page.waitForTimeout(700);
  const saves = page.locator("ul li").filter({ has: page.locator("img") });
  check("each one has its own save", (await saves.count()) >= 2, `${await saves.count()}`);
  if (shots) await page.screenshot({ path: `${shots}/saves.png` });
  await page.getByRole("button", { name: "English" }).click();
  await page.waitForTimeout(400);
  const text = await page.evaluate(() => document.body.innerText);
  check("English is spoken everywhere", /Island menu/.test(text) && !/Simpan|Bencana|Warga/.test(text));
  if (shots) await page.screenshot({ path: `${shots}/english.png` });
  await page.reload();
  await opened(page);
  await page.waitForTimeout(1500);
  check("and still after a reload, in the town that was open", (await page.evaluate(() => document.documentElement.lang)) === "en" && (await town(page))?.rank >= 4);
} else {
  const size = part.slice(5);
  const page = await open(browser, size, "&test");
  await page.waitForTimeout(800);
  const see = async (name) => {
    await page.waitForTimeout(350);
    const f = await faults(page);
    check(`${name} fits`, !f.length, `\n       ${f.join("\n       ")}`);
    if (shots) await page.screenshot({ path: `${shots}/${size}-${name}.png` });
  };
  const set = (s) => page.evaluate((s) => window.vellixel.state.getState().set(s), s);
  await see("welcome");
  await load(page, "big.json", true);
  await set({ speed: 0 });
  await page.waitForTimeout(4000);
  await see("town");
  await page.evaluate(() => window.vellixel.state.getState().send({ do: "skip" }));
  for (const panel of ["inventory", "quests", "money", "layers", "sky", "sound", "island"]) {
    await set({ panel });
    await see(panel);
    if (panel === "inventory")
      for (const tab of ["Zones", "Services", "Decor"]) {
        await page.locator(`#tab-${tab}`).click();
        await see(`inventory-${tab}`);
      }
  }
  await set({ panel: null, item: "building.bell" });
  await see("holding");
  await set({ item: null, erasing: true });
  await see("eraser");
  await set({ erasing: false });
  for (const [name, key] of [["home", "building.townhouse"], ["service", "building.bell"]]) {
    await page.evaluate((key) => {
      const { game, state } = window.vellixel;
      const o = game.world.objects.find((o) => o.key === key);
      if (o) state.getState().set({ selected: { id: o.id, label: "House" } });
    }, key);
    await see(`card-${name}`);
  }
  await set({ selected: null, promoted: 6 });
  await see("promotion");
  await set({ promoted: null });
  await page.evaluate(() => {
    const { game } = window.vellixel;
    game.world.city.money = -1500;
    game.mayor.touch();
  });
  await set({ panel: "money" });
  await see("debt");
  await set({ panel: null });
  if (size !== "laptop") {
    await lookAt(page, 122, 128, 1);
    const cdp = await page.context().newCDPSession(page);
    const mid = await page.evaluate(() => [innerWidth / 2, innerHeight / 2]);
    const two = (d) => [{ x: mid[0] - d, y: mid[1], id: 1 }, { x: mid[0] + d, y: mid[1], id: 2 }];
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: two(40) });
    for (let d = 45; d <= 95; d += 5) await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: two(d) });
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await page.waitForTimeout(1200);
    check("two fingers zoom in", (await page.evaluate(() => window.vellixel.state.getState().zoom)) >= 2);
    const at = () => page.evaluate(() => window.vellixel.game.cam.x + window.vellixel.game.cam.y);
    const x = await at();
    await sweep(page, [122, 128], [126, 128], true);
    check("one finger moves the island", Math.abs((await at()) - x) > 10);
  }
}
check("no errors in the console", !problems.length, problems.join("\n"));
await browser.close();
process.exit(bad ? 1 : 0);
