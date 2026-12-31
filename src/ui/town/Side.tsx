import type { MouseEvent } from "react";
import { GUIDE } from "../../city/guide";
import { tr } from "../../i18n";
import { frozen, toggleMotion, useIsland, type Panel, type TownView } from "../../state/store";
import Icon, { type IconName } from "../Icon";
import { Sign } from "./Folk";
import { useRead } from "./Talk";
import { useTight } from "../tight";
import t from "./town.module.css";

/** Stops and starts people, animals, water and clouds, whatever the days do. */
export function Motion() {
  const off = useIsland(frozen);
  const press = (e: MouseEvent<HTMLButtonElement>) => {
    toggleMotion();
    // After a click the space bar should pause the days again and not press this button.
    if (e.detail) e.currentTarget.blur();
  };
  return (
    <button type="button" className={t.motion} data-still={off || undefined} aria-pressed={!off} aria-label={tr("Motion")} title={`${tr(off ? "Turn motion on" : "Turn motion off")} (P)`} onClick={press}>
      <Icon name="walk" /><span>{tr(off ? "Still" : "Moving")}</span>
    </button>
  );
}

/** The beast, while it is here. */
function Beast() {
  const beast = useIsland((s) => !!s.joy?.hunt);
  if (!beast) return null;
  return (
    <button type="button" data-opens="hunt" aria-label={tr("The yearly beast is here!")} title={tr("The yearly beast is here!")} onClick={() => useIsland.getState().set({ panel: "hunt", selected: null })}>
      <Icon name="beast" />
      <span>{tr("Beast")}</span>
      <i data-hot="">!</i>
    </button>
  );
}

/** Festivals and the collection. */
export function Feasts({ open }: { open: (p: Panel) => void }) {
  const panel = useIsland((s) => s.panel);
  const fresh = useIsland((s) => s.joy?.fresh ?? 0);
  const party = useIsland((s) => !!s.joy?.revel);
  return (
    <button type="button" data-opens="joy" aria-pressed={panel === "joy"} aria-label={tr("Festivals and collection")} title={tr("Festivals and collection")} onClick={() => open("joy")}>
      <Icon name="gift" />
      <span>{tr("Festival")}</span>
      {(fresh > 0 || party) && <i data-hot={party || undefined}>{party ? "!" : fresh}</i>}
    </button>
  );
}
const Fairground = ({ open }: { open: (p: Panel) => void }) => <><Feasts open={open} /><Beast /></>;

interface Entry {
  id: Panel;
  name: string;
  icon: IconName | number;
  badge: number | string;
  hot?: boolean;
}
/** The rooms about the people and what there is to do for them, with what waits in each. */
export function entriesOf(town: TownView, read: number): Entry[] {
  const { tale, favours, quests, mood } = town;
  const worst = mood.wishes.filter((w) => w.n >= town.pop * 0.25).length;
  return [
    { id: "mood", name: "Feelings", icon: town.pop < 1 ? 14 : town.happy > 62 ? 14 : town.happy > 45 ? 22 : town.happy > 30 ? 15 : 16, badge: worst },
    { id: "talk", name: "Residents", icon: "people", badge: town.civic.file ? "!" : Math.min(99, town.civic.chat.filter((q) => q.id > read).length), hot: !!town.civic.file },
    { id: "story", name: "Story", icon: "book", badge: tale.stage === "new" || tale.stage === "done" || tale.fighting ? "!" : 0, hot: true },
    { id: "favours", name: "Requests", icon: "ask", badge: favours.list.length, hot: favours.list.some((f) => f.have >= f.want) },
    { id: "quests", name: "Missions", icon: "scroll", badge: quests.filter((q) => q.have >= q.need).length, hot: true },
    { id: "services", name: "Services", icon: "upgrade", badge: 0 },
    { id: "eras", name: "Ages", icon: "clock", badge: town.era.why || town.place === "moon" ? 0 : "!", hot: true },
    { id: "worlds", name: "Worlds", icon: "globe", hot: true, badge: town.heaven.here ? town.heaven.courts.filter((c) => c.ask && c.ask.have >= c.ask.need).length : town.abyss.here ? town.abyss.breaches.length : town.region.some((r) => !r.town && !r.why) ? "!" : 0 },
  ];
}
export const guidedIn = (town: TownView | null) => !!town && town.guide >= 0 && town.guide < GUIDE.length;
/** On a phone only these stand on the island itself. */
export const AT_HAND: Panel[] = ["mood", "quests"];

export function EntryButton({ b, open }: { b: Entry; open: (p: Panel) => void }) {
  const panel = useIsland((s) => s.panel);
  return (
    <button type="button" data-opens={b.id} aria-pressed={panel === b.id} aria-label={b.badge ? `${tr(b.name)} (${b.badge})` : tr(b.name)} title={tr(b.name)} onClick={() => open(b.id)}>
      {typeof b.icon === "number" ? <Sign n={b.icon} size={27} /> : <Icon name={b.icon} />}
      <span>{tr(b.name)}</span>
      {!!b.badge && <i data-hot={b.hot || undefined}>{b.badge}</i>}
    </button>
  );
}

/** Buttons at the left edge: how the people feel, and what there is to do for them. */
export default function Side({ town, open }: { town: TownView | null; open: (p: Panel) => void }) {
  const read = useRead((s) => s.id);
  const tight = useTight();
  const beast = useIsland((s) => !!s.joy?.hunt);
  // Free building has nobody to look after, and the guide shows one thing at a time.
  if (guidedIn(town)) return tight ? null : <nav className={t.side} data-guided aria-label={tr("Motion")}><Motion /></nav>;
  if (tight) {
    if (!town && !beast) return null;
    return (
      <nav className={t.side} aria-label={tr("People and quests")}>
        {town && entriesOf(town, read).filter((b) => AT_HAND.includes(b.id)).map((b) => <EntryButton key={b.id} b={b} open={open} />)}
        <Beast />
      </nav>
    );
  }
  if (!town) return <nav className={t.side} aria-label={tr("Festivals and collection")}><Fairground open={open} /><Motion /></nav>;
  return (
    <nav className={t.side} aria-label={tr("People and quests")}>
      {entriesOf(town, read).map((b) => <EntryButton key={b.id} b={b} open={open} />)}
      <Fairground open={open} />
      <Motion />
    </nav>
  );
}
