// The shelves of the inventory and of the build menu: no name leaves its card, and the kinds stand in even rows.
import { launch, open, problems } from "./_lib.mjs";
const [size = "laptop", dir] = process.argv.slice(2);
let bad = 0;
const check = (name, ok, more = "") => { if (!ok) bad++; console.log(ok ? "ok  " : "FAIL", name, ok ? "" : JSON.stringify(more)); };
const browser = await launch();
const page = await open(browser, size, "&test");
const set = (o) => page.evaluate((o) => window.vellixel.state.getState().set(o), o);
const shot = (n) => dir && page.screenshot({ path: `${dir}/tidy-${size}-${n}.png` });

/** Names of cards and tabs that do not fit in their box, on the shelf that is open. */
const spills = () => page.evaluate(() => {
  const out = [];
  for (const b of document.querySelectorAll('#cards button, [role="tab"], [data-realm]')) {
    const box = b.getBoundingClientRect();
    const range = document.createRange();
    range.selectNodeContents(b);
    for (const r of range.getClientRects()) if (r.width && (r.left < box.left - 0.5 || r.right > box.right + 0.5 || r.top < box.top - 0.5 || r.bottom > box.bottom + 0.5)) { out.push([b.textContent, ...[r.left - box.left, box.right - r.right, r.top - box.top, box.bottom - r.bottom].map(Math.round)].join(" ")); break; }
  }
  const cards = [...document.querySelectorAll("#cards button")].map((b) => [b.getBoundingClientRect(), b.textContent]);
  for (const [a, name] of cards) if (cards.some(([b]) => b.left > a.left && b.left < a.right - 0.5 && b.top < a.bottom - 0.5 && b.bottom > a.top + 0.5)) out.push(`${name} lies under its neighbour`);
  return out;
});
/** Rows of a shelf whose cards differ in height. */
const uneven = () => page.evaluate(() => Object.values(Object.groupBy(document.querySelectorAll("#cards button"), (b) => Math.round(b.getBoundingClientRect().top))).filter((r) => new Set(r.map((b) => Math.round(b.getBoundingClientRect().height))).size > 1).length);
const walk = async (name) => {
  const [wide, odd] = [new Set(), []];
  const tabs = await page.locator('[role="tab"]').count();
  for (let i = 0; i < tabs; i++) {
    await page.locator('[role="tab"]').nth(i).evaluate((b) => b.click());
    await page.waitForTimeout(16);
    for (const s of await spills()) wide.add(s);
    if (await uneven()) odd.push(await page.locator('[role="tab"]').nth(i).textContent());
  }
  check(`${name}: every name stays in its box (${tabs} kinds)`, !wide.size, [...wide].slice(0, 8));
  check(`${name}: cards of a row are equally tall`, !odd.length, odd);
};

await set({ welcome: false, panel: "inventory" });
await page.waitForSelector("#cards button");
for (const realm of ["Japanese", "Magic", "Cloud", "Abyss"]) {
  await page.locator(`[data-realm="${realm}"]`).evaluate((b) => b.click());
  await walk(realm);
}
const rows = await page.evaluate(() => Object.values(Object.groupBy(document.querySelectorAll('[role="tab"]'), (b) => Math.round(b.getBoundingClientRect().top))).map((r) => r.length));
if (size === "laptop") check("the kinds fill three even rows", rows.join() === "8,8,8", rows);
await page.locator('[id="tab-Waterpark"]').evaluate((b) => b.click());
await page.waitForTimeout(1200);
await shot("abyss");
await page.locator('[id="tab-Portals"]').evaluate((b) => b.click());
await page.waitForTimeout(900);
const names = (await page.locator("#cards button").allTextContents()).map((t) => t.toLowerCase());
check("gate, rocket and submarine have a kind of their own", names.length === 3 && ["gerbang", "roket", "kapal selam"].every((w, i) => names[i].includes(w)), names);
await shot("portals");
await page.locator("[data-find]").evaluate((b) => b.click());
await page.waitForTimeout(300);
await shot("finder");
await page.locator("[data-find]").evaluate((b) => b.click());

await page.evaluate(() => new Promise((then) => window.vellixel.state.getState().send({ do: "open", island: null, mode: "city", terrain: "plain", then })));
await page.waitForTimeout(3500);
await set({ welcome: false, panel: "inventory" });
if (await page.waitForSelector("[data-menu] #cards button", { timeout: 5000 }).catch(() => null)) {
  await walk("town");
  await page.locator('[id="tab-Portals"]').evaluate((b) => b.click());
  await page.waitForTimeout(900);
  await shot("town");
} else check("the build menu opened", false);
check("nothing in the console", !problems.length, problems.slice(0, 3));
await browser.close();
process.exit(bad ? 1 : 0);
