import { GUIDE } from "../../city/guide";
import { tr } from "../../i18n";
import { useIsland, type Panel, type TownView } from "../../state/store";
import Icon, { type IconName } from "../Icon";
import { Sign } from "./Folk";
import t from "./town.module.css";

/** Buttons at the left edge: how the people feel, and what there is to do for them. */
export default function Side({ town, open }: { town: TownView; open: (p: Panel) => void }) {
  const panel = useIsland((s) => s.panel);
  if (town.guide >= 0 && town.guide < GUIDE.length) return null;
  const { tale, favours, quests, mood } = town;
  const worst = mood.wishes.filter((w) => w.n >= town.pop * 0.25).length;
  const list: { id: Panel; name: string; icon: IconName | number; badge: number | string; hot?: boolean }[] = [
    { id: "mood", name: "Feelings", icon: town.pop < 1 ? 14 : town.happy > 62 ? 14 : town.happy > 45 ? 22 : town.happy > 30 ? 15 : 16, badge: worst },
    { id: "story", name: "Story", icon: "book", badge: tale.stage === "new" || tale.stage === "done" || tale.fighting ? "!" : 0, hot: true },
    { id: "favours", name: "Requests", icon: "ask", badge: favours.list.length, hot: favours.list.some((f) => f.have >= f.want) },
    { id: "quests", name: "Missions", icon: "scroll", badge: quests.filter((q) => q.have >= q.need).length, hot: true },
    { id: "eras", name: "Ages", icon: "clock", badge: town.era.why || town.place === "moon" ? 0 : "!", hot: true },
    ...(town.heaven.known || town.heaven.here || !town.heaven.why ? [{ id: "heaven" as const, name: "Clouds", icon: "rocket" as const, badge: town.heaven.here ? town.heaven.courts.filter((c) => c.ask && c.ask.have >= c.ask.need).length : !town.heaven.known ? "!" : 0, hot: true }] : []),
  ];
  return (
    <nav className={t.side} aria-label={tr("People and quests")}>
      {list.map((b) => (
        <button key={b.id} type="button" data-opens={b.id} aria-pressed={panel === b.id} aria-label={b.badge ? `${tr(b.name)} (${b.badge})` : tr(b.name)} title={tr(b.name)} onClick={() => open(b.id)}>
          {typeof b.icon === "number" ? <Sign n={b.icon} size={27} /> : <Icon name={b.icon} />}
          <span>{tr(b.name)}</span>
          {!!b.badge && <i data-hot={b.hot || undefined}>{b.badge}</i>}
        </button>
      ))}
    </nav>
  );
}
