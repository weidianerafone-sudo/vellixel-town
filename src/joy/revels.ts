import type { Realm } from "./goods";

/** Festivals: each world has its own, on fixed days of the year. Stalls go up along the streets, people dress up and gather, and gifts lie around. */

export type Glitter = "petals" | "lanterns" | "fireworks" | "mana" | "confetti" | "bubbles" | "stars";
export interface Revel {
  id: string;
  realm: Realm;
  name: string;
  about: string;
  /** 0 for January. */
  month: number;
  /** Stalls and floats, the largest first, by their name in the festival family. */
  stalls: string[];
  glitter: Glitter;
  /** Part of the visitors who come in costume. */
  dress: number;
  /** Points of mood, and percent more guests, while it lasts. */
  mood: number;
  guests: number;
  /** Boats with lights on the water. */
  boats?: boolean;
}
/** Days that a festival lasts, from the first of its month. */
export const LASTS = 40;
/** Days before it in which people prepare. */
export const AHEAD = 40;

const MARKET = ["food", "game", "fish", "mask", "food", "banner"];
export const REVELS: Revel[] = [
  { id: "hanami", realm: 1, name: "Blossom picnic", about: "Everybody sits under the cherry trees", month: 3, stalls: ["stage", "flowers", "food", "food", "game", "banner", "banner", "photo"], glitter: "petals", dress: 0.05, mood: 5, guests: 25 },
  { id: "lanterns", realm: 1, name: "River lantern festival", about: "A thousand lanterns rise into the night", month: 6, stalls: ["launcher", "arch", "wall", "drum", "tower", "food", "fish", "game", "mask"], glitter: "lanterns", dress: 0.05, mood: 6, guests: 30, boats: true },
  { id: "harvest", realm: 1, name: "Harvest and river market", about: "Decorated boats bring food to the quays", month: 8, stalls: ["drum", "food", "food", "food", ...MARKET], glitter: "confetti", dress: 0, mood: 5, guests: 40, boats: true },
  { id: "cosplay", realm: 1, name: "Costume street festival", about: "Heroes from every story walk through town", month: 10, stalls: ["stage", "tent", "costume", "photo", "photo", "costume", "food", "wheel", "banner", "confetti"], glitter: "confetti", dress: 0.85, mood: 6, guests: 45 },
  { id: "newyear", realm: 1, name: "New Year's night", about: "The bell rings and fireworks fill the sky", month: 0, stalls: ["drum", "bonfire", "beast", "arch", "rockets", "rockets", "food", "food"], glitter: "fireworks", dress: 0.05, mood: 7, guests: 30 },
  { id: "solstice", realm: 2, name: "Mana Solstice", about: "Mana rises from the ground, and every spell shines", month: 5, stalls: ["launcher", "bonfire", "tower", "tower", "arch", "wall", "food", "game"], glitter: "mana", dress: 0.1, mood: 7, guests: 25 },
  { id: "guildfair", realm: 2, name: "Guild fair", about: "A night market of potions and a tournament of adventurers", month: 8, stalls: ["stage", "tent", "costume", "wheel", ...MARKET], glitter: "fireworks", dress: 0.35, mood: 5, guests: 45 },
  { id: "masks", realm: 2, name: "Parade of masks", about: "Nobody knows who is an elf and who only dresses as one", month: 10, stalls: ["stage", "beast", "costume", "mask", "mask", "photo", "food", "confetti"], glitter: "confetti", dress: 0.8, mood: 6, guests: 35 },
  { id: "wishes", realm: 2, name: "Night of wishes", about: "Lights carry wishes up to the moon", month: 1, stalls: ["launcher", "arch", "wall", "food", "fish", "banner", "banner"], glitter: "lanterns", dress: 0.05, mood: 6, guests: 25 },
  { id: "fairies", realm: 2, name: "Spring of the fairies", about: "Flowers open wherever somebody dances", month: 3, stalls: ["flowers", "flowers", "stage", "drum", "food", "game", "banner"], glitter: "petals", dress: 0.1, mood: 6, guests: 25 },
  { id: "starshower", realm: 3, name: "Night of falling stars", about: "Stars rain down, and everybody holds out a hat", month: 7, stalls: ["launcher", "tower", "arch", "wall", "food", "game", "banner"], glitter: "stars", dress: 0.05, mood: 6, guests: 30 },
  { id: "regatta", realm: 3, name: "Rainbow regatta", about: "Swan gondolas race around the island", month: 5, stalls: ["stage", "drum", ...MARKET, "banner"], glitter: "confetti", dress: 0.1, mood: 5, guests: 40, boats: true },
  { id: "homecoming", realm: 3, name: "Homecoming of the sun", about: "The first sunrise of the year is greeted with drums", month: 0, stalls: ["drum", "bonfire", "beast", "rockets", "rockets", "food", "food"], glitter: "fireworks", dress: 0.05, mood: 7, guests: 30 },
  { id: "gala", realm: 3, name: "Costume gala", about: "The four courts judge the finest costume", month: 10, stalls: ["stage", "costume", "photo", "photo", "tent", "food", "confetti", "banner"], glitter: "confetti", dress: 0.85, mood: 6, guests: 45 },
  { id: "kites", realm: 3, name: "Fair of the winds", about: "Kites, ribbons and cakes that nearly fly away", month: 2, stalls: ["flowers", "wheel", ...MARKET], glitter: "petals", dress: 0.05, mood: 5, guests: 25 },
  { id: "pearltide", realm: 4, name: "Pearl tide", about: "Once a year the oysters open together", month: 4, stalls: ["stage", "arch", "wheel", ...MARKET], glitter: "bubbles", dress: 0.1, mood: 6, guests: 35, boats: true },
  { id: "jellies", realm: 4, name: "Drift of the jelly lanterns", about: "Glowing lanterns float up to the surface", month: 7, stalls: ["launcher", "wall", "tower", "tower", "arch", "food", "fish"], glitter: "lanterns", dress: 0.05, mood: 7, guests: 30 },
  { id: "treasure", realm: 4, name: "Sunken treasure market", about: "Divers sell what they found, and nobody asks where", month: 2, stalls: ["tent", "wheel", "food", "food", ...MARKET], glitter: "bubbles", dress: 0, mood: 5, guests: 45 },
  { id: "divemasks", realm: 4, name: "Costume dive", about: "Heroes in fins and capes swim through the domes", month: 10, stalls: ["stage", "costume", "photo", "beast", "mask", "food", "confetti"], glitter: "confetti", dress: 0.8, mood: 6, guests: 40 },
  { id: "whalesong", realm: 4, name: "Whale song night", about: "The domes go quiet, and then the whales begin", month: 0, stalls: ["stage", "drum", "bonfire", "arch", "food", "food", "banner"], glitter: "stars", dress: 0.05, mood: 7, guests: 25 },
];
export const revelOf = (id: string) => REVELS.find((r) => r.id === id);
export const revelsOf = (realm: Realm) => REVELS.filter((r) => r.realm === realm).sort((a, b) => a.month - b.month);
