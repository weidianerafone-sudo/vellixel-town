// Draws the icons of the installed app from src/app/icon.svg, on whole pixels: node scripts/icons.mjs
import { readFileSync } from "node:fs";
import sharp from "sharp";

const logo = readFileSync("src/app/icon.svg");
/** `cell` is the size of one pixel of the logo, which is 16 pixels wide. */
async function icon(file, size, cell) {
  const art = await sharp(logo, { density: 72 }).resize(16 * cell, 16 * cell, { kernel: "nearest" }).png().toBuffer();
  const at = Math.floor((size - 16 * cell) / 2);
  await sharp({ create: { width: size, height: size, channels: 3, background: "#1a3357" } }).composite([{ input: art, left: at, top: at }]).png({ palette: true }).toFile(file);
}
await icon("public/app/icon-192.png", 192, 9);
await icon("public/app/icon-512.png", 512, 24);
// Phones cut this one into a circle or a drop, so the logo stays well inside.
await icon("public/app/icon-mask.png", 512, 17);
await icon("src/app/apple-icon.png", 180, 8);
