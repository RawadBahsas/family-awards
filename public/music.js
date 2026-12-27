// The TV's band. Everything is synthesised here, so there are no audio files and no licences to worry about.
// One step is a sixteenth note. All tunes are original.

const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

// Tunes have one entry per eighth note, 0 is a rest.

// Arabic party: maqsum rhythm, Hijaz scale on D.
const TUNES = [
  [
    [62, 0, 66, 67, 69, 0, 67, 66], [67, 66, 63, 66, 62, 0, 0, 0], [63, 0, 67, 69, 70, 0, 69, 67], [69, 67, 66, 63, 62, 0, 0, 74],
    [74, 0, 72, 70, 69, 0, 70, 72], [70, 69, 67, 69, 66, 0, 0, 0], [67, 69, 70, 69, 67, 66, 63, 60], [62, 0, 62, 0, 62, 0, 0, 0],
  ],
  [
    [69, 69, 0, 70, 69, 67, 66, 0], [66, 66, 0, 67, 66, 63, 62, 0], [70, 0, 70, 72, 70, 69, 67, 0], [69, 0, 66, 0, 62, 0, 69, 0],
    [74, 74, 0, 72, 70, 0, 67, 0], [69, 69, 0, 67, 66, 0, 62, 0], [63, 67, 72, 0, 70, 69, 67, 63], [66, 63, 62, 0, 62, 0, 0, 0],
  ],
];
const D = [50, [62, 66, 69]], EB = [51, [63, 67, 70]], CM = [48, [60, 63, 67]], GM = [43, [58, 62, 67]];
const CHORDS = [D, D, EB, D, GM, D, CM, D];
const SNEAK = [[50, 0, 0, 51, 0, 0, 54, 0], [55, 0, 54, 0, 51, 0, 0, 0], [50, 0, 0, 51, 0, 0, 54, 0], [57, 0, 55, 54, 51, 0, 50, 0]];
const SNEAK_TOP = [[0, 0, 0, 0, 74, 75, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 78, 75, 0, 74], [0, 0, 0, 0, 0, 0, 0, 0]];

// Quiz show: brassy funk in C.
const QUIZ = [
  [72, 0, 76, 79, 0, 76, 79, 0], [82, 0, 79, 0, 76, 0, 0, 0], [81, 0, 77, 81, 0, 84, 81, 0], [79, 77, 0, 74, 0, 0, 0, 0],
  [72, 0, 76, 79, 0, 76, 79, 0], [81, 0, 84, 0, 81, 79, 76, 0], [77, 0, 81, 0, 84, 0, 81, 77], [79, 0, 79, 83, 86, 0, 0, 0],
];
const C7 = [48, [64, 67, 70]], F7 = [53, [63, 65, 69]], AM7 = [45, [64, 67, 72]], DM7 = [50, [65, 69, 72]], G7 = [43, [65, 67, 71]];
const QUIZ_CHORDS = [C7, C7, F7, F7, C7, AM7, DM7, G7];
const THINK = [[60, 0, 67, 0, 63, 0, 67, 0], [62, 0, 67, 0, 65, 0, 67, 0], [60, 0, 68, 0, 63, 0, 68, 0], [59, 0, 67, 0, 62, 0, 65, 0]];
const THINK_TOP = [[0, 0, 0, 79, 0, 75, 0, 0], [0, 0, 0, 77, 0, 74, 0, 0], [0, 0, 0, 80, 0, 75, 72, 0], [74, 0, 71, 0, 67, 0, 0, 0]];

