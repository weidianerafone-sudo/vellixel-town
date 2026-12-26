/** Quiet lofi beats, made here note by note: electric piano, soft bass, dusty drums and the crackle of a record. Nothing is a recording, so nobody else holds rights in it. */

interface Song {
  name: string;
  /** Beats in a minute. */
  bpm: number;
  /** One bar each: the bass note, then the piano, as MIDI numbers. */
  chords: number[][];
  /** Notes that the tune may use, as steps above C. */
  scale: number[];
  /** Where the drums fall in a bar of 16 steps. */
  kick: number[];
  snare: number[];
  seed: number;
}

export const SONGS: Song[] = [
  { name: "Warm window", bpm: 74, seed: 11, scale: [0, 2, 4, 7, 9], kick: [0, 7, 10], snare: [4, 12], chords: [[41, 57, 60, 64, 67], [40, 55, 59, 62, 67], [38, 57, 60, 64, 65], [36, 55, 59, 62, 64]] },
  { name: "Slow train", bpm: 70, seed: 23, scale: [0, 3, 5, 7, 10], kick: [0, 10], snare: [4, 12], chords: [[36, 58, 62, 63, 67], [41, 57, 60, 63, 67], [46, 57, 62, 65, 69], [39, 58, 62, 65, 67]] },
  { name: "Rain on the roof", bpm: 66, seed: 37, scale: [2, 4, 6, 9, 11], kick: [0, 6, 10], snare: [4, 12], chords: [[43, 59, 62, 66, 69], [42, 57, 61, 64, 69], [40, 59, 62, 66, 67], [45, 55, 59, 62, 64], [43, 59, 62, 66, 69], [47, 57, 62, 66, 69], [40, 59, 62, 66, 67], [45, 55, 61, 64, 67]] },
  { name: "Empty cafe", bpm: 78, seed: 41, scale: [0, 2, 4, 7, 9], kick: [0, 3, 10], snare: [4, 12, 15], chords: [[45, 55, 60, 64, 71], [38, 57, 60, 64, 65], [43, 57, 59, 65, 69], [36, 55, 59, 62, 64]] },
  { name: "Late walk", bpm: 72, seed: 59, scale: [1, 3, 5, 8, 10], kick: [0, 8, 11], snare: [4, 12], chords: [[42, 58, 61, 65, 68], [41, 56, 60, 63, 68], [39, 58, 61, 65, 66], [44, 58, 61, 63, 66]] },
];
/** Bars of one song: a start without drums, two rounds, a pause to breathe, and one more round. */
const BARS = 40;
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

export class Lofi {
  private song = 0;
  private step = 0;
  private next = 0;
  private bus: GainNode;
  /** Piano and bass, which make way for the kick. */
  private soft: GainNode;
  private tune: { at: number; note: number; long: number }[] = [];
  private rest: AudioScheduledSourceNode[] = [];

