import { create } from "zustand";
import { readPrefs, writePrefs } from "./prefs";

/** What the player set up once and for all. It belongs to the device and not to a town. */
export interface Options {
  /** People on the roads, against the usual number. */
  people: number;
  shake: boolean;
  petals: boolean;
  /** Words that rise from the island, such as the taxes. */
  notes: boolean;
  /** Bubbles over people who feel something. */
  voices: boolean;
  clouds: number;
  light: number;
  colour: number;
  /** Size of the menus. */
  ui: number;
  map: boolean;
  tips: boolean;
  /** Pictures a second at most. 0 is as many as the screen shows. */
  rate: number;
  counter: boolean;
  /** Never larger points, also when the device cannot keep up. */
  sharp: boolean;
  /** Clouds close and part when an island opens. */
  intro: boolean;
  /** Zones stay in view, also with nothing in hand. */
  zones: boolean;
  /** Speed of the arrow keys and the rim, and of the wheel. */
  pan: number;
  wheel: number;
  flip: boolean;
  /** The mouse at the rim of the window moves the island. */
  rim: boolean;
  /** The days stop while another window is in use, or while a menu is open. */
  away: boolean;
  menus: boolean;
  /** What is put down waits for the green tick. */
  confirm: boolean;
  /** Names of roads and districts over the island. */
  names: boolean;
  /** Whatever hides the place in hand becomes see-through by itself. */
  through: boolean;
}

export const NORMAL: Options = {
  people: 1, shake: true, petals: true, notes: true, voices: true, clouds: 0.42, light: 1, colour: 1, ui: 1, map: true, tips: true, rate: 0, counter: false, sharp: false, intro: true, zones: false,
  pan: 1, wheel: 1, flip: false, rim: false, away: false, menus: false, confirm: true, names: true, through: true,
};

/** Smallest and largest value of what is a number. */
export const RANGE = { people: [0, 2], clouds: [0, 0.8], light: [0.7, 1.4], colour: [0, 1.6], ui: [0.9, 1.3], rate: [0, 60], pan: [0.4, 2.5], wheel: [0.4, 2.5] } as const satisfies Partial<Record<keyof Options, readonly [number, number]>>;

/** A narrow phone has no room for larger menus. */
export const roomy = () => innerWidth >= 480;

export const useOptions = create<Options>(() => ({ ...NORMAL }));

export function setOptions(patch: Partial<Options>): void {
  useOptions.setState(patch);
  writePrefs("options", useOptions.getState());
}

/** Takes over what was set on the last visit. Damaged values are left out. */
export function wakeOptions(): void {
  const kept = readPrefs("options");
  const good: Record<string, unknown> = {};
  for (const [k, usual] of Object.entries(NORMAL)) {
    const v = kept[k];
    if (typeof v !== typeof usual) continue;
    const range = (RANGE as Record<string, readonly [number, number]>)[k];
    good[k] = range ? Math.max(range[0], Math.min(range[1], Number(v) || 0)) : v;
  }
  // The device may ask for calm. That stops the shaking and nothing else, and a choice made here counts for more.
  if (typeof kept.shake !== "boolean") good.shake = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  useOptions.setState(good as Partial<Options>);
}
