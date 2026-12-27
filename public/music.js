// The TV's sound: recorded music (see public/audio and the credits in README.md) plus synthesised effects.

const TRACKS = {
  show: { src: "/audio/show.mp3", gain: 1 }, // lobby and between questions
  think: { src: "/audio/think.mp3", gain: 1.2 }, // while people vote
  win: { src: "/audio/win.mp3", gain: 1, restart: true }, // winners and the final awards
};
// Which track each moment of the game gets, and how loud. "off" leaves room for the drumroll.
const MODES = { party: ["show", 1], sneaky: ["think", 1], tense: ["think", 0.45], win: ["win", 1], off: [null, 0] };

/** Drumroll, crash, applause and reaction noises. */
class Effects {
  constructor(ctx) {
    this.ctx = ctx;
    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const limit = ctx.createDynamicsCompressor();
    limit.threshold.value = -12;
    limit.connect(ctx.destination);
    this.fx = this.gain(0.72, limit);
  }
  gain(v, to) { const g = this.ctx.createGain(); g.gain.value = v; g.connect(to); return g; }
  env(g, t, peak, len) { g.gain.setValueAtTime(peak, t); g.gain.exponentialRampToValueAtTime(0.0008, t + len); }
  hit(t, freq, q, vol, len, type = "bandpass", to = this.fx) {
    const s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.gain(0, to);
    s.buffer = this.noise;
    f.type = type; f.frequency.value = freq; f.Q.value = q;
    this.env(g, t, vol, len);
    s.connect(f).connect(g);
    s.start(t, Math.random() * 1.5, len + 0.05);
  }
  tone(t, freq, vol, len, { type = "sine", to = this.fx, slide = 0, cut = 0, vibrato = 0, attack = 0 } = {}) {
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
  clap(t, v = 1, to = this.fx) { for (const o of [0, 0.011, 0.024]) this.hit(t + o, 1500 + Math.random() * 500, 1.1, 0.34 * v, o ? 0.11 : 0.02, "bandpass", to); }
  roll(t, secs) {
    for (let s = 0; s < secs; s += 0.052) {
      const up = s / secs;
      this.hit(t + s, 1900 + 900 * up, 0.7, 0.25 + 1.1 * up * up, 0.075, "bandpass", this.fx);
    }
    for (let s = 0; s < secs; s += 0.21) this.tone(t + s, 73, 0.06 + 0.16 * (s / secs), 0.3, { to: this.fx, slide: 96 });
    this.tone(t, 660, 0.05, secs, { type: "sawtooth", to: this.fx, cut: 900, attack: secs * 0.8 });
  }
  crash(t) { this.hit(t, 5200, 0.3, 0.4, 1.5, "highpass", this.fx); this.tone(t, 50, 0.45, 0.5, { slide: 150, to: this.fx }); }
  /** The winner is up: a crash and a round of applause over the winner song. */
  cheer(t) {
    this.crash(t);
    for (let s = 0.1; s < 3.6; s += 0.035) if (Math.random() < 0.85) this.clap(t + s + Math.random() * 0.04, 0.3 * Math.min(1, (3.7 - s) / 1.6) * (0.5 + Math.random() * 0.5));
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

export const sound = {
  on: false,
  mode: "party",
  level: 60,
  tracks: {},
  /** Returns true if the browser lets sound start; most need one tap first. */
  async enable() {
    this.ctx ??= new AudioContext();
    this.effects ??= new Effects(this.ctx);
    // Without a tap, resume() can stay pending for ever.
    await Promise.race([this.ctx.resume?.(), new Promise((r) => setTimeout(r, 400))]);
    if ((this.ctx.state ?? "running") !== "running") return false;
    if (!this.on) { this.on = true; this.apply(); }
    return true;
  },
  /** Load a track once, whole, so it loops and restarts without waiting for the network. */
  load(name) {
    return (this.tracks[name] ??= (async () => {
      const res = await fetch(TRACKS[name].src);
      if (!res.ok) throw new Error(`Couldn't load ${TRACKS[name].src}`);
      const el = new Audio(URL.createObjectURL(await res.blob()));
      el.loop = true;
      const gain = this.ctx.createGain();
      gain.gain.value = 0;
      this.ctx.createMediaElementSource(el).connect(gain).connect(this.ctx.destination);
      return { el, gain };
    })().catch((e) => { delete this.tracks[name]; throw e; }));
  },
  play(mode) {
    if (mode === this.mode) return;
    this.mode = mode;
    if (this.on) this.apply(true);
  },
  /** Bring the current mode's track up and fade the others out. */
  async apply(changed = false) {
    const mode = this.mode, [name, loud] = MODES[mode];
    for (const other of Object.keys(this.tracks)) if (other !== name) this.fade(other);
    if (name) {
      const track = await this.load(name).catch((e) => console.warn(e.message));
      if (!track || this.mode !== mode) return; // the game moved on while it loaded
      if (changed && TRACKS[name].restart && track.el.currentTime) track.el.currentTime = 0;
      const v = (this.level / 100) ** 1.5 * TRACKS[name].gain * loud;
      track.gain.gain.setTargetAtTime(v, this.ctx.currentTime, 0.12);
      clearTimeout(track.pause);
      if (v > 0) await track.el.play()?.catch(() => {}); else track.el.pause();
    }
    for (const other of Object.keys(TRACKS)) this.load(other).catch(() => {}); // have the rest ready
  },
  async fade(name) {
    const track = await this.tracks[name]?.catch(() => null);
    if (!track || MODES[this.mode][0] === name) return;
    track.gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.12);
    clearTimeout(track.pause);
    track.pause = setTimeout(() => track.el.pause(), 700);
  },
  volume(v) { this.level = v; if (this.on) this.apply(); },
  drum(secs) { if (this.on) this.effects.roll(this.ctx.currentTime, secs); },
  pop() { if (this.on) this.effects.pop(this.ctx.currentTime); },
  winner() { this.play("win"); if (this.on) this.effects.cheer(this.ctx.currentTime); },
  reaction(e) {
    const now = performance.now();
    if (!this.on || now - (this.last ?? 0) < 90) return;
    this.last = now;
    this.effects.reaction(this.ctx.currentTime, e);
  },
  /** A short tour for the host's phone: waiting, voting, drumroll, winner. */
  async demo() {
    const run = (this.tour = {});
    this.mode = "off";
    if (!(await this.enable())) return;
    await Promise.all(Object.keys(TRACKS).map((n) => this.load(n))).catch(() => {});
    for (const [mode, secs] of [["party", 14], ["sneaky", 10], ["off", 2.4], ["win", 12]]) {
      if (this.tour !== run) return;
      if (mode === "off") this.drum(2.4);
      if (mode === "win") this.winner(); else this.play(mode);
      await new Promise((r) => { run.next = r; setTimeout(r, secs * 1000); });
    }
    if (this.tour === run) this.stop();
  },
  stop() { const run = this.tour; this.tour = null; this.play("off"); run?.next?.(); },
};