  /** `noise` is some seconds of white noise. */
  constructor(private ctx: BaseAudioContext, to: AudioNode, private noise: AudioBuffer, first = Math.floor(Math.random() * SONGS.length), private changed: (name: string) => void = () => {}) {
    this.bus = ctx.createGain();
    this.soft = ctx.createGain();
    // An old tape: dull at the top, and never quite steady.
    const dull = ctx.createBiquadFilter();
    dull.type = "lowpass";
    dull.frequency.value = 4200;
    dull.Q.value = 0.4;
    const thin = ctx.createBiquadFilter();
    thin.type = "highpass";
    thin.frequency.value = 38;
    const wow = ctx.createDelay(0.05);
    wow.delayTime.value = 0.012;
    for (const [rate, depth] of [[0.42, 0.0011], [5.3, 0.00007]]) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = rate;
      g.gain.value = depth;
      o.connect(g).connect(wow.delayTime);
      o.start();
      this.rest.push(o);
    }
    this.soft.connect(this.bus);
    this.bus.connect(wow).connect(dull).connect(thin).connect(to);
    this.crackle(to);
    this.pick(first);
  }

  get playing(): string {
    return SONGS[this.song].name;
  }

  private pick(n: number): void {
    this.song = ((n % SONGS.length) + SONGS.length) % SONGS.length;
    this.step = 0;
    this.write();
    this.changed(this.playing);
  }

  /** Fades over to the next song. */
  skip(): void {
    const now = this.ctx.currentTime;
    this.bus.gain.setTargetAtTime(0, now, 0.12);
    this.bus.gain.setTargetAtTime(1, now + 0.7, 0.05);
    this.pick(this.song + 1);
    this.next = now + 0.8;
  }

  /** A short tune of two bars, which the song comes back to. */
  private write(): void {
    const { scale, seed } = SONGS[this.song];
    let s = seed;
    const random = () => ((s = (s * 16807) % 2147483647) % 10000) / 10000;
    const notes = [5, 6].flatMap((o) => scale.map((v) => v + 12 * o + 12)).filter((v) => v >= 69 && v <= 86);
    let at = Math.floor(notes.length / 2);
    this.tune = [];
    for (let i = random() < 0.5 ? 0 : 2; i < 30; ) {
      const long = [2, 2, 3, 4, 6][Math.floor(random() * 5)];
      if (random() < 0.72) this.tune.push({ at: i, note: notes[at], long });
      at = Math.max(0, Math.min(notes.length - 1, at + [-2, -1, -1, 1, 1, 2][Math.floor(random() * 6)]));
      i += long;
    }
  }

  /** Writes everything that sounds before `until`. */
  fill(until: number): void {
    const now = this.ctx.currentTime;
    if (this.next < now) this.next = now + 0.1;
    while (this.next < until) {
      const s = SONGS[this.song];
      const sixteenth = 15 / s.bpm;
      // Every second step comes late: that is the swing.
      this.beat(s, this.next + (this.step % 2 ? sixteenth * 0.24 : 0), sixteenth);
      this.next += sixteenth;
      if (++this.step >= BARS * 16) {
        this.pick(this.song + 1);
        this.next += 1.6;
      }
    }
  }

  private beat(s: Song, at: number, sixteenth: number): void {
    const bar = Math.floor(this.step / 16);
    const q = this.step % 16;
    const chord = s.chords[bar % s.chords.length];
    const [bass, ...keys] = chord;
    const drums = (bar >= 4 && bar < 20) || (bar >= 24 && bar < 38);
    const last = bar >= BARS - 2;
    if (q === 0) keys.forEach((k, i) => this.key(k, at + i * 0.017 + Math.random() * 0.008, sixteenth * 15, 0.105));
    // The chord comes back softly in the second half of the bar.
    else if (q === 10 && bar % 2 && !last) keys.slice(1).forEach((k, i) => this.key(k, at + i * 0.012, sixteenth * 5, 0.06));
    if (bar >= 2 && !last) {
      if (q === 0) this.low(bass, at, sixteenth * 6);
      else if (q === 7) this.low(bass, at, sixteenth * 2.4, 0.7);
      else if (q === 10) this.low(bass + (bar % 4 === 3 ? 7 : 12), at, sixteenth * 4, 0.6);
    }
    if (drums) {
      if (s.kick.includes(q)) this.kick(at, q ? 0.75 : 1);
      if (s.snare.includes(q)) this.snare(at + 0.012, q % 8 === 4 ? 1 : 0.35);
      if (q % 2 === 0) this.hat(at, q % 4 === 2 ? 0.8 : 0.45, bar % 4 === 3 && q === 14);
      else if (Math.random() < 0.12) this.hat(at, 0.3, false);
    }
    // The tune rests in every third pair of bars.
    const pair = Math.floor(bar / 2);
    if (bar >= 4 && !last && pair % 3 !== 1) for (const n of this.tune) if (n.at === this.step % 32 && Math.random() < 0.88) this.bell(n.note, at + Math.random() * 0.015, n.long * sixteenth);
  }

  private voice(type: OscillatorType, f: number, at: number, until: number): OscillatorNode {
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.value = f;
    o.start(at);
    o.stop(until);
    return o;
  }
  private shape(at: number, peak: number, attack: number, fall: number, end: number): GainNode {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(peak, at + attack);
    g.gain.setTargetAtTime(peak * 0.32, at + attack, fall);
    g.gain.setTargetAtTime(0, end, 0.09);
    return g;
  }

  /** Electric piano: one wave bends another, most of all while the hammer strikes. */
  private key(midi: number, at: number, long: number, loud: number): void {
    const f = hz(midi);
    const end = at + long;
    const carrier = this.voice("sine", f, at, end + 0.7);
    const bend = this.voice("sine", f, at, end + 0.7);
    const depth = this.ctx.createGain();
    depth.gain.setValueAtTime(f * 1.5, at);
    depth.gain.setTargetAtTime(f * 0.28, at, 0.22);
    bend.connect(depth).connect(carrier.frequency);
    carrier.detune.value = Math.random() * 6 - 3;
    carrier.connect(this.shape(at, loud, 0.008, 0.9, end)).connect(this.soft);
  }

  private bell(midi: number, at: number, long: number): void {
    const f = hz(midi);
    const end = at + Math.max(0.5, long);
    const o = this.voice("sine", f, at, end + 0.8);
    const g = this.shape(at, 0.095, 0.006, 0.35, end);
    o.connect(g).connect(this.soft);
    const tine = this.voice("sine", f * 4, at, at + 0.3);
    tine.connect(this.shape(at, 0.012, 0.002, 0.04, at + 0.12)).connect(this.soft);
  }

  private low(midi: number, at: number, long: number, loud = 1): void {
    const g = this.shape(at, 0.23 * loud, 0.014, 0.5, at + long);
    g.connect(this.soft);
    this.voice("sine", hz(midi), at, at + long + 0.6).connect(g);
    // A little of the octave above, so that small speakers have it too.
    const top = this.ctx.createGain();
    top.gain.value = 0.22;
    this.voice("triangle", hz(midi + 12), at, at + long + 0.6).connect(top).connect(g);
  }

  private kick(at: number, loud: number): void {
    const o = this.voice("sine", 118, at, at + 0.4);
    o.frequency.setValueAtTime(118, at);
    o.frequency.exponentialRampToValueAtTime(46, at + 0.09);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.46 * loud, at);
    g.gain.exponentialRampToValueAtTime(0.001, at + 0.32);
    o.connect(g).connect(this.bus);
    this.soft.gain.setTargetAtTime(0.66, at, 0.012);
    this.soft.gain.setTargetAtTime(1, at + 0.09, 0.13);
  }

  private burst(at: number, long: number, loud: number, type: BiquadFilterType, f: number, q = 0.7): void {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = f;
    filter.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(loud, at);
    g.gain.exponentialRampToValueAtTime(0.0005, at + long);
    src.connect(filter).connect(g).connect(this.bus);
    src.start(at, Math.random() * (this.noise.duration - 1), long + 0.05);
  }
  private snare(at: number, loud: number): void {
    this.burst(at, 0.17, 0.28 * loud, "bandpass", 1700, 0.6);
    const o = this.voice("triangle", 196, at, at + 0.14);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.1 * loud, at);
    g.gain.exponentialRampToValueAtTime(0.001, at + 0.11);
    o.connect(g).connect(this.bus);
  }
  private hat(at: number, loud: number, open: boolean): void {
    this.burst(at, open ? 0.22 : 0.05, 0.12 * loud, "highpass", 6200);
  }

  /** Dust in the groove: seldom clicks over a faint hiss. */
  private crackle(to: AudioNode): void {
    const { ctx } = this;
    const b = ctx.createBuffer(1, ctx.sampleRate * 9, ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * 0.0035;
    for (let c = 0; c < 90; c++) {
      const at = Math.floor(Math.random() * (d.length - 200));
      const loud = 0.02 + Math.random() ** 3 * 0.09;
      for (let i = 0; i < 40; i++) d[at + i] += (Math.random() * 2 - 1) * loud * Math.exp(-i / 9);
    }
    const src = ctx.createBufferSource();
    src.buffer = b;
    src.loop = true;
    src.connect(to);
    src.start();
    this.rest.push(src);
  }
}
