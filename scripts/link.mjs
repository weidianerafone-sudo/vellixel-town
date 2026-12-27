// One island on a laptop and a phone: making a code, typing it, changes in both directions, both at once, no internet, and unlinking.
// The server needs a store: SYNC_DIR=/some/folder next start
// node scripts/link.mjs town|free [folder for pictures] [ways|both|days|after]   (BASE=url)
import { mkdirSync } from "node:fs";
import { launch, open, opened, problems } from "./_lib.mjs";
const [kind = "town", shots, part] = process.argv.slice(2);
if (shots) mkdirSync(shots, { recursive: true });
const browser = await launch();
let bad = 0;
const check = (name, ok, more = "") => {
  if (!ok) bad++;
  console.log(`${ok ? "ok  " : "FAIL"} ${kind}: ${name} ${ok ? "" : JSON.stringify(more)}`);
};
const laptop = await open(browser, "laptop", "&test");
const phone = await open(browser, "phone", "&test");
const shot = (page, n) => shots && page.screenshot({ path: `${shots}/link-${kind}-${n}.png` });
const button = (page, name) => page.getByRole("button", { name, exact: true });
const menu = async (page) => {
  if (!(await page.locator("#save-name").count())) await page.evaluate(() => window.vellixel.state.getState().set({ panel: "island" }));
  await page.waitForSelector("#save-name");
};
const shut = (page) => page.evaluate(() => window.vellixel.state.getState().set({ panel: null }));
const state = (page) => page.evaluate(async () => {
  const s = window.vellixel.state.getState();
  const db = await new Promise((done) => (indexedDB.open("vellixel").onsuccess = (e) => done(e.target.result)));
  const get = (n, what, key) => new Promise((done) => (db.transaction(n).objectStore(n)[what](key).onsuccess = (e) => done(e.target.result)));
  const saves = await get("saves", "getAll");
  const now = await get("working", "get", "now");
  db.close();
  return { ids: window.vellixel.game.world.objects.map((o) => o.id).length, saves: saves.map((q) => ({ name: q.name, objects: q.objects, link: q.link, open: q.id === now?.current })), notice: s.notice?.text, mode: s.mode, day: s.town?.day, x: window.vellixel.game.cam.x };
});
/** Takes n things off the island, as the hand of the player would. */
const change = (page, n = 1) => page.evaluate((n) => {
  const { game } = window.vellixel;
  const trees = game.world.objects.filter((o) => /tree|pine|rock|bamboo|maple|bush/.test(o.key));
  game.commit({ tiles: [], add: [], remove: trees.slice(-n) });
  return game.world.objects.length;
}, n);
const until = async (what, most = 40000) => {
  const from = Date.now();
  while (Date.now() - from < most) {
    if (await what()) return (Date.now() - from) / 1000;
    await laptop.waitForTimeout(400);
  }
  return 0;
};
const count = (page) => page.evaluate(() => window.vellixel.game.world.objects.length);
const steady = (page) => page.waitForFunction(() => { const s = window.vellixel.state.getState(); return s.ready && !s.curtain && !s.opening; });

// The laptop starts an island and makes a code.
await button(laptop, kind === "town" ? /Kota baru|New town/ : /Bangun bebas|Build freely/).or(laptop.locator("dialog button").nth(kind === "town" ? 0 : 1)).first().click();
await opened(laptop);
await laptop.waitForTimeout(1500);
// Town scenes and hints are not part of this test, and still towns are easier to count.
await laptop.evaluate(() => window.vellixel.state.getState().set({ scene: null, speed: 0, still: true }));
await menu(laptop);
await button(laptop, "Buat kode untuk pulau ini").click();
await laptop.waitForSelector("output[class*=code]");
const code = await laptop.locator("output[class*=code]").innerText();
check("a code appears", /^[A-Z3-9]{5}-[A-Z3-9]{5}$/.test(code), code);
await shot(laptop, "code");
let a = await state(laptop);
check("the save is linked", a.saves.find((s) => s.open)?.link?.code === code.replace("-", ""), a.saves);
await shut(laptop);

// The phone types it on its first screen, first wrong, then right and in small letters.
await button(phone, "Masukkan kode sambung").tap();
if (!part || part === "ways") {
await phone.fill("#link-code", "ABC");
await button(phone, "Ambil pulaunya").tap();
await phone.waitForSelector("dialog [role=alert]");
await phone.fill("#link-code", "AAAAA-AAAAA");
await button(phone, "Ambil pulaunya").tap();
await phone.waitForFunction(() => /Tidak ada pulau/.test(document.querySelector("dialog [role=alert]")?.textContent ?? ""));
await shot(phone, "wrong");
}
await phone.fill("#link-code", code.toLowerCase());
await button(phone, "Ambil pulaunya").tap();
await phone.waitForSelector("dialog[open]", { state: "detached" });
await opened(phone);
await phone.evaluate(() => window.vellixel.state.getState().set({ scene: null, speed: 0, still: true }));
let b = await state(phone);
check("the island is open on the phone and in its saves", b.saves.some((s) => s.open && s.link && s.name === a.saves.find((q) => q.open).name) && b.mode === (kind === "town" ? "city" : "free"), b);
check("both have the same things", (await count(phone)) === (await count(laptop)), [await count(phone), await count(laptop)]);
await phone.waitForTimeout(800);
await menu(phone);
await phone.locator("section[class*=link]").scrollIntoViewIfNeeded();
const wide = await phone.evaluate(() => { const p = document.querySelector("[data-open] section"); return [p.scrollWidth, p.clientWidth, [...p.querySelectorAll("section button")].filter((e) => e.getBoundingClientRect().height < 40 || e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent)]; });
check("the menu fits the phone", wide[0] <= wide[1] + 1 && !wide[2].length, wide);
await shot(phone, "phone-menu");
await shut(phone);

