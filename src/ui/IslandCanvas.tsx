"use client";

import { useEffect, useRef, useState } from "react";
import { wakeSound } from "../audio/sound";
import { SEASONS, TIMES } from "../art/palette";
import { Game } from "../engine/game";
import { tr, useLang, wakeLang } from "../i18n";
import { useOptions, wakeOptions } from "../state/options";
import { readPrefs, writePrefs } from "../state/prefs";
import { syncing } from "../state/sync";
import { autosave, loadWorking } from "../state/saves";
import { firstZoom, useIsland, ZOOMS, type IslandState, type Speed, type Weather } from "../state/store";
import css from "./hud.module.css";
import Hud from "./Hud";

const WEATHERS: Weather[] = ["auto", "clear", "rain", "snow", "windy"];
const KEPT = ["hour", "flow", "weather", "season", "zoom", "still"] as const;

/** Settings from the last visit, then those in the address. */
function settings(q: URLSearchParams, kept: Record<string, unknown>): Partial<IslandState> {
  const out: Partial<IslandState> = {};
  const read = (get: (k: string) => unknown) => {
    const [hour, season, weather, zoom] = [Number(get("hour") ?? NaN), get("season"), get("weather"), Number(get("zoom") ?? NaN)];
    if (hour >= 0 && hour < 24) out.hour = hour;
    if (SEASONS.includes(season as never)) out.season = season as IslandState["season"];
    if (WEATHERS.includes(weather as Weather)) out.weather = weather as Weather;
    if (zoom > 0 && zoom <= ZOOMS[ZOOMS.length - 1]) out.zoom = zoom;
  };
  read((k) => kept[k]);
  if (kept.flow === true) out.flow = true;
  read((k) => q.get(k));
  const time = q.get("time");
  if (time && Object.hasOwn(TIMES, time)) out.hour = TIMES[time as keyof typeof TIMES];
  const [x, y] = (q.get("at") ?? "").split(",").map(Number);
  if (x && y) out.focus = [x, y];
  if (q.get("debug") === "depth") out.showDepth = true;
  if (q.get("clouds")) out.clouds = Number(q.get("clouds"));
  // Only the button stops people. Older versions kept "still" for everybody whose device asks for less motion, and then nobody was seen.
  out.still = kept.halted === true;
  return out;
}

/** Stops the days while a menu is open or another window is in use, where the player wants that, and lets them go on as before. */
function restful(): () => void {
  let held: Speed = 0;
  let away = false;
  const see = () => {
    const { menus, away: leaves } = useOptions.getState();
    const { panel, speed, set, town } = useIsland.getState();
    const rest = !!town && ((menus && panel !== null) || (leaves && away));
    if (rest && !resting && speed) [held] = [speed, set({ speed: 0 })];
    else if (!rest && resting && held) {
      // Whoever pressed a speed in the meantime has chosen it.
      if (!speed) set({ speed: held });
      held = 0;
    }
    resting = rest;
  };
  let resting = false;
  const leave = () => ((away = true), see());
  const back = () => ((away = false), see());
  window.addEventListener("blur", leave);
  window.addEventListener("focus", back);
  const stops = [useIsland.subscribe((s, was) => (s.panel !== was.panel || !s.town !== !was.town) && see()), useOptions.subscribe(see)];
  return () => {
    stops.forEach((stop) => stop());
    window.removeEventListener("blur", leave);
    window.removeEventListener("focus", back);
  };
}

export default function IslandCanvas() {
  const host = useRef<HTMLDivElement>(null);
  const error = useIsland((s) => s.error);
  const ready = useIsland((s) => s.ready);
  const curtain = useIsland((s) => s.curtain);
  const spinning = useIsland((s) => s.spinning);
  const lang = useLang((s) => s.lang);
  const { light, colour } = useOptions();
  const [begun, setBegun] = useState(false);
  if (ready && !begun) setBegun(true);
  const query = new URLSearchParams(location.search);
  const shot = query.has("shot");

  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const { set } = useIsland.getState();
    // Pictures for checks always start from the same island and settings.
    const bare = q.has("shot");
    wakeLang();
    if (!bare) wakeOptions();
    set({ ...(bare ? {} : { zoom: firstZoom() }), ...settings(q, bare ? {} : readPrefs("sky")), drawn: 1 });
    const game = new Game(host.current!);
    // The browser tests look inside the game here.
    if (q.has("test")) Object.assign(window, { vellixel: { game, state: useIsland, options: useOptions } });
    const from = useIsland.getState();
    // Days pass by themselves unless somebody stopped them.
    if (!bare && !("flow" in readPrefs("sky"))) from.set({ flow: true });
    const forced = q.get("renderer");
    const begin = async () => {
      const saved = bare ? null : await loadWorking();
      if (!saved && !bare) set({ welcome: true });
      await game.start(forced === "webgl" || forced === "webgpu" ? forced : undefined, saved);
    };
    begin().catch((e: unknown) => {
      console.error(e);
      set({ error: "The island could not start. This browser needs WebGL 2 or WebGPU." });
    });
    const stops = [wakeSound(), restful()];
    if (!bare) {
      stops.push(autosave(), syncing());
      let timer = 0;
      stops.push(
        useIsland.subscribe((s, was) => {
          if (KEPT.every((k) => s[k] === was[k]) || timer) return;
          timer = window.setTimeout(() => {
            timer = 0;
            const now = useIsland.getState();
            writePrefs("sky", Object.fromEntries(KEPT.map((k) => [k === "still" ? "halted" : k, now[k]])));
          }, 400);
        }),
      );
    }
    return () => {
      stops.forEach((stop) => stop());
      game.destroy();
    };
  }, []);

  useEffect(() => {
    if (process.env.NODE_ENV === "production" || !new URLSearchParams(location.search).has("tune")) return;
    let dispose: (() => void) | undefined;
    let gone = false;
    void import("./tuning").then((m) => {
      if (!gone) dispose = m.openTuning();
    });
    return () => {
      gone = true;
      dispose?.();
    };
  }, []);

  return (
    <div style={{ position: "fixed", inset: 0, background: "#1a3357" }}>
      <div
        ref={host}
        role="img"
        aria-label={tr("Pixel-art Japanese island. Drag or use the arrow keys to look around, scroll or press plus and minus to zoom.")}
        style={{ position: "absolute", inset: 0, overflow: "hidden", background: "#1a3357", opacity: spinning ? 0 : 1, transition: "opacity .16s", filter: light === 1 && colour === 1 ? undefined : `brightness(${light}) saturate(${colour})` }}
      />
      {!shot && !error && begun && <Hud key={lang} />}
      {begun && !ready && !curtain && !spinning && !error && <p role="status" className={css.loading}>{tr("Drawing the island")}</p>}
      {error && (
        <div role="alert" className={css.failure}>
          <p>{tr(error)}</p>
          <button type="button" onClick={() => location.reload()}>{tr("Reload")}</button>
        </div>
      )}
    </div>
  );
}
