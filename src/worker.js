import { DurableObject } from "cloudflare:workers";
import { SEED_PEOPLE, SEED_QUESTIONS, QUESTIONS_VERSION } from "./seed.js";
import { scoreRound, computeAwards } from "./stats.js";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/audio/")) return audio(request, env);
    if (url.pathname === "/ws") {
      if (request.headers.get("Upgrade") !== "websocket") return new Response("Expected a WebSocket", { status: 426 });
      const origin = request.headers.get("Origin");
      if (origin && new URL(origin).host !== url.host) return new Response("Wrong origin", { status: 403 });
    } else if (url.pathname === "/tv-report") {
      const origin = request.headers.get("Origin");
      if (request.method === "POST" && origin && new URL(origin).host !== url.host) return new Response("Wrong origin", { status: 403 });
    } else if (url.pathname !== "/photos" && !/^\/photo\/\d+$/.test(url.pathname)) {
      return new Response("Not found", { status: 404 });
    }
    // One family, one game: every visitor talks to the same object.
    return env.GAME.get(env.GAME.idFromName("family")).fetch(request);
  },
};

/** TV media players ask for a file in pieces, which static assets don't support on their own. */
async function audio(request, env) {
  const file = await env.ASSETS.fetch(new URL(request.url));
  if (!file.ok) return file;
  const headers = { "Content-Type": "audio/mpeg", "Accept-Ranges": "bytes", "Cache-Control": "public, max-age=86400" };
  const body = await file.arrayBuffer(), size = body.byteLength;
  const [, a, b] = request.headers.get("Range")?.match(/^bytes=(\d*)-(\d*)$/) ?? [];
  if (!a && !b) return new Response(body, { headers });
  const from = a ? Number(a) : Math.max(0, size - Number(b));
  const to = a && b ? Math.min(Number(b), size - 1) : size - 1;
  if (from > to) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
  return new Response(body.slice(from, to + 1), { status: 206, headers: { ...headers, "Content-Range": `bytes ${from}-${to}/${size}` } });
}

const DEFAULT_SETTINGS = { title: "جوائز العيلة", timer: 0, music: 60 };
const IDLE = { phase: "lobby", roundId: null, endsAt: null, at: 0 };
const MIN_PIN = 6;
const MAX_TRIES = 5;
const LOCK_MS = 5 * 60_000;
const REACTIONS = ["😂", "🔥", "👏", "😱", "🍅", "💃"];
const LEADING_EMOJI = /^(\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier}|\u200D\p{Extended_Pictographic})*)\s*/u;

const clean = (v, max) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);
const hash = async (s) =>
  [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))]
    .map((b) => b.toString(16).padStart(2, "0")).join("");

// "[26/12, 22:35] Name: " or "26/12/2026, 22:35 - Name: ", as WhatsApp adds when messages are copied.
const CHAT_STAMP = /^\u200e?(?:\[\d[^\]]*\]\s*|\d{1,2}\/\d{1,2}\/\d{2,4},[^-]{4,12}-\s*)[^:]{1,40}:\s*/;

/** Split pasted text into { emoji, text } lines, dropping chat stamps, list numbering and bullets. */
function parseLines(raw, max) {
  return String(raw ?? "").slice(0, 50_000).split("\n")
    .map((line) => clean(line, max + 100).replace(CHAT_STAMP, "").replace(/^(?:\d+[.)]|[-*•])\s*/, ""))
    .map((line) => {
      const m = line.match(LEADING_EMOJI);
      return { emoji: m ? m[1] : "", text: (m ? line.slice(m[0].length) : line).slice(0, max) };
    })
    .filter((l) => l.text).slice(0, 300);
}

