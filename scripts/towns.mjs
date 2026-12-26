// Writes the islands that the browser tests open: npm run towns [folder]
import { writeFileSync } from "node:fs";
const folder = process.argv[2] ?? "/tmp";
const src = (p) => new URL(`../src/${p}.ts`, import.meta.url).href;
const { play } = await import(new URL("./sim.mjs", import.meta.url).href);
const { pack } = await import(src("world/save"));
const { makeIsland } = await import(src("world/generate"));
// Islands of the first size have to open for good.
writeFileSync(`${folder}/old.json`, JSON.stringify(pack(makeIsland(192))));
const r = play(7 * 7919, 11, "fair");
r.town.city.guide = -1;
const before = play(7 * 7919, 4, "fair", undefined, 192);
const snapshot = pack(before.town.world);
snapshot.city.guide = -1;
delete snapshot.city.quests;
writeFileSync(`${folder}/oldtown.json`, JSON.stringify(snapshot));
writeFileSync(`${folder}/big.json`, JSON.stringify(pack(r.town.world)));
console.log(`old.json, and big.json with ${Math.round(r.town.pop)} people`);
