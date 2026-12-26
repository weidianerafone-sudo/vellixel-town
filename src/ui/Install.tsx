import { useEffect, useRef } from "react";
import { tr } from "../i18n";
import { install, useInstall, type Way } from "../state/install";
import css from "./hud.module.css";
import Icon from "./Icon";

const STEPS: Record<Way, string[]> = {
  ios: ["Open this page in Safari.", "Tap the Share button, a square with an arrow that points up.", "Choose \"Add to Home Screen\", then \"Add\"."],
  android: ["Open this page in Chrome.", "Open the menu with the three dots.", "Choose \"Install app\" or \"Add to Home screen\"."],
  mac: ["Open the File menu of Safari.", "Choose \"Add to Dock\"."],
  desktop: ["Look for the install sign at the right end of the address bar, or open the browser menu.", "Choose \"Install Vellixel Town\". If it is not there, the game may be installed already."],
  none: ["This browser cannot install games. Open this page in Chrome or Edge, and press this button again."],
};

/** Puts the game among the apps of the phone or laptop. Not shown in the app itself. */
export function InstallButton({ className }: { className?: string }) {
  const installed = useInstall((s) => s.installed);
  if (installed) return null;
  return <button type="button" className={className} onClick={() => void install()}><Icon name="install" size={16} />{tr("Install the app")}</button>;
}

/** How to install the game by hand, in browsers that do not ask. */
export function InstallHelp() {
  const help = useInstall((s) => s.help);
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (el && !el.open) el.showModal();
  }, [help]);
  if (!help) return null;
  const close = () => useInstall.setState({ help: null });
  return (
    <dialog ref={ref} className={css.ask} aria-labelledby="install-title" onClose={close} onClick={(e) => e.target === ref.current && close()}>
      <div>
        <h2 id="install-title">{tr("Install the app")}</h2>
        <p>{tr("The game opens from its own icon, on the whole screen, and also without internet.")}</p>
        <ol className={css.steps}>{STEPS[help].map((s) => <li key={s}>{tr(s)}</li>)}</ol>
        {help === "ios" && <p>{tr("The app keeps its own saves. To take your town along, save it to a file first and open that file in the app.")}</p>}
        <button type="button" autoFocus onClick={close}>{tr("Got it")}</button>
      </div>
    </dialog>
  );
}
