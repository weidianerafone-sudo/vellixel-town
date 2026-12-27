import { useState, type FormEvent } from "react";
import { tr } from "../i18n";
import { showCode } from "../state/code";
import { useSaves } from "../state/saves";
import { useIsland } from "../state/store";
import { enterCode, makeCode, unlink, useSync } from "../state/sync";
import css from "./hud.module.css";

/** Field for the code of another device. */
export function EnterCode({ busy, enter }: { busy: boolean; enter: (code: string) => Promise<unknown> }) {
  const [code, setCode] = useState("");
  const go = (e: FormEvent) => {
    e.preventDefault();
    void enter(code);
  };
  return (
    <form className={css.saveform} onSubmit={go}>
      <label htmlFor="link-code">{tr("Code from your other device")}</label>
      <input id="link-code" className={css.typed} value={code} maxLength={16} placeholder="KQ7MX-3HTRW" autoComplete="off" autoCapitalize="characters" autoCorrect="off" spellCheck={false} onChange={(e) => setCode(e.target.value)} />
      <button type="submit" className={css.main} disabled={busy || !code.trim()}>{busy ? tr("Working") : tr("Bring it here")}</button>
    </form>
  );
}

function State({ mine }: { mine: number }) {
  const { trouble, at } = useSync();
  const text = trouble === "gone" ? tr("The online island is gone. This device still has yours.")
    : trouble ? tr("No connection. Changes wait here and are sent later.")
    : mine ? tr("Sending your changes soon")
    : at ? tr("The same on every device") : tr("Looking for changes");
  return <p role="status" className={trouble ? css.problem : css.linked}>{text}</p>;
}

/** One island on several devices: the code of the open island, or a code from elsewhere. */
export default function Linked() {
  const { list, current, busy } = useSaves();
  const [entering, setEntering] = useState(false);
  const save = list?.find((s) => s.id === current);
  const link = save?.link;
  const copy = async () => {
    const { say } = useIsland.getState();
    try {
      await navigator.clipboard.writeText(showCode(link!.code));
      say(tr("The code is copied."));
    } catch {
      say(tr("Copying did not work. Type the code instead."));
    }
  };
  return (
    <section className={css.link} aria-label={tr("Play on your phone and laptop")}>
      <h3>{tr("Play on your phone and laptop")}</h3>
      {link ? (
        <>
          <p>{tr("On your other device, open the island menu, choose Enter a code and type this:")}</p>
          <output className={css.code} aria-label={tr("Link code")}>{showCode(link.code)}</output>
          <State mine={link.mine} />
          <p>{tr("Whoever has the code can open and change this island, so only give it to people you trust.")}</p>
          <div className={css.actions}>
            <button type="button" className={css.install} onClick={() => void copy()}>{tr("Copy the code")}</button>
            <button type="button" className={css.install} disabled={busy} onClick={() => void unlink(save)}>{tr("Stop linking here")}</button>
          </div>
        </>
      ) : (
        <>
          <p>{tr("A code links this island to another device. What you build on one appears on the other.")}</p>
          <button type="button" className={css.main} disabled={busy} onClick={() => void makeCode()}>{busy ? tr("Working") : tr("Make a code for this island")}</button>
        </>
      )}
      {entering ? <EnterCode busy={busy} enter={(code) => enterCode(code).then((ok) => ok && setEntering(false))} /> : <button type="button" className={css.install} onClick={() => setEntering(true)}>{tr("Enter a code")}</button>}
    </section>
  );
}
