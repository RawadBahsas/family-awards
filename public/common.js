import { creature } from "/creatures.js";

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const WORDS = {
  vote: ["صوت واحد", "صوتين", "أصوات", "صوت"],
  title: ["لقب واحد", "لقبين", "ألقاب", "لقب"],
  question: ["سؤال واحد", "سؤالين", "أسئلة", "سؤال"],
  person: ["شخص واحد", "شخصين", "أشخاص", "شخص"],
  time: ["مرة وحدة", "مرتين", "مرات", "مرة"],
};
/** Arabic counting: one, two, 3 to 10, and 11 or more each take a different form. */
export function count(n, word) {
  const [one, two, few, many] = WORDS[word];
  if (n === 0) return `ولا ${many}`;
  if (n === 1) return one;
  if (n === 2) return two;
  return `${n} ${n % 100 >= 3 && n % 100 <= 10 ? few : many}`;
}
export const pick = (list, seed) => list[Math.abs(Math.floor(seed)) % list.length];
export const store = {
  get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* private mode */ } },
};
export const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

export function toast(text) {
  const el = $("#toast");
  el.textContent = text;
  el.classList.add("on");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove("on"), 3500);
}

// ---- people ----
/** A photo if there is one, then the host's emoji, then a cartoon creature. */
export function avatar(p, cls = "") {
  if (!p) return "";
  if (!p.photo && !p.emoji) return `<span class="av ${cls}" aria-hidden="true">${creature(p.id)}</span>`;
  const inner = p.photo ? `<img src="/photo/${p.id}?v=${p.photo}" alt="">` : `<span>${esc(p.emoji)}</span>`;
  return `<span class="av solid c${p.id % 8} ${cls}" aria-hidden="true">${inner}</span>`;
}
export const finder = (state) => {
  const map = new Map(state.people.map((p) => [p.id, p]));
  return (id) => map.get(id) ?? { id, name: "حدا", emoji: "👤" };
};
export const names = (find, ids) => {
  const n = ids.map((id) => find(id).name);
  return n.length < 2 ? n.join("") : `${n.slice(0, -1).join("، ")} و${n.at(-1)}`;
};

/** One random id per phone, so each phone gets one vote per question. */
let device = store.get("device");
function deviceId() {
  if (!device) store.set("device", (device = crypto.randomUUID()));
  return device;
}

// ---- live connection ----
/** Keeps one socket open, reconnecting when the phone wakes up or the network drops. */
export function connect(role, onState, onReact = () => {}) {
  let ws, retry = 0, timer, seen = 0;
  const api = {
    skew: 0,
    now: () => Date.now() + api.skew,
    send(m) {
      if (ws?.readyState === 1) { ws.send(JSON.stringify(m)); return true; }
      toast("عم نرجع نتصل. ثانية وجربوا.");
      return false;
    },
  };
  const open = () => {
    clearTimeout(timer);
    ws = new WebSocket(`${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/ws`);
    const mine = ws;
    seen = Date.now();
    ws.onopen = () => {
      retry = 0;
      ws.send(JSON.stringify({ t: "hello", role, me: deviceId(), token: store.get("token") }));
    };
    ws.onmessage = (e) => {
      seen = Date.now();
      if (e.data === "pong") return;
      const m = JSON.parse(e.data);
      if (m.t === "error") return toast(m.text);
      if (m.t === "react") return onReact(m.e);
      if (m.t === "token") return store.set("token", m.token);
      if (m.t === "state") {
        api.skew = m.now - Date.now();
        document.body.classList.remove("offline");
        onState(m);
      }
    };
    ws.onclose = () => {
      if (mine !== ws) return;
      document.body.classList.add("offline");
      timer = setTimeout(open, Math.min(8000, 400 * 2 ** retry++) + Math.random() * 300);
    };
  };
  const drop = () => { const old = ws; ws = null; old?.close(); open(); };
  setInterval(() => {
    if (ws?.readyState !== 1) return;
    if (Date.now() - seen > 45_000) drop(); else ws.send("ping");
  }, 20_000);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && (ws?.readyState !== 1 || Date.now() - seen > 30_000)) drop();
  });
  open();
  return api;
}

