import { create } from "zustand";
import { readPrefs, writePrefs } from "../state/prefs";
import { useIsland } from "../state/store";

export const CHANNELS = ["music", "nature", "effects"] as const;
export type Channel = (typeof CHANNELS)[number];
type Setting = { on: boolean; volume: number };

export const useSound = create<Record<Channel, Setting>>(() => ({
  music: { on: false, volume: 0.6 },
  nature: { on: false, volume: 0.6 },
  effects: { on: false, volume: 0.6 },
}));

/** Notes of the Japanese "in" scale on D, in semitones above it. */
const SCALE = [0, 1, 5, 7, 8];
const pitch = (step: number) => 146.8 * 2 ** ((SCALE[((step % 5) + 5) % 5] + 12 * Math.floor(step / 5)) / 12);

/** All sound is made here from noise and plucked strings. It only starts after a click. */
class Sound {
  private ctx = new AudioContext();
  private out = {} as Record<Channel, GainNode>;
  private beds = {} as Record<"wind" | "sea" | "rain", GainNode>;
  private plucks = new Map<number, AudioBuffer>();
  private noise: AudioBuffer;
  private step = 5;
  private beat = 0;
  private nextNote = 0;
  private nextCall = 0;
  private lastCue = 0;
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
    // One soft echo stands in for a room.
    const echo = ctx.createDelay(1);
    const back = ctx.createGain();
    echo.delayTime.value = 0.38;
    back.gain.value = 0.32;
    this.out.music.connect(echo);
    echo.connect(back).connect(echo);
    back.connect(master);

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
    for (const c of CHANNELS) this.out[c].gain.setTargetAtTime(s[c].on ? s[c].volume * (c === "music" ? 0.5 : 0.8) : 0, this.ctx.currentTime, 0.15);
    const any = CHANNELS.some((c) => s[c].on);
    if (any && this.ctx.state === "suspended") void this.ctx.resume();
    else if (!any && this.ctx.state === "running") void this.ctx.suspend();
  }

  /** A plucked string: a burst of noise that goes round a short delay and loses its edge. */
  private pluck(step: number): AudioBuffer {
    let b = this.plucks.get(step);
    if (b) return b;
    const rate = this.ctx.sampleRate;
    const period = Math.round(rate / pitch(step));
    b = this.ctx.createBuffer(1, Math.round(rate * 2.2), rate);
    const d = b.getChannelData(0);
    for (let i = 0; i < period; i++) d[i] = Math.random() * 2 - 1;
    for (let i = period; i < d.length; i++) d[i] = (d[i - period] * 0.52 + (d[i - period - 1] ?? 0) * 0.476) * (i < period * 2 ? 0.9 : 1);
    const fade = rate * 0.3;
    for (let i = 0; i < fade; i++) d[d.length - 1 - i] *= i / fade;
    this.plucks.set(step, b);
    return b;
  }

  private play(buffer: AudioBuffer, to: AudioNode, at: number, volume: number): void {
    const src = this.ctx.createBufferSource();
    const g = this.ctx.createGain();
    src.buffer = buffer;
    g.gain.value = volume;
    src.connect(g).connect(to);
    src.start(at);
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
    if (set.music.on) {
      if (this.nextNote < now) this.nextNote = now + 0.1;
      while (this.nextNote < now + 0.6) {
        const at = this.nextNote + Math.random() * 0.02;
        if (this.beat % 8 === 0) this.play(this.pluck([0, -2, 3, 0][(this.beat / 8) % 4] - 5), this.out.music, at, 0.5);
        if (Math.random() < (this.beat % 2 ? 0.45 : 0.8)) {
          this.step = Math.max(0, Math.min(12, this.step + [-2, -1, -1, 1, 1, 2, 3][Math.floor(Math.random() * 7)]));
          if (this.beat % 32 === 28) this.step = 5;
          this.play(this.pluck(this.step), this.out.music, at, 0.45 + Math.random() * 0.25);
        }
        this.beat++;
        this.nextNote += this.beat % 32 > 28 ? 0.9 : 0.46;
      }
    }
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

  private cue(kind: "place" | "erase" | "ground" | "good" | "bad"): void {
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
    else if (kind === "erase") this.tone(effects, now, 420, 760, 0.1, 0.25, "triangle");
    else this.tone(effects, now, 180, 110, 0.07, 0.3, "triangle");
  }

  destroy(): void {
    clearInterval(this.timer);
    this.stops.forEach((f) => f());
    void this.ctx.close();
  }
}

let sound: Sound | null = null;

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
