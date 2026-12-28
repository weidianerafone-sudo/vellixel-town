// Emergencies with a clock, engines that really drive there, plague, hoods, files on the desk: node scripts/alarm.mjs <laptop|phone> [shots folder]   (BASE=url, FILES=folder with big.json)
import { launch, open, opened, problems } from "./_lib.mjs";
const [size = "laptop", shots] = process.argv.slice(2);
const touch = size !== "laptop";
const browser = await launch();
let bad = 0;
const check = (name, ok, extra = "") => (ok || bad++, console.log(ok ? "ok  " : "FAIL", `${size}: ${name}`, ok ? "" : JSON.stringify(extra)));
const page = await open(browser, size, "&test");
const shot = (n) => shots && page.screenshot({ path: `${shots}/alarm-${size}-${n}.png` });
const wait = (ms = 400) => page.waitForTimeout(ms);
const set = (o) => page.evaluate((o) => window.vellixel.state.getState().set(o), o);
const press = (l) => (touch ? l.tap() : l.click());
const run = (f, a) => page.evaluate(new Function("a", `const { game, state } = window.vellixel; const { town } = game.mayor; return (${f})(town, game, state, a);`), a);
const until = (f, ms = 40000) => page.waitForFunction(new Function(`const { game, state } = window.vellixel; const { town } = game.mayor; return (${f})(town, game, state);`), null, { timeout: ms }).then(() => true, () => false);
await page.locator('input[type="file"]').first().setInputFiles(`${process.env.FILES ?? "/tmp"}/big.json`);
await page.waitForFunction(() => window.vellixel.state.getState().town?.pop > 100, null, { timeout: 40000 });
await opened(page);
await set({ panel: null, welcome: false, speed: 1 });
await run("(t, g) => { t.city.guide = -1; Object.assign(t.city, { money: 1e6, rank: 6, disasters: true, eras: Array(4).fill(0) }); t.desk.rest = 1e6; g.mayor.touch(); }");
await wait(600);

// A house burns. Its clock runs, and one press sends the engine.
const start = async (sort) => (await run(`(t, g, s) => s.getState().send({ do: "drill", what: "${sort}" })`), until(`(t) => t.desk.alarms.some((a) => a.sort === "${sort}")`, 4000));
await run("(t, g, s) => s.getState().send({ do: 'unleash', what: 'fire' })");
await until("(t) => t.desk.alarms.some((a) => a.sort === 'fire')");
await run("(t, g, s) => s.getState().send({ do: 'look', at: t.desk.alarms[0].at })");
await wait(1200);
check("a card says that it burns", await page.locator('[data-alarmcard="fire"]').isVisible());
check("a clock stands over the house", await page.locator('.vellixel-pins button[data-sort="fire"]').isVisible());
const n1 = await run("(t) => t.desk.alarms[0].left");
await wait(2200);
const n2 = await run("(t) => t.desk.alarms[0].left");
check("the seconds go by", n2 < n1 - 0.5, [n1, n2]);
await shot("fire");
const lot = await run("(t) => t.desk.alarms[0].lot");
const spots = await page.locator("[data-rescue]").first().evaluate((b) => { const r = b.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); });
check("nothing lies on the button for help", spots);
await press(page.locator("[data-rescue]").first());
check("the engine drives", await until("(t, g, s) => t.desk.cars.length > 0 && !!s.getState().siren", 4000));
await wait(1200);
const car = await run("(t, g) => g.rescue.all.filter((p) => p.key.startsWith('people.aid')).map((p) => [p.key, ...p.spot])");
await wait(700);
const car2 = await run("(t, g) => g.rescue.all.filter((p) => p.key.startsWith('people.aid')).map((p) => [p.key, ...p.spot])");
check("it is on the road and moves", car.length === 1 && car[0][0] === "people.aid1fire" && (!car2.length || car[0][1] !== car2[0][1] || car[0][2] !== car2[0][2]), [car, car2]);
await until("(t) => t.desk.alarms.some((a) => a.state === 'work') || !t.desk.alarms.length");
await wait(900);
await shot("water");
check("the fire goes out and the house stands", await until(`(t) => !t.desk.alarms.some((a) => a.lot === ${lot}) && t.city.lots.has(${lot}) && !t.city.lots.get(${lot}).burn`), await run("(t) => t.desk"));
check("the engine goes home", await until("(t, g, s) => !t.desk.cars.length && !s.getState().siren", 30000));

