import { create } from "zustand";
import { readPrefs, writePrefs } from "../state/prefs";
import { useIsland } from "../state/store";
import { Lofi } from "./lofi";

export const CHANNELS = ["music", "nature", "effects"] as const;
export type Channel = (typeof CHANNELS)[number];
type Setting = { on: boolean; volume: number };

export const useSound = create<Record<Channel, Setting>>(() => ({
  music: { on: false, volume: 0.6 },
  nature: { on: false, volume: 0.6 },
  effects: { on: false, volume: 0.6 },
}));

/** Song that is on right now. */
export const useSong = create<{ name: string | null }>(() => ({ name: null }));

/** All sound is made here from noise and simple waves. It only starts after a click. */
class Sound {
  private ctx = new AudioContext();
  private out = {} as Record<Channel, GainNode>;
  private beds = {} as Record<"wind" | "sea" | "rain", GainNode>;
  private lofi: Lofi;
  private noise: AudioBuffer;
  private nextCall = 0;
  private lastCue = 0;
  private nextWail = 0;
  private timer: number;
  private stops: (() => void)[] = [];

  constructor() {
    const { ctx } = this;
    this.noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const master = ctx.createDynamicsCompressor();
    master.connect(ctx.destination);
    for (const c of CHANNELS) {
      this.out[c] = ctx.createGain();
      this.out[c].gain.value = 0;
      this.out[c].connect(master);
    }
    this.lofi = new Lofi(ctx, this.out.music, this.noise, undefined, (name) => useSong.setState({ name }));

    this.beds.wind = this.bed("bandpass", 420, 0.7);
    this.beds.sea = this.bed("lowpass", 520, 0.3);
    this.beds.rain = this.bed("highpass", 2600, 0.4);
    const swell = ctx.createOscillator();
    const depth = ctx.createGain();
    swell.frequency.value = 0.11;
    depth.gain.value = 0.05;
    swell.connect(depth).connect(this.beds.sea.gain);
    swell.start();
    this.stops.push(
      useSound.subscribe(() => this.mix()),
      useIsland.subscribe((s, was) => {
        if (s.cue !== was.cue && s.cue) this.cue(s.cue.kind);
      }),
    );
    this.timer = window.setInterval(() => this.run(), 250);
    this.mix();
  }

  private bed(type: BiquadFilterType, hz: number, q: number): GainNode {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = hz;
    f.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.value = 0;
    src.connect(f).connect(g).connect(this.out.nature);
    src.start();
    return g;
  }

  private mix(): void {
    const s = useSound.getState();
    for (const c of CHANNELS) this.out[c].gain.setTargetAtTime(s[c].on ? s[c].volume * 0.8 : 0, this.ctx.currentTime, 0.15);
    const any = CHANNELS.some((c) => s[c].on);
    if (any && this.ctx.state === "suspended") void this.ctx.resume();
    else if (!any && this.ctx.state === "running") void this.ctx.suspend();
  }

  private tone(to: AudioNode, at: number, from: number, till: number, length: number, volume: number, type: OscillatorType = "sine"): void {
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(from, at);
    o.frequency.exponentialRampToValueAtTime(till, at + length);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(volume, at + Math.min(0.02, length / 4));
    g.gain.exponentialRampToValueAtTime(0.0001, at + length);
    o.connect(g).connect(to);
    o.start(at);
    o.stop(at + length + 0.02);
  }