export class Game extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT);
      CREATE TABLE IF NOT EXISTS people (
        id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, emoji TEXT NOT NULL DEFAULT '',
        nominee INTEGER NOT NULL DEFAULT 1, photo TEXT, photo_v INTEGER NOT NULL DEFAULT 0, gone INTEGER NOT NULL DEFAULT 0);
      CREATE TABLE IF NOT EXISTS questions (
        id INTEGER PRIMARY KEY AUTOINCREMENT, text TEXT NOT NULL, emoji TEXT NOT NULL DEFAULT '');
      CREATE TABLE IF NOT EXISTS rounds (
        id INTEGER PRIMARY KEY AUTOINCREMENT, question_id INTEGER NOT NULL, text TEXT NOT NULL, emoji TEXT NOT NULL,
        revealed INTEGER NOT NULL DEFAULT 0);
      CREATE TABLE IF NOT EXISTS votes (
        round_id INTEGER NOT NULL, voter TEXT NOT NULL, nominee INTEGER NOT NULL, PRIMARY KEY (round_id, voter));
      CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY);
    `);
    // Where a question comes in the game. Questions without a place come last, in the order they were added.
    if (!this.rows("SELECT 1 FROM pragma_table_info('questions') WHERE name = 'pos'").length) this.sql.exec("ALTER TABLE questions ADD COLUMN pos INTEGER");
    if (this.get("questionsVersion") !== QUESTIONS_VERSION) {
      // Runs once per version. Finished results keep their own copy of the question, so they survive.
      ctx.storage.transactionSync(() => {
        this.sql.exec("DELETE FROM questions");
        for (const [emoji, text] of SEED_QUESTIONS) this.sql.exec("INSERT INTO questions (text, emoji) VALUES (?, ?)", text, emoji);
        this.set("questionsVersion", QUESTIONS_VERSION);
      });
    }
    if (!this.get("emptyBankFilled")) {
      // Runs once: the live question list was found empty on 27 Dec 2026. A list with anything in it is left alone.
      ctx.storage.transactionSync(() => {
        if (!this.rows("SELECT 1 FROM questions LIMIT 1").length) this.restoreQuestions();
        this.set("emptyBankFilled", true);
      });
    }
    if (this.get("questionsMixed") !== 2) {
      // Runs once per number: put the live questions in SEED_QUESTIONS order. One the host has reworded is recognised by its emoji.
      ctx.storage.transactionSync(() => {
        const live = this.rows("SELECT id, text, emoji FROM questions ORDER BY id");
        SEED_QUESTIONS.forEach(([emoji, text], i) => {
          const q = live.find((x) => x.text === text) ?? live.find((x) => x.emoji === emoji && !SEED_QUESTIONS.some((s) => s[1] === x.text));
          if (!q) return;
          live.splice(live.indexOf(q), 1);
          this.sql.exec("UPDATE questions SET pos = ? WHERE id = ?", i + 1, q.id);
        });
        this.set("questionsMixed", 2);
      });
    }
    if (!this.get("peopleV2")) {
      // Runs once: make the family list exactly SEED_PEOPLE. Anyone already on it keeps their photo.
      ctx.storage.transactionSync(() => {
        const current = this.rows("SELECT id, name FROM people WHERE gone = 0");
        for (const p of current) if (!SEED_PEOPLE.includes(p.name)) this.sql.exec("UPDATE people SET gone = 1 WHERE id = ?", p.id);
        for (const name of SEED_PEOPLE) if (!current.some((p) => p.name === name)) this.sql.exec("INSERT INTO people (name) VALUES (?)", name);
        this.set("peopleV2", true);
      });
    }
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
  }

  // ---- storage helpers ----
  rows(q, ...args) { return this.sql.exec(q, ...args).toArray(); }
  get(key) { const r = this.rows("SELECT value FROM meta WHERE key = ?", key)[0]; return r ? JSON.parse(r.value) : null; }
  set(key, value) { this.sql.exec("INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)", key, JSON.stringify(value)); }
  /** Bring back the list as it was before "delete all", or the built-in one if there is no copy. */
  restoreQuestions() {
    const list = this.get("deletedQuestions") ?? SEED_QUESTIONS.map(([emoji, text], i) => ({ emoji, text, pos: i + 1 }));
    for (const q of list) {
      if (q.id) this.sql.exec("INSERT OR IGNORE INTO questions (id, text, emoji, pos) VALUES (?, ?, ?, ?)", q.id, q.text, q.emoji, q.pos ?? null);
      else this.sql.exec("INSERT INTO questions (text, emoji, pos) VALUES (?, ?, ?)", q.text, q.emoji, q.pos ?? null);
    }
  }
  get stage() { return this.get("stage") ?? IDLE; }
  get settings() {
    const saved = { ...DEFAULT_SETTINGS, ...this.get("settings") };
    // The first version's English default, saved by games that opened Setup back then.
    if (saved.title === "The Family Awards") saved.title = DEFAULT_SETTINGS.title;
    return saved;
  }

  // ---- connections ----
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === "/tv-report") {
      // How the page ran on the real TV (frame rate, music hiccups). The last 60 notes, nothing about people.
      if (request.method !== "POST") return Response.json(this.get("tvReports") ?? []);
      const text = await request.text();
      if (text.length > 8000) return new Response("Too long", { status: 413 });
      try {
        const report = JSON.parse(text);
        this.set("tvReports", [...(this.get("tvReports") ?? []), { at: new Date().toISOString(), ...report }].slice(-60));
      } catch { return new Response("Not JSON", { status: 400 }); }
      return new Response(null, { status: 204 });
    }
    if (url.pathname === "/photos") {
      // Every small photo in one download: 21 separate ones took minutes to arrive on a real TV.
      const all = Object.fromEntries(this.rows("SELECT id, photo FROM people WHERE photo IS NOT NULL").map((p) => [p.id, p.photo]));
      return Response.json(all, { headers: { "Cache-Control": "private, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" } });
    }
    if (url.pathname.startsWith("/photo/")) {
      const row = this.rows("SELECT photo FROM people WHERE id = ?", Number(url.pathname.slice(7)))[0];
      if (!row?.photo) return new Response("Not found", { status: 404 });
      const bytes = Uint8Array.from(atob(row.photo), (c) => c.charCodeAt(0));
      return new Response(bytes, {
        headers: { "Content-Type": "image/jpeg", "Cache-Control": "private, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" },
      });
    }
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ me: null, playing: false, admin: false, ip: request.headers.get("CF-Connecting-IP") ?? "local" });
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, raw) {
    if (typeof raw !== "string" || raw.length > 400_000) return;
    let m;
    try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== "object") return;
    try {
      await this.handle(ws, m);
    } catch (e) {
      if (!(e instanceof Oops)) console.error(e);
      this.send(ws, { t: "error", text: e instanceof Oops ? e.message : "صار شي غلط. جربوا مرة تانية." });
    }
  }
  webSocketClose(ws) { this.broadcast(ws); }
  webSocketError(ws) { this.broadcast(ws); }

  async alarm() {
    const s = this.stage;
    if (s.phase === "voting" && s.endsAt && Date.now() >= s.endsAt - 50) {
      this.set("stage", { ...s, phase: "closed" });
      this.broadcast();
    }
  }

  // ---- messages ----
  async handle(ws, m) {
    const att = ws.deserializeAttachment();
    const attach = (patch) => ws.serializeAttachment({ ...att, ...patch });

    switch (m.t) {
      case "hello": {
        // A random id kept on each phone: enough for one vote per phone, and nothing about who is holding it.
        const me = /^[\w-]{16,64}$/.test(m.me) ? m.me : null;
        const admin = !!m.token && !!this.rows("SELECT 1 FROM sessions WHERE token = ?", String(m.token))[0];
        attach({ me, playing: m.role === "play", admin });
        return this.broadcast();
      }
      case "vote": return this.vote(att.playing && att.me, Number(m.id), Number(m.round));
      case "react": {
        // Emoji thrown on screen. Never during voting, and at most a few a second from each phone.
        const now = Date.now();
        if (!REACTIONS.includes(m.e) || this.stage.phase === "voting" || now - (att.thrown ?? 0) < 200) return;
        attach({ thrown: now });
        for (const s of this.ctx.getWebSockets()) this.send(s, { t: "react", e: m.e });
        return;
      }
      case "pin": {
        const token = await this.login(att.ip, String(m.pin ?? ""));
        attach({ admin: true });
        this.send(ws, { t: "token", token });
        return this.broadcast();
      }
      case "logout": {
        this.sql.exec("DELETE FROM sessions WHERE token = ?", String(m.token ?? ""));
        attach({ admin: false });
        return this.broadcast();
      }
    }
    if (!att.admin) throw new Oops("لازم تدخلوا الرقم السري أول.");
    await this.command(m);
    this.broadcast();
  }

  person(id) { return this.rows("SELECT id, nominee FROM people WHERE id = ? AND gone = 0", Number(id) || 0)[0]; }

  vote(me, nominee, roundId) {
    const s = this.stage;
    if (!me) throw new Oops("حدّثوا الصفحة لتقدروا تصوتوا.");
    if (s.phase !== "voting" || s.roundId !== roundId || (s.endsAt && Date.now() > s.endsAt)) throw new Oops("راحت عليكم! سكّر التصويت.");
    if (!this.person(nominee)?.nominee) throw new Oops("هالشخص مو عاللائحة.");
    this.sql.exec("INSERT OR REPLACE INTO votes (round_id, voter, nominee) VALUES (?, ?, ?)", roundId, me, nominee);
    this.broadcast();
  }

  async login(ip, pin) {
    const now = Date.now();
    const fails = this.get("fails") ?? {};
    for (const k of Object.keys(fails)) if (fails[k].until < now) delete fails[k];
    if (fails[ip]?.n >= MAX_TRIES) throw new Oops("محاولات كتير غلط. استنوا خمس دقايق وجربوا.");

    const stored = this.get("pin");
    if (!this.env.ADMIN_PIN && !stored) {
      await this.savePin(pin); // The first person to open /admin becomes the host.
    } else {
      const ok = this.env.ADMIN_PIN
        ? (await hash(pin)) === (await hash(String(this.env.ADMIN_PIN)))
        : (await hash(stored.salt + pin)) === stored.hash;
      if (!ok) {
        fails[ip] = { n: (fails[ip]?.n ?? 0) + 1, until: now + LOCK_MS };
        this.set("fails", fails);
        throw new Oops("الرقم السري غلط.");
      }
    }
    delete fails[ip];
    this.set("fails", fails);
    const token = crypto.randomUUID();
    this.sql.exec("INSERT INTO sessions (token) VALUES (?)", token);
    return token;
  }

  async savePin(pin) {
    if (pin.length < MIN_PIN) throw new Oops(`الرقم السري لازم يكون ${MIN_PIN} خانات أو أكتر.`);
    const salt = crypto.randomUUID();
    this.set("pin", { salt, hash: await hash(salt + pin) });
  }

  // ---- host commands ----
  async command(m) {
    const s = this.stage;
    const id = Number(m.id) || 0;
    const stage = (patch) => this.set("stage", { ...IDLE, at: Date.now(), ...patch });
    const need = (...phases) => { if (!phases.includes(s.phase)) throw new Oops("اللعبة سبقتكم لمرحلة تانية."); };

    switch (m.t) {
      case "ask": {
        const q = this.rows("SELECT * FROM questions WHERE id = ?", id)[0];
        if (!q) throw new Oops("هالسؤال انحذف.");
        if (!this.rows("SELECT 1 FROM people WHERE nominee = 1 AND gone = 0 LIMIT 1").length) throw new Oops("ضيفوا أفراد العيلة أول.");
        this.dropOpenRound();
        for (const r of this.rows("SELECT id FROM rounds WHERE question_id = ?", id)) this.dropRound(r.id);
        const round = this.rows("INSERT INTO rounds (question_id, text, emoji) VALUES (?, ?, ?) RETURNING id", id, q.text, q.emoji)[0];
        const secs = this.settings.timer;
        const endsAt = secs ? Date.now() + secs * 1000 : null;
        stage({ phase: "voting", roundId: round.id, endsAt });
        if (endsAt) await this.ctx.storage.setAlarm(endsAt);
        else await this.ctx.storage.deleteAlarm();
        return;
      }
      case "close": need("voting"); return stage({ phase: "closed", roundId: s.roundId });
      case "reopen": need("closed"); return stage({ phase: "voting", roundId: s.roundId });
      case "reveal":
        need("voting", "closed");
        this.sql.exec("UPDATE rounds SET revealed = 1 WHERE id = ?", s.roundId);
        this.cache = null;
        return stage({ phase: "reveal", roundId: s.roundId });
      case "lobby": this.dropOpenRound(); return stage({});
      case "awards":
        this.dropOpenRound();
        if (!this.results().length) throw new Oops("العبوا سؤال واحد عالأقل.");
        return stage({ phase: "awards" });
      case "reset":
        this.sql.exec("DELETE FROM votes");
        this.sql.exec("DELETE FROM rounds");
        this.sql.exec("DELETE FROM people WHERE gone = 1");
        this.cache = null;
        return stage({});

      case "settings": {
        const next = this.settings;
        if ("title" in m) next.title = clean(m.title, 40) || DEFAULT_SETTINGS.title;
        if ("timer" in m) next.timer = Math.min(600, Math.max(0, Math.floor(Number(m.timer)) || 0));
        if ("music" in m) next.music = Math.min(100, Math.max(0, Math.floor(Number(m.music)) || 0));
        return this.set("settings", next);
      }
      case "setpin":
        if (this.env.ADMIN_PIN) throw new Oops("الرقم السري محطوط بـ Cloudflare، غيّروه من هناك.");
        return this.savePin(String(m.pin ?? ""));

      case "addPeople": {
        const taken = new Set(this.rows("SELECT name FROM people WHERE gone = 0").map((p) => p.name.toLowerCase()));
        for (const { emoji, text } of parseLines(m.text, 24)) {
          if (taken.has(text.toLowerCase())) continue;
          taken.add(text.toLowerCase());
          this.sql.exec("INSERT INTO people (name, emoji) VALUES (?, ?)", text, emoji);
        }
        return;
      }
      case "savePerson": {
        const name = clean(m.name, 24);
        if (!name) throw new Oops("لازم اسم.");
        this.sql.exec("UPDATE people SET name = ?, emoji = ?, nominee = ? WHERE id = ?", name, clean(m.emoji, 16), m.nominee ? 1 : 0, id);
        if (m.photo === null) this.sql.exec("UPDATE people SET photo = NULL, photo_v = 0 WHERE id = ?", id);
        else if (m.photo) {
          // JPEG only ("/9j/" is the JPEG signature in base64).
          if (!/^\/9j\/[A-Za-z0-9+/]+=*$/.test(m.photo)) throw new Oops("هالصورة ما زبطت.");
          this.sql.exec("UPDATE people SET photo = ?, photo_v = ? WHERE id = ?", m.photo, Date.now(), id);
        }
        if (!m.nominee && !this.rows("SELECT revealed FROM rounds WHERE id = ?", s.roundId)[0]?.revealed) this.sql.exec("DELETE FROM votes WHERE round_id = ? AND nominee = ?", s.roundId, id);
        return;
      }
      case "deletePerson":
        // Kept as "gone" so finished questions still show their name.
        this.sql.exec("UPDATE people SET gone = 1 WHERE id = ?", id);
        if (s.phase === "voting" || s.phase === "closed") this.sql.exec("DELETE FROM votes WHERE round_id = ? AND nominee = ?", s.roundId, id);
        return;

      case "addQuestions":
        for (const { emoji, text } of parseLines(m.text, 160)) this.sql.exec("INSERT INTO questions (text, emoji) VALUES (?, ?)", text, emoji);
        return;
      case "orderQuestions": {
        const ids = [...new Set(Array.isArray(m.ids) ? m.ids.slice(0, 1000).map(Number) : [])];
        ids.forEach((q, i) => this.sql.exec("UPDATE questions SET pos = ? WHERE id = ?", i + 1, q || 0));
        return;
      }
      case "saveQuestion": {
        const text = clean(m.text, 160);
        if (!text) throw new Oops("السؤال فاضي.");
        this.sql.exec("UPDATE questions SET text = ?, emoji = ? WHERE id = ?", text, clean(m.emoji, 16), id);
        this.sql.exec("UPDATE rounds SET text = ?, emoji = ? WHERE question_id = ?", text, clean(m.emoji, 16), id);
        this.cache = null;
        return;
      }
      case "deleteQuestion": this.sql.exec("DELETE FROM questions WHERE id = ?", id); return;
      case "clearQuestions": {
        const all = this.rows("SELECT id, text, emoji, pos FROM questions ORDER BY id");
        if (all.length) this.set("deletedQuestions", all);
        this.sql.exec("DELETE FROM questions");
        return;
      }
      case "restoreQuestions":
        if (!this.rows("SELECT 1 FROM questions LIMIT 1").length) this.restoreQuestions();
        return;
    }
    throw new Oops("أمر مو معروف.");
  }

  dropRound(id) {
    this.sql.exec("DELETE FROM votes WHERE round_id = ?", id);
    this.sql.exec("DELETE FROM rounds WHERE id = ?", id);
    this.cache = null;
  }
  /** A question that was never revealed goes back in the bank as unplayed. */
  dropOpenRound() {
    for (const r of this.rows("SELECT id FROM rounds WHERE revealed = 0")) this.dropRound(r.id);
  }

  // ---- views ----
  results() {
    if (this.cache) return this.cache;
    const rounds = this.rows("SELECT id, text, emoji FROM rounds WHERE revealed = 1 ORDER BY id").map((r) => ({ ...r, votes: {} }));
    const byId = new Map(rounds.map((r) => [r.id, r]));
    for (const v of this.rows("SELECT round_id, nominee, COUNT(*) AS n FROM votes GROUP BY round_id, nominee")) {
      const r = byId.get(v.round_id);
      if (r) r.votes[v.nominee] = v.n;
    }
    return (this.cache = rounds.map(scoreRound));
  }

  send(ws, data) { try { ws.send(typeof data === "string" ? data : JSON.stringify(data)); } catch { /* socket already closing */ } }

  /** Send everyone a fresh picture of the game. Individual votes never leave the server. */
  broadcast(leaving) {
    const sockets = this.ctx.getWebSockets().filter((w) => w !== leaving).map((ws) => ({ ws, ...ws.deserializeAttachment() }));
    const s = this.stage;
    const round = s.roundId ? this.rows("SELECT * FROM rounds WHERE id = ?", s.roundId)[0] : null;
    const live = s.phase === "voting" || s.phase === "closed";
    const votes = live ? new Map(this.rows("SELECT voter, nominee FROM votes WHERE round_id = ?", s.roundId).map((v) => [v.voter, v.nominee])) : new Map();
    const results = this.results();
    const settings = this.settings;
    const base = {
      t: "state",
      now: Date.now(),
      title: settings.title,
      music: settings.music,
      phase: s.phase,
      at: s.at,
      endsAt: s.phase === "voting" ? s.endsAt : null,
      round: round && { id: round.id, text: round.text, emoji: round.emoji, n: this.rows("SELECT COUNT(*) AS n FROM rounds WHERE id <= ?", round.id)[0].n },
      people: this.rows("SELECT id, name, emoji, nominee, photo_v, gone FROM people ORDER BY id")
        .map((p) => ({ id: p.id, name: p.name, emoji: p.emoji, nominee: !!p.nominee, photo: p.photo_v, gone: !!p.gone })),
      results,
      awards: computeAwards(results),
    };
    const hostOnly = {
      // How many are here and how many have voted is for the host alone.
      voted: votes.size,
      room: new Set([...sockets.filter((c) => c.playing && c.me).map((c) => c.me), ...votes.keys()]).size,
      settings,
      pinFixed: !!this.env.ADMIN_PIN,
      questions: this.rows("SELECT q.id, q.text, q.emoji, EXISTS (SELECT 1 FROM rounds r WHERE r.question_id = q.id AND r.revealed = 1) AS played FROM questions q ORDER BY q.pos IS NULL, q.pos, q.id"),
      questionId: round?.question_id ?? null,
    };
    const setup = !this.env.ADMIN_PIN && !this.get("pin");
    for (const c of sockets) {
      this.send(c.ws, { ...base, myVote: votes.get(c.me) ?? null, setup, host: c.admin ? hostOnly : null });
    }
  }
}

class Oops extends Error {}
