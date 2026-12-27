import { useEffect, useRef, useState } from "react";
import { setLang, tr, useLang } from "../../i18n";
import { openFile, openSave, startOver, useSaves } from "../../state/saves";
import { useIsland } from "../../state/store";
import { enterCode } from "../../state/sync";
import css from "../hud.module.css";
import Icon from "../Icon";
import { InstallButton } from "../Install";
import { EnterCode } from "../Linked";
import { TERRAINS, type Terrain } from "../../world/terrain";
import t from "./town.module.css";

/** The first question: a town with money and rules, or free building. */
export default function Welcome({ close }: { close?: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const [terrain, setTerrain] = useState<Terrain>("classic");
  const [busy, setBusy] = useState(false);
  const { list, problem } = useSaves();
  const { lang } = useLang();
  useEffect(() => {
    const el = ref.current!;
    if (!el.open) el.showModal();
  }, []);
  const [coded, setCoded] = useState(false);
  const { set } = useIsland.getState();
  const begin = async (work: () => Promise<boolean>) => {
    setBusy(true);
    if (await work()) {
      set({ welcome: false, panel: null });
      close?.();
    }
    setBusy(false);
  };
  return (
    <dialog ref={ref} className={`${css.ask} ${t.welcome}`} aria-labelledby="welcome-title" onCancel={(e) => !close && e.preventDefault()} onClose={() => close?.()}>
      <div>
        <h2 id="welcome-title"><Icon name="logo" />Vellixel Town</h2>
        <fieldset className={t.lands}>
          <legend>{tr("Shape of the island")}</legend>
          <div>
            {TERRAINS.map((q) => (
              <label key={q.id} title={tr(q.about)}>
                <input type="radio" name="terrain" value={q.id} checked={terrain === q.id} onChange={() => setTerrain(q.id)} />
                <img src={`/terrain/${q.id}.png`} alt="" width={96} height={52} loading="lazy" />
                <span>{tr(q.name)}</span>
              </label>
            ))}
          </div>
          <p>{tr(TERRAINS.find((q) => q.id === terrain)!.about)}</p>
        </fieldset>
        <button type="button" className={t.choice} autoFocus disabled={busy} onClick={() => void begin(() => startOver("city", terrain))}>
          <Icon name="home" /><span><b>{tr("New town")}</b><small>{tr("Grow a hamlet into a castle town, with money, needs and seasons.")}</small></span>
        </button>
        <button type="button" className={t.choice} disabled={busy} onClick={() => void begin(() => startOver("free", terrain))}>
          <Icon name="box" /><span><b>{tr("Build freely")}</b><small>{tr("The whole island and every item, without money or rules.")}</small></span>
        </button>
        {!close && (list ?? []).slice(0, 3).map((s) => (
          <button key={s.id} type="button" disabled={busy} onClick={() => void begin(() => openSave(s))}>{tr("Open {name}", { name: s.name })}</button>
        ))}
        <button type="button" disabled={busy} onClick={() => file.current!.click()}>{tr("Open a file")}</button>
        {coded ? <EnterCode busy={busy} enter={(code) => begin(() => enterCode(code))} /> : <button type="button" disabled={busy} onClick={() => setCoded(true)}>{tr("Enter a link code")}</button>}
        {!close && <InstallButton />}
        {close && <button type="button" onClick={() => ref.current!.close()}>{tr("Cancel")}</button>}
        {problem && <p role="alert" className={css.problem}>{problem}</p>}
        <div className={css.choices} role="group" aria-label="Bahasa / Language">
          <button type="button" lang="id" aria-pressed={lang === "id"} onClick={() => setLang("id")}>Bahasa Indonesia</button>
          <button type="button" lang="en" aria-pressed={lang === "en"} onClick={() => setLang("en")}>English</button>
        </div>
        <input ref={file} type="file" accept=".json,application/json" hidden aria-label={tr("Island file")} onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) void begin(() => openFile(f));
        }} />
      </div>
    </dialog>
  );
}
