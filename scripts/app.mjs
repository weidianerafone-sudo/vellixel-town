// Installing the game and playing it without internet: node scripts/app.mjs. Needs the built game: npm run build && npm start.
import { base, launch, live, open, problems, town } from "./_lib.mjs";

const browser = await launch();
let bad = 0;
const check = (name, ok, more = "") => {
  if (!ok) bad++;
  console.log(`${ok ? "ok  " : "FAIL"} app: ${name} ${ok ? "" : JSON.stringify(more)}`);
};
const page = await open(browser, "phone", "&test");
const manifest = await page.evaluate(async () => (await fetch(document.querySelector("link[rel=manifest]").href)).json());
check("the manifest has a name, a start and icons", manifest.name === "Vellixel Town" && manifest.display === "standalone" && manifest.icons.length === 3, manifest);
for (const i of [...manifest.icons, ...manifest.screenshots]) {
  const size = await page.evaluate(async (src) => {
    const b = await createImageBitmap(await (await fetch(src)).blob());
    return `${b.width}x${b.height}`;
  }, i.src);
  check(`${i.src} is ${i.sizes}`, size === i.sizes, size);
}
const cdp = await page.context().newCDPSession(page);
const errors = (await cdp.send("Page.getInstallabilityErrors")).installabilityErrors.filter((e) => e.errorId !== "in-incognito");
check("the browser finds nothing against installing", !errors.length, errors);

const button = page.getByRole("button", { name: "Pasang aplikasi" });
check("the first screen offers it", await button.isVisible());
await page.evaluate(() => {
  const e = new Event("beforeinstallprompt", { cancelable: true });
  e.prompt = async () => ((window.asked = true), { outcome: "accepted" });
  window.dispatchEvent(e);
});
await button.click();
await page.waitForTimeout(300);
check("it asks the browser, and is gone once installed", (await page.evaluate(() => window.asked)) && !(await button.isVisible()));

await page.getByRole("button", { name: /Kota baru/ }).click();
await page.waitForFunction(() => window.vellixel.game.world?.city, null, { timeout: 30000 });
await live(page, 40);
await page.evaluate(() => navigator.serviceWorker.ready);
await page.waitForFunction(async () => !!(await caches.match("/")) && !!(await caches.match("/_kept")), null, { timeout: 60000 });
await page.waitForTimeout(2500);
const day = (await town(page)).day;
await page.context().setOffline(true);
const before = problems.length;
await page.reload();
await page.waitForSelector("[data-renderer]", { timeout: 60000 });
await page.waitForTimeout(1000);
const t = await town(page);
check("it opens without internet, in the same town", t && t.day >= day - 15, [day, t]);
await page.evaluate(() => window.vellixel.state.getState().set({ panel: "inventory" }));
await page.waitForTimeout(500);
check("and nothing is missing there", problems.length === before && (await page.getByRole("tab").count()) >= 4, problems.slice(before));
const font = await page.evaluate(() => document.fonts.check('20px "Jersey 10"'));
check("the letters are there too", font);
await page.context().setOffline(false);

// A new version replaces the old copy.
await page.evaluate(async () => {
  const c = await caches.open("vellixel-town");
  await c.put("/", new Response("<p>old</p>", { headers: { "content-type": "text/html" } }));
});
await page.reload();
await page.waitForSelector("[data-renderer]", { timeout: 60000 });
await page.waitForFunction(async () => (await (await caches.match("/")).text()).includes("_next"), null, { timeout: 30000 });
check("with internet the newest version comes first", true);

// A phone takes the graphics away while the game waits in the background.
await page.evaluate(() => {
  window.vellixel.game.mayor.town.city.money = 777;
  document.querySelector("canvas[data-island]").getContext("webgl2").getExtension("WEBGL_lose_context").loseContext();
});
await page.waitForFunction(() => !window.asked && window.vellixel?.state.getState().ready && window.vellixel.game.world.city, null, { timeout: 30000 });
check("lost graphics come back by themselves, with the town", (await town(page)).money === 777, await town(page));

// Browsers without a question of their own get a short explanation.
for (const [name, agent, words] of [
  ["iPhone", "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1", /Layar Utama/],
  ["Android", "Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36", /titik tiga/],
  ["Firefox", "Mozilla/5.0 (X11; Linux x86_64; rv:140.0) Gecko/20100101 Firefox/140.0", /Chrome atau Edge/],
]) {
  const c = await browser.newContext({ viewport: { width: 390, height: 844 }, userAgent: agent });
  const p = await open(browser, "phone", "&test", c);
  await p.getByRole("button", { name: "Pasang aplikasi" }).click();
  check(`${name} is told how`, words.test(await p.getByRole("dialog", { name: "Pasang aplikasi" }).innerText()));
  if (process.argv[2]) await p.screenshot({ path: `${process.argv[2]}/install-${name}.png` });
  await p.getByRole("button", { name: "Mengerti" }).click();
  check(`${name} is back at the first screen`, await p.getByRole("button", { name: /Kota baru/ }).isVisible());
  await c.close();
}
check("no errors in the console", !problems.length, problems.join("\n"));
await browser.close();
process.exit(bad ? 1 : 0);
