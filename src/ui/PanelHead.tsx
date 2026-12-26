import { tr } from "../i18n";
import { useIsland } from "../state/store";
import css from "./hud.module.css";
import Icon from "./Icon";

/** Closes the panel and hands the focus back to its button in the toolbar. */
export function ClosePanel() {
  const close = () => {
    const { panel, set } = useIsland.getState();
    set({ panel: null });
    document.querySelector<HTMLElement>(`[data-opens="${panel}"]`)?.focus();
  };
  return (
    <button type="button" className={css.shut} aria-label={tr("Close panel")} title={tr("Close (Esc)")} onClick={close}>
      <Icon name="close" size={16} />
    </button>
  );
}

export default function PanelHead({ title }: { title: string }) {
  return (
    <div className={css.top}>
      <h2>{title}</h2>
      <ClosePanel />
    </div>
  );
}