// Sneaky detective: swung walking bass and vibes in D minor.
const CAPER = [
  [62, 0, 0, 65, 0, 0, 69, 0], [68, 0, 69, 0, 65, 0, 0, 0], [67, 0, 0, 70, 0, 0, 74, 0], [73, 0, 74, 0, 69, 0, 0, 0],
  [70, 0, 74, 0, 77, 0, 74, 0], [76, 0, 73, 0, 70, 0, 69, 0], [62, 0, 65, 0, 69, 0, 68, 65], [62, 0, 0, 0, 57, 0, 61, 0],
];
const WALK = [[50, 53, 57, 59], [60, 59, 57, 53], [55, 58, 62, 64], [62, 60, 57, 53], [58, 62, 65, 62], [57, 61, 64, 67], [62, 60, 57, 53], [57, 55, 52, 49]];
const CAPER_CHORDS = [[65, 69, 72], [65, 69, 72], [65, 70, 74], [65, 69, 72], [65, 68, 74], [64, 67, 73], [65, 69, 72], [64, 67, 73]];

// Retro arcade: chiptune in C.
const ARCADE = [
  [76, 0, 79, 0, 84, 0, 83, 79], [81, 0, 76, 0, 72, 0, 74, 76], [77, 0, 81, 0, 84, 0, 81, 77], [79, 0, 83, 0, 86, 0, 83, 79],
  [88, 0, 84, 0, 79, 0, 84, 0], [83, 0, 79, 0, 76, 0, 79, 0], [81, 84, 0, 81, 77, 0, 81, 0], [79, 79, 0, 83, 84, 0, 0, 0],
];
const ARCADE_CHORDS = [[48, 60, 64, 67], [45, 57, 60, 64], [41, 57, 60, 65], [43, 59, 62, 67], [48, 60, 64, 67], [52, 59, 64, 67], [41, 57, 60, 65], [43, 59, 62, 67]];
const ARCADE_THINK = [[57, 60, 64, 69], [53, 57, 60, 65], [50, 57, 62, 65], [52, 56, 59, 64]];

/** The styles the host can pick, with their speed in beats per minute. */
export const STYLES = { quiz: 112, detective: 126, arcade: 138, arabic: 102 };

export class Band {
  constructor(ctx, out = ctx.destination) {
    this.ctx = ctx;
    this.strings = new Map();
    const noise = (this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate));
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

