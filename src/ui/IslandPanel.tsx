import { useRef, useState, type FormEvent } from "react";
import { copySave, deleteSave, forgetSave, openFile, openSave, renameSave, restoreSave, saveNew, saveToFile, useSaves, type Save } from "../state/saves";
import { RANKS } from "../city/rules";
import { setLang, tr, useLang } from "../i18n";
import { useIsland } from "../state/store";
import css from "./hud.module.css";
import { InstallButton } from "./Install";
import Icon from "./Icon";
import Linked from "./Linked";
import PanelHead from "./PanelHead";

const when = () => new Intl.DateTimeFormat(useLang.getState().lang, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

function Entry({ save, open }: { save: Save; open: boolean }) {
  const [mode, setMode] = useState<"plain" | "rename" | "delete">("plain");
  const [name, setName] = useState(save.name);
  const busy = useSaves((s) => s.busy);
  const rename = (e: FormEvent) => {
    e.preventDefault();
    void renameSave(save, name);
    setMode("plain");
  };
  return (
    <li className={css.save} aria-current={open || undefined}>
      <img src={save.map} alt="" width={96} height={48} />
      {mode === "rename" ? (
        <form className={css.rename} onSubmit={rename}>
          <label className={css.hidden} htmlFor={`name-${save.id}`}>{tr("New name")}</label>
          <input id={`name-${save.id}`} autoFocus value={name} maxLength={40} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Escape" && (e.stopPropagation(), setMode("plain"))} />
          <button type="submit">{tr("Keep name")}</button>
        </form>
      ) : (
        <div className={css.about}>
          <strong>{save.name}</strong>
          <span>{when().format(save.at)}, {save.town ? tr("{rank}, {n} residents", { rank: RANKS[save.town.rank]?.name ?? "", n: save.town.pop }) : tr("{n} things", { n: save.objects })}</span>
          {save.link && <span className={css.linked}>{tr("Linked to your other devices")}</span>}
          {open && <OpenState />}
        </div>
      )}
      {mode === "delete" ? (
        <div className={css.actions} role="group" aria-label={tr("Delete {name}?", { name: save.name })}>
          <span>{tr("Delete this save? It can come back for 30 days.")}</span>
          <button type="button" className={css.danger} disabled={busy} onClick={() => void deleteSave(save)}>{tr("Delete")}</button>
          <button type="button" autoFocus onClick={() => setMode("plain")}>{tr("Keep it")}</button>
        </div>
      ) : (
        <div className={css.actions}>
          {!open && <button type="button" disabled={busy} aria-label={tr("Open {name}", { name: save.name })} onClick={() => void openSave(save)}>{tr("Open")}</button>}
          <button type="button" aria-label={tr("Rename {name}", { name: save.name })} onClick={() => (setName(save.name), setMode(mode === "rename" ? "plain" : "rename"))}>{tr("Rename")}</button>
          <button type="button" disabled={busy} aria-label={tr("Copy {name}", { name: save.name })} onClick={() => void copySave(save)}>{tr("Copy")}</button>
          <button type="button" disabled={busy} aria-label={tr("Save {name} to a file", { name: save.name })} onClick={() => void saveToFile(save)}>{tr("To file")}</button>
          <button type="button" aria-label={tr("Delete {name}", { name: save.name })} onClick={() => setMode("delete")}>{tr("Delete")}</button>
        </div>
      )}
    </li>
  );
}

/** A deleted save, which can still come back. */
function Gone({ save }: { save: Save }) {
  const busy = useSaves((s) => s.busy);
  const [sure, setSure] = useState(false);
  return (
    <li className={`${css.save} ${css.gone}`} data-gone={save.id}>
      <img src={save.map} alt="" width={96} height={48} />
      <div className={css.about}>
        <strong>{save.name}</strong>
        <span>{tr("Deleted {when}", { when: when().format(save.gone) })}</span>
      </div>
      <div className={css.actions}>
        <button type="button" className={css.back} disabled={busy} aria-label={tr("Bring back {name}", { name: save.name })} onClick={() => void restoreSave(save)}><Icon name="undo" size={16} />{tr("Bring back")}</button>
        <button type="button" className={sure ? css.danger : undefined} disabled={busy} aria-label={tr("Delete {name} for good", { name: save.name })} onClick={() => (sure ? void forgetSave(save) : setSure(true))}>{tr(sure ? "Yes, for good" : "Delete for good")}</button>
      </div>
    </li>
  );
}

function OpenState() {
  const unsaved = useSaves((s) => s.unsaved);
  return <span className={css.open}>{unsaved ? tr("Open now, saving") : tr("Open now, all changes saved")}</span>;
}

export default function IslandPanel({ askClear, askFlat, askNew }: { askClear: () => void; askFlat: () => void; askNew: () => void }) {
  const { list, bin, current, unsaved, problem, busy } = useSaves();
  const [name, setName] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const { lang } = useLang();
  const { mode, set } = useIsland();
  const here = list?.find((s) => s.id === current);
  const save = (e: FormEvent) => {
    e.preventDefault();
    void saveNew(name).then((ok) => ok && setName(""));
  };
  return (
    <section className={`${css.panel} ${css.menu}`} aria-label={tr("Island menu")}>
      <PanelHead title={tr("Island menu")} />
      <div className={css.choices} role="group" aria-label="Bahasa / Language">
        <button type="button" lang="id" aria-pressed={lang === "id"} onClick={() => setLang("id")}>Bahasa Indonesia</button>
        <button type="button" lang="en" aria-pressed={lang === "en"} onClick={() => setLang("en")}>English</button>
      </div>
      <button type="button" className={css.install} onClick={() => set({ panel: "settings" })}>{tr("Settings")}</button>
      <InstallButton className={css.install} />
      <p>{here ? tr("You are building in \"{name}\". Changes are saved into it by themselves.", { name: here.name }) : tr("This island is in no save yet. Name it once, and changes are saved into it by themselves.")}</p>
      <form className={css.saveform} onSubmit={save}>
        <label htmlFor="save-name">{here ? tr("Go on in a new save") : tr("Name this island")}</label>
        <input id="save-name" value={name} maxLength={40} placeholder={tr("Island by the shrine")} onChange={(e) => setName(e.target.value)} />
        <button type="submit" className={css.main} disabled={busy}>{busy ? tr("Working") : here ? tr("Save as new") : tr("Save")}</button>
      </form>
      <Linked />
      {problem && <p role="alert" className={css.problem}>{problem}</p>}
      <button type="button" className={css.start} data-new="" disabled={busy} onClick={askNew}><Icon name="plus" size={16} />{tr("Start over")}</button>
      <div className={css.head}>
        <h3>{tr("Saves")}{list?.length ? ` (${list.length})` : ""}</h3>
        <span>{unsaved && !here ? tr("This island is not saved") : ""}</span>
      </div>
      {!list ? (
        <p role="status">{tr("Reading your saves")}</p>
      ) : list.length ? (
        <ul className={css.saves}>{list.map((s) => <Entry key={s.id} save={s} open={s.id === current} />)}</ul>
      ) : (
        <p>{tr("No saves yet.")}</p>
      )}
      {bin.length > 0 && (
        <>
          <div className={css.head}><h3>{tr("Deleted")} ({bin.length})</h3></div>
          <ul className={css.saves} data-bin="">{bin.map((s) => <Gone key={s.id} save={s} />)}</ul>
        </>
      )}
      <div className={css.rows}>
        <button type="button" className={css.row} onClick={() => useIsland.getState().send({ do: "shrine" })}>{tr("Go to the shrine")}</button>
        <button type="button" className={mode === "city" ? css.row : `${css.row} ${css.photo}`} onClick={() => useIsland.getState().send({ do: "photo" })}>{tr("Take a photo")}</button>
        <button type="button" className={css.row} disabled={busy} onClick={() => void saveToFile()}>{tr("Save to a file")}</button>
        <button type="button" className={css.row} disabled={busy} onClick={() => file.current!.click()}>{tr("Open a file")}</button>
        <button type="button" className={css.row} onClick={askFlat}>{tr("Flatten the island")}</button>
        {mode === "free" && <button type="button" className={css.row} onClick={askClear}>{tr("Delete all")}</button>}
      </div>
      <input
        ref={file}
        type="file"
        accept=".json,application/json"
        hidden
        aria-label={tr("Island file")}
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) void openFile(f);
        }}
      />
    </section>
  );
}

