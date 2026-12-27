// Services that are made better: the panel at the left, the card of a building, the picture, and the save.
// node scripts/services.mjs laptop|phone|small|side [folder for pictures]   (BASE=url, FILES=folder of big.json)
import { mkdirSync } from "node:fs";
import { launch, open, opened, problems, SIZES } from "./_lib.mjs";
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
const shot = (n) => shots && page.screenshot({ path: `${shots}/services-${size}-${n}.png` });
const view = (f) => page.evaluate((f) => f.split(".").reduce((v, k) => v?.[k], window.vellixel.state.getState()), f);
const set = (s) => page.evaluate((s) => window.vellixel.state.getState().set(s), s);
const fits = async (name) => {
  const wrong = await page.evaluate(([w, h, touch]) => {
    const p = document.querySelector("[data-open] section");
    if (!p) return ["no panel"];
    const r = p.getBoundingClientRect();
    const out = [];
    if (r.left < -1 || r.right > w + 1 || r.top < -1 || r.bottom > h + 1) out.push(["panel", r.left, r.top, r.right, r.bottom]);
    for (const b of p.querySelectorAll("button")) {
      const q = b.getBoundingClientRect();
      if (q.left < r.left - 1 || q.right > r.right + 1) out.push(["sticks out", b.textContent]);
      if (touch && (q.width < 40 || q.height < 40)) out.push(["small", b.textContent, q.width, q.height]);
      if (b.scrollWidth > b.clientWidth + 1) out.push(["cut", b.textContent]);
    }
    if (p.scrollWidth > p.clientWidth + 1) out.push(["wide", p.scrollWidth, p.clientWidth]);
    return out;
  }, [SIZES[size].width, SIZES[size].height, touch]);
  check(`${name} fits`, !wrong.length, wrong.slice(0, 5));
  await shot(name);
};
const life = (f, arg) => page.evaluate(new Function("a", `const { game } = window.vellixel; const town = game.mayor.town; return (${f})(town, a, game);`), arg);
await page.locator('input[type="file"]').first().setInputFiles(`${process.env.FILES ?? "/tmp"}/big.json`);
await page.waitForFunction(() => window.vellixel.game.world?.city && window.vellixel.state.getState().town?.pop > 100, null, { timeout: 40000 });
await opened(page);
await set({ panel: null, welcome: false, speed: 1, zoom: 2 });
await life("(t) => { t.city.guide = -1; t.city.disasters = false; t.city.money = 90000; window.vellixel.game.mayor.touch(); }");
await page.waitForTimeout(600);
const side = page.locator('nav[aria-label="Warga dan misi"]');
await press(side.locator('[data-opens="services"]'));
await fits("panel");
const cards = await page.locator("[data-services] [data-kind]").count();
check("the services of the town are listed", cards > 2, cards);
const first = page.locator("[data-services] [data-kind] [data-upgrade]").first();
const id = +(await first.getAttribute("data-upgrade"));
const facts = (id) => life("(t, id) => { t.fresh(); const o = t.objectOf(id); let n = 0; for (const v of Object.values(t.cover)) for (const q of v) n += q ? 1 : 0; return { key: o.key, grade: t.city.grades.get(id) ?? 0, reach: t.reach(o), covered: n, money: t.city.money, costs: t.budget().services, look: window.vellixel.game.actors?.get(id)?.look?.grade ?? 0 }; }", id);
await set({ speed: 0 });
const before = await facts(id);
await press(first);
await page.waitForTimeout(500);
const after = await facts(id);
check("a step costs money once and more each month", after.grade === 1 && after.money < before.money && after.costs > before.costs, [before, after]);
check("it reaches further or holds more", after.reach >= before.reach, [before, after]);
check("the picture shows it while the days stand still", after.look === 1, after);
await life("(t) => { t.city.sandbox = true; window.vellixel.game.mayor.touch(); }");
await page.waitForTimeout(400);
for (let i = 0; i < 3; i++) {
  await life("(t, id) => { window.vellixel.state.getState().send({ do: 'upgrade', id }); }", id);
  await page.waitForTimeout(150);
}
const best = await facts(id);
check("four steps are the most", best.grade === 4, best);
await life("(t, id) => { window.vellixel.state.getState().send({ do: 'upgrade', id }); }", id);
await page.waitForTimeout(150);
check("a fifth is refused", (await facts(id)).grade === 4);
await set({ panel: null });
await life("(t, id) => { window.vellixel.state.getState().set({ selected: { id, label: '' } }); window.vellixel.state.getState().send({ do: 'look', at: t.tileOfId(id) }); }", id);
await page.waitForTimeout(900);
check("the card says it is as good as it gets", (await page.locator('[data-open] section').innerText()).includes("Sudah paling bagus"));
await fits("card");
const kept = await page.evaluate((id) => { const s = window.vellixel.state.getState().pack(); const at = window.vellixel.game.world.objects.findIndex((o) => o.id === id); return s.city.grades.some(([p, g]) => p === at && g === 4); }, id);
check("the save keeps it", kept);
await page.waitForTimeout(300);
check("nothing in the console", !problems.length, problems.slice(0, 4));
console.log(bad ? `${bad} failed` : "all good");
await browser.close();
process.exit(bad ? 1 : 0);