let n, t;
if (!part || part === "ways") {
// Phone to laptop, and the laptop keeps looking at the same place.
await laptop.evaluate(() => (window.vellixel.game.cam.x += 200));
await laptop.waitForTimeout(400);
const x = (await state(laptop)).x;
// How long the picture stands still, and whether the loading screen comes up.
await laptop.evaluate(() => {
  window.seen = { longest: 0, curtain: false, bare: 0 };
  let last = performance.now();
  const step = () => {
    const now = performance.now();
    window.seen.longest = Math.max(window.seen.longest, now - last);
    last = now;
    const s = window.vellixel.state.getState();
    window.seen.curtain ||= s.curtain || !!document.querySelector("[data-loading]");
    requestAnimationFrame(step);
  };
  step();
});
n = await change(phone, 3);
t = await until(async () => (await count(laptop)) === n);
check(`a change on the phone reaches the laptop (${t} s)`, t, [n, await count(laptop)]);
await shot(laptop, "at-once");
await steady(laptop);
const seen = await laptop.evaluate(() => window.seen);
check(`no loading screen on the laptop, longest stop ${Math.round(seen.longest)} ms`, !seen.curtain, seen);
await shot(laptop, "arrived");
a = await state(laptop);
check("the laptop looks at the same place", Math.abs(a.x - x) < 5, [a.x, x]);
check("the laptop tells about it", /perangkatmu yang lain/.test(a.notice ?? ""), a.notice);
await laptop.waitForTimeout(500);
a = await state(laptop);
check("the save of the laptop has it", a.saves.find((s) => s.open).objects === n, a.saves);

// Laptop to phone.
n = await change(laptop, 2);
t = await until(async () => (await count(phone)) === n);
check(`a change on the laptop reaches the phone (${t} s)`, t, [n, await count(phone)]);
await steady(phone);

}

if (!part || part === "both") {
// Both at once, one of them without internet.
await phone.context().setOffline(true);
const was = (await state(laptop)).saves.find((s) => s.open).link.hand;
const mine = await change(phone, 5);
n = await change(laptop, 1);
await until(async () => { const { hand, mine } = (await state(laptop)).saves.find((s) => s.open).link; return hand > was && !mine; });
await phone.context().setOffline(false);
t = await until(async () => (await count(phone)) === n);
check(`after both changed, the phone shows the newer one (${t} s)`, t, [n, mine, await count(phone)]);
await phone.waitForTimeout(500);
b = await state(phone);
check("what the phone built is kept in its own save", b.saves.length === 2 && b.saves.some((s) => !s.link && s.objects === mine), b.saves);
await shot(phone, "both");

await steady(phone);
}

// Days alone never push a change of the hand aside.
if (kind === "town" && (!part || part === "days")) {
  const { hand } = (await state(phone)).saves.find((s) => s.open).link;
  const copies = (await state(phone)).saves.length;
  const gone = await laptop.evaluate(async () => {
    const st = window.vellixel.state;
    const s = st.getState();
    s.set({ revision: s.revision + 1, months: s.months + 1 });
    await new Promise((done) => setTimeout(done, 600));
    // As if the laptop were closed: its days go online.
    Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
    const now = Date.now;
    Date.now = () => now() + 100000;
    document.dispatchEvent(new Event("visibilitychange"));
    await new Promise((done) => setTimeout(done, 2500));
    Date.now = now;
    delete document.visibilityState;
    // And opened again.
    document.dispatchEvent(new Event("visibilitychange"));
    return true;
  });
  n = await change(phone, 2);
  await until(async () => { const l = (await state(phone)).saves.find((s) => s.open).link; return l.hand > hand && !l.mine; });
  b = await state(phone);
  check("a change of the hand wins over days that only passed", gone && b.saves.length === copies && b.saves.find((s) => s.open).objects === n, b.saves);
  t = await until(async () => (await count(laptop)) === n);
  check(`and reaches the laptop (${t} s)`, t, [n, await count(laptop)]);
  await steady(laptop);
}

if (!part || part === "after") {
// It is all there after loading the page again, and unlinking stops it.
await phone.reload();
await opened(phone);
b = await state(phone);
check("the link stays after a reload", b.saves.find((s) => s.open)?.link, b.saves);
await menu(phone);
await button(phone, "Putuskan di perangkat ini").tap();
await phone.waitForTimeout(500);
b = await state(phone);
check("unlinking leaves the island here", b.saves.length === (part && part !== "both" ? 1 : 2) && b.saves.every((s) => !s.link), b.saves);
}
const real = problems.filter((p) => !/ERR_INTERNET_DISCONNECTED|ERR_ABORTED|status of 40[049]/.test(p));
check("no errors in the console", !real.length, real.slice(0, 4));
await browser.close();
process.exit(bad ? 1 : 0);
