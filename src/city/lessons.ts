import { REVELS } from "../joy/revels";
import type { Realm } from "../joy/goods";
import { isSpan, meets, STATION, rowOf, tracksOf } from "../world/rails";
import { linkedFerries } from "../world/shores";
import { PART_IDS } from "./abyss";
import type { Town } from "./town";

/** Kon explains one kind of thing at a time, and the player builds it on the way. */
export interface LessonStep {
  /** First why, then what to do. */
  text: string;
  /** Card to take in hand. {r} is the number of the world. */
  item?: string;
  /** Panel that it is about. */
  open?: "eras" | "heaven" | "abyss" | "market" | "worlds" | "fish";
  need: number;
  have: (t: Town, r: Realm) => number;
}
export interface Lesson {
  id: string;
  name: string;
  about: string;
  /** Picture. */
  face: string;
  rank: number;
  gift: number;
  /** Only there. All worlds when nothing is said. */
  only?: Realm;
  steps: LessonStep[];
}

const key = (q: string, r: Realm) => q.replace("{r}", String(r));
const tallies = new WeakMap<Town, { at: number; is: Map<string, number> }>();
/** How many things of each key the player has. Counted once after each change, because so many missions ask. */
export function tally(t: Town): Map<string, number> {
  t.fresh();
  let q = tallies.get(t);
  if (q?.at !== t.looked) {
    q = { at: t.looked, is: new Map() };
    for (const o of t.world.objects) if (o.mine) q.is.set(o.key, (q.is.get(o.key) ?? 0) + 1);
    tallies.set(t, q);
  }
  return q.is;
}
/** Keeps an answer until the island changes. */
function once<T>(find: (t: Town) => T): (t: Town) => T {
  const known = new WeakMap<Town, { at: number; is: T }>();
  return (t) => {
    t.fresh();
    let q = known.get(t);
    if (q?.at !== t.looked) known.set(t, (q = { at: t.looked, is: find(t) }));
    return q.is;
  };
}
/** How many of these stand on the island. */
export const built = (...keys: string[]) => (t: Town, r: Realm) => {
  const all = new Set(keys.map((q) => key(q, r)));
  let c = 0;
  for (const [k, n] of tally(t)) if (all.has(k)) c += n;
  return c;
};
/** How many things of a family stand on the island. Three of the same count as three. */
export const kinds = (family: string, only = /./) => (t: Town, r: Realm) => {
  const head = `${family}.${r}.`;
  let c = 0;
  for (const [k, n] of tally(t)) if (k.startsWith(head) && only.test(k.slice(head.length))) c += n;
  return c;
};
/** How many different kinds of a family there are. Beds of one crop are one kind, however many they are. */
export const sorts = (family: string) => (t: Town, r: Realm) => {
  const head = `${family}.${r}.`;
  let c = 0;
  for (const k of tally(t).keys()) if (k.startsWith(head)) c++;
  return c;
};
const HERD: Record<string, number> = { zoo: 4, great: 6, safari: 8 };
/** How many kinds of animals can be seen. A zoo has many of them behind one fence. */
export const beasts = (t: Town, r: Realm) => {
  const seen = new Set([...tally(t).keys()].flatMap((k) => (k.startsWith(`zoo.${r}.`) ? k.slice(6) : [])));
  return [...seen].reduce((c, id) => c + (HERD[id] ?? (/^(pen|aviary|reptile|tank|petting)/.test(id) ? 1 : 0)), 0);
};
export const many = (test: RegExp) => (t: Town) => {
  let c = 0;
  for (const [k, n] of tally(t)) if (test.test(k)) c += n;
  return c;
};

