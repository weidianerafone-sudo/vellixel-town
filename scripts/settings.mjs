// Every setting does what it says, and is remembered: node scripts/settings.mjs laptop|phone|small|side [folder for pictures]   (BASE=url)
import { launch, open, opened, problems, SIZES } from "./_lib.mjs";
const [size = "laptop", shots] = process.argv.slice(2);
const touch = size !== "laptop";
// A narrow phone only offers smaller menus.
const narrow = SIZES[size].width < 480;
const most = narrow ? 0.9 : 1.3;
const browser = await launch();
let bad = 0;
const check = (name, ok, more = "") => {
  if (!ok) bad++;
  console.log(`${ok ? "ok  " : "FAIL"} ${size}: ${name} ${ok ? "" : JSON.stringify(more)}`);
};
const page = await open(browser, size, "&test");
const press = (l) => (touch ? l.tap() : l.click());
const state = (f) => page.evaluate((f) => window.vellixel.state.getState()[f], f);
const set = (s) => page.evaluate((s) => window.vellixel.state.getState().set(s), s);
const kept = () => page.evaluate(() => JSON.parse(localStorage.getItem("vellixel.options") ?? "{}"));
const panel = page.locator("section").filter({ has: page.locator("[data-tab]") });
const tab = async (q) => {
  if ((await state("panel")) !== "settings") await press(page.locator('nav [data-opens="settings"]'));
  await press(panel.locator(`[data-tab="${q}"]`));
};
const flip = (name) => press(panel.getByRole("button", { name, exact: true }));
const slide = (id, v) => page.locator(`#option-${id}`).fill(String(v));
const until = (f, arg) => page.waitForFunction(f, arg, { timeout: 15000 }).then(() => true, () => false);

await press(page.getByRole("button", { name: /Kota baru/ }));
await until(() => window.vellixel.state.getState().town);
await opened(page);
await page.evaluate(() => window.vellixel.state.getState().send({ do: "skip" }));
await page.waitForTimeout(500);

const bar = await page.locator('nav:not([aria-label="Warga dan misi"])').first().boundingBox();
const { width, height } = SIZES[size];
check("the toolbar with its new button fits in one row", bar.x >= 0 && bar.x + bar.width <= width && bar.height < 70, bar);
await press(page.locator('nav [data-opens="settings"]'));
check("the button opens the settings", await panel.isVisible());
for (const q of ["General", "Picture", "Sound", "Controls", "Game"]) {
  await tab(q);
  await page.waitForTimeout(150);
  const b = await panel.boundingBox();
  const wide = await panel.evaluate((e) => e.scrollWidth > e.clientWidth + 1);
  check(`${q} fits on the screen`, b.x >= 0 && b.y >= 0 && b.x + b.width <= width && b.y + b.height <= height && !wide, [b, wide]);
  if (shots) await page.screenshot({ path: `${shots}/settings-${size}-${q}.png` });
}

await tab("Picture");
const crowd = () => page.evaluate(() => window.vellixel.game.crowd.all.filter((p) => p.gait === "walk").length);
await until(() => window.vellixel.game.crowd.all.length >= 6);
const usual = await crowd();
await press(panel.getByRole("button", { name: "Kosong", exact: true }));
await page.waitForTimeout(400);
check("nobody is on the streets", (await crowd()) === 0, await crowd());
await press(panel.getByRole("button", { name: "Ramai", exact: true }));
check("or many more", await until((n) => window.vellixel.game.crowd.all.filter((p) => p.gait === "walk").length > n * 1.3, usual), [usual, await crowd()]);
await flip("Gerakan");
check("motion stops from here too", (await state("still")) === true);
await flip("Gerakan");
await slide("light", 1.4);
check("the picture gets brighter", (await page.locator('[role="img"][style*="brightness(1.4)"]').count()) === 1);
await slide("clouds", 0);
await set({ weather: "clear" });
check("the clouds go", await until(() => window.vellixel.game.sky.clouds < 0.02));
await press(panel.getByRole("button", { name: "30, hemat baterai" }));
await page.waitForTimeout(200);
check("fewer pictures a second", (await page.evaluate(() => Math.round(window.vellixel.game.app.ticker.maxFPS))) === 30);
await flip("Kelopak dan daun gugur");
await page.waitForTimeout(300);
check("no petals fall", await page.evaluate(() => window.vellixel.game.petals.every((p) => !p.node.visible)));
await flip("Angka yang melayang");
await page.waitForTimeout(300);
check("no numbers rise", await page.evaluate(() => { const { notes } = window.vellixel.game; const n = notes.list.length; notes.add("+1", "gain", 0, 0); return notes.list.length === n; }));
await flip("Getaran");
check("the shaking is off", (await kept()).shake === false);

