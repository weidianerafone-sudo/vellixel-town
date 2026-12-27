import type { City } from "./state";
import type { News, Town } from "./town";

/** The memory of a town: what happened, pictures of it, names of its places, and keepsakes that were won. */

export interface Entry { day: number; text: string; with?: Record<string, string | number> }
export interface Page {
  day: number;
  /** A photo of a new rank, or a print by the artist. */
  kind: "rank" | "art";
  /** Rank that was reached. */
  rank?: number;
  /** The picture as a data address. */
  img: string;
}
/** A name on the island, beside a road or in the middle of a district. */
export interface Sign { x: number; y: number; name: string; road?: boolean }
export interface Annals { list: Entry[]; album: Page[]; signs: Sign[]; /** Name that the player gave to the town. */ title: string }
export const newAnnals = (): Annals => ({ list: [], album: [], signs: [], title: "" });

const MOST_ENTRIES = 160;
const MOST_PAGES = 14;
export const MOST_SIGNS = 24;
export const NAME_LENGTH = 24;
/** Bytes of one picture at most. */
export const PICTURE = 16000;

/** News that people still talk about in years to come. */
const LASTING = /typhoon has damaged|^An earthquake has|rose and flooded|falling star hit|has burnt down|harvest is poor|^A festival!|travels on and leaves|^New keepsake|dragon away|closed the rift|lord has paid|^Chapter|^Invented here|works for your town|trade more now|hollow ship is gone|^People now call you/;
export function remember(c: City, n: News): void {
  const { list } = c.annals;
  if (n.rank === undefined && n.age === undefined && !n.sun && !LASTING.test(n.text)) return;
  if (!n.text) return;
  const last = list[list.length - 1];
  // The same thing again within ten days is no news.
  if (last && last.text === n.text && c.day - last.day < 10 && JSON.stringify(last.with) === JSON.stringify(n.with)) return;
  list.push({ day: c.day, text: n.text, ...(n.with ? { with: { ...n.with } } : {}) });
  if (list.length > MOST_ENTRIES) list.shift();
}

/** Puts a picture into the album. Prints make room first: photos of new ranks stay. */
export function paste(c: City, page: Page): void {
  const { album } = c.annals;
  if (page.img.length > PICTURE) return;
  album.push(page);
  if (album.length <= MOST_PAGES) return;
  const old = album.findIndex((p) => p.kind === "art");
  album.splice(old < 0 ? 0 : old, 1);
}

export function nameSign(c: City, s: Sign): string | null {
  const name = s.name.trim().slice(0, NAME_LENGTH);
  if (!name) return "Type a name first";
  const { signs } = c.annals;
  const near = signs.find((q) => Math.hypot(q.x - s.x, q.y - s.y) < 4);
  if (near) Object.assign(near, { name });
  else if (signs.length >= MOST_SIGNS) return "Every sign is used. Take one away first.";
  else signs.push({ ...s, name });
  return null;
}

const revels = (t: Town) => t.world.joy?.been.size ?? 0;
/** Keepsakes: which mission or how many festivals bring each of them. */
export const KEEPS: Record<string, { how: string; got: (t: Town) => boolean }> = {
  flag: { how: "Comes with the mission: become a village", got: (t) => t.city.quests.has("village") },
  drums: { how: "Celebrate 2 different festivals", got: (t) => revels(t) >= 2 },
  tree: { how: "Comes with the mission: welcome 500 residents", got: (t) => t.city.quests.has("pop500") },
  koi: { how: "Comes with the mission: sell goods to 3 trade ships", got: (t) => t.city.quests.has("ships") },
  float: { how: "Celebrate 5 different festivals", got: (t) => revels(t) >= 5 },
  bell: { how: "Comes with the mission: build a temple", got: (t) => t.city.quests.has("temple") },
};
/** Hands over what was earned since the last look. */
export function reward(t: Town): void {
  for (const [id, k] of Object.entries(KEEPS)) {
    if (t.city.keeps.has(id) || !k.got(t)) continue;
    t.city.keeps.add(id);
    t.news.push({ kind: "good", text: "New keepsake! It waits in the build menu under Story." });
  }
}

export const annalsView = (t: Town) => ({ list: [...t.city.annals.list], album: [...t.city.annals.album], signs: [...t.city.annals.signs], title: t.city.annals.title, keeps: [...t.city.keeps] });
export type AnnalsView = ReturnType<typeof annalsView>;

type Num = (v: unknown, lo: number, hi: number, whole?: boolean) => number;
/** What cannot be read is left out, so a damaged memory never shuts out a town. */
export function unpackAnnals(data: unknown, size: number, num: Num): Annals {
  const a = newAnnals();
  const d = data as Partial<Annals> | null | undefined;
  if (!d || typeof d !== "object") return a;
  const some = <T,>(v: unknown, most: number): T[] => (Array.isArray(v) ? v.slice(-most) : []);
  for (const e of some<Entry>(d.list, MOST_ENTRIES)) {
    if (typeof e?.text !== "string" || e.text.length > 300) continue;
    const w = e.with && typeof e.with === "object" ? Object.fromEntries(Object.entries(e.with).filter(([, v]) => typeof v === "number" || (typeof v === "string" && v.length < 100))) : undefined;
    a.list.push({ day: num(e.day, 0, 1e7, true), text: e.text, ...(w ? { with: w } : {}) });
  }
  for (const p of some<Page>(d.album, MOST_PAGES)) {
    if (typeof p?.img !== "string" || p.img.length > PICTURE || !/^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(p.img)) continue;
    a.album.push({ day: num(p.day, 0, 1e7, true), kind: p.kind === "art" ? "art" : "rank", img: p.img, ...(p.rank === undefined ? {} : { rank: num(p.rank, 0, 20, true) }) });
  }
  for (const s of some<Sign>(d.signs, MOST_SIGNS)) if (typeof s?.name === "string" && s.name) a.signs.push({ x: num(s.x, 0, size), y: num(s.y, 0, size), name: s.name.slice(0, NAME_LENGTH), ...(s.road === true ? { road: true } : {}) });
  if (typeof d.title === "string") a.title = d.title.slice(0, NAME_LENGTH);
  return a;
}
