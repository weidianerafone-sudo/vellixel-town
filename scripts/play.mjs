// Plays the first year of a town by hand: node scripts/play.mjs [laptop|phone] [folder for pictures]
// Needs a running game (npm start). BASE=url and BROWSER=path of a Chromium can be given.
import { mkdirSync } from "node:fs";
import { agree, launch, live, lookAt, open, opened, problems, spot, sweep, town } from "./_lib.mjs";

const size = process.argv[2] ?? "laptop";
const shots = process.argv[3];
if (shots) mkdirSync(shots, { recursive: true });
const touch = size !== "laptop";
const browser = await launch();
let bad = 0;
const check = (name, ok, more = "") => {
  if (!ok) bad++;
  console.log(`${ok ? "ok  " : "FAIL"} ${size}: ${name} ${more}`);
};
const page = await open(browser, size, "&test");
const shot = (name) => shots && page.screenshot({ path: `${shots}/${size}-${name}.png` });
const press = (loc) => (touch ? loc.tap() : loc.click());
const tool = (id) => press(page.locator(`nav [data-opens="${id}"]`));
// On a phone the money book opens from the top bar.
const money = async () => ((await page.locator('nav [data-opens="money"]').isVisible()) ? tool("money") : press(page.locator('header [data-opens="money"]')));
const wants = async (tab, item) => {
  if (!(await page.locator("#cards").count())) await tool("inventory");
  await press(page.locator(`#tab-${tab}`));
  const card = page.locator(`[data-item="${item}"]`);
  await card.scrollIntoViewIfNeeded();
  await press(card);
  // The menu goes away so that it does not lie over the ground.
  if (await page.locator("#cards").count()) await tool("inventory");
};
const put = async (x, y) => {
  const p = await spot(page, x, y);
  if (touch) await page.touchscreen.tap(p.x, p.y);
  else await page.mouse.click(p.x, p.y);
  await page.waitForTimeout(200);
  await agree(page, touch);
};

await press(page.getByRole("button", { name: /Kota baru/ }));
await page.waitForFunction(() => window.vellixel.game.world?.city && window.vellixel.state.getState().town, null, { timeout: 40000 });
await opened(page);
await page.evaluate(() => window.vellixel.state.getState().set({ speed: 0 }));
await page.waitForTimeout(800);
await shot("1-start");
const a = await town(page);
check("a new town starts with money and people", a.money > 0 && a.pop > 0, JSON.stringify(a));

await lookAt(page, 118, 135, touch ? 1 : 2);
await wants("Roads", "ground.path");
await sweep(page, [118, 142], [118, 128], touch);
const b = await town(page);
check("a road is built and paid for", b.paths > a.paths && b.money < a.money, `${b.paths - a.paths} tiles, ${a.money - b.money} mon`);
await wants("Zones", "zone.home");
await sweep(page, [119, 129], [126, 134], touch);
const c = await town(page);
check("a home zone is painted", c.zones > b.zones, `${c.zones - b.zones} tiles`);
await wants("Zones", "zone.shop");
await sweep(page, [112, 128], [117, 131], touch);
await wants("Zones", "zone.work");
await sweep(page, [112, 132], [117, 134], touch);
await shot("2-zones");
await wants("Services", "decor.well");
if (!touch) {
  const p = await spot(page, 119, 135);
  await page.mouse.move(p.x, p.y);
  await page.waitForTimeout(300);
  await shot("3-range");
}
const d = await town(page);
await put(119, 135);
const e = await town(page);
check("a well is built", e.objects === d.objects + 1 && e.money < d.money);
await press(page.getByRole("button", { name: "Urungkan" }));
await page.waitForTimeout(300);
const f = await town(page);
check("undo takes the well away and gives the money back", f.objects === d.objects && f.money === d.money, `${f.money} of ${d.money}`);
await press(page.getByRole("button", { name: "Ulangi" }));
await page.waitForTimeout(300);
const g = await town(page);
check("redo builds and charges it again", g.objects === e.objects && g.money === e.money);
await page.evaluate(() => window.vellixel.state.getState().set({ item: null }));

await live(page, 200);
await page.waitForTimeout(1500);
const h = await town(page);
check("buildings and people come", h.lots > a.lots && h.pop > a.pop, `${h.lots} buildings, ${h.pop} people`);
await shot("4-grown");
for (let i = 0; i < 9; i++) {
  const u = page.getByRole("button", { name: "Urungkan" });
  if (await u.isEnabled()) await press(u);
  await page.waitForTimeout(80);
}
const i = await town(page);
check("undo leaves grown buildings alone", i.lots === h.lots && i.money >= h.money, `${i.lots} buildings, ${i.money - h.money} mon back`);
await money();
await page.waitForTimeout(300);
await shot("5-money");
const slider = page.locator('input[type="range"]').first();
check("there is a tax to set", (await slider.count()) > 0);
await slider.focus();
await page.keyboard.press("ArrowRight");
const j = await town(page);
check("the tax can be changed", String(j.tax) !== String(i.tax), `${i.tax} to ${j.tax}`);
const report = await page.evaluate(() => window.vellixel.game.world.city.reports.length);
check("months are closed with a report", report >= 6, `${report} months`);
await money();
const home = await page.evaluate(() => {
  const { world } = window.vellixel.game;
  const o = world.objects.find((o) => o.key === "building.hut" && o.y < 136 + 52);
  return o && [Math.floor(o.x) - 1 - 72, Math.floor(o.y) - 1 - 52];
});
if (home) {
  await put(...home);
  await page.waitForTimeout(300);
  check("a click on a building tells about it", (await page.evaluate(() => window.vellixel.state.getState().selected !== null)));
  await shot("6-building");
  await page.keyboard.press("Escape");
}
for (const [n, id] of [["7-layers", "layers"], ["8-build", "inventory"], ["9-island", "island"]]) {
  await tool(id);
  await page.waitForTimeout(500);
  await shot(n);
  await tool(id);
}
await page.waitForTimeout(2500);
const k = await town(page);
await page.reload();
await opened(page);
await page.waitForTimeout(500);
const l = await town(page);
check("the town is the same after a reload", JSON.stringify({ ...l, money: 0, pop: 0 }) === JSON.stringify({ ...k, money: 0, pop: 0 }) && Math.abs(l.pop - k.pop) < 1 && Math.abs(l.money - k.money) < 2, JSON.stringify([k, l]));
await tool("island");
await page.waitForTimeout(500);
const [file] = await Promise.all([page.waitForEvent("download"), press(page.getByRole("button", { name: "Simpan ke berkas", exact: true }).first())]);
const path = `/tmp/vellixel-${size}.json`;
await file.saveAs(path);
await page.waitForTimeout(400);
// A second town, then back to the first one from its file.
await live(page, 40);
await page.locator('input[type="file"]').first().setInputFiles(path);
await page.waitForFunction((day) => window.vellixel.game.world.city?.day - day < 4, k.day, { timeout: 15000 });
await opened(page);
const m = await town(page);
check("a file brings the town back", m.lots === l.lots && m.zones === l.zones && m.rank === l.rank, JSON.stringify(m));
await page.evaluate(() => window.vellixel.state.getState().set({ panel: null }));
await page.waitForTimeout(500);
check("no errors in the console", problems.length === 0, problems.join("\n"));
await browser.close();
process.exit(bad ? 1 : 0);
