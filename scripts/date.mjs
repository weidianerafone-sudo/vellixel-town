// The date stays inside its button in every month, running and paused, in a town and in free building: node scripts/date.mjs <laptop|phone|small|side> [shots folder]   (BASE=url)
import { launch, open, problems, SIZES } from "./_lib.mjs";
const [size = "laptop", shots] = process.argv.slice(2);
const browser = await launch();
let bad = 0;
const check = (name, ok, extra = "") => (ok || bad++, console.log(ok ? "ok  " : "FAIL", `${size}: ${name}`, ok ? "" : JSON.stringify(extra)));
const page = await open(browser, size, "&test");
for (const mode of ["free", "city"]) {
  await page.evaluate((mode) => window.vellixel.state.getState().send({ do: "open", island: null, mode, terrain: "plain" }), mode);
  await page.waitForFunction((m) => { const s = window.vellixel.state.getState(); return s.mode === m && s.ready && !s.opening && !s.curtain; }, mode, { timeout: 60000 });
  const out = [];
  const widths = new Set();
  for (const speed of [1, 0])
    for (let month = 0; month < 12; month++) {
      const r = await page.evaluate(async ([mode, speed, month]) => {
        const { state } = window.vellixel;
        const s = state.getState();
        const key = mode === "city" ? "town" : "time";
        s.set({ welcome: false, speed, ...(s[key] ? { [key]: { ...s[key], day: 30, month, year: 12 } } : {}) });
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        const halt = document.querySelector('[data-speed="0"]').getBoundingClientRect();
        const text = [...document.querySelectorAll('[data-speed="0"] b')].find((b) => b.getBoundingClientRect().width > 2 && getComputedStyle(b).display !== "none");
        const range = document.createRange();
        range.selectNodeContents(text);
        const t = range.getBoundingClientRect();
        const bar = document.querySelector('[data-speed="0"]').closest("header, [class*=bar]").getBoundingClientRect();
        const inner = [...document.querySelectorAll("[data-speed]")].map((b) => b.getBoundingClientRect());
        return { text: text.textContent, left: t.left - halt.left, right: halt.right - t.right, width: Math.round(halt.width), bar: [bar.left, bar.right, bar.height], in: inner.every((b) => b.left >= bar.left && b.right <= bar.right + 0.5) };
      }, [mode, speed, month]);
      // While the days run the island may still show its own year for a moment.
      if (!speed) widths.add(r.width);
      if (r.left < 6 || r.right < 6 || !r.in || r.bar[0] < 0 || r.bar[1] > SIZES[size].width) out.push(r);
      if (month === 8 && shots) await page.screenshot({ path: `${shots}/date-${size}-${mode}-${speed}.png` });
      if (month === 8) console.log("     ", r.text, r.width, "px, bar", Math.round(r.bar[2]), "px high");
    }
  check(`${mode}: every date fits`, !out.length, out.slice(0, 3));
  check(`${mode}: the button keeps its width`, widths.size === 1, [...widths]);
}
check("nothing in the console", !problems.length, problems.slice(0, 3));
await browser.close();
process.exit(bad ? 1 : 0);
