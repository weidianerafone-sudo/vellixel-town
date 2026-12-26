// Writes the islands that the browser tests open: npm run towns [folder]
import { writeFileSync } from "node:fs";
const folder = process.argv[2] ?? "/tmp";
const src = (p) => new URL(`../src/${p}.ts`, import.meta.url).href;
const { play } = await import(new URL("./sim.mjs", import.meta.url).href);
const { pack } = await import(src("world/save"));
const { makeIsland } = await import(src("world/generate"));
writeFileSync(`${folder}/old.json`, JSON.stringify(pack(makeIsland())));
const r = play(7 * 7919, 9, "fair");
writeFileSync(`${folder}/big.json`, JSON.stringify(pack(r.town.world)));
console.log(`old.json, and big.json with ${Math.round(r.town.pop)} people`);
