// The first screen fills, its clouds part above the island and it leaves nothing behind: node scripts/loading.mjs   (BASE=url)
import { base, launch, SIZES } from "./_lib.mjs";
const browser = await launch();
let bad = 0;
const check = (name, ok, extra = "") => (ok || bad++, console.log(ok ? "PASS" : "FAIL", name, extra));
const html = await (await fetch(base)).text();
check("the first screen is in the first HTML", html.includes("data-loading") && html.includes("Menggambar pulau"));
for (const [name, size, reducedMotion] of [["laptop", "laptop", "no-preference"], ["phone", "phone", "no-preference"], ["side", "side", "no-preference"], ["calm", "laptop", "reduce"]]) {
  const touch = size !== "laptop";
  const page = await browser.newPage({ viewport: SIZES[size], reducedMotion, hasTouch: touch, isMobile: touch });
  const problems = [];
  page.on("console", (m) => ["error", "warning"].includes(m.type()) && !/GPU stall|GL Driver/.test(m.text()) && problems.push(m.text().slice(0, 300)));
  page.on("pageerror", (e) => problems.push(e.message.slice(0, 300)));
  await page.addInitScript(() => {
    window.fill = [];
    window.parting = 0;
    const look = () => {
      const n = document.querySelector("[data-loading] [role=progressbar]")?.getAttribute("aria-valuenow");
      if (n != null && window.fill.at(-1) !== +n) window.fill.push(+n);
      if (document.querySelector("[data-phase=open]")) window.parting++;
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });
  await page.goto(`${base}/?renderer=webgl`, { waitUntil: "commit" });
  await page.waitForFunction(() => window.fill.at(-1) >= 40, null, { timeout: 60000 });
  await page.screenshot({ path: `shots/loading-${name}.png` });
  check(`${name}: nothing sticks out`, await page.evaluate(() => [...document.querySelectorAll("[data-loading] p, [data-loading] [role=progressbar]")].every((e) => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight; })));
  await page.waitForSelector("[data-loading]", { state: "detached", timeout: 60000 });
  const { fill, parting } = await page.evaluate(() => ({ fill: window.fill, parting: window.parting }));
  check(`${name}: the bar only ever fills up`, fill.at(-1) >= (name === "calm" ? 90 : 100) && fill.every((n, i) => !i || n > fill[i - 1]), `${fill.length} steps`);
  if (name === "calm") check("calm: no clouds", !parting);
  else check(`${name}: the clouds close and part`, parting > 5, `${parting} frames`);
  await page.getByRole("dialog").waitFor();
  check(`${name}: the first question comes after it`, await page.getByRole("button", { name: /Kota baru/ }).isVisible());
  check(`${name}: console`, !problems.length, problems.slice(0, 3).join(" | "));
  await page.close();
}
await browser.close();
console.log(bad ? `${bad} failed` : "all passed");
process.exit(bad ? 1 : 0);
