// Changes go into the open save and no other, files go out and come back, and the island survives a reload: node scripts/saves.mjs   (BASE=url)
import { readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { chromium } from "playwright";
const base = process.env.BASE ?? "http://localhost:3000";
const browser = await chromium.launch({ channel: process.env.CHANNEL ?? "msedge", args: ["--headless=new"] });
let bad = 0;
const check = (name, ok, extra = "") => (ok || bad++, console.log(ok ? "PASS" : "FAIL", name, extra));
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const problems = [];
page.setDefaultTimeout(10000);
page.on("console", (m) => ["error", "warning"].includes(m.type()) && problems.push(m.text().slice(0, 300)));
page.on("pageerror", (e) => problems.push(e.message.slice(0, 300)));
const ready = () => page.waitForFunction(() => document.querySelector("[data-renderer]") && !document.body.textContent.includes("Drawing the island"), null, { timeout: 40000 });
await page.goto(`${base}/?renderer=webgl&weather=clear&zoom=2`);
await ready();
const button = (name) => page.getByRole("button", { name, exact: true });
const pause = (ms = 300) => page.waitForTimeout(ms);
const menu = async () => (await button("Island menu").getAttribute("aria-pressed")) === "true" || button("Island menu").click();
const place = async (card, x, y) => {
  await button("Inventory").click();
  await page.getByRole("tab", { name: "Decor" }).click();
  await button(card).click();
  // Where a spot is taken, the island says so, and the next one is tried.
  for (let i = 0; i < 12; i++) {
    await page.mouse.click(x + (i % 4) * 34 - 34, y + Math.floor(i / 4) * 34);
    await pause(500);
    if (!(await page.getByText(/already here|Needs|Too close/).count())) break;
    await page.getByText(/already here|Needs|Too close/).waitFor({ state: "detached" });
    if (i === 11) throw new Error(`No room for ${card}`);
  }
  await button("Inventory").click();
};
const mine = async () => {
  await menu();
  await button("Delete all").click();
  const text = await page.locator("dialog button").first().textContent();
  await button("Cancel").click();
  return Number(text.match(/\d+/)[0]);
};
const names = () => page.locator("li strong").allTextContents();
const said = async (what) => page.getByText(what).first().waitFor({ timeout: 8000 }).then(() => true, () => false);
const save = async (name) => {
  await menu();
  await page.locator("#save-name").fill(name);
  await page.locator("#save-name + button").click();
  return said(name);
};
const saved = () => page.getByText("all changes saved").waitFor({ timeout: 8000 }).then(() => true, () => false);
const open = async (name) => {
  await menu();
  await button(`Open ${name}`).click();
  await page.locator("li[aria-current]", { hasText: name }).waitFor();
  await ready();
};

await place("Well", 540, 335);
await menu();
check("a new island says it is in no save", await said("This island is in no save yet"));
await save("Shrine garden");
check("naming it makes one save", await saved() && (await names()).join() === "Shrine garden", (await names()).join(", "));
await place("Handcart", 650, 335);
await menu();
check("a change goes into the open save", (await saved()) && (await names()).length === 1);
await button("Copy Shrine garden").click();
await said(/^Copied to/);
check("Copy adds one and stays where you are", (await names()).join() === "Shrine garden copy,Shrine garden" && (await page.locator("li[aria-current] strong").textContent()) === "Shrine garden", (await names()).join(", "));
await place("Signpost", 600, 300);
await menu();
// Straight on to the other save, before the pause that autosave waits for.
await open("Shrine garden copy");
check("the copy has what was there when it was made", (await mine()) === 2);
check("changing saves makes no new ones", (await names()).length === 2, (await names()).join(", "));
await place("Signpost", 560, 300);
await place("Daruma", 640, 270);
await open("Shrine garden");
check("the first save kept its last change, and only its own", (await mine()) === 3);
await open("Shrine garden copy");
check("the copy kept its own changes", (await mine()) === 4 && (await names()).length === 2);
await page.screenshot({ path: "shots/saves-list.png" });
await save("Second garden");
await place("Well", 700, 300);
await menu();
await saved();
check("Save as new goes on in the new save", (await names()).length === 3 && (await mine()) === 5, `${await mine()} things`);
await open("Shrine garden copy");
check("and leaves the old one as it was", (await mine()) === 4);

// Rename and delete.
await button("Rename Shrine garden copy").click();
await page.getByLabel("New name").fill("First day");
await page.keyboard.press("Enter");
await pause();
await place("Daruma", 560, 360);
await menu();
await saved();
check("rename holds after a change", (await names()).includes("First day") && !(await names()).includes("Shrine garden copy"));
await button("Delete Shrine garden").click();
await button("Keep it").click();
check("delete asks first", (await names()).length === 3);
await button("Delete Shrine garden").click();
await page.getByRole("group", { name: "Delete Shrine garden?" }).getByRole("button", { name: "Delete" }).click();
await pause(600);
check("delete removes only that one", (await names()).length === 2);

// Out to a file and back.
const sent = await mine();
check("the renamed save took the change", sent === 5, `${sent} things`);
const [out] = await Promise.all([page.waitForEvent("download"), button("Save to a file").click()]);
const path = `${tmpdir()}/vellixel-check.json`;
await out.saveAs(path);
check("save to a file", JSON.parse(readFileSync(path, "utf8")).app === "vellixel", out.suggestedFilename());
await menu();
await page.locator("input[type=file]").setInputFiles(path);
await said(/^Opened/);
await ready();
check("open a file, as an island of its own", (await mine()) === sent && (await said("This island is in no save yet")));
const junk = `${tmpdir()}/vellixel-junk.json`;
writeFileSync(junk, "{ not an island");
await page.locator("input[type=file]").setInputFiles(junk);
check("a wrong file is refused in words", await said("This file is not a Vellixel island."));
check("and the island stays", (await mine()) === sent, `${await mine()} of ${sent}`);
await place("Signpost", 620, 380);
await open("Second garden");
check("an island in no save becomes one before another opens", (await names()).length === 3 && (await names()).includes("Unsaved island"), (await names()).join(", "));

// Reload right after a change.
const before = await mine();
await place("Daruma", 560, 380);
await page.reload();
await ready();
check("a reload keeps the island", (await mine()) === before + 1, `${before} before, ${await mine()} after`);
check("and the save that was open", (await page.locator("li[aria-current] strong").textContent()) === "Second garden" && (await names()).length === 3);
await place("Daruma", 660, 390);
await menu();
check("which still takes changes", (await saved()) && (await names()).length === 3);
await button("Start over").click();
await page.locator("dialog button", { hasText: "Start over" }).click();
await said(/^A new island/);
await ready();
check("start over gives a fresh island and adds no save", (await mine()) === 0 && (await names()).length === 3, (await names()).join(", "));
await place("Well", 540, 335);
await open("Second garden");
check("the fresh island did not touch the save", (await mine()) === before + 2, `${await mine()} things`);
await button("Delete Second garden").click();
await page.getByRole("group", { name: "Delete Second garden?" }).getByRole("button", { name: "Delete" }).click();
check("deleting the open save leaves its island on screen", (await said("This island is in no save yet")) && (await mine()) === before + 2);

check("console", !problems.length, problems.slice(0, 4).join(" | "));
console.log(bad ? `${bad} failed` : "all passed");
setTimeout(() => process.exit(bad ? 1 : 0), 1500);
await browser.close();
