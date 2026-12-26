// How much work a large town is: node scripts/pace.mjs town.json   (needs a running game)
import { launch, open, opened, problems } from "./_lib.mjs";
const browser = await launch();
const page = await open(browser, "laptop", "&test");
await page.locator('input[type="file"]').first().setInputFiles(process.argv[2]);
await page.waitForFunction(() => window.vellixel.game.world?.city && !window.vellixel.state.getState().welcome, null, { timeout: 20000 });
await opened(page);
// The ground of the whole island is drawn in the background first.
await page.waitForFunction(() => window.vellixel.game.host.dataset.busy === "false", null, { timeout: 60000 });
await page.waitForTimeout(1500);
const cdp = await page.context().newCDPSession(page);
await cdp.send("Performance.enable");
const read = async () => Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map((m) => [m.name, m.value]));
for (const [name, speed, zoom] of [["paused", 0, 2], ["4x", 3, 2], ["4x, half", 3, 0.5], ["4x, quarter", 3, 0.25], ["4x, whole island", 3, 0]]) {
  await page.evaluate(([speed, zoom]) => window.vellixel.state.getState().set({ speed, zoom: Math.max(zoom, window.vellixel.state.getState().widest) }), [speed, zoom]);
  await page.waitForTimeout(2500);
  await page.evaluate(() => {
    window.frames = [];
    window.long = [];
    window.watch ??= new PerformanceObserver((l) => window.long.push(...l.getEntries().map((e) => Math.round(e.duration))));
    window.watch.observe({ entryTypes: ["longtask"] });
    const tick = (t) => (window.frames.push(t), (window.raf = requestAnimationFrame(tick)));
    window.raf = requestAnimationFrame(tick);
  });
  const [a, d0] = [await read(), await page.evaluate(() => window.vellixel.game.world.city.day)];
  await page.waitForTimeout(9000);
  const b = await read();
  const r = await page.evaluate(() => (cancelAnimationFrame(window.raf), { n: window.frames.length, long: window.long, day: window.vellixel.game.world.city.day }));
  console.log(`${name}: ${r.n} frames in 9 s, script ${(((b.ScriptDuration - a.ScriptDuration) * 1000) / r.n).toFixed(1)} ms a frame, ${r.day - d0} days, pauses over 50 ms: ${r.long.length} (longest ${Math.max(0, ...r.long)} ms)`);
}
console.log(problems.join("\n") || "no errors");
await browser.close();
