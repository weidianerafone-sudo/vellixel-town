// Every text of the game has an Indonesian version: node --no-warnings --experimental-transform-types --import ./scripts/hook.mjs scripts/words.mjs
import { readdirSync, readFileSync } from "node:fs";
const src = (p) => new URL(`../src/${p}`, import.meta.url);
const { ID } = await import(src("i18n.id.ts").href);
const { ITEMS, CATEGORIES, REALMS, nameOf } = await import(src("art/catalog.ts").href);
const { CITY_ITEMS, CITY_TABS, RANKS, tiersOf, ZONE_NAME, NEED_NAME, DECREES, LOANS, CLASSES } = await import(src("city/rules.ts").href);
const { COUNTRIES, WAYS, EXPORTS, WARES, KIN, REP_NAME } = await import(src("city/realm.ts").href);
const { DISASTERS } = await import(src("city/affairs.ts").href);
const { STORY, CAST, ENDINGS, MOVES } = await import(src("city/story.ts").href);
const { VOICES, IDLE, ON_DUTY } = await import(src("city/voices.ts").href);
const { ASKING, NEEDS_ASKED, TITLES } = await import(src("city/favours.ts").href);
const { FAREWELLS } = await import(src("city/life.ts").href);
const { EPOCHS } = await import(src("city/eras.ts").href);
const { COURTS, EVER, SIGNS } = await import(src("city/heaven.ts").href);
const { PLANS } = await import(src("world/plans.ts").href);
const { SONGS } = await import(src("audio/lofi.ts").href);
const { PHRASE } = await import(src("city/town.ts").href);
const { SPRITES } = await import(src("art/registry.ts").href);
const { GOODS, SOURCES, RIDERS } = await import(src("joy/goods.ts").href);
const { REVELS } = await import(src("joy/revels.ts").href);
const { MEDALS } = await import(src("joy/joy.ts").href);
const { LAYERS, PARTS } = await import(src("city/abyss.ts").href);
const { TERRAINS } = await import(src("world/terrain.ts").href);
const { FOE_NAMES } = await import(src("art/sprites/foes.ts").href);
const { GROUPS } = await import(src("ui/Finder.tsx").href).catch(() => ({ GROUPS: { Ground: 1, Buildings: 1, Attractions: 1, Decoration: 1, Life: 1 } }));
const words = new Set([...REALMS, ...REALMS.flatMap((r) => CATEGORIES.map((c) => nameOf(c, r))), ...CITY_TABS, ...ZONE_NAME.slice(1), ...Object.values(NEED_NAME), ...RANKS.map((r) => r.name), ...CLASSES, ...REP_NAME, ...Object.values(PHRASE)]);
for (const x of [...DECREES, ...LOANS, ...COUNTRIES, ...Object.values(WAYS), ...EXPORTS, ...WARES, ...GOODS, ...SOURCES, ...RIDERS, ...REVELS, ...MEDALS, ...Object.values(LAYERS), ...Object.values(PARTS), ...TERRAINS, ...Object.values(KIN), ...DISASTERS]) words.add(x.name), x.about && words.add(x.about);
for (const w of [...Object.values(FOE_NAMES), ...Object.keys(GROUPS)]) words.add(w);
for (const c of STORY) [c.title, ...[...c.intro, ...c.outro, ...c.goals].map((l) => l.text)].forEach((w) => words.add(w));
for (const e of Object.values(ENDINGS)) [e.choice, e.about, ...e.lines.map((l) => l.text)].forEach((w) => words.add(w));
for (const c of Object.values(CAST)) words.add(c.name), words.add(c.role);
for (const m of Object.values(MOVES)) words.add(m.name), words.add(m.about);
for (const w of ["in Japan", "in the magic world", ...SONGS.map((q) => q.name)]) words.add(w);
for (const v of Object.values(VOICES)) [v.title, ...v.lines].forEach((w) => words.add(w));
for (const v of Object.values(IDLE).flat()) v.lines.forEach((w) => words.add(w));
for (const [, w] of Object.values(ON_DUTY)) words.add(w);
for (const a of Object.values(ASKING)) [a.title, a.text, a.thanks, a.act].forEach((w) => w && words.add(w));
for (const w of [...FAREWELLS, ...TITLES.map((q) => q[1]), ...Object.values(NEEDS_ASKED).map((q) => q.what), "Furious", "Sad", "So-so", "Happy", "Delighted", "Intelligence", "Health", "Safety"]) words.add(w);
const { SEASON_FACTS } = await import(src("city/seasons.ts").href);
const { LORDS, MINISTER } = await import(src("city/procession.ts").href);
const { CARGO, TRADERS } = await import(src("city/market.ts").href);
const { NOTABLES } = await import(src("city/circle.ts").href);
const { KEEPS } = await import(src("city/annals.ts").href);
const { WHY_STILL } = await import(src("city/life.ts").href);
for (const c of CARGO) Object.values(c.names).forEach((w) => words.add(w));
for (const c of Object.values(TRADERS)) Object.values(c).forEach((w) => words.add(w));
for (const c of NOTABLES) [c.about, ...Object.values(c.names)].forEach((w) => words.add(w));
for (const c of Object.values(KEEPS)) words.add(c.how);
for (const w of [...Object.values(WHY_STILL), "History", "Album", "Names", "Keepsakes"]) words.add(w);
const { TASKS } = await import(src("joy/plans.ts").href);
for (const q of Object.values(TASKS).flat()) words.add(q.text);
for (const m of ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]) words.add(m);
const { LESSONS } = await import(src("city/lessons.ts").href);
const { QUESTS } = await import(src("city/guide.ts").href);
for (const q of QUESTS) words.add(q.text);
for (const q of LESSONS) [q.name, q.about, ...q.steps.map((s) => s.text)].forEach((w) => words.add(w));
const { WISHES } = await import(src("city/wishes.ts").href);
const { ANGER, SLOGANS, STAGES } = await import(src("city/unrest.ts").href);
for (const q of WISHES) [q.title, q.text, q.thanks].forEach((w) => words.add(w));
for (const a of Object.values(ANGER)) Object.values(a).forEach((w) => words.add(w));
for (const w of [...STAGES, ...Object.values(SLOGANS).flat()]) words.add(w);
for (const m of readFileSync(src("ui/town/Advice.tsx"), "utf8").match(/PLACARD[^}]+/)[0].matchAll(/: ("(?:[^"\\]|\\.)+")/g)) words.add(JSON.parse(m[1]));
const { TRADES } = await import(src("city/person.ts").href);
for (const f of SEASON_FACTS) [f.name, f.work, f.look, f.news, ...f.effects].forEach((w) => words.add(w));
for (const l of [...Object.values(LORDS), MINISTER]) Object.values(l).forEach((w) => words.add(w));
for (const [, list] of TRADES) list.forEach((w) => words.add(w));
for (const e of EPOCHS) [e.name, e.years, e.tale, e.perk, ...e.finds.flatMap((f) => [f.name, f.about])].forEach((w) => w && words.add(w));
for (const c of Object.values(COURTS)) [c.name, c.role, c.thanks, ...c.asks.map((a) => a.text)].forEach((w) => words.add(w));
for (const q of EVER) words.add(q[1]);
for (const c of Object.values(SIGNS)) words.add(c.name), words.add(c.about);
for (const i of ITEMS) words.add(i.label);
for (const p of PLANS) for (const t of [p.label, p.about, p.tip]) words.add(t);
for (const i of CITY_ITEMS) words.add(i.label), i.about && words.add(i.about);
for (const t of [...Object.values(tiersOf("home")), ...Object.values(tiersOf("moon"))].flat()) words.add(t.name);
for (const [k, s] of Object.entries(SPRITES)) if (!/^(fx|ground)\.|bare/.test(k)) words.add(s.label);
const walk = (d) => readdirSync(src(d), { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? walk(`${d}${f.name}/`) : /\.tsx?$/.test(f.name) && f.name !== "i18n.id.ts" ? [`${d}${f.name}`] : []));
const S = String.raw`"((?:[^"\\]|\\.)*)"`;
const add = (s) => words.add(JSON.parse(`"${s}"`));
for (const f of walk("./")) {
  const text = readFileSync(src(f), "utf8");
  // The first part of each call: everything up to a comma that is in no bracket and no text.
  for (const m of text.matchAll(/\btr\(/g)) {
    for (let i = m.index + 3, deep = 0; i < text.length; i++) {
      if (text[i] === '"') {
        const q = new RegExp(S, "y");
        q.lastIndex = i;
        const [all, inside] = q.exec(text);
        add(inside);
        i += all.length - 1;
      } else if (/[({[]/.test(text[i])) deep++;
      else if (/[)}\]]/.test(text[i]) && --deep < 0) break;
      else if (text[i] === "," && !deep) break;
    }
  }
  if (/desk\.ts|civic\.ts|town\.ts|abyss\.ts|joy\.ts|goods\.ts|Hunt\.tsx|Joy\.tsx|Abyss\.tsx|Worlds\.tsx|Region\.tsx|parade\.ts|fair\.ts|heaven\.ts|eras\.ts|life\.ts|favours\.ts|affairs\.ts|story\.ts|region\.ts|mayor\.ts|guide\.ts|builder\.ts|edit\.ts|save\.ts|state\.ts|saves\.ts|game\.ts|IslandCanvas/.test(f)) for (const m of text.matchAll(new RegExp(`(?:why: |text: |return |new Error\\(|\\b(?:say|answer)\\(|close\\(t, e, |error: |what: |"water", |"faith", |"fire", |"fun", |need: |act: |about: |good: |best: |miss: |name: |cold: |good: |hot: |\\? |: )${S}`, "g"))) if (/^[A-Z{].*[a-z]/.test(m[1]) || /^(water|a place|a fire|entertainment)/.test(m[1])) add(m[1]);
  if (/game\.ts|life\.ts/.test(f)) for (const m of text.matchAll(/^const [A-Z]+ = \[("[A-Z].*)\];$/gm)) for (const q of m[1].matchAll(new RegExp(S, "g"))) add(q[1]);
  if (/sync\.ts/.test(f)) for (const m of text.matchAll(new RegExp(`^const [A-Z_]+ = ${S};$`, "gm"))) add(m[1]);
  if (/LoadingScreen/.test(f)) for (const m of text.matchAll(new RegExp(`^  ${S},$`, "gm"))) add(m[1]);
  if (/ui\//.test(f)) {
    for (const m of text.matchAll(new RegExp(`(?:label=|about=| name=|label=\\{city \\? |text: |hold: |title: |\\["[a-z]+", |\\[null, |, )${S}`, "g"))) if (/^[A-Z][a-z]/.test(m[1])) add(m[1]);
    for (const m of text.matchAll(/\["([A-Z][^\]]*)\]/g)) for (const q of `"${m[1]}`.matchAll(new RegExp(S, "g"))) if (/[a-z]/.test(q[1])) add(q[1]);
  }
}
for (const w of ["On the way to {place}", "Dawn", "Noon", "Dusk", "Night", "Auto", "Clear", "Rain", "Snow", "Windy", "Spring", "Summer", "Autumn", "Winter", "Music", "Wind, sea and birds", "Building sounds", "high", "some", "none", "too many"]) words.add(w);
for (const w of ["Jersey 10", "Ctrl+Z  Ctrl+Y", "Esc", "Bahasa Indonesia", "English", "Opens at ", "Escape", "Enter", "", ".lamp", "{what}", "gate", "Yukiha", "Hibari", "Minamo", "Soranji"]) words.delete(w);
for (const w of words) if (w.startsWith("#")) words.delete(w);
// Names of rooms and results that only stand in a condition.
for (const w of ["protest", "waterpark", "abyss", "lost", "won"]) words.delete(w);
const missing = [...words].filter((w) => !(w in ID));
const spare = Object.keys(ID).filter((w) => !words.has(w));
const holes = [...words].filter((w) => ID[w] && [...w.matchAll(/\{\w+\}/g)].map(String).sort().join() !== [...ID[w].matchAll(/\{\w+\}/g)].map(String).sort().join());
if (missing.length) console.log(missing.map((w) => JSON.stringify(w)).join("\n"));
if (spare.length) console.log("not used:", spare);
if (holes.length) console.log("places differ:", holes);
console.log(`${words.size} texts, ${missing.length} missing`);
process.exit(missing.length || holes.length ? 1 : 0);
