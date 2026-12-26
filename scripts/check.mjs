// Crisp pixel blocks after an odd pan at every zoom, then zoom and pan stress with frame times.
// node scripts/check.mjs webgl|webgpu pixels|motion   (BASE=url, CHANNEL=msedge|chrome)
import { inflateSync } from "node:zlib";
import { chromium } from "playwright";

const kind = process.argv[2] ?? "webgpu";
const part = process.argv[3] ?? "motion";
const base = process.env.BASE ?? "http://localhost:3000";
const browser = await chromium.launch({ channel: process.env.CHANNEL ?? "msedge", args: ["--headless=new", "--enable-unsafe-webgpu"] });
const problems = [];

async function open(zoom) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.on("console", (m) => ["error", "warning"].includes(m.type()) && problems.push(m.text().slice(0, 300)));
  page.on("pageerror", (e) => problems.push(e.message.slice(0, 300)));
  page.on("crash", () => (console.log(kind, "CRASHED at zoom", zoom), process.exit(1)));
  await page.goto(`${base}/?shot&renderer=${kind}&zoom=${zoom}`);
  await page.waitForSelector("[data-renderer]", { timeout: 50000 });
  return page;
}

async function pan(page, dx, dy, wait) {
  await page.mouse.move(640, 400);
  await page.mouse.down();
  await page.mouse.move(640 + dx, 400 + dy, { steps: 3 });
  await page.mouse.up();
  await page.waitForTimeout(wait);
}

/** Decodes an 8-bit RGB or RGBA PNG to one number per pixel. */
function decode(png) {
  const width = png.readUInt32BE(16);
  const height = png.readUInt32BE(20);
  const n = png[25] === 6 ? 4 : 3;
  const parts = [];
  for (let p = 8; p < png.length; ) {
    const len = png.readUInt32BE(p);
    if (png.toString("latin1", p + 4, p + 8) === "IDAT") parts.push(png.subarray(p + 8, p + 8 + len));
    p += len + 12;
  }
  const raw = inflateSync(Buffer.concat(parts));
  const stride = width * n;
  const px = new Uint32Array(width * height);
  let prev = new Uint8Array(stride);
  for (let y = 0; y < height; y++) {
    const type = raw[y * (stride + 1)];
    const line = Uint8Array.from(raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)));
    for (let k = 0; k < stride; k++) {
      const a = k >= n ? line[k - n] : 0;
      const b = prev[k];
      const c = k >= n ? prev[k - n] : 0;
      const p = a + b - c;
      const [pa, pb, pc] = [Math.abs(p - a), Math.abs(p - b), Math.abs(p - c)];
      line[k] += [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][type];
    }
    for (let x = 0; x < width; x++) px[y * width + x] = (line[x * n] << 16) | (line[x * n + 1] << 8) | line[x * n + 2];
    prev = line;
  }
  return { width, height, px };
}

/** Counts zoom x zoom blocks that hold more than one colour, at the best grid offset. */
function mixedBlocks(png, z) {
  const { width, height, px } = decode(png);
  let best = Infinity;
  for (let oy = 0; oy < z; oy++)
    for (let ox = 0; ox < z; ox++) {
      let bad = 0;
      for (let y = oy; y + z <= height; y += z)
        for (let x = ox; x + z <= width; x += z) {
          const v = px[y * width + x];
          let same = true;
          for (let j = 0; j < z && same; j++) for (let i = 0; i < z && same; i++) same = px[(y + j) * width + x + i] === v;
          if (!same) bad++;
        }
      best = Math.min(best, bad);
    }
  return best;
}

const out = { kind, mixedBlocks: {} };
const finish = () => {
  console.log(JSON.stringify({ ...out, problems }));
  setTimeout(() => process.exit(), 1500);
  browser.close().finally(() => process.exit());
};

if (part === "pixels") {
  const page = await open(2);
  for (const zoom of [2, 3, 4, 5, 6]) {
    await pan(page, -13, -7, 700);
    out.mixedBlocks[zoom] = mixedBlocks(await page.screenshot(), zoom);
    await page.mouse.wheel(0, -100);
    await page.waitForTimeout(900);
  }
  out.got = await page.getAttribute("[data-renderer]", "data-renderer");
finish();
} else {
const page = await open(2);
for (let z = 0; z < 6; z++) {
  await page.mouse.wheel(0, z < 3 ? -100 : 100);
  await pan(page, -500, -260, 200);
}
for (let i = 0; i < 6; i++) await pan(page, i < 3 ? 560 : -560, 300 - i * 90, 200);
out.canvases = await page.locator("canvas").count();
out.chunksHeld = await page.getAttribute("[data-chunks]", "data-chunks");
out.frameMs = await page.evaluate(async () => {
  const t = [];
  let last = performance.now();
  await new Promise((done) => {
    const f = () => {
      const now = performance.now();
      t.push(now - last);
      last = now;
      t.length < 120 ? requestAnimationFrame(f) : done();
    };
    requestAnimationFrame(f);
  });
  t.sort((a, b) => a - b);
  return { median: +t[60].toFixed(1), p95: +t[114].toFixed(1) };
});
finish();
}