  /** Writes a little ahead of the clock, so a busy page does not make it stumble. */
  private run(): void {
    if (this.ctx.state !== "running" || document.hidden) return;
    const now = this.ctx.currentTime;
    const set = useSound.getState();
    const s = useIsland.getState();
    if (s.siren && s.speed && set.effects.on && now > this.nextWail - 0.3) {
      const at = Math.max(now, this.nextWail);
      if (s.siren === "bell") for (let i = 0; i < 4; i++) this.tone(this.out.effects, at + i * 0.22, 1480, 1420, 0.3, 0.12, "triangle");
      else {
        // Up and down, as everybody knows it.
        this.tone(this.out.effects, at, 620, 1240, 0.5, 0.1, "triangle");
        this.tone(this.out.effects, at + 0.46, 1240, 620, 0.5, 0.1, "triangle");
      }
      this.nextWail = at + (s.siren === "bell" ? 1.1 : 0.94);
    }
    if (set.music.on) this.lofi.fill(now + 0.6);
    if (!set.nature.on) return;
    const wet = s.now === "rain";
    const bed = (k: keyof typeof this.beds, v: number) => this.beds[k].gain.setTargetAtTime(v, now, 1.2);
    bed("wind", s.now === "windy" ? 0.4 : s.now === "snow" ? 0.16 : 0.1);
    bed("sea", 0.16);
    bed("rain", wet ? 0.22 : 0);
    if (now < this.nextCall) return;
    const { nature } = this.out;
    const day = s.hour > 5 && s.hour < 18;
    this.nextCall = now + (day ? 1.5 + Math.random() * 5 : 0.7 + Math.random() * 0.8);
    if (wet || s.season === "winter") return;
    if (!day) for (let i = 0; i < 4; i++) this.tone(nature, now + i * 0.055, 4200, 4250, 0.04, 0.03);
    else if (s.season === "summer" && Math.random() < 0.5) for (let i = 0; i < 26; i++) this.tone(nature, now + i * 0.045, 3400, 3200, 0.035, 0.018, "square");
    else {
      const top = 2200 + Math.random() * 1800;
      const notes = 2 + Math.floor(Math.random() * 4);
      for (let i = 0; i < notes; i++) this.tone(nature, now + i * 0.13, top * (1 + Math.random() * 0.2), top * 0.8, 0.09, 0.05);
    }
  }

  private cue(kind: "place" | "erase" | "ground" | "good" | "bad" | "alarm"): void {
    const now = this.ctx.currentTime;
    if (!useSound.getState().effects.on || now - this.lastCue < 0.06) return;
    this.lastCue = now;
    const { effects } = this.out;
    if (kind === "place") {
      this.tone(effects, now, 320, 130, 0.12, 0.5, "triangle");
      this.tone(effects, now + 0.05, 900, 600, 0.05, 0.12);
    } else if (kind === "good") [523, 659, 784].forEach((f, i) => this.tone(effects, now + i * 0.11, f, f, 0.3, 0.16, "triangle"));
    // The strike of a wooden bell.
    else if (kind === "bad") [0, 0.28, 0.56].forEach((t) => this.tone(effects, now + t, 392, 370, 0.24, 0.3, "triangle"));
    // The fire bell of old towns: fast, and with a rest.
    else if (kind === "alarm") [0, 0.17, 0.34, 0.51, 0.95, 1.12, 1.29, 1.46].forEach((t) => (this.tone(effects, now + t, 1180, 1120, 0.4, 0.2, "triangle"), this.tone(effects, now + t, 2960, 2900, 0.16, 0.06)));
    else if (kind === "erase") this.tone(effects, now, 420, 760, 0.1, 0.25, "triangle");
    else this.tone(effects, now, 180, 110, 0.07, 0.3, "triangle");
  }

  skip(): void {
    this.lofi.skip();
  }

  destroy(): void {
    clearInterval(this.timer);
    this.stops.forEach((f) => f());
    void this.ctx.close();
  }
}

let sound: Sound | null = null;

/** Goes on to the next song. */
export const nextSong = () => sound?.skip();

export function setChannel(channel: Channel, patch: Partial<Setting>): void {
  useSound.setState((s) => ({ [channel]: { ...s[channel], ...patch } }) as Partial<Record<Channel, Setting>>);
  writePrefs("sound", useSound.getState());
  sound ??= new Sound();
}

/** Remembers the last settings. Browsers only allow sound after the first click, so it waits for one. */
export function wakeSound(): () => void {
  const saved = readPrefs("sound");
  for (const c of CHANNELS) {
    const v = saved[c] as Partial<Setting> | undefined;
    if (v && typeof v.on === "boolean" && typeof v.volume === "number") useSound.setState({ [c]: { on: v.on, volume: Math.max(0, Math.min(1, v.volume)) } });
  }
  const start = () => {
    if (CHANNELS.some((c) => useSound.getState()[c].on)) sound ??= new Sound();
  };
  window.addEventListener("click", start, { once: true });
  return () => {
    window.removeEventListener("click", start);
    sound?.destroy();
    sound = null;
  };
}
