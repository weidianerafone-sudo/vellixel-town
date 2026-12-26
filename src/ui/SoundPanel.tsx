import { CHANNELS, nextSong, setChannel, useSong, useSound, type Channel } from "../audio/sound";
import { tr } from "../i18n";
import css from "./hud.module.css";
import PanelHead from "./PanelHead";

const TEXT: Record<Channel, string> = { music: "Music", nature: "Wind, sea and birds", effects: "Building sounds" };

export function Channels() {
  const sound = useSound();
  const { name } = useSong();
  return (
    <>
      {CHANNELS.map((c) => (
        <div key={c} className={css.field}>
          <div className={css.head}>
            <h3>
              <label htmlFor={`volume-${c}`}>{tr(TEXT[c])}</label>
            </h3>
            <button type="button" className={css.toggle} aria-pressed={sound[c].on} aria-label={tr(TEXT[c])} onClick={() => setChannel(c, { on: !sound[c].on })}>
              {sound[c].on ? tr("On") : tr("Off")}
            </button>
          </div>
          <input id={`volume-${c}`} type="range" min={0} max={1} step={0.05} value={sound[c].volume} aria-valuetext={`${Math.round(sound[c].volume * 100)}%`} onChange={(e) => setChannel(c, { volume: Number(e.target.value), on: true })} />
          {c === "music" && sound.music.on && name && (
            <div className={css.head}>
              <span className={css.aside}>{tr(name)}</span>
              <button type="button" data-next-song="" onClick={nextSong}>{tr("Next song")}</button>
            </div>
          )}
        </div>
      ))}
    </>
  );
}

export default function SoundPanel() {
  return (
    <section className={css.panel} aria-label={tr("Sound")}>
      <PanelHead title={tr("Sound")} />
      <Channels />
    </section>
  );
}
