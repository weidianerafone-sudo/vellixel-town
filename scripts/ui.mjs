// Panels, sky, zoom, sound and layout by mouse, wheel, touch and keyboard: node scripts/ui.mjs desktop|phone   (BASE=url)
import { chromium } from "playwright";
const name = process.argv[2] ?? "desktop";
const phone = name === "phone";
const base = process.env.BASE ?? "http://localhost:3000";
const browser = await chromium.launch({ channel: process.env.CHANNEL ?? "msedge", args: ["--headless=new"] });
let bad = 0;
const check = (what, ok, extra = "") => (ok || bad++, console.log(ok ? "PASS" : "FAIL", name, what, extra));
const context = await browser.newContext(phone ? { viewport: { width: 375, height: 720 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : { viewport: { width: 1280, height: 800 } });
const page = await context.newPage();
page.setDefaultTimeout(8000);
const problems = [];
page.on("console", (m) => ["error", "warning"].includes(m.type()) && problems.push(m.text().slice(0, 300)));
page.on("pageerror", (e) => problems.push(e.message.slice(0, 300)));
await page.goto(`${base}/?renderer=webgl&weather=clear`);
await page.waitForSelector("[data-renderer]", { timeout: 50000 });
const button = (n) => page.getByRole("button", { name: n, exact: true });
const pause = (ms = 200) => page.waitForTimeout(ms);
const press = (n) => (phone ? button(n).tap() : button(n).click());
const pressed = async (n) => (await button(n).getAttribute("aria-pressed")) === "true";
const canvas = page.locator("canvas[data-island]");
const clip = { x: 0, y: 60, width: phone ? 300 : 380, height: 200 };
const frame = async () => (await page.screenshot({ clip })).toString("base64");

/** Sizes, overflow and names of everything on screen. */
const layout = async (what) => {
  const r = await page.evaluate(() => {
    const seen = [...document.querySelectorAll("button, input:not([hidden])")].filter((b) => b.getClientRects().length);
    const box = (b) => b.getBoundingClientRect();
    return {
      over: document.documentElement.scrollWidth - innerWidth,
      small: seen.filter((b) => box(b).height < 43.5 || box(b).width < 43.5).map((b) => b.ariaLabel || b.textContent),
      cut: seen.filter((b) => b.tagName === "BUTTON" && b.scrollWidth > b.clientWidth + 1).map((b) => b.ariaLabel || b.textContent),
      mute: seen.filter((b) => b.tagName === "BUTTON" && !(b.ariaLabel || b.textContent.trim())).length,
      arrow: seen.filter((b) => b.tagName === "BUTTON" && !b.disabled && getComputedStyle(b).cursor !== "pointer").length,
      outside: [...document.querySelectorAll("nav, section, h1")].filter((b) => box(b).left < 0 || box(b).right > innerWidth + 0.5 || box(b).top < 0 || box(b).bottom > innerHeight).length,
    };
  });
  check(`layout: ${what}`, r.over <= 0 && !r.small.length && !r.cut.length && !r.mute && !r.arrow && !r.outside, JSON.stringify(r));
};

const bar = await page.getByRole("navigation", { name: "Tools" }).boundingBox();
check("the toolbar is in the centre", Math.abs(bar.x + bar.width / 2 - (phone ? 187.5 : 640)) < 1.5);
await layout("closed");

// Sky.
await press("Time, weather and season");
await layout("sky");
for (const label of ["Dawn", "Dusk", "Night", "Noon", "Summer", "Autumn", "Winter", "Spring"]) {
  const before = await frame();
  await press(label);
  await pause();
  check(label, (await pressed(label)) && before !== (await frame()));
}
for (const label of ["Rain", "Snow", "Windy", "Auto", "Clear"]) {
  await press(label);
  await pause(label === "Rain" || label === "Snow" ? 2200 : 100);
  check(label, await pressed(label));
  if (label === "Rain" || label === "Snow") await page.screenshot({ path: `shots/ui-${name}-${label.toLowerCase()}.png` });
}
await page.getByLabel("Time", { exact: true }).fill("20.5");
check("the slider sets the clock", (await page.locator("output[for=hour]").textContent()) === "20:30");
await press("Let time pass");
await pause(2600);
check("time passes", (await page.locator("output[for=hour]").textContent()) !== "20:30");
await press("Let time pass");
await press("Noon");
await press("Time, weather and season");
await press("Pause motion");
await pause(400);
const a = await frame();
await pause(500);
check("pause freezes the picture", a === (await frame()));
await press("Pause motion");
await pause(600);
check("resume moves it again", a !== (await frame()));

// Zoom.
const zoom = () => page.locator("output[aria-label=Zoom]").textContent();
await press("Zoom in");
await pause(500);
check("zoom in", (await zoom()) === "4x", await zoom());
for (let i = 0; i < 4; i++) await press("Zoom out");
check("zoom out to half", ["0.5x", "1x"].includes(await zoom()), await zoom());
await pause(400);
await page.screenshot({ path: `shots/ui-${name}-far.png` });
if (!phone) {
  await page.mouse.move(300, 200);
  for (const [dy, want] of [[-100, "1x"], [-100, "2x"], [-100, "3x"], [100, "2x"], [-100, "3x"]]) {
    await page.mouse.wheel(0, dy);
    await pause(800);
    check(`one notch of the wheel to ${want}`, (await zoom()) === want, await zoom());
  }
  for (const dy of [100, 100, 100]) await page.mouse.wheel(0, dy);
  await pause(900);
  check("three quick notches are one step too", (await zoom()) === "2x", await zoom());
  for (let i = 0; i < 6; i++) await page.mouse.wheel(0, -100);
  await pause(1200);
  check("six quick notches are two steps", (await zoom()) === "4x", await zoom());
  await page.keyboard.press("-");
  await pause(120);
  await page.keyboard.press("-");
  await pause(120);
  check("minus key", (await zoom()) === "2x");
  await page.keyboard.press("+");
} else {
  while ((await zoom()) !== "2x") await press("Zoom in");
}

// Ways out of a panel. The corner of the view is open sea at this zoom.
const shown = () => page.locator("nav [data-opens][aria-pressed=true]").count();
const click = (x, y) => (phone ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
for (const p of ["Inventory", "Time, weather and season", "Sound", "Island menu"]) {
  await press(p);
  await press("Close panel");
  check(`${p}: the cross closes it`, (await shown()) === 0);
}
check("and gives the focus back", (await page.evaluate(() => document.activeElement.ariaLabel)) === "Island menu");
while (await button("Zoom out").isEnabled()) await press("Zoom out"), await pause(500);
for (const p of ["Inventory", "Time, weather and season", "Sound", "Island menu"]) {
  await press(p);
  await click(phone ? 170 : 30, phone ? 112 : 90);
  await pause();
  check(`${p}: a click on open ground closes it`, (await shown()) === 0);
}
await press("Inventory");
await press("Sound");
check("another tool takes its place", (await shown()) === 1 && (await pressed("Sound")));
await press("Close panel");
for (let i = 0; i < 2; i++) await press("Zoom in"), await pause(500);

// Other panels.
await press("Sound");
await layout("sound");
await press("Music");
check("music turns on", await pressed("Music"));
await press("Music");
await press("Island menu");
await layout("island menu");
await page.screenshot({ path: `shots/ui-${name}-menu.png` });
await press("Go to the shrine");
await press("Inventory");
for (const tab of ["Paths", "Terrain", "Nature", "Houses", "Shrines", "Decor", "Garden", "Lights", "People", "Animals"]) {
  await page.getByRole("tab", { name: tab }).click();
  const from = Date.now();
  const full = await page
    .waitForFunction(() => [...document.querySelectorAll("[role=tabpanel] canvas")].every((c) => c.width > 3), null, { timeout: 5000 })
    .then(() => true, () => false);
  check(`${tab}: every card has a picture`, full, `${await page.locator("[role=tabpanel] button").count()} cards in ${Date.now() - from} ms`);
  await page.screenshot({ path: `shots/ui-${name}-${tab.toLowerCase()}.png` });
}
await layout("inventory");
const colour = async (sel) => page.locator(sel).first().evaluate((el) => getComputedStyle(el).backgroundColor);
await page.getByRole("tab", { name: "Lights" }).click();
await press("Stone lantern");
check("a chosen card is see-through orange", /rgba\(214, 78, 48, 0\.58\)/.test(await colour("[role=tabpanel] [aria-pressed=true]")));

if (phone) {
  const at = await canvas.boundingBox();
  await page.touchscreen.tap(at.x + 190, at.y + 250);
  await pause();
  const notice = (await page.locator("p[role=status]").first().textContent()) ?? "";
  check("a tap places or says why not", !(await button("Undo").isDisabled()) || notice.length > 5, notice);
} else {
  await page.keyboard.press("Escape");
  check("Escape puts the card back", !(await pressed("Stone lantern")));
  await page.keyboard.press("Escape");
  check("Escape closes the panel", !(await pressed("Inventory")));
  await page.keyboard.press("b");
  check("B opens the inventory", await pressed("Inventory"));
  await page.getByRole("tab", { name: "Lights" }).focus();
  await page.keyboard.press("ArrowLeft");
  check("arrows move between tabs", (await page.getByRole("tab", { name: "Garden" }).getAttribute("aria-selected")) === "true");
  await page.keyboard.press("Tab");
  check("the cross comes after the tabs", (await page.evaluate(() => document.activeElement.ariaLabel)) === "Close panel");
  await page.keyboard.press("Tab");
  const ring = await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle);
  check("focus is visible", ring === "solid", ring);
  await page.keyboard.press("Enter");
  check("Enter chooses a card", (await page.locator("[role=tabpanel] [aria-pressed=true]").count()) === 1);
  const [photo] = await Promise.all([page.waitForEvent("download"), press("Take a photo")]);
  await photo.saveAs("shots/ui-photo.png");
  check("photo", photo.suggestedFilename() === "vellixel-photo.png");
}
check("console", !problems.length, problems.slice(0, 4).join(" | "));
console.log(bad ? `${bad} failed` : "all passed");
setTimeout(() => process.exit(bad ? 1 : 0), 1500);
await browser.close();
