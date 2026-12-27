/** The kinds of island that a new game can begin with. The hamlet, its path and its shrine lie at the same place on all of them. */
export type Terrain = "classic" | "meadow" | "plain" | "rivers" | "lakes" | "isles" | "bay" | "peaks" | "forest" | "dunes";

export const TERRAINS: { id: Terrain; name: string; about: string }[] = [
  { id: "classic", name: "Mixed island", about: "Mountains at the back, wide plains, two rivers and some woods." },
  { id: "meadow", name: "Flat with trees", about: "Level everywhere, but with woods, flowers and rivers." },
  { id: "plain", name: "Bare and flat", about: "Only grass. The easiest ground to build on." },
  { id: "rivers", name: "Land of rivers", about: "Five rivers cross low, green land." },
  { id: "lakes", name: "Thousand lakes", about: "Quiet lakes, large and small, between the woods." },
  { id: "isles", name: "Archipelago", about: "One main island and nine smaller ones around it." },
  { id: "bay", name: "Great bay", about: "A wide bay cuts into the land. Good for harbors." },
  { id: "peaks", name: "High mountains", about: "Tall terraces and little level ground, with wide views." },
  { id: "forest", name: "Deep forest", about: "Trees nearly everywhere. Clear what you need." },
  { id: "dunes", name: "Sand dunes", about: "Level sand with green oases and few trees." },
];

type Point = [number, number];

export interface Relief {
  /** Level everywhere. */
  flat?: boolean;
  /** Highest terrace, and how strongly mountains and hills rise. */
  most: number;
  ridge: number;
  hills: number;
  /** More or fewer trees: added to the noise that makes woods, and the share of places that get one. */
  wood: number;
  thick: number;
  rivers: "two" | "many" | "one" | "none";
  lakes: "few" | "many" | "none";
  sand?: boolean;
  /** Distance from the middle of the land in map tiles: above 0.95 is sea. Left out: one large island. */
  coast?: (i: number, j: number) => number;
}

/** The smaller islands of the archipelago: middle and size. The first is the home. */
const ISLES: [x: number, y: number, rx: number, ry: number][] = [
  [186, 184, 84, 88], [70, 74, 46, 40], [182, 44, 44, 26], [306, 70, 50, 44], [330, 180, 34, 46], [300, 300, 52, 46], [190, 326, 46, 34], [76, 304, 48, 44], [44, 190, 28, 44], [352, 252, 14, 12],
];
const isles = (i: number, j: number) => ISLES.reduce((d, [x, y, rx, ry]) => Math.min(d, Math.hypot((i - x) / rx, (j - y) / ry) * 0.95), 9);
const square = (i: number, j: number) => (Math.abs((i - 192) / 184) ** 3.2 + Math.abs((j - 192) / 184) ** 3.2) ** (1 / 3.2);
const bay = (i: number, j: number) => Math.max(square(i, j), 1.95 - Math.hypot((i - 372) / 118, (j - 300) / 78));

const BASE: Relief = { most: 4, ridge: 1, hills: 1, wood: 0, thick: 1, rivers: "two", lakes: "few" };
export const RELIEF: Record<Terrain, Relief> = {
  classic: BASE,
  meadow: { ...BASE, flat: true },
  plain: { ...BASE, flat: true, rivers: "one", lakes: "none" },
  rivers: { ...BASE, ridge: 0.45, hills: 0.4, rivers: "many", lakes: "none" },
  lakes: { ...BASE, ridge: 0.5, hills: 0.4, rivers: "one", lakes: "many", wood: 0.03 },
  isles: { ...BASE, ridge: 0.7, hills: 0.7, rivers: "one", lakes: "none", coast: isles },
  bay: { ...BASE, rivers: "one", coast: bay },
  peaks: { ...BASE, most: 6, ridge: 1.7, hills: 2.4, wood: 0.02 },
  forest: { ...BASE, ridge: 0.6, wood: 0.1, thick: 1.5 },
  dunes: { ...BASE, flat: true, rivers: "none", lakes: "few", wood: -0.06, thick: 0.5, sand: true },
};

export const MORE_RIVERS: Point[][] = [
  [[262, -40], [254, -10], [268, 24], [256, 60], [270, 100], [262, 140], [274, 180], [264, 220], [270, 262], [262, 300]],
  [[-40, 74], [-16, 84], [8, 78], [30, 92], [44, 118], [36, 146], [20, 176], [26, 210], [12, 246], [18, 290], [8, 330]],
  [[132, -46], [140, -20], [150, 8], [168, 30], [186, 52], [206, 60]],
];
export const MORE_LAKES: [x: number, y: number, rx: number, ry: number][] = [
  [46, 206, 20, 13], [104, 206, 13, 18], [186, 196, 19, 14], [232, 176, 12, 16], [176, 128, 12, 9], [208, 118, 16, 12], [180, 70, 14, 10], [226, 40, 17, 12], [120, 24, 15, 10], [70, 0, 12, 9],
  [-24, 24, 16, 14], [-30, 96, 13, 18], [6, 122, 14, 9], [-34, 210, 13, 16], [30, 268, 17, 12], [96, 276, 16, 11], [190, 262, 15, 12], [244, 244, 14, 16], [268, 4, 12, 15], [40, 170, 9, 7],
];