await tab("Sound");
await flip("Semua suara");
const on = () => page.evaluate(() => Object.values(JSON.parse(localStorage.getItem("vellixel.sound"))).filter((c) => c.on).length);
check("all sounds go on with one press", (await on()) === 3);
await flip("Semua suara");
check("and off", (await on()) === 0);

await tab("Game");
await set({ speed: 2 });
await flip("Hentikan hari saat menu terbuka");
check("the days stop while the menu is open", (await state("speed")) === 0);
await set({ panel: null });
check("and go on as fast as before", (await state("speed")) === 2);
await tab("Game");
await flip("Hentikan hari saat menu terbuka");
check("also when the setting is switched off", (await state("speed")) === 2);
await flip("Hentikan hari di jendela lain");
await page.evaluate(() => dispatchEvent(new Event("blur")));
const gone = await state("speed");
await page.evaluate(() => dispatchEvent(new Event("focus")));
check("the days stop in another window and go on here", gone === 0 && (await state("speed")) === 2, [gone, await state("speed")]);
const was = await page.evaluate(() => window.vellixel.state.getState().town.disasters);
await flip("Bencana");
check("disasters are switched here", await until((was) => window.vellixel.state.getState().town.disasters === !was, was));
await flip("Selalu tampilkan zona");
await set({ panel: null, item: null });
await page.waitForTimeout(500);
if (shots) await page.screenshot({ path: `${shots}/settings-${size}-zones.png` });

if (!touch) {
  await tab("Controls");
  const look = () => page.evaluate(() => [window.vellixel.game.cam.x, window.vellixel.game.cam.y]);
  const rim = async () => {
    await page.mouse.move(700, 300);
    await page.waitForTimeout(600);
    const a = await look();
    await page.mouse.move(1364, 300);
    await page.waitForTimeout(700);
    const b = await look();
    await page.mouse.move(700, 300);
    return b[0] - a[0];
  };
  const before = await rim();
  await flip("Geser di tepi jendela");
  const after = await rim();
  check("the edge of the window moves the island, only when that is on", Math.abs(before) < 2 && after > 20, [before, after]);
  await flip("Balik arah roda mouse");
  await set({ panel: null, zoom: 2 });
  await page.waitForTimeout(400);
  await page.mouse.move(700, 350);
  await page.mouse.wheel(0, 200);
  await page.waitForTimeout(1200);
  check("the wheel turns the other way", (await state("zoom")) > 2, await state("zoom"));
  await page.keyboard.press("o");
  check("the key O opens the settings", (await state("panel")) === "settings");
}

await tab("General");
await flip("Tampilkan gambar per detik");
check("the counter shows", await until(() => /[1-9]\d* fps/.test(document.body.textContent)));
await flip("Saran dari Kon");
await flip("Awan saat pulau dibuka");
await flip("Peta kecil");
await press(panel.getByRole("button", { name: narrow ? "Kecil" : "Sangat besar", exact: true }));
await page.waitForTimeout(400);
for (const [what, l] of [["the settings", panel], ["the toolbar", page.locator('nav:not([aria-label="Warga dan misi"])').first()], ["the top bar", page.locator("header").first()]]) {
  const b = await l.boundingBox();
  check(`${what} stay on the screen in another size`, b.x >= -1 && b.y >= -1 && b.x + b.width <= width + 1 && b.y + b.height <= height + 1, b);
}
if (shots) await page.screenshot({ path: `${shots}/settings-${size}-large.png` });

// All of it is there after a reload.
await page.waitForTimeout(1500);
await page.addInitScript(() => {
  window.parting = 0;
  const look = () => (document.querySelector("[data-phase=open]") && window.parting++, requestAnimationFrame(look));
  requestAnimationFrame(look);
});
await page.reload();
await page.waitForSelector("[data-loading]", { state: "detached", timeout: 60000 });
check("without the clouds the island is there at once", (await page.evaluate(() => window.parting)) === 0);
const now = await kept();
check("the settings are remembered", now.ui === most && now.people === 2 && now.rate === 30 && !now.tips && !now.map && !now.petals && (await page.evaluate(() => window.vellixel.game.app.ticker.maxFPS > 29 && window.vellixel.game.app.ticker.maxFPS < 31)), now);
await tab("General");
const back = panel.getByRole("button", { name: /Kembalikan ke pengaturan awal|Tekan lagi/ });
await press(back);
check("putting back asks once more", (await kept()).ui === most);
await press(back);
check("and then everything is as at the start", (await kept()).ui === 1 && (await kept()).people === 1 && (await kept()).rate === 0);
check("nothing in the console", problems.length === 0, problems);
await browser.close();
process.exit(bad ? 1 : 0);