    this.limit = ctx.createDynamicsCompressor();
    this.limit.threshold.value = -12;
    this.limit.ratio.value = 6;
    this.limit.connect(out);
    this.music = this.gain(0.6, this.limit);
    this.fx = this.gain(0.72, this.limit);
    // A small room, so the synths don't sound bone dry.
    const room = ctx.createBuffer(2, ctx.sampleRate * 1.1, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const r = room.getChannelData(c);
      for (let i = 0; i < r.length; i++) r[i] = (Math.random() * 2 - 1) * (1 - i / r.length) ** 4;
    }
    this.room = ctx.createConvolver();
    this.room.buffer = room;
    this.room.connect(this.gain(0.35, this.music));
    this.newBus();
  }
  gain(v, to) { const g = this.ctx.createGain(); g.gain.value = v; g.connect(to); return g; }
  /** Each mode plays into its own bus, so the old one can fade out under the new one. */
  newBus(t = this.ctx.currentTime) {
    this.bus?.gain.setTargetAtTime(0, t, 0.09);
    this.bus = this.gain(1, this.music);
    this.bus.connect(this.room);
  }

  // ---- instruments ----
  env(g, t, peak, len) { g.gain.setValueAtTime(peak, t); g.gain.exponentialRampToValueAtTime(0.0008, t + len); }
  hit(t, freq, q, vol, len, type = "bandpass", to = this.bus) {
    const s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.gain(0, to);
    s.buffer = this.noise;
    f.type = type; f.frequency.value = freq; f.Q.value = q;
    this.env(g, t, vol, len);
    s.connect(f).connect(g);
    s.start(t, Math.random() * 1.5, len + 0.05);
  }
  tone(t, freq, vol, len, { type = "sine", to = this.bus, slide = 0, cut = 0, vibrato = 0, attack = 0 } = {}) {
    const o = this.ctx.createOscillator(), g = this.gain(0, to);
    o.type = type;
    o.frequency.setValueAtTime(slide || freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(freq, t + 0.07);
    if (attack) {
      g.gain.setValueAtTime(0.0008, t);
      g.gain.linearRampToValueAtTime(vol, t + attack);
      g.gain.setValueAtTime(vol, t + Math.max(attack, len * 0.7));
      g.gain.exponentialRampToValueAtTime(0.0008, t + len);
    } else this.env(g, t, vol, len);
    if (vibrato) {
      const l = this.ctx.createOscillator(), a = this.gain(freq * vibrato, o.frequency);
      l.frequency.value = 5.8; l.connect(a); l.start(t); l.stop(t + len);
    }
    if (cut) {
      const f = this.ctx.createBiquadFilter();
      f.type = "lowpass"; f.Q.value = 2;
      f.frequency.setValueAtTime(cut, t);
      f.frequency.exponentialRampToValueAtTime(Math.max(120, cut * 0.35), t + len);
      o.connect(f).connect(g);
    } else o.connect(g);
    o.start(t); o.stop(t + len + 0.02);
  }
  /** Plucked string (Karplus-Strong), close enough to an oud. */
  oud(t, midi, vol) {
    let buf = this.strings.get(midi);
    if (!buf) {
      const rate = this.ctx.sampleRate, n = Math.round(rate / hz(midi)), len = Math.round(rate * 1.1);
      buf = this.ctx.createBuffer(1, len, rate);
      const x = buf.getChannelData(0);
      let prev = 0;
      for (let i = 0; i < n; i++) { prev = prev * 0.45 + (Math.random() * 2 - 1) * 0.55; x[i] = prev; }
      for (let i = n; i < len; i++) x[i] = 0.4965 * (x[i - n] + x[i - n + 1]);
      let top = 0;
      for (const v of x) top = Math.max(top, Math.abs(v));
      for (let i = 0; i < len; i++) x[i] /= top;
      this.strings.set(midi, buf);
    }
    const s = this.ctx.createBufferSource();
    s.buffer = buf;
    // Whole samples can't hit every pitch, so nudge the speed to be in tune.
    s.playbackRate.value = (hz(midi) * (Math.round(this.ctx.sampleRate / hz(midi)) - 0.5)) / this.ctx.sampleRate;
    s.connect(this.gain(vol, this.bus));
    s.start(t);
  }
  dum(t, v = 1) { this.tone(t, 58, 0.75 * v, 0.34, { slide: 165 }); this.hit(t, 300, 1, 0.12 * v, 0.03); }
  tek(t, v = 1) { this.hit(t, 2600, 1.6, 0.55 * v, 0.07); this.tone(t, 780, 0.12 * v, 0.05, { type: "triangle" }); }
  riq(t, v = 1) { this.hit(t, 8200, 0.8, 0.42 * v, 0.055, "highpass"); }
  clap(t, v = 1, to = this.bus) { for (const o of [0, 0.011, 0.024]) this.hit(t + o, 1500 + Math.random() * 500, 1.1, 0.34 * v, o ? 0.11 : 0.02, "bandpass", to); }
  bass(t, midi, len, v = 1) { this.tone(t, hz(midi - 12), 0.3 * v, len, { type: "sawtooth", cut: 900 }); this.tone(t, hz(midi - 12), 0.2 * v, len); }

  kick(t, v = 1) { this.tone(t, 48, 0.8 * v, 0.24, { slide: 170 }); this.hit(t, 1800, 0.7, 0.1 * v, 0.015); }
  snare(t, v = 1) { this.hit(t, 1900, 0.5, 0.95 * v, 0.14); this.tone(t, 185, 0.22 * v, 0.09, { type: "triangle" }); }
  snap(t, v = 1) { this.hit(t, 2300, 4, 0.9 * v, 0.045); this.hit(t + 0.008, 1700, 3, 0.4 * v, 0.07); }
  vibes(t, midi, v = 1) { this.tone(t, hz(midi), 0.2 * v, 0.9); this.tone(t, hz(midi) * 4, 0.05 * v, 0.25); }
  brass(t, notes, len, v = 1) { for (const m of notes) for (const c of [-0.06, 0.06]) this.tone(t, hz(m + c), 0.075 * v, len, { type: "sawtooth", cut: 3800, attack: 0.012 }); }
  chip(t, midi, v, len) { this.tone(t, hz(midi), v, len, { type: "square" }); }

  // ---- arrangement ----
  /** Play sixteenth number `n` at time `t`. Modes: party, sneaky (voting), tense (voting closed), off. */
  step(style, mode, n, t, sixteenth, key = 0, tune = 0) {
    if (mode === "tense") return this.tense(n % 16, t, sixteenth, key);
    if (mode === "party" || mode === "sneaky") this[style](mode === "party", n, t, sixteenth, key, tune);
  }
  tense(i, t, sixteenth, key) {
    if (i === 0 || i === 3) this.dum(t, i ? 0.45 : 0.8); // heartbeat
    if (i % 2 === 0) this.riq(t, 0.25);
    if (i === 0) this.tone(t, hz(38 + key), 0.1, sixteenth * 15, { type: "sawtooth", cut: 380, attack: 0.3 });
  }
  tock(t, i) { if (i % 4 === 0) this.tone(t, i % 8 ? 1050 : 1400, 0.1, 0.05, { type: "triangle" }); }

  quiz(party, n, t, sixteenth, key) {
    const i = n % 16, bar = Math.floor(n / 16), b8 = bar % 8, part = Math.floor(bar / 8) % 4, e = i / 2;
    if (party) {
      const [root, chord] = QUIZ_CHORDS[b8], groove = part === 3;
      if (i === 0 || i === 7 || i === 10) this.kick(t, i ? 0.7 : 1);
      if (i === 4 || i === 12) { this.snare(t); if (part % 2) this.clap(t, 0.6); }
      if (b8 === 7 && i > 12) this.snare(t, 0.5);
      if (i % 2 === 0) this.riq(t, i % 4 ? 1 : 0.5);
      const low = { 0: 0, 3: 12, 6: 7, 8: 0, 10: 10, 11: 12, 14: 7 }[i];
      if (low !== undefined) this.bass(t, root + key + low, sixteenth * 1.5);
      if ([2, 5, 7, 10, 13].includes(i)) for (const m of chord) this.tone(t, hz(m + key), 0.045, 0.09, { type: "square", cut: 3000 });
      if (b8 % 4 === 3 && [8, 11, 14].includes(i)) this.brass(t, chord.map((m) => m + key), sixteenth * 1.6, 0.8);
      const m = !groove && Number.isInteger(e) && QUIZ[b8][e];
      if (m) {
        if (part === 1) this.brass(t, [m + key], sixteenth * 1.9, 2);
        else { this.tone(t, hz(m + key), 0.18, sixteenth * 2.2, { attack: 0.008, vibrato: 0.006 }); this.tone(t, hz(m + key) * 2, 0.11, sixteenth * 2, { attack: 0.008 }); this.tone(t, hz(m + key) * 3, 0.04, sixteenth * 1.4, { attack: 0.008 }); }
      }
    } else {
      const b4 = bar % 4, low = THINK[b4][e], high = THINK_TOP[b4][e];
      this.tock(t, i);
      if (i === 0) this.kick(t, 0.5);
      if (i % 4 === 2) this.riq(t, 0.35);
      if (low) { this.vibes(t, low + key, 1.1); if (i % 8 === 0) this.bass(t, low - 12 + key, 0.2, 0.7); }
      if (high && part % 2 === 0) this.vibes(t, high + key, 0.6);
    }
  }

  detective(party, n, t, sixteenth, key) {
    const i = n % 16, bar = Math.floor(n / 16), b8 = bar % 8, part = Math.floor(bar / 8) % 4, e = i / 2;
    if (i % 2) return;
    if (i % 4 === 2) t += sixteenth * 0.62; // jazz swing
    if (i % 4 === 0) this.bass(t, WALK[b8][i / 4] + key, sixteenth * (party ? 3.4 : 1.5), party ? 1.05 : 0.8);
    if (i === 4 || i === 12) this.snap(t, party ? 0.9 : 0.7);
    if (party) {
      if (i % 4 === 0 || i === 6 || i === 14) this.riq(t, i % 8 === 4 ? 1.1 : 0.6);
      if (i === 0) this.kick(t, 0.5);
      if (i === 14 && b8 % 2) this.snare(t, 0.35);
      if ((i === 6 || i === 12) && b8 % 2 === 0) for (const m of CAPER_CHORDS[b8]) this.tone(t, hz(m + key), 0.06, 0.16, { type: "sawtooth", cut: 1500 });
      const m = part !== 3 && CAPER[b8][e];
      if (m) {
        if (part === 1) this.brass(t, [m + key], sixteenth * 2, 1.9);
        else { this.vibes(t, m + key, 1.5); this.vibes(t, m + key + 12, 0.8); }
      }
    } else {
      this.tock(t, i);
      const m = bar % 4 === 1 || bar % 4 === 3 ? CAPER[b8][e] : 0;
      if (m) this.oud(t, m + key, 0.45); this.vibes(t, m + key, 0.5);
    }
  }

  arcade(party, n, t, sixteenth, key) {
    const i = n % 16, bar = Math.floor(n / 16), b8 = bar % 8, part = Math.floor(bar / 8) % 4, e = i / 2;
    if (party) {
      const [root, ...chord] = ARCADE_CHORDS[b8];
      if (i % 8 === 0 || i === 10) this.kick(t, 0.9);
      if (i === 4 || i === 12) this.snare(t, 0.8);
      if (i % 2 === 0) this.riq(t, i % 4 ? 0.8 : 0.4);
      if (i % 2 === 0) { this.chip(t, root + key - (i % 4 ? 0 : 12), 0.1, sixteenth * 1.5); this.tone(t, hz(root + key), 0.18, sixteenth * 1.5, { type: "triangle" }); }
      this.chip(t, chord[i % 3] + 12 + key, part === 3 ? 0.055 : 0.028, 0.06);
      const m = part !== 3 && Number.isInteger(e) && ARCADE[b8][e];
      if (m) { this.chip(t, m + key, 0.15, sixteenth * 1.8); this.chip(t + sixteenth * 1.5, m + key, 0.05, sixteenth); if (part === 1) this.chip(t, m + key - 12, 0.06, sixteenth * 1.8); }
    } else {
      const chord = ARCADE_THINK[bar % 4];
      this.tock(t, i);
      if (i % 2 === 0) this.chip(t, chord[[0, 2, 1, 3, 2, 1, 3, 2][e]] + key, 0.13, 0.11);
      if (i === 0 || i === 6) this.tone(t, hz(chord[0] - 12 + key), 0.45, 0.22, { type: "triangle" });
      if (bar % 4 === 3 && i > 11) this.chip(t, 76 + (i - 12) * 2 + key, 0.09, 0.05);
    }
  }

  arabic(party, n, t, sixteenth, key, tune) {
    const i = n % 16, bar = Math.floor(n / 16), b8 = bar % 8, part = Math.floor(bar / 8) % 4;
    const e = i / 2; // eighth number, whole on even steps
    if (i % 2) t += sixteenth * 0.12; // a little swing
    if (party) {
      const quiet = part === 3; // every fourth round is just drums, claps and bass
      if (i === 0 || i === 8) this.dum(t);
      if (i === 2 || i === 6 || i === 12) this.tek(t);
      if (i === 5 || i === 10 || i === 15) this.tek(t, 0.28);
      if (b8 === 7 && i > 11) this.tek(t, 0.5 + (i - 11) * 0.12);
      this.riq(t, i % 4 === 2 ? 1 : 0.4);
      if (i === 4 || i === 12) this.clap(t, part % 2 || quiet ? 0.9 : 0.5);
      const [root, chord] = CHORDS[b8];
      if ([0, 3, 6, 8, 11].includes(i)) this.bass(t, root + key + (i === 6 ? 7 : i === 11 ? 12 : 0), sixteenth * 1.8);
      if (i % 4 === 2) for (const m of chord) this.tone(t, hz(m + key), 0.055, 0.13, { type: "sawtooth", cut: 2400 });
      const m = !quiet && Number.isInteger(e) && TUNES[(tune + (part === 2 ? 1 : 0)) % 2][b8][e];
      if (m) {
        this.oud(t, m + key, 0.42);
        if (part !== 1) this.oud(t + sixteenth, m + key, 0.17); // tremolo echo, the way an oud player fills
        if (part === 1) this.tone(t, hz(m + key + 12), 0.075, sixteenth * 2.1, { type: "square", cut: 3200, vibrato: 0.008, attack: 0.015 });
      }
    } else {
      const b4 = bar % 4;
      if (i === 0) this.dum(t, 0.55);
      if (i === 6 || i === 12) this.tek(t, 0.22);
      this.tock(t, i);
      if (i % 4 === 2) this.riq(t, 0.45);
      if (Number.isInteger(e)) {
        const low = SNEAK[b4][e], high = SNEAK_TOP[b4][e];
        if (low) { this.oud(t, low + key, 0.36); this.bass(t, low + key, 0.12, 0.45); }
        if (high && part % 2 === 0) this.oud(t, high + key, 0.2);
      }
    }
  }

  // ---- one-off effects ----
  roll(t, secs) {
    for (let s = 0; s < secs; s += 0.052) {
      const up = s / secs;
      this.hit(t + s, 1900 + 900 * up, 0.7, 0.25 + 1.1 * up * up, 0.075, "bandpass", this.fx);
    }
    for (let s = 0; s < secs; s += 0.21) this.tone(t + s, 73, 0.06 + 0.16 * (s / secs), 0.3, { to: this.fx, slide: 96 });
    this.tone(t, 660, 0.05, secs, { type: "sawtooth", to: this.fx, cut: 900, attack: secs * 0.8 });
  }
  crash(t) { this.hit(t, 5200, 0.3, 0.4, 1.5, "highpass", this.fx); this.tone(t, 50, 0.45, 0.5, { slide: 150, to: this.fx }); }
  fanfare(t) {
    const horn = (at, notes, len, v) => notes.forEach((m) => [-4, 5].forEach((cents) => this.tone(t + at, hz(m + cents / 100), v, len, { type: "sawtooth", to: this.fx, cut: 4200, attack: 0.02, vibrato: len > 0.5 ? 0.004 : 0 })));
    this.crash(t);
    horn(0, [62, 66], 0.13, 0.09); horn(0.15, [62, 66], 0.13, 0.09); horn(0.3, [66, 69], 0.13, 0.09);
    horn(0.45, [62, 66, 69, 74], 1.2, 0.075);
    this.crash(t + 0.45);
    for (let s = 0.5; s < 3.4; s += 0.035) if (Math.random() < 0.85) this.clap(t + s + Math.random() * 0.04, 0.3 * Math.min(1, (3.5 - s) / 1.6) * (0.5 + Math.random() * 0.5), this.fx);
  }
  pop(t) { this.tone(t, 740, 0.35, 0.16, { slide: 300, to: this.fx }); this.dumFx(t); }
  dumFx(t) { this.tone(t, 60, 0.6, 0.3, { slide: 150, to: this.fx }); }
  reaction(t, emoji) {
    if (emoji === "👏") for (const o of [0, 0.12, 0.23]) this.clap(t + o, 0.4, this.fx);
    else if (emoji === "🍅") { this.hit(t, 420, 0.8, 0.5, 0.18, "lowpass", this.fx); this.hit(t + 0.03, 900, 2, 0.25, 0.1, "bandpass", this.fx); }
    else if (emoji === "😂") for (let k = 0; k < 4; k++) this.tone(t + k * 0.09, 520 - k * 45, 0.12, 0.08, { type: "triangle", slide: 640 - k * 45, to: this.fx });
    else if (emoji === "😱") this.tone(t, 420, 0.1, 0.45, { type: "triangle", vibrato: 0.05, attack: 0.05, to: this.fx, slide: 900 });
    else this.tone(t, 500 + Math.random() * 400, 0.14, 0.1, { slide: 300, to: this.fx });
  }
}

