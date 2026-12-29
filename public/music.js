// The TV's sound: recorded music (see public/audio and the credits in README.md) plus synthesised effects.

const TRACKS = {
  show: { src: "/audio/show.mp3?v=3", gain: 1 }, // the background music, voting included; the file itself is half as loud as the zaffe (10 dB lower)
  zaffe: { src: "/audio/zaffe.mp3?v=2", gain: 1, restart: true }, // each winner until the next question, and the final awards
};
// Which track each moment of the game gets, and how loud. "off" leaves room for the drumroll.
const MODES = { party: ["show", 1], tense: ["show", 0.45], zaffe: ["zaffe", 1], off: [null, 0] };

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

/**
 * The music is one plain <audio> element that changes track, and nothing else: TVs often have a single media
 * player, need a real tap or remote press before it starts, and may go silent if it's routed through Web Audio.
 * The effects use Web Audio, and the music doesn't depend on them.
 */
export const sound = {
  on: false, // true once music has really started
  mode: "party",
  level: 60,
  blobs: {},
  onstart() {},
  log() {}, // the TV page writes these down
  ontrouble() {},

  /** Call straight from a tap or key press: older browsers refuse play() if anything is awaited first. */
  enable(tapped = false) {
    try {
      this.ctx ??= new AudioContext();
      this.effects ??= new Effects(this.ctx);
      this.ctx.resume?.()?.catch(() => {});
    } catch (e) { console.warn("No sound effects:", e.message); }
    this.tapped = tapped;
    this.el ??= this.player();
    if (this.on) return this.apply();
    const name = MODES[this.mode][0] ?? "show";
    if (this.track !== name) this.use(name);
    this.el.volume = this.loudness();
    this.start();
    clearTimeout(this.watch);
    if (tapped) this.watch = setTimeout(() => { if (!this.on) this.trouble(`waiting ${this.el.networkState}/${this.el.readyState}`); }, 8000);
  },
  player() {
    const el = new Audio();
    el.addEventListener("playing", () => {
      if (this.on) return;
      this.on = true;
      clearTimeout(this.watch);
      this.onstart();
      this.apply();
      this.preload();
    });
    for (const type of ["playing", "waiting", "stalled", "pause", "ended"]) el.addEventListener(type, () => this.log(type, this.where()));
    setInterval(() => this.check(), 1000);
    el.addEventListener("ended", () => {
      el.currentTime = 0; // players that can't loop by themselves stop at the end instead
      this.start();
    });
    el.addEventListener("error", async () => {
      const name = this.track, code = el.error?.code;
      this.log("error", `${code} ${this.where()}`);
      if (this.fromMemory) return this.stream(); // some TVs can only play from an address
      if (this.blobs[name]) return this.trouble(`error ${code}`);
      // Some players can't stream it: hand over the whole file instead.
      try {
        this.blobs[name] = URL.createObjectURL(await (await fetch(TRACKS[name].src)).blob());
        if (this.track !== name) return;
        this.streamOnly = false;
        this.use(name);
        if (!this.on || this.loudness()) this.start();
      } catch { this.trouble(`download, error ${code}`); }
    });
    return el;
  },
  free: false, // true once the photos are in, so the connection has room
  /** Once the photos are in, bring both songs into memory, one after the other, so that they can't stop to load. */
  async preload() {
    if (!this.on || !this.free || this.preloaded) return;
    this.preloaded = true;
    for (const name of ["zaffe", "show"]) {
      if (this.blobs[name]) continue;
      try {
        const r = await fetch(TRACKS[name].src);
        if (!r.ok) throw new Error(r.status);
        this.blobs[name] = URL.createObjectURL(await r.blob());
        this.log("in memory", name);
      } catch (e) { this.log("download failed", `${name} ${e.message}`); }
    }
  },
  use(name) {
    this.track = name;
    this.fromMemory = !this.streamOnly && !!this.blobs[name];
    this.el.loop = true;
    this.el.src = this.fromMemory ? this.blobs[name] : TRACKS[name].src;
    this.stuck = 0;
  },
  /** This player can't play from memory: go back to addresses for good. */
  stream() {
    this.streamOnly = true;
    this.use(this.track);
    this.start();
  },
  where() { return `${this.track}${this.fromMemory ? " (memory)" : ""} at ${this.el.currentTime.toFixed(1)}`; },
  /** Every second: if music should be heard but isn't moving, get it going again. */
  check() {
    const el = this.el;
    if (!this.on || !this.loudness() || MODES[this.mode][0] !== this.track) return;
    if (!el.paused && el.currentTime !== this.last) { this.last = el.currentTime; this.stuck = 0; return; }
    this.stuck++;
    if (el.paused && this.stuck === 2) { this.log("restart", this.where()); this.start(); }
    if (this.stuck < (this.fromMemory ? 3 : 5)) return;
    this.log("stuck", this.where());
    if (this.fromMemory) return this.stream();
    this.use(this.track);
    this.stuck = -5; // a slow connection needs longer than this to recover
    this.start();
  },
  start() {
    this.el.play()?.catch((e) => { this.log("refused", `${e.name} ${this.where()}`); if (e.name !== "AbortError" && e.name !== "NotSupportedError") this.trouble(e.name); });
  },
  trouble(why) {
    console.warn("Music:", why);
    if (this.tapped && !this.on) this.ontrouble(why);
  },
  loudness() {
    const [name, loud] = MODES[this.mode];
    return name ? Math.min(1, (this.level / 100) ** 1.5 * TRACKS[name].gain * loud) : 0;
  },
  /** Slide the volume to v over about a third of a second. */
  ramp(v, then) {
    clearInterval(this.sliding);
    const el = this.el, from = el.volume;
    let n = 0;
    this.sliding = setInterval(() => {
      n++;
      el.volume = Math.max(0, Math.min(1, from + (v - from) * (n / 8)));
      if (n < 8) return;
      clearInterval(this.sliding);
      then?.();
    }, 40);
  },
  play(mode) {
    if (mode === this.mode) return;
    this.mode = mode;
    if (this.on) this.apply();
  },
  /** Make the player match the current mode and volume. */
  apply() {
    const el = this.el, [name] = MODES[this.mode], v = this.loudness();
    if (!v) return this.ramp(0, () => el.pause());
    if (this.track === name) {
      if (el.paused) {
        if (TRACKS[name].restart) el.currentTime = 0;
        this.start();
      }
      return this.ramp(v);
    }
    const swap = () => { this.use(name); el.volume = v; this.start(); };
    if (el.paused) { clearInterval(this.sliding); swap(); } else this.ramp(0, swap);
  },
  volume(v) { this.level = v; if (this.on) this.apply(); },

  effect(run) { if (this.on && this.effects && (this.ctx.state ?? "running") === "running") run(this.effects, this.ctx.currentTime); },
  drum(secs) { this.effect((fx, t) => fx.roll(t, secs)); },
  pop() { this.effect((fx, t) => fx.pop(t)); },
  winner() { this.play("zaffe"); this.effect((fx, t) => fx.cheer(t)); },
  reaction(e) {
    const now = performance.now();
    if (now - (this.reacted ?? 0) < 90) return;
    this.reacted = now;
    this.effect((fx, t) => fx.reaction(t, e));
  },
  /** A short tour for the host's phone: background, drumroll, winner. */
  async demo() {
    const run = (this.tour = {});
    this.mode = "party";
    this.enable(true);
    for (const [mode, secs] of [["party", 14], ["off", 2.4], ["zaffe", 12]]) {
      if (this.tour !== run) return;
      if (mode === "off") this.drum(2.4);
      if (mode === "zaffe") this.winner(); else this.play(mode);
      await new Promise((r) => { run.next = r; setTimeout(r, secs * 1000); });
    }
    if (this.tour === run) this.stop();
  },
  stop() { const run = this.tour; this.tour = null; this.play("off"); run?.next?.(); },
};
