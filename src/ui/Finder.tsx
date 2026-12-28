import { create } from "zustand";
import { tr } from "../i18n";
import css from "./finder.module.css";
import Icon from "./Icon";

/** Which things the inventory shows: everything, what works in every world, or what belongs to one. */
export type Scope = "all" | "every" | "locked";
export type Group = "All" | "Ground" | "Buildings" | "Attractions" | "Decoration" | "Life";

export const GROUPS: Record<Exclude<Group, "All">, readonly string[]> = {
  Ground: ["Paths", "Terrain", "Nature", "Roads", "Traffic", "Power and water", "Transit", "Zones", "Fields"],
  Buildings: ["Homes", "Shops", "Work", "Farms", "Public", "Skyline", "Portals", "Shrines", "Services", "Trade", "Magic", "Story"],
  Attractions: ["Leisure", "Zoo", "Rides", "Ranch", "On the water", "Dining", "Festival", "Attractions", "Restaurants"],
  Decoration: ["Decor", "Garden", "Lights", "Magic decor", "Far decor", "Nature"],
  Life: ["People", "Vehicles", "Animals", "Transit", "Ranch"],
};
export const inGroup = (group: Group, tab: string) => group === "All" || GROUPS[group].includes(tab);

export const useFinder = create<{ open: boolean; text: string; scope: Scope; group: Group }>(() => ({ open: false, text: "", scope: "all", group: "All" }));

const plain = (s: string) => s.toLocaleLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
/** Whether a name holds every word that was typed, in the language of the player or in English. */
export function matches(text: string, label: string): boolean {
  const name = plain(`${tr(label)} ${label}`);
  return plain(text).split(/\s+/).every((w) => name.includes(w));
}
/** Cards shown for a search at most. */
export const FOUND = 90;

export function FinderButton() {
  const { open, text, scope, group } = useFinder();
  const busy = !!text || scope !== "all" || group !== "All";
  return (
    <button type="button" data-find="" className={css.button} aria-pressed={open} aria-expanded={open} aria-label={tr("Search and filter")} title={tr("Search and filter")} onClick={() => useFinder.setState(open ? { open: false, text: "", scope: "all", group: "All" } : { open: true })}>
      <Icon name="find" size={16} />
      {busy && <i />}
    </button>
  );
}

export function Finder({ count }: { count: number }) {
  const { open, text, scope, group } = useFinder();
  const set = useFinder.setState;
  if (!open) return null;
  return (
    <div className={css.finder} role="search">
      <input type="search" value={text} placeholder={tr("Search by name")} aria-label={tr("Search by name")} onChange={(e) => set({ text: e.target.value })} />
      <div role="group" aria-label={tr("Kinds of things")}>
        {(["All", ...Object.keys(GROUPS)] as Group[]).map((g) => <button key={g} type="button" data-group={g} aria-pressed={group === g} onClick={() => set({ group: g })}>{tr(g)}</button>)}
      </div>
      <div role="group" aria-label={tr("Where it works")}>
        {([["all", "All worlds"], ["every", "Works everywhere"], ["locked", "Bound to one world"]] as const).map(([id, name]) => <button key={id} type="button" data-scope={id} aria-pressed={scope === id} onClick={() => set({ scope: id })}>{tr(name)}</button>)}
      </div>
      <small aria-live="polite">{tr("{n} things", { n: count })}</small>
    </div>
  );
}
