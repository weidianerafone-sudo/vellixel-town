// Shared by the browser tests: one browser, one page of a given size, and a list of everything the console complained about.
import { chromium } from "playwright";
export const base = process.env.BASE ?? "http://localhost:3000";
export const problems = [];
export const SIZES = { laptop: { width: 1366, height: 768 }, phone: { width: 390, height: 844 }, small: { width: 360, height: 640 }, side: { width: 844, height: 390 } };
export const launch = () => chromium.launch({ channel: process.env.CHANNEL, executablePath: process.env.BROWSER, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
export async function open(browser, size = "laptop", query = "", context, dense = 1) {
  const touch = size !== "laptop";
  const c = context ?? (await browser.newContext({ viewport: SIZES[size], hasTouch: touch, isMobile: touch, deviceScaleFactor: dense, acceptDownloads: true }));
  const page = await c.newPage();
  page.setDefaultTimeout(8000);
  page.on("console", (m) => ["error", "warning"].includes(m.type()) && !/GPU stall|GL Driver/.test(m.text()) && problems.push(`${size}: ${m.text().slice(0, 300)}`));
  page.on("pageerror", (e) => problems.push(`${size}: ${e.stack?.slice(0, 500)}`));
  page.on("requestfailed", (r) => problems.push(`${size}: ${r.url()} ${r.failure()?.errorText}`));
  await page.goto(`${base}/?renderer=webgl${query}`);
  await opened(page);
  return page;
}

/** Waits until the first screen has gone. A key makes it hurry. */
export async function opened(page) {
  await page.waitForSelector("[data-renderer]", { timeout: 60000 });
  if (await page.locator("[data-loading]").count()) await page.keyboard.press("Escape");
  await page.waitForSelector("[data-loading]", { state: "detached", timeout: 60000 });
}

/** Screen position of the middle of a tile, counted as on the first, smaller island: the hamlet lies the same way on both. */
export const spot = (page, x, y) =>
  page.evaluate(([x, y]) => {
    const { game } = window.vellixel;
    const [sx, sy] = game.world.size > 192 ? [72, 52] : [0, 0];
    [x, y] = [x + sx, y + sy];
    const at = (cx, cy) => {
      const p = game.cam.toWorld(cx, cy);
      return game.tileAt(p);
    };
    // Terraces bend the picture, so walk towards the tile until it is under the point.
    let [cx, cy] = [innerWidth / 2, innerHeight / 2];
    const z = game.cam.scale / devicePixelRatio;
    for (let i = 0; i < 60; i++) {
      const t = at(cx, cy);
      const [dx, dy] = [x + 0.5 - t.x, y + 0.5 - t.y];
      if (Math.abs(dx) < 0.3 && Math.abs(dy) < 0.3) break;
      cx += (dx - dy) * 8 * z;
      cy += (dx + dy) * 4 * z;
    }
    const off = at(cx, cy);
    return { x: cx, y: cy, off: { x: off.x - sx, y: off.y - sy } };
  }, [x, y]);

/** Puts a tile in the middle of the screen. */
export const lookAt = async (page, x, y, zoom) => {
  if (zoom) await page.evaluate((zoom) => window.vellixel.state.getState().set({ zoom }), zoom);
  await page.waitForTimeout(700);
  for (let i = 0; i < 2; i++) {
    const p = await spot(page, x, y);
    await page.evaluate(([px, py]) => {
      const { cam } = window.vellixel.game;
      const w = cam.toWorld(px, py);
      cam.x = w.x;
      cam.y = w.y;
    }, [p.x, p.y]);
    await page.waitForTimeout(120);
  }
};

/** One finger or the mouse from one tile to another. */
export async function sweep(page, a, b, touch, ask = true) {
  const [p, q] = [await spot(page, ...a), await spot(page, ...b)];
  const steps = 8;
  const way = Array.from({ length: steps + 1 }, (_, i) => ({ x: p.x + ((q.x - p.x) * i) / steps, y: p.y + ((q.y - p.y) * i) / steps }));
  if (touch) {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [way[0]] });
    for (const w of way.slice(1)) await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [w] });
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await cdp.detach();
  } else {
    await page.mouse.move(way[0].x, way[0].y);
    await page.mouse.down();
    for (const w of way.slice(1)) await page.mouse.move(w.x, w.y);
    await page.mouse.up();
  }
  await page.waitForTimeout(150);
  if (ask) await agree(page, touch);
}

/** Presses the green tick beside what waits on the island. */
export async function agree(page, touch) {
  const yes = page.locator('[data-do="yes"]');
  await page.waitForTimeout(100);
  if (!(await yes.count()) || !(await yes.isEnabled())) return false;
  await (touch ? yes.tap() : yes.click());
  await page.waitForTimeout(150);
  return true;
}

/** What the town holds now. */
export const town = (page) =>
  page.evaluate(() => {
    const { game } = window.vellixel;
    const { city } = game.world;
    if (!city) return null;
    return { day: city.day, money: Math.round(city.money), rank: city.rank, lots: city.lots.size, zones: city.zones.reduce((n, z) => n + (z ? 1 : 0), 0), pop: [...city.lots.values()].reduce((n, l) => n + (l.zone === 1 ? l.pop : 0), 0), objects: game.world.objects.length, tax: city.tax, paths: game.world.mat.reduce((n, m) => n + (m === 5 ? 1 : 0), 0) };
  });
/** Lets the town live for some days without waiting for the clock. */
export const live = (page, days) => page.evaluate(async (days) => {
  const { game } = window.vellixel;
  for (let i = 0; i < days; i++) {
    game.mayor.town.step();
    if (i % 10 === 9) await new Promise((r) => requestAnimationFrame(r));
  }
  game.mayor.touch();
}, days);

/** On a phone most rooms lie in the menu: opens it when the button is not on the island itself. */
export async function reach(page, id) {
  const at = page.locator(`nav [data-opens="${id}"]:visible`);
  if (!(await at.count())) await page.evaluate(() => window.vellixel.state.getState().set({ panel: "menu", selected: null, person: null })), await page.waitForTimeout(250);
  await at.first().scrollIntoViewIfNeeded();
  return at.first();
}
