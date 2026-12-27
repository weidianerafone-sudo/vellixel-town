import type { Plan } from "./plans";

/** Ready-made plots: zones of a fair size, most with their own road, so that no tile is left without a building. */

type Plot = [id: string, label: string, about: string, size: [number, number], ground: string];

/** Five plots for each kind of zone. `least` is the smallest one, `block` the side of a block that a building fills well. */
const kind = (id: string, ink: string, name: string, least: number, block: number): Plot[] => [
  [`${id}-small`, `Small ${name} plot`, `${least} x ${least}, beside a road`, [least, least], `${ink} 0 0 ${least} ${least}`],
  [`${id}-plot`, `${cap(name)} plot`, "4 x 4, beside a road", [4, 4], `${ink} 0 0 4 4`],
  [`${id}-row`, `${cap(name)} row`, "10 x 4, along a road", [10, 4], `${ink} 0 0 10 4`],
  [`${id}-street`, `${cap(name)} street`, "Comes with its road", [10, block * 2 + 1], `${ink} 0 0 10 ${block}; = 0 ${block} 10 1; ${ink} 0 ${block + 1} 10 ${block}`],
  [`${id}-block`, `${cap(name)} block`, "A road all around", [block * 2 + 2, block * 2 + 2], `= 0 0 ${block * 2 + 2} ${block * 2 + 2}; ${ink} 1 1 ${block * 2} ${block * 2}`],
];
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

/** Two kinds that face each other across a road. */
const pair = (id: string, label: string, a: string, b: string, about: string): Plot => [id, label, about, [10, 9], `${a} 0 0 10 4; = 0 4 10 1; ${b} 0 5 10 4`];

const LIST: Plot[] = [
  ...kind("home", "H", "home", 2, 4),
  ...kind("shop", "S", "shop", 2, 3),
  ...kind("work", "W", "workshop", 2, 3),
  ...kind("farm", "F", "farm", 3, 4),
  pair("home-shop", "Homes facing shops", "H", "S", "A short walk to the shops"),
  pair("home-work", "Homes facing workshops", "H", "W", "A short walk to work"),
  pair("home-farm", "Homes facing farms", "H", "F", "A quiet village street"),
  pair("shop-work", "Shops facing workshops", "S", "W", "A street full of jobs"),
  ["farm-paddy", "Farms beside paddies", "Rice and vegetables on one road", [10, 9], "F 0 0 10 4; = 0 4 10 1; p 0 5 10 4"],
  ["corner", "Four corners", "One of each kind around a crossing", [9, 9], "H 0 0 4 4; S 5 0 4 4; W 0 5 4 4; F 5 5 4 4; = 4 0 1 9; = 0 4 9 1"],
  ["village", "Little village", "Three parts homes and one part shops", [9, 9], "H 0 0 9 9; S 5 5 4 4; = 4 0 1 9; = 0 4 9 1"],
  ["market", "Market square", "Shops around an open square", [14, 14], "= 0 0 14 14; S 1 1 12 12; = 4 4 6 6; + 5 5 4 4"],
  ["grid", "Town grid", "Nine blocks: homes, with shops and work in the middle", [14, 14], "H 0 0 14 14; S 5 0 4 14; W 5 5 4 4; = 4 0 1 14; = 9 0 1 14; = 0 4 14 1; = 0 9 14 1"],
  ["bend", "Homes on a bend", "The road turns a corner", [10, 10], "H 0 0 10 10; = 4 4 6 1; = 4 4 1 6"],
];

export const PLOTS: Plan[] = LIST.map(([id, label, about, size, ground]) => ({
  id: `plot-${id}`, label, about, tip: about, realm: "Japanese", size, road: "ground.path", square: "ground.path", way: "ground.path", ground, things: "", houses: "",
}));