// ---- host controls, shared by the host desk and the host's own player screen ----
export function hostControls(state) {
  const next = nextQuestion(state);
  const ask = next && { label: state.results.length ? "السؤال اللي بعدو" : "يلا نبلش!", send: { t: "ask", id: next.id } };
  const awards = { label: "الجوائز النهائية", send: { t: "awards" } };
  const reveal = { label: "اكشفوا النتيجة", send: { t: "reveal" } };
  switch (state.phase) {
    case "voting": return [reveal, { label: "سكّر التصويت", send: { t: "close" } }];
    case "closed": return [reveal, { label: "افتح التصويت", send: { t: "reopen" } }];
    case "awards": return [{ label: "ارجع للبداية", send: { t: "lobby" } }];
    default: return [ask, state.results.length && awards].filter(Boolean);
  }
}
/** The next unplayed question after the current one, wrapping round to any that were skipped. */
export function nextQuestion(state) {
  const { questions, questionId } = state.host;
  const from = questions.findIndex((q) => q.id === questionId) + 1;
  return [...questions.slice(from), ...questions.slice(0, from)].find((q) => !q.played && q.id !== questionId) ?? null;
}

// ---- noise and confetti ----
let audio;
export const sound = {
  on: false,
  enable() { audio ??= new AudioContext(); audio.resume(); this.on = true; },
  note(freq, at, len, type = "triangle", vol = 0.2) {
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, audio.currentTime + at);
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + at + len);
    o.connect(g).connect(audio.destination);
    o.start(audio.currentTime + at); o.stop(audio.currentTime + at + len);
  },
  drum(secs) {
    if (!this.on) return;
    for (let t = 0; t < secs; t += 0.055) this.note(90 + Math.random() * 25, t, 0.07, "square", 0.02 + 0.07 * (t / secs));
  },
  pop() { if (this.on) this.note(440, 0, 0.25); },
  fanfare() { if (this.on) [[523, 0], [659, 0.13], [784, 0.26], [1047, 0.4]].forEach(([f, t]) => this.note(f, t, t === 0.4 ? 1.1 : 0.22, "triangle", 0.25)); },
};

/** Confetti cannons from both sides, with a few of the question's own emoji mixed in. */
export function confetti(emoji = "🎉") {
  if (calm) return;
  const c = document.createElement("canvas");
  c.className = "confetti";
  c.width = innerWidth; c.height = innerHeight;
  document.body.append(c);
  const g = c.getContext("2d");
  const colours = ["#ffb81c", "#ff6f52", "#4fc3a1", "#86b3ff", "#f59ac4", "#c9e04f"];
  const bits = Array.from({ length: 150 }, (_, i) => ({
    x: innerWidth * (i % 2), y: innerHeight * 0.55, s: 5 + Math.random() * 7, a: Math.random() * 6, f: colours[i % 6], e: i % 7 === 0,
    vx: (i % 2 ? -1 : 1) * Math.random() * innerWidth * 0.95, vy: -innerHeight * (0.5 + Math.random() * 0.75),
  }));
  let last = performance.now();
  const start = last;
  requestAnimationFrame(function tick(now) {
    const dt = Math.min(0.04, (now - last) / 1000);
    last = now;
    g.clearRect(0, 0, c.width, c.height);
    for (const b of bits) {
      b.vy += innerHeight * 0.95 * dt; b.vx *= 1 - 1.1 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += 5 * dt;
      g.save(); g.translate(b.x, b.y); g.rotate(b.a); g.fillStyle = b.f;
      if (b.e) { g.font = `${b.s * 3.2}px sans-serif`; g.fillText(emoji, -b.s * 1.6, b.s); } else g.fillRect(-b.s / 2, -b.s / 4, b.s, b.s / 2);
       g.restore();
    }
    if (now - start < 4500) requestAnimationFrame(tick); else c.remove();
  });
}
