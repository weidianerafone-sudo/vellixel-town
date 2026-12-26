// Builds on the island with mouse and keys, and checks what changed: node scripts/build.mjs webgl|webgpu place|clear   (BASE=url)
import { chromium } from "playwright";
const kind = process.argv[2] ?? "webgl";
const part = process.argv[3] ?? "place";
const base = process.env.BASE ?? "http://localhost:3000";
const browser = await chromium.launch({ channel: process.env.CHANNEL ?? "msedge", args: ["--headless=new", "--enable-unsafe-webgpu"] });
let bad = 0;
let now;
const check = (name, ok, extra = "") => (ok || bad++, console.log(ok ? "PASS" : "FAIL", name, extra));
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const problems = [];
page.setDefaultTimeout(8000);
page.on("console", (m) => ["error", "warning"].includes(m.type()) && problems.push(m.text().slice(0, 300)));
page.on("pageerror", (e) => problems.push(e.message.slice(0, 300)));
await page.goto(`${base}/?renderer=${kind}&weather=clear&zoom=2`);
await page.waitForSelector("[data-renderer]", { timeout: 60000 });
const button = (name) => page.getByRole("button", { name, exact: true });
const pause = (ms = 250) => page.waitForTimeout(ms);
const shot = (name) => page.screenshot({ path: `shots/build-${name}.png` });
/** Reads the counts from the Delete all question, through the interface. */
const counts = async () => {
  await button("Eraser").click();
  await button("Delete all").click();
  const [mine, all] = (await page.locator("dialog button").allTextContents()).slice(0, 2).map((t) => Number(t.match(/\d+/)[0]));
  await button("Cancel").click();
  await button("Eraser").click();
  return { mine, all };
};
const settle = () => page.waitForSelector('[data-busy="false"]', { timeout: 20000, state: "attached" }).catch(() => check("ground settles", false));
const openInventory = async () => (await button("Inventory").getAttribute("aria-pressed")) === "true" || button("Inventory").click();
const pick = async (tab, card) => {
  await openInventory();
  await page.getByRole("tab", { name: tab }).click();
  if ((await button(card).getAttribute("aria-pressed")) !== "true") await button(card).click();
};
const drag = async (from, to, steps = 8) => {
  await page.mouse.move(...from);
  await page.mouse.down();
  await page.mouse.move(...to, { steps });
  await page.mouse.up();
  await pause();
};

const first = await counts();
check("a fresh island has nothing of mine", first.mine === 0 && first.all > 2000, JSON.stringify(first));
check("undo starts empty", await button("Undo").isDisabled());

if (part === "place") {

// Drag from the card onto the open square before the shrine.
await openInventory();
await page.getByRole("tab", { name: "Decor" }).click();
await pause(500);
const card = await button("Well").boundingBox();
const grip = [card.x + 40, card.y + 40];
await page.mouse.move(...grip);
await page.mouse.down();
await page.mouse.move(540, 420, { steps: 5 });
await page.mouse.move(540, 335, { steps: 5 });
await pause();
await shot("drag");
await page.mouse.up();
await pause();
check("a card dragged onto the island is placed", !(await button("Undo").isDisabled()));
check("the card is not in hand after the drag", (await button("Well").getAttribute("aria-pressed")) === "false");
await drag(grip, [grip[0] + 60, grip[1] + 20]);
check("a card dropped back on the panel places nothing", (await button("Well").getAttribute("aria-pressed")) === "false");

// Click a card, turn it, place it, and try the same spot again.
await pick("Decor", "Handcart");
await page.mouse.move(650, 335);
await page.keyboard.press("r");
await page.mouse.click(650, 335);
await pause();
await page.mouse.click(650, 335);
await pause();
check("a second one on the same spot is refused", /already here/.test(await page.locator("p[role=status]").first().textContent()));
await shot("refused");
await page.keyboard.press("Escape");

// Pick the well, move it, turn it.
await page.mouse.click(540, 328);
await pause();
check("clicking a thing selects it", await page.getByText("Well: drag to move").isVisible());
await drag([540, 328], [600, 300], 4);
await shot("moved");
await button("Turn").click();
now = await counts();
check("well and cart are on the island once", now.mine === 2, JSON.stringify(now));
await openInventory();
await page.mouse.click(600, 293);
await pause();
await page.keyboard.press("Delete");
now = await counts();
check("Delete removes the selected thing", now.mine === 1, JSON.stringify(now));
await page.keyboard.press("Control+z");
now = await counts();
check("Ctrl+Z brings it back", now.mine === 2, JSON.stringify(now));
await page.keyboard.press("Control+y");
now = await counts();
check("Ctrl+Y removes it again", now.mine === 1, JSON.stringify(now));

// Ground.
const island = { x: 200, y: 180, width: 800, height: 160 };
const view = async () => (await page.screenshot({ clip: island })).toString("base64");
await pick("Paths", "Stone path");
await drag([420, 300], [560, 230]);
await settle();
await pick("Terrain", "Raise");
await button("Larger brush").click();
await button("Larger brush").click();
await page.mouse.click(860, 330);
await pick("Terrain", "Water");
await page.mouse.click(300, 250);
await pause();
await settle();
await page.keyboard.press("Escape");
await page.keyboard.press("Escape");
await pause(300);
await shot("ground");
const shaped = await view();
for (let i = 0; i < 3; i++) await button("Undo").click();
await pause();
await settle();
await shot("ground-undone");
check("ground changes show and can be undone", shaped !== (await view()));
await button("Eraser").click();
await button("Smaller brush").click();
await button("Smaller brush").click();
await button("Eraser").click();

} else {
await pick("Decor", "Handcart");
await page.mouse.click(650, 335);
await pause();
await button("Inventory").click();

// Sweep with the eraser over the cherry trees at the right.
const before = await counts();
await button("Eraser").click();
await page.mouse.move(1000, 200);
await pause();
await shot("eraser");
await drag([1000, 200], [1150, 330], 12);
await button("Eraser").click();
let after = await counts();
check("a sweep with the eraser takes several things", before.all - after.all >= 3, `${before.all - after.all} gone`);
await button("Undo").click();
after = await counts();
check("one undo brings the whole sweep back", after.all === before.all, JSON.stringify(after));

// Delete all, both ways.
const clear = async (n) => {
  await button("Eraser").click();
  await button("Delete all").click();
  await page.locator("dialog button").nth(n).click();
  await button("Eraser").click();
  await pause(400);
  return counts();
};
now = await clear(0);
check("Delete all takes only what I placed", now.mine === 0 && now.all === before.all - 1, JSON.stringify(now));
now = await clear(1);
check("Delete all can clear the whole island", now.all === 0, JSON.stringify(now));
await pause();
await settle();
await shot("empty");
await button("Undo").click();
await button("Undo").click();
await pause(400);
now = await counts();
check("undo restores the whole island", now.all === before.all && now.mine === 1, JSON.stringify(now));

}

const heap = await page.evaluate(() => Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1048576));
check("memory in the page stays small", heap < 200, `${heap} MB`);
check("console", !problems.length, problems.slice(0, 4).join(" | "));
console.log(bad ? `${bad} failed` : "all passed");
setTimeout(() => process.exit(bad ? 1 : 0), 1500);
await browser.close();