/** Live wrapper: keeps the band in time and follows the game. */
export const sound = {
  on: false,
  mode: "party",
  style: "quiz",
  round: 0,
  level: 60,
  /** Returns true if the browser lets sound start; most need one tap first. */
  async enable() {
    this.ctx ??= new AudioContext();
    if (!this.band) { this.band = new Band(this.ctx); this.volume(this.level); }
    // Without a tap, resume() can stay pending for ever.
    await Promise.race([this.ctx.resume(), new Promise((r) => setTimeout(r, 400))]);
    if (this.ctx.state !== "running") return false;
    if (!this.on) {
      this.on = true;
      this.restart();
      setInterval(() => this.schedule(), 90);
    }
    return true;
  },
  restart() { this.n = 0; this.next = this.ctx.currentTime + 0.08; },
  play(mode, round = this.round, style = this.style) {
    if (mode === this.mode && round === this.round && style === this.style) return;
    this.mode = mode; this.round = round; this.style = style;
    if (this.on) { this.band.newBus(); this.restart(); }
  },
  volume(v) { this.level = v; this.band?.music.gain.setTargetAtTime((v / 100) ** 1.5 * 1.3, this.ctx.currentTime, 0.1); },
  schedule() {
    // Each question shifts key and speed a little, so an evening of it doesn't feel like one loop.
    const key = [0, 2, -2, 3, -3][this.round % 5], sixteenth = 15 / (STYLES[this.style] + (this.round % 3) * 3);
    const now = this.ctx.currentTime;
    if (this.next < now - 0.3) this.next = now + 0.05; // woke from sleep: don't cram in the missed notes
    while (this.next < now + 0.35) {
      if (this.level > 0) this.band.step(this.style, this.mode, this.n, this.next, sixteenth, key, this.round);
      this.n++;
      this.next += sixteenth;
    }
  },
  drum(secs) { if (this.on) this.band.roll(this.ctx.currentTime, secs); },
  pop() { if (this.on) this.band.pop(this.ctx.currentTime); },
  fanfare() { if (this.on) this.band.fanfare(this.ctx.currentTime); },
  reaction(e) {
    const now = performance.now();
    if (!this.on || now - (this.last ?? 0) < 90) return;
    this.last = now;
    this.band.reaction(this.ctx.currentTime, e);
  },
  /** A quick tour of one style: waiting, voting, drumroll, winner. Resolves when it ends or another starts. */
  async demo(style) {
    this.stop();
    const run = (this.tour = {});
    const pause = (secs) => new Promise((r) => { run.stop = r; setTimeout(r, secs * 1000); });
    const bars = (n) => (n * 240) / STYLES[style];
    if (!(await this.enable())) return;
    for (const [mode, secs] of [["party", bars(8)], ["sneaky", bars(4)], ["off", 2.4], ["win", 2.6], ["party", bars(4)]]) {
      if (this.tour !== run) return;
      if (mode === "off") this.drum(2.4);
      if (mode === "win") this.fanfare();
      this.play(mode, 0, style);
      await pause(secs);
    }
    if (this.tour === run) this.stop();
  },
  stop() {
    const run = this.tour;
    this.tour = null;
    this.play("off", 0);
    run?.stop?.();
  },
};
