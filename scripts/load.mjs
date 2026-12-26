// Time to a fully drawn first view: node scripts/load.mjs [url]
import { chromium } from "playwright";
const url = process.argv[2] ?? "http://localhost:3000/";
const browser = await chromium.launch({ channel: process.env.CHANNEL ?? "msedge", args: ["--headless=new"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
page.on("pageerror", (e) => console.log("pageerror", e.message));
page.on("console", (m) => m.type() === "error" && console.log("console", m.text()));
const t = Date.now();
await page.goto(url, { waitUntil: "commit" });
await page.waitForSelector("[data-renderer]", { timeout: 50000 });
console.log(JSON.stringify({ readyMs: Date.now() - t, renderer: await page.getAttribute("[data-renderer]", "data-renderer"), bakeMs: await page.getAttribute("[data-chunks]", "data-bake-ms") }));
await browser.close();