// Nobody is called: the house is gone.
await run("(t) => { t.city.events = t.city.events.filter((e) => e.kind !== 'fire'); }");
await run("(t, g, s) => s.getState().send({ do: 'unleash', what: 'fire' })");
await until("(t) => t.desk.alarms.some((a) => a.sort === 'fire')");
const gone = await run("(t) => { const a = t.desk.alarms.find((q) => q.sort === 'fire'); a.spread = true; a.left = 1; return a.lot; }");
check("a house that nobody saves burns down", await until(`(t) => !t.city.lots.has(${gone})`, 9000));

// Everything else has a clock and somebody who comes.
for (const sort of ["ill", "thief", "crash", "pipe", "hole", "dark", "rubble", "rite"]) check(`${sort} can happen`, await start(sort));
await wait(700);
check("the lights are out", await run("(t, g) => t.dark && !g.halos.visible"));
check("only a few cards show", (await page.locator("[data-alarmcard]:visible").count()) <= 2);
await run("(t, g, s) => s.getState().send({ do: 'look', at: t.desk.alarms.find((a) => a.sort === 'rite').at })");
await wait(1300);
await shot("rite");
if (touch) await press(page.locator('[data-rescue="all"]'));
else await page.keyboard.press("c");
await wait(500);
check("one press calls help for all", await run("(t) => t.desk.alarms.every((a) => a.state !== 'open')"), await run("(t) => t.desk.alarms.map((a) => a.sort + a.state)"));
await shot("all");
check("all of it ends", await until("(t) => !t.desk.alarms.length", 50000), await run("(t) => t.desk"));
check("the lights are on again", await run("(t, g) => !t.dark && g.halos.visible"));

// An illness: people say so, and the town may stay at home.
await run("(t, g, s) => { s.getState().send({ do: 'unleash', what: 'sick' }); t.desk.sick = 0.1; }");
check("a patient waits for the ambulance", await until("(t) => t.desk.alarms.some((a) => a.sort === 'ill')", 9000));
await run("(t, g, s) => s.getState().send({ do: 'rescue' })");
await wait(500);
await until("(t) => !t.desk.alarms.some((a) => a.state === 'open')", 3000);
await run("(t) => { t.desk.alarms = []; t.desk.sick = 99; }");
await wait(600);
await press(page.locator("[data-stay]"));
await wait(400);
check("everybody stays at home", await run("(t) => t.city.events.some((e) => e.shut)"));
await until("(t) => t.chat.length > 6", 30000);
await press(page.locator('[data-opens="talk"]'));
await wait(500);
await press(page.locator('[data-tab="group"]'));
await wait(300);
check("the group talks", (await page.locator('[role="log"] p').count()) > 3);
await shot("group");

// A file on the desk.
await run("(t, g) => { t.city.life.file = 1; t.city.life.due = t.city.day; g.mayor.touch(); }");
await wait(300);
await press(page.locator('[data-tab="desk"]'));
await wait(300);
await shot("desk");
const before = await run("(t) => [t.city.money, t.city.life.trust]");
await press(page.locator('[data-choice="0"]'));
await wait(400);
const after = await run("(t) => [t.city.money, t.city.life.trust, t.city.life.file, t.city.life.greed]");
check("an envelope pays and costs trust", after[0] > before[0] && after[1] < before[1] && !after[2] && after[3] > 0, [before, after]);
await set({ panel: null });
await run("(t, g) => { t.city.life.cult = 80; g.mayor.touch(); }");
await wait(3000);
check("hoods walk about, and the town says why", (await page.locator("[data-cult]").count()) === 1);
await shot("hoods");
check("no errors", !problems.length, problems);
console.log(bad ? `${bad} failed` : "all good");
await browser.close();
process.exit(bad ? 1 : 0);