/** Lines above the ground: how many stations and floating tiles the best of them has. */
const lines = once((t): { stations: number; spans: number; low: boolean }[] => {
  const { world } = t;
  const n = world.size;
  const tracks = tracksOf(world);
  const left = new Set(tracks.keys());
  const stops = world.objects.filter((o) => STATION.test(o.key)).map((o) => rowOf(world, o)[0]);
  const spans = new Set(world.objects.filter((o) => isSpan(o.key)).map((o) => Math.floor(o.y) * n + Math.floor(o.x)));
  const out: { stations: number; spans: number; low: boolean }[] = [];
  for (const from of tracks.keys()) {
    if (!left.delete(from)) continue;
    const line = [from];
    for (const k of line) for (const d of [1, -1, n, -n]) if (meets(world, tracks, k, k + d) && left.delete(k + d)) line.push(k + d);
    const on = new Set(line);
    out.push({ stations: stops.filter((k) => on.has(k)).length, spans: line.filter((k) => spans.has(k)).length, low: tracks.get(from)! < 0 });
  }
  return out;
});
/** Stations that a track joins to another one. */
export const joined = (t: Town) => lines(t).reduce((s, l) => s + (l.stations > 1 ? l.stations : 0), 0);
/** Tiles of floating track on lines with a station. */
export const floats = (t: Town) => lines(t).reduce((s, l) => s + (l.stations ? l.spans : 0), 0);
/** Kilowatts that reach the town. */
export const watts = (t: Town) => Math.round(t.flow.grid.there);
/** Stations on the ground that rails join to another one. */
export const grounded = (t: Town) => lines(t).reduce((s, l) => s + (l.low && l.stations > 1 ? l.stations : 0), 0);
export const ferries = once((t) => linkedFerries(t.world).size);
/** Shoals that were caught by hand. */
export const nets = (t: Town) => t.world.joy?.caught ?? 0;
export const stars = (t: Town, r: Realm) => REVELS.reduce((s, q) => s + (q.realm === r ? (t.world.joy?.stars[q.id] ?? 0) : 0), 0);
export const held = (t: Town, r: Realm) => REVELS.reduce((s, q) => s + (q.realm === r && t.world.joy?.held[q.id] ? 1 : 0), 0);

const s = (item: string | null, need: number, have: LessonStep["have"], text: string, open?: LessonStep["open"]): LessonStep => ({ ...(item ? { item } : {}), need, have, text, ...(open ? { open } : {}) });

