// Opens every panel in a town and on a free island and looks for buttons under other things, panels under the bars, and text that is cut: node scripts/clash.mjs <laptop|phone|small|side> [shots folder] [town|free]   (BASE=url, FILES=folder with big.json)
import { launch, open, opened, problems } from "./_lib.mjs";
const [size = "laptop", shots, only] = process.argv.slice(2);
const browser = await launch();
let bad = 0;
const check = (name, ok, extra = "") => (ok || bad++, console.log(ok ? "ok  " : "FAIL", `${size}: ${name}`, ok ? "" : JSON.stringify(extra).slice(0, 700)));
const page = await open(browser, size, "&test");
const wait = (ms = 250) => page.waitForTimeout(ms);
const set = (o) => page.evaluate((o) => window.vellixel.state.getState().set(o), o);
/** What lies on what. Everything that can be pressed has to be what a finger would meet there. */
const look = () => page.evaluate(() => {
  const out = [];
  const name = (e) => (e.getAttribute?.("aria-label") || e.dataset?.opens || e.textContent || e.tagName).trim().slice(0, 28);
  const hud = document.querySelector("[data-mode]");
  const part = (e) => { let q = e; while (q.parentElement && q.parentElement !== hud && !q.parentElement.className.includes?.("stack")) q = q.parentElement; return q; };
  const shown = (e) => { const s = getComputedStyle(e); return s.visibility !== "hidden" && s.display !== "none" && +s.opacity > 0.05; };
  for (const b of hud.querySelectorAll("button, input, select, a, h2")) {
    const r = b.getBoundingClientRect();
    if (r.width < 4 || r.height < 4 || !shown(b)) continue;
    // Only what its own scroller shows now.
    let [x0, y0, x1, y1] = [r.left, r.top, r.right, r.bottom];
    for (let q = b.parentElement; q && q !== hud; q = q.parentElement) if (/auto|scroll|hidden/.test(getComputedStyle(q).overflow + getComputedStyle(q).overflowY)) { const s = q.getBoundingClientRect(); [x0, y0, x1, y1] = [Math.max(x0, s.left), Math.max(y0, s.top), Math.min(x1, s.right), Math.min(y1, s.bottom)]; }
    if (x1 - x0 < r.width * 0.6 || y1 - y0 < r.height * 0.6) continue;
    if (x0 < -1 || y0 < -1 || x1 > innerWidth + 1 || y1 > innerHeight + 1) out.push(`off screen: ${name(b)}`);
    for (const [fx, fy] of [[0.5, 0.5], [0.14, 0.2], [0.86, 0.2], [0.14, 0.8], [0.86, 0.8]]) {
      const top = document.elementFromPoint(x0 + (x1 - x0) * fx, y0 + (y1 - y0) * fy);
      if (top && !b.contains(top) && !top.contains(b) && part(top) !== part(b)) { out.push(`${name(b)} under ${name(part(top)) || top.tagName}`); break; }
    }
  }
  const box = (q) => { const e = hud.querySelector(q); return e && shown(e) ? e.getBoundingClientRect() : null; };
  const [head, foot] = [box(":scope > header"), box("[data-foot]")];
  for (const p of hud.querySelectorAll("section")) {
    const r = p.getBoundingClientRect();
    if (!r.width || !shown(p) || p.closest("header") || p.parentElement.closest("section")) continue;
    if (head && r.top < head.bottom - 1 && r.bottom > head.top && r.left < head.right && r.right > head.left) out.push(`panel ${name(p)} under the bar at the top`);
    if (foot && r.bottom > foot.top + 1 && r.top < foot.bottom && r.left < foot.right && r.right > foot.left) out.push(`panel ${name(p)} over the tools`);
  }
  for (const e of hud.querySelectorAll("button, h2, h3, b, small, span, p")) {
    if (e.children.length || !e.textContent.trim() || !shown(e)) continue;
    const r = e.getBoundingClientRect();
    if (r.width > 2 && r.height > 2 && e.scrollWidth > e.clientWidth + 3 && e.clientWidth && getComputedStyle(e).overflow !== "visible") out.push(`cut text: ${name(e)}`);
  }
  return [...new Set(out)];
});
const PANELS = { town: ["menu", "inventory", "plans", "money", "layers", "hall", "stats", "rules", "trouble", "gate", "region", "quests", "talk", "story", "mood", "favours", "services", "eras", "worlds", "joy", "market", "circle", "annals", "season", "sky", "sound", "settings", "island"], free: ["menu", "inventory", "plans", "worlds", "eras", "joy", "gate", "heaven", "abyss", "sky", "sound", "settings", "island"] };
for (const mode of ["town", "free"]) {
  if (only && only !== mode) continue;
  if (mode === "town") {
    await page.locator('input[type="file"]').first().setInputFiles(`${process.env.FILES ?? "/tmp"}/big.json`);
    await page.waitForFunction(() => window.vellixel.state.getState().town?.pop > 100, null, { timeout: 40000 });
    await opened(page);
    await set({ panel: null, welcome: false, speed: 0 });
    await page.evaluate(() => { const { game } = window.vellixel; const c = game.world.city; c.guide = -1; Object.assign(c, { money: 1e6, rank: 6, eras: Array(4).fill(0) }); c.life.file = 1; c.life.cult = 60; game.mayor.touch(); });
  } else {
    await page.evaluate(() => window.vellixel.state.getState().send({ do: "open", island: null, mode: "free", terrain: "plain" }));
    await page.waitForFunction(() => { const s = window.vellixel.state.getState(); return s.mode === "free" && s.ready && !s.opening && !s.curtain; }, null, { timeout: 60000 });
    await set({ panel: null, welcome: false });
  }
  await wait(900);
  for (const panel of [null, ...PANELS[mode]]) {
    await set({ panel, selected: null, item: null, person: null });
    await wait(320);
    const said = await look();
    check(`${mode} ${panel ?? "nothing open"}`, !said.length, said);
    if (said.length && shots) await page.screenshot({ path: `${shots}/clash-${size}-${mode}-${panel}.png` });
  }
  if (mode === "town") {
    await set({ panel: null, speed: 1 });
    await page.evaluate(() => ["crash", "pipe", "ill"].forEach((what) => window.vellixel.state.getState().send({ do: "drill", what })));
    await wait(900);
    await set({ speed: 0 });
    for (const panel of [null, "inventory", "talk"]) { await set({ panel }); await wait(320); const said = await look(); check(`emergencies with ${panel ?? "nothing open"}`, !said.length, said); if (said.length && shots) await page.screenshot({ path: `${shots}/clash-${size}-alarm-${panel}.png` }); }
    await page.evaluate(() => { window.vellixel.game.mayor.town.desk.alarms = []; });
  }
}
check("no errors", !problems.length, problems);
console.log(bad ? `${bad} failed` : "all good");
await browser.close();
process.exit(bad ? 1 : 0);