export const LESSONS: Lesson[] = [
  { id: "treats", name: "A street of treats", about: "Small places to eat that lure people out of their houses", face: "dining.{r}.cart", rank: 1, gift: 200, steps: [
    s("dining.{r}.cart", 1, kinds("dining"), "People who only work and sleep get bored. A cart with dumplings beside a road is a good start."),
    s("dining.{r}.dessert", 2, kinds("dining"), "Something sweet next! Each kind of kitchen makes its own dishes for your collection."),
    s("dining.{r}.bento", 3, kinds("dining"), "Three side by side make a street of treats. People walk there from far away."),
  ] },
  { id: "party", name: "Getting ready for a festival", about: "What a festival needs, and how the calendar helps", face: "festival.{r}.stage", rank: 1, gift: 250, steps: [
    s("festival.{r}.stage", 1, built("festival.{r}.stage"), "The calendar under Festival shows when the next one begins. Everything starts with a stage."),
    s("festival.{r}.food", 3, kinds("festival"), "Now two more things for the guests, such as a food stall and a game."),
    s("festival.{r}.banner", 2, built("festival.{r}.banner"), "Put up two banners. A month before a festival people also tell you three wishes: each one is worth a star and brings more guests in costume."),
  ] },
  { id: "fishers", name: "Life at the water", about: "Piers, boats, and what fishers do with the catch", face: "fishing.{r}.pier", rank: 1, gift: 250, steps: [
    s("fishing.{r}.pier", 1, built("fishing.{r}.pier"), "Anglers need a pier. It begins at the shore and reaches into the water."),
    s("fishing.{r}.boat", 1, built("fishing.{r}.boat"), "A boat belongs in the water. The catch goes to your collection, and the kitchens cook with it."),
    s("fishing.{r}.smoke", 4, kinds("fishing"), "A smokehouse, nets or a bait shop: four things make a small harbour."),
  ] },
  { id: "sailors", name: "A town on the water", about: "Ferries, ships and shoals of fish", face: "tide.{r}.ferry", rank: 1, gift: 400, steps: [
    s("tide.{r}.ferry", 1, built("tide.{r}.ferry"), "Water is a road that costs nothing. Build a ferry pier at the shore of a lake, a river or the sea."),
    s("tide.{r}.ferry", 2, ferries, "One pier leads nowhere. Put a second one on the same water, and ferries sail between them and empty the roads."),
    s("tide.{r}.yakata", 4, kinds("tide"), "Now fill the water: four things. The card says which ones like the sea and which ones like a lake. There they earn half as much again."),
    s(null, 1, nets, "Do you see fish leap out of the water? Tap them before they swim away. They bring money and something for your collection.", "fish"),
  ] },
  { id: "safe", name: "A clean and safe town", about: "Fire, rubbish and thieves", face: "building.bell", rank: 1, gift: 300, steps: [
    s("building.bell", 1, built("building.bell", "building.firetower"), "From a bell tower the watch sees every fire. The ring shows how far it reaches."),
    s("decor.trashbin", 3, built("decor.trashbin"), "Rubbish makes people angry. Put three bins where many of them live."),
    s("building.wasteyard", 1, built("building.wasteyard", "building.dump"), "The bins have to be emptied somewhere. Build a yard a little away from the homes."),
    s("building.watchhouse", 1, built("building.watchhouse"), "A watch house keeps thieves away, and the shops earn more."),
  ] },
  { id: "makers", name: "Workshops and trade", about: "Goods that ships buy from you", face: "craft.{r}.quarry", rank: 1, gift: 300, steps: [
    s("craft.{r}.quarry", 1, kinds("craft"), "Workshops make goods every week. Build the first one."),
    s("craft.{r}.smoke", 2, kinds("craft"), "Ships want different goods each time, so a second kind pays off."),
    s(null, 1, (t) => t.city.market.served + (t.city.market.auto ? 1 : 0), "When a trade ship comes, sell it what is in store. You can also let the market sell by itself.", "market"),
  ] },
  { id: "rail", name: "Trains above the streets", about: "Stations and elevated tracks on pillars", face: "transit.{r}.station", rank: 2, gift: 600, steps: [
    s("transit.{r}.station", 1, built("transit.{r}.station"), "Trains take the crowds off the roads. Begin with an elevated station. Its track runs along the back."),
    s("rail.{r}", 6, built("rail.{r}"), "Now drag the elevated track away from the station. It stands on pillars, and people walk below it."),
    s("transit.{r}.station", 2, joined, "At the other end put a second station, so that its back joins the track. Then trains run by themselves."),
  ] },
  { id: "over", name: "A track over the roofs", about: "The floating track crosses houses without pulling them down", face: "rail.{r}.span", rank: 2, gift: 800, steps: [
    s("rail.{r}", 2, built("rail.{r}"), "Houses in the way? Lay two tiles of elevated track in front of them, as a ramp."),
    s("rail.{r}.span", 5, built("rail.{r}.span"), "Take the floating track and drag it across the roofs. It has no pillars and climbs by itself."),
    s("rail.{r}", 5, floats, "Come down on the other side with elevated track again, and join a station. Trains now cross above the houses."),
  ] },
  { id: "zoo", name: "Your first zoo", about: "One large park with all the animals", face: "zoo.{r}.zoo", rank: 2, gift: 700, steps: [
    s("zoo.{r}.zoo", 4, beasts, "Children dream of a zoo. It is one large park: enclosures, paths and gate come together. Put it beside a road."),
    s("zoo.{r}.petting", 5, beasts, "Next to it, a corner where the small ones may stroke the animals."),
    s("zoo.{r}.keeper", 1, built("zoo.{r}.keeper"), "Somebody has to feed them. A keeper's hut belongs in every zoo."),
  ] },
  { id: "crops", name: "Vegetables and fruit", about: "Colourful fields that feed the town", face: "crop.{r}.melon", rank: 0, gift: 150, steps: [
    s("crop.{r}.carrot", 8, (t) => t.beds, "Rice alone gets boring. Take the carrots and drag them over a piece of meadow, like a zone. Each bed feeds four people."),
    s("crop.{r}.melon", 3, (t) => t.crops, "Now two more kinds. The more kinds you grow, the more each bed gives."),
  ] },
  { id: "funfair", name: "A funfair", about: "Rides that make a whole town laugh", face: "rides.{r}.wheel", rank: 2, gift: 700, steps: [
    s("rides.{r}.carousel", 1, kinds("rides"), "A carousel is where every funfair begins. Put it beside a road."),
    s("rides.{r}.floss", 3, kinds("rides"), "Now a stand with candy floss, and one more ride. Visitors pay more when there is much to see."),
    s("rides.{r}.swings", 6, kinds("rides"), "Six things, and people come from the next town. From rank three there are the Ferris wheel and the roller coaster."),
  ] },
  { id: "splash", name: "Slides and pools", about: "A water park for hot summers", face: "waterpark.{r}.spiral", rank: 2, gift: 500, steps: [
    s("waterpark.{r}.pool", 1, built("waterpark.{r}.pool"), "It gets hot in summer. A pool cools a whole district down."),
    s("waterpark.{r}.spiral", 1, built("waterpark.{r}.spiral", "waterpark.{r}.racer", "waterpark.{r}.funnel"), "And now the fun part: a slide!"),
    s("waterpark.{r}.guard", 4, kinds("waterpark"), "A lifeguard, sunbeds or a snack bar: with four things people stay all day."),
  ] },
  { id: "herd", name: "A ranch", about: "Animals to milk, to shear and to ride", face: "ranch.{r}.dairy", rank: 2, gift: 500, steps: [
    s("ranch.{r}.dairy", 1, built("ranch.{r}.dairy", "ranch.{r}.wool", "ranch.{r}.paddock"), "A pasture gives milk or wool for your collection."),
    s("ranch.{r}.trough", 2, built("ranch.{r}.trough", "ranch.{r}.hay"), "The animals want water and hay."),
    s("ranch.{r}.milk", 5, kinds("ranch"), "With five things it is a real ranch. From rank three a stable gives mounts to your couriers."),
  ] },
  { id: "care", name: "School, doctor and bath", about: "Homes only grow tall when people are looked after", face: "building.school", rank: 2, gift: 600, steps: [
    s("building.school", 1, built("building.school", "building.academy"), "Children who learn become better workers. Build a school among the homes."),
    s("building.clinic", 1, built("building.clinic", "building.hospital"), "When somebody falls ill, a doctor nearby stops it from spreading."),
    s("building.bathhouse", 1, built("building.bathhouse"), "And after work everybody wants a hot bath."),
  ] },
  { id: "leisure", name: "Evenings out", about: "Parks and places that keep people happy", face: "building.park", rank: 2, gift: 600, steps: [
    s("building.gazebo", 1, built("building.gazebo"), "A town without fun becomes grumpy. A pavilion is a quiet beginning."),
    s("building.park", 1, built("building.park"), "A large park pleases everybody around it, and the costume players love it."),
    s("building.hotspring", 1, built("building.hotspring"), "A hot spring draws guests from far away, and they bring money."),
  ] },
  { id: "dinner", name: "Great kitchens", about: "Restaurants that bring visitors", face: "dining.{r}.ramen", rank: 2, gift: 600, steps: [
    s("dining.{r}.ramen", 1, built("dining.{r}.ramen", "dining.{r}.sushi", "dining.{r}.steak"), "A large kitchen gives a whole district something to look forward to."),
    s("dining.{r}.bakery", 6, kinds("dining"), "Six kitchens: that is what guests tell their friends about."),
  ] },
  { id: "line", name: "A railway in one go", about: "Stations and rails from place to place, with as many stops as you like", face: "transit.{r}.halt", rank: 2, gift: 900, steps: [
    s("line.{r}.ground", 2, grounded, "Take the railway line. Click where it begins, then where it should stop next. Rails and stations come by themselves. The green tick builds it all."),
    s("line.{r}.ground", 3, grounded, "One more stop! Take the line again, click a station that stands already, and then a new place. Watch the people get off when the train comes in."),
  ] },
  { id: "bus", name: "A bus for everybody", about: "Buses from stop to stop on the roads", face: "transit.{r}.shelter", rank: 1, gift: 400, steps: [
    s("line.{r}.bus", 2, built("transit.{r}.shelter"), "Take the bus line and click two or more places beside your roads. A shelter comes to each, and buses go from one to the next."),
  ] },
  { id: "power", name: "Power for the town", about: "Power stations, masts and substations", face: "grid.{r}.plant", rank: 3, gift: 1200, steps: [
    s("grid.{r}.plant", 1, (t, r) => built("grid.{r}.plant", "grid.{r}.solar")(t, r), "Trains, airfields and tall workshops need electricity. Build a power station, a little away from the homes."),
    s("grid.{r}.mast", 3, built("grid.{r}.mast"), "Its power has to get into town. Each mast carries 150 kW, so put up three of them."),
    s("grid.{r}.substation", 1, built("grid.{r}.substation"), "A substation carries as much as four masts. Under Town hall you see how many kW there are, and how many are asked for."),
  ] },
  { id: "tram", name: "Trams in the street", about: "Rails on the road for the later ages", face: "building.station", rank: 4, gift: 1500, steps: [
    s("building.station", 2, built("building.station"), "A tram runs on the ground, between the houses. It needs two stations."),
    s("ground.rail", 1, (t) => +(t.riders > 0 && built("building.station")(t, 1) > 1), "Join the stations with tram rails. Then people take the tram instead of walking."),
  ] },
  { id: "ages", name: "A new age", about: "How the town leaves the Edo age behind", face: "ages.1.lamp", rank: 3, gift: 1500, only: 1, steps: [
    s(null, 1, (t) => t.city.eras.length, "Every age brings new houses, clothes, vehicles and trains. Open Ages and do what the next one asks for.", "eras"),
  ] },
  { id: "portal", name: "The way to other worlds", about: "Gate, rocket and submarine", face: "building.moongate", rank: 3, gift: 1500, only: 1, steps: [
    s("building.moongate", 1, built("building.moongate"), "Behind this gate lies the magic world. Click it once it stands, and you can go through."),
    s(null, 1, (t) => +(t.city.sisters.some((q) => q.id === "moon") || t.city.place === "moon"), "Click the gate on the island and travel. Later a rocket leads above the clouds, and a submarine down to the sea floor.", "worlds"),
  ] },
  { id: "guild", name: "Adventurers", about: "Where heroes eat, sleep and look for work", face: "building.guild", rank: 3, gift: 1500, only: 2, steps: [
    s("building.tavern", 1, built("building.tavern"), "Heroes are hungry. A tavern is the first place that they look for."),
    s("building.guild", 1, built("building.guild"), "In the guild they take on work for your town."),
  ] },
  { id: "heaven", name: "Stars and courts", about: "Wishes of the courts light the constellations", face: "decor.starchart", rank: 1, gift: 1500, only: 3, steps: [
    s(null, 1, (t) => Object.values(t.city.heaven.signs).reduce((c, n) => c + n, 0), "The courts of the sky have wishes. Grant them and light your first star.", "heaven"),
  ] },
  { id: "deep", name: "Under pressure", about: "Domes, cracks and pearls", face: "building.subpier", rank: 1, gift: 1500, only: 4, steps: [
    s(null, 1, (t) => t.city.abyss.sealed + PART_IDS.reduce((c, id) => c + t.city.abyss[id], 0), "The sea presses on the domes. Strengthen a part of them, or seal a crack.", "abyss"),
  ] },
];
export const lessonOf = (id: string | null) => LESSONS.find((q) => q.id === id);
/** A lesson is learned once in each world. */
export const lessonKey = (id: string, r: Realm) => `${id}.${r}`;
export const lessonsOf = (r: Realm) => LESSONS.filter((q) => !q.only || q.only === r);
export const forWorld = (item: string, r: Realm) => key(item, r);
