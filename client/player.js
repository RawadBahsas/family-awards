import { $, $$, esc, count, pick, calm, avatar, finder, names, connect, hostControls, confetti } from "/common.js";
import { sound } from "/music.js";
import qrcode from "/qrcode.js";
import { prepare, share } from "/share.js";

const tv = document.body.classList.contains("tv");
const app = $("#app"), tabs = $("#tabs"), bar = $("#hostbar"), status = $("#status"), reactBar = $("#react");
const EMOJI = ["😂", "🔥", "👏", "😱", "🍅", "💃"];
let state, find, tab = "play", drawn = "", timers = [], revealing = null;

const CREDIT = `<p class="credit" dir="ltr">Music: “Happy Happy Game Show”, “Local Forecast - Elevator” and “Winner Winner!” by Kevin MacLeod (<a href="https://incompetech.com" target="_blank" rel="noopener">incompetech.com</a>), licensed under <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>; “<a href="https://archive.org/details/EgyptianMizmarAtWedding" target="_blank" rel="noopener">Egyptian Mizmar at Wedding</a>” by krezk, licensed under <a href="https://creativecommons.org/licenses/by-nc-sa/2.5/ca/" target="_blank" rel="noopener">CC BY-NC-SA 2.5 CA</a>. Trimmed, volume adjusted.</p>`;

// ---- the jokes ----
const TICKER = ["ممنوع الزعل", "القرار نهائي ولا يقبل النقاش", "الرشاوي بعد اللعبة", "لجنة التحكيم مو محايدة أبداً", "ممنوع الاتصال بمحامي", "الأصوات سرية، الوجوه لأ", "الخسران بيجلي الصحون"];
const VOTED = ["صوتك بالصندوق 🤫", "ولا كأنو شفنا شي 👀", "اختيار جريء 😏", "سرّك ببير 🕳️", "الله يستر عليك 🙈", "انكتب بالتاريخ 📜"];
const POKES = ["آخ!", "شو بدك؟", "صوّتولي!", "لا تدقّوني 😤", "أنا بريء!", "هيهيهي", "وين الأكل؟", "مين حكى عني؟", "أنا الأحلى"];
const WAITING = ["عم نعدّ الأصوات عالأصابع...", "مين يا ترى؟!", "امسكوا أعصابكم...", "لحظة الحقيقة..."];
const QUIPS = {
  all: ["إجماع عائلي! ولا حدا اعترض.", "بالإجماع. ما في مجال للاستئناف.", "كلكم متفقين؟ أول مرة بتصير!"],
  tie: ["تعادل! بدها خناقة.", "تعادل! اقسموا اللقب بالنص.", "تعادل! حلّوها بينكم برا."],
  close: ["عالشعرة! حدا يعيد العد.", "فرق صوت! في ريحة تزوير.", "كانت قريبة كتير!"],
  win: ["بلا منافس تقريباً.", "العيلة حكت كلمتها.", "مبروك… أو الله يعين.", "كنا عارفين من الأول."],
};
function quip(r) {
  const [first, second] = r.tally;
  const kind = r.winners.length > 1 ? "tie" : first.votes === r.total && r.total > 1 ? "all" : second && first.votes - second.votes === 1 ? "close" : "win";
  return pick(QUIPS[kind], r.id);
}

const net = connect(tv ? "tv" : "play", (s) => {
  const moved = state && (s.phase !== state.phase || s.round?.id !== state.round?.id);
  state = s;
  find = finder(s);
  document.title = s.title;
  if (moved) tab = "play";
  if (tv) {
    if (s.music !== sound.level) sound.volume(s.music);
    if (s.phase === "lobby") sound.play("party");
    if (s.phase === "voting") sound.play("sneaky");
    if (s.phase === "closed") sound.play("tense");
  }
  draw();
}, fly);

function qr() {
  const q = qrcode(0, "M");
  q.addData(location.origin);
  q.make();
  return `<div class="qr">${q.createSvgTag({ scalable: true, margin: 2 })}</div>`;
}
const wait = (ms, fn) => timers.push(setTimeout(fn, ms));
/** Results minus the one still being revealed, so the winners tab can't spoil it. */
const settled = () => state.results.filter((r) => r.id !== revealing);

// ---- drawing ----
function draw() {
  const roster = state.people.filter((p) => !p.gone).map((p) => [p.id, p.name, p.emoji, p.photo, p.nominee].join()).join("|");
  let key, view;
  if (tab === "winners") { key = `winners|${roster}|${JSON.stringify(settled())}`; view = winnersView; }
  else if (state.phase === "lobby") { key = `lobby|${roster}|${state.title}`; view = lobbyView; }
  else if (state.phase === "voting" || state.phase === "closed") { key = `vote|${state.round.id}|${state.round.text}|${roster}`; view = voteView; }
  else if (state.phase === "reveal") { key = `reveal|${state.round.id}|${state.at}`; view = revealView; }
  else { key = `awards|${state.at}`; view = awardsView; }

  if (key !== drawn) {
    const fresh = key.split("|")[0] !== drawn.split("|")[0] || key.startsWith("vote");
    timers.forEach(clearTimeout);
    timers = [];
    $$(".confetti, .fly").forEach((c) => c.remove());
    revealing = null;
    drawn = key;
    document.body.dataset.view = key.split("|")[0];
    document.body.dataset.hue = state.round ? state.round.id % 6 : 0;
    app.innerHTML = view();
    view.after?.();
    if (fresh) scrollTo(0, 0);
  }
  if (view === voteView) patchVote();
  drawDock(view);
}

function drawDock(view) {
  status.hidden = view !== voteView;
  if (!reactBar.innerHTML) reactBar.innerHTML = EMOJI.map((e) => `<button data-react="${e}" aria-label="ارمي ${e}">${e}</button>`).join("");
  reactBar.hidden = tv || view === voteView || view === winnersView;
  tabs.hidden = tv || !settled().length;
  $$("button", tabs).forEach((b) => b.toggleAttribute("aria-current", b.dataset.tab === tab));
  const host = state.host && !tv;
  bar.hidden = !host;
  if (!host) return;
  const [main] = hostControls(state);
  const waiting = state.phase === "voting" ? ` (${state.host.voted} من ${state.host.room})` : "";
  bar.innerHTML = (main ? `<button data-host>${main.label}${waiting}</button>` : "") + `<a href="/admin">غرفة التحكم</a>`;
}

const ticker = () => {
  const run = TICKER.map((t) => `<span>${t}</span>`).join("");
  return `<div class="ticker" aria-hidden="true"><div>${run}${run}</div></div>`;
};

function lobbyView() {
  const people = state.people.filter((p) => p.nominee && !p.gone);
  return `${ticker()}<div class="page lobby">
    <div class="hello">
      <h1 class="logo" dir="auto">${esc(state.title)}</h1>
      <p class="lead">${tv ? `صوّروا الكود، أو افتحوا <bdi dir="ltr"><b>${esc(location.host)}</b></bdi>` : "وصلتوا! أول سؤال بيطلع هون لحالو، بس تبلش اللعبة."}</p>
    </div>
    ${tv ? qr() : ""}
    <div class="crowd">${people.map((p, i) => `<button class="pal" data-poke style="--i:${i}">${avatar(p)}<b dir="auto">${esc(p.name)}</b></button>`).join("")}</div>
    ${CREDIT}
  </div>${soundButton()}`;
}

function voteView() {
  const r = state.round;
  const list = state.people.filter((p) => p.nominee && !p.gone);
  return `<div class="page vote">
    <div class="ask"><p class="num">السؤال ${r.n}</p>
      <h1 dir="auto">${esc(r.text)}</h1><span class="qe" aria-hidden="true">${esc(r.emoji)}</span></div>
    <div class="clock" hidden><i></i><b></b></div>
    <div class="ballots ${list.length > 12 ? "many" : ""}">${list.map((p, i) => `<button class="ballot" style="--i:${i}" data-vote="${p.id}" aria-pressed="false" ${tv ? "disabled" : ""}>${avatar(p)}<b dir="auto">${esc(p.name)}</b></button>`).join("")}</div>
  </div>${tv ? `<div class="corner">${qr()}<span dir="ltr">${esc(location.host)}</span></div>` : ""}${soundButton()}`;
}
function patchVote() {
  const open = state.phase === "voting";
  $(".vote").classList.toggle("shut", !open);
  $$("[data-vote]").forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.vote) === state.myVote)));
  status.innerHTML = !open ? "<b>سكّر الصندوق!</b><span>النتيجة جاية…</span>"
    : tv ? "<b>صوّتوا من موبايلاتكم!</b>"
    : state.myVote ? `<b>صوّتت لـ <bdi>${esc(find(state.myVote).name)}</bdi></b><span>${pick(VOTED, state.round.id + state.myVote)}</span>`
    : `<b>نقّي حدا واكبس عليه!</b>`;
  tick();
}
function tick() {
  const el = $(".clock");
  if (!el || !state) return;
  el.hidden = !state.endsAt;
  if (!state.endsAt) return;
  const left = Math.max(0, state.endsAt - net.now());
  el.classList.toggle("hurry", left < 6000);
  $("i", el).style.transform = `scaleX(${Math.min(1, left / Math.max(1, state.endsAt - state.at))})`;
  $("b", el).textContent = Math.ceil(left / 1000);
}
setInterval(tick, 250);

// ---- the reveal ----
function revealView() {
  const r = state.results.find((x) => x.id === state.round.id);
  if (!r) return "";
  const label = `<p class="prize" dir="auto">${esc(r.emoji)} ${esc(r.title)}</p>`;
  if (!r.total) return `<div class="page reveal done">${label}<h1>ولا حدا صوّت!</h1><p class="lead">جبناء. اللقب بيضل بلا صاحب.</p></div>`;
  const place = (n) => r.tally.filter((t) => t.place === n);
  const column = (n) => {
    const at = place(n);
    if (!at.length) return "";
    return `<div class="step p${n}" data-place="${n}">
      <div class="faces">${at.slice(0, 3).map((t) => avatar(find(t.p))).join("")}</div>
      <b dir="auto">${esc(at.length > 3 ? `${at.length} متعادلين` : names(find, at.map((t) => t.p)))}</b>
      <div class="block"><span>${n}</span><small>${count(at[0].votes, "vote")}${at.length > 1 ? " لكل حدا" : ""}</small></div>
    </div>`;
  };
  const rest = r.tally.filter((t) => t.place > 3 || place(t.place).length > 3);
  return `<div class="page reveal duel">
    <div class="who">
      <div class="drum"><div class="slot"></div><h1>${pick(WAITING, r.id)}</h1></div>
      <div class="name ${r.winners.length > 1 ? "tied" : ""}">${heroes(r.winners)}<h1 dir="auto">${esc(names(find, r.winners))}!</h1><p>${quip(r)}</p></div>
    </div>
    <div class="side">${label}
    <div class="podium">${column(2)}${column(1)}${column(3)}</div>
    ${rest.length ? `<ul class="rest">${rest.slice(0, tv ? 6 : 99).map((t) => `<li>${avatar(find(t.p), "s")}<span dir="auto">${esc(find(t.p).name)}</span><b>${count(t.votes, "vote")}</b></li>`).join("")}</ul>` : ""}</div>
  </div>${soundButton()}`;
}
/** Winners shown big: the whole photo, or their creature. */
const heroes = (ids, top = "") => `<div class="heroes">${ids.slice(0, 3).map((id) => {
  const p = find(id);
  return `<span class="hero">${top}${p.photo ? `<img src="/photo/${id}/full?v=${p.photo}" alt="">` : avatar(p)}</span>`;
}).join("")}</div>`;
/** Make each one as big as the space allows, keeping the photo's own shape. */
function fitHeroes() {
  $$(".heroes").forEach((box) => {
    const all = $$(".hero", box), room = box.clientWidth / all.length - 16;
    all.forEach((el) => {
      const img = $("img", el), shape = img && !el.querySelector(".av") && img.naturalWidth ? img.naturalWidth / img.naturalHeight : 1;
      const h = Math.max(0, Math.min(box.clientHeight, room / shape));
      el.style.height = `${h}px`;
      el.style.width = `${h * shape}px`;
      el.style.fontSize = `${h * 0.56}px`;
      if (img && !img.complete) img.onload = fitHeroes;
    });
  });
}
addEventListener("resize", fitHeroes);

/** Shuffle through faces like a slot machine until the winner is up. */
function shuffleFaces(box) {
  const people = state.people.filter((p) => p.nominee && !p.gone);
  let i = Math.floor(Math.random() * people.length);
  const spin = () => {
    if (!box.isConnected) return;
    i = (i + 1 + Math.floor(Math.random() * (people.length - 1))) % people.length || 0;
    box.innerHTML = avatar(people[i], "xl");
    wait(120, spin);
  };
  if (people.length) spin();
}
revealView.after = () => {
  const box = $(".reveal");
  const steps = $$(".step").sort((a, b) => b.dataset.place - a.dataset.place);
  if (!steps.length) return sound.play("party");
  fitHeroes();
  const gone = net.now() - state.at;
  const finish = () => {
    steps.forEach((s) => s.classList.add("up"));
    box.classList.add("done");
    $(".drum", box).remove();
    revealing = null;
  };
  if (calm || gone > 9000) { sound.play("party"); return finish(); }
  sound.play("off");
  revealing = state.round.id;
  shuffleFaces($(".slot", box));
  let t = 2400;
  sound.drum(2.4);
  steps.forEach((s, i) => {
    const last = i === steps.length - 1;
    if (last && i) { const from = t; wait(Math.max(0, from - 500 - gone), () => sound.drum(1.3)); t += 800; }
    wait(Math.max(0, t - gone), () => {
      s.classList.add("up");
      if (!last) return sound.pop();
      finish();
      sound.winner("zaffe");
      wait(40000, () => sound.play("party")); // in case the zaffe never reports its end
      confetti(state.round.emoji || "🎉");
      navigator.vibrate?.([60, 50, 160]);
      draw();
    });
    t += 1300;
  });
};

// ---- winners and awards ----
/** Phones only. The picture shows every result, so it waits until nothing is still being revealed. */
const shareButton = () => {
  if (tv || !state.results.length) return "";
  prepare(state);
  return `<button class="share" data-share>📤 ابعتوا النتايج عالواتساب</button>`;
};
const crown = `<svg class="crown" viewBox="0 0 64 44" aria-hidden="true"><path d="M8 34 3 8l15 11L32 2l14 17L61 8l-5 26z"/><rect x="8" y="37" width="48" height="6" rx="2"/></svg>`;
/** Everyone in order of titles, each with the questions they won. */
function board(rows) {
  return `<ol class="board">${rows.map((s) => `<li class="${s.wins ? "won" : ""}">
    <span class="rank">${s.rank}</span>${avatar(find(s.p), s.wins ? "" : "s")}
    <div><b dir="auto">${esc(find(s.p).name)}</b>${s.wins ? `<ul class="titles">${s.titles.map((t) => `<li dir="auto">${esc(t.emoji)} ${esc(t.title)}</li>`).join("")}</ul>` : ""}</div>
    <span class="wins">${count(s.wins, "title")}<small>${count(s.votes, "vote")}</small></span></li>`).join("")}</ol>`;
}
function winnersView() {
  const list = settled();
  const hiding = list.length !== state.results.length;
  return `<div class="page winners">
    <h1>قاعة المشاهير</h1>
    ${hiding ? "" : shareButton()}
    <div class="cols">${hiding ? "" : `<section><h2>مين ربح شو؟</h2>${board(state.awards.board)}</section>`}<section><h2>سؤال سؤال</h2>
    ${[...list].reverse().map((r) => `<details class="win"><summary>
        <span class="faces">${r.winners.slice(0, 3).map((p) => avatar(find(p), "s")).join("") || avatar({ id: 0, name: "?", emoji: "🤷" }, "s")}</span>
        <span><small dir="auto">${esc(r.emoji)} ${esc(r.title)}</small><b dir="auto">${esc(names(find, r.winners) || "ما حدا صوّت")}</b></span></summary>
        <ul class="bars">${r.tally.map((t) => `<li><span dir="auto">${esc(find(t.p).name)}</span><i style="--w:${t.votes / r.tally[0].votes}"></i><b>${t.votes}</b></li>`).join("")}</ul>
      </details>`).join("")}
    </section></div>
  </div>`;
}

const EXTRAS = {
  votes: (x) => ["🗳️", "حب الجماهير", `${count(x.n, "vote")} بكل اللعبة`],
  seconds: (x) => ["🥈", "لعنة المركز التاني", `${count(x.n, "time")} عالحافة وما زبطت`],
  range: (x) => ["🎭", "بكل عرس إلو قرص", `أصوات بـ ${count(x.n, "question")}`],
  closest: (x) => ["📸", "عالشعرة", x.n ? `الفرق ${count(x.n, "vote")} بس` : "تعادل كامل"],
  landslide: (x) => ["🌊", "اكتساح", `${x.n} من أصل ${count(x.total, "vote")}`],
};
function awardsView() {
  const a = state.awards;
  const champs = a.champions;
  const titled = a.board.filter((s) => s.wins);
  return `<div class="page awards">
    <div class="champ">
      <p class="lead">تاج العيلة بيروح لـ...</p>
      <div class="slot"></div>
      <div class="after">
        ${heroes(champs, crown)}
        <h1 dir="auto">${esc(names(find, champs) || "ولا حدا")}</h1>
        <p>${champs.length ? `${count(titled[0].wins, "title")} من أصل ${count(state.results.length, "question")}` : "ما حدا صوّت أصلاً."}</p>
        ${shareButton()}
      </div>
    </div>
    <div class="after cols">
      <section class="wide"><h2>مين ربح شو؟</h2>${board(a.board)}</section>
      ${a.extras.length ? `<section><h2>جوائز ترضية</h2><ul class="extras">${a.extras.map((x) => {
        const [emoji, label, detail] = EXTRAS[x.key](x);
        return `<li><span class="big-e">${emoji}</span><div><small>${label}</small><b dir="auto">${esc(names(find, x.people))}</b><p>${x.title ? `<bdi>${esc(x.title)}</bdi>: ` : ""}${detail}</p></div></li>`;
      }).join("")}</ul></section>` : ""}
    </div>
  </div>${soundButton()}`;
}
awardsView.after = () => {
  const box = $(".awards");
  const gone = net.now() - state.at;
  const finish = () => { box.classList.add("done"); $(".slot", box).remove(); fitHeroes(); };
  if (tv) wait(Math.max(0, 12000 - gone), glide);
  if (calm || gone > 6000) { sound.play("win"); return finish(); }
  sound.play("off");
  sound.drum(3.2);
  shuffleFaces($(".slot", box));
  wait(Math.max(0, 3200 - gone), () => { finish(); sound.winner("win"); confetti("👑"); });
};
/** Nobody can scroll the TV, so move through long results a screen at a time, then start again. */
function glide() {
  const end = document.documentElement.scrollHeight - innerHeight;
  scrollTo({ top: pageYOffset > end - 10 ? 0 : Math.min(end, pageYOffset + innerHeight * 0.7), behavior: "smooth" });
  wait(8000, glide);
}

// Only the TV plays sound: a roomful of phones drumming out of step is chaos.
const soundButton = () => (tv && !sound.on ? `<button class="soundbtn" data-sound>🔊 شغّلوا الموسيقى</button>` : "");

// ---- flying reactions ----
function fly(emoji) {
  if (tv) sound.reaction(emoji);
  if (calm || document.hidden || $$(".fly").length > 40 || state?.phase === "voting") return;
  const el = document.createElement("span");
  el.className = "fly";
  el.textContent = emoji;
  el.style.cssText = `left:${5 + Math.random() * 85}%;--x:${Math.random() * 120 - 60}px;--r:${Math.random() * 720 - 360}deg;--s:${0.8 + Math.random() * 0.9}`;
  setTimeout(() => el.remove(), 2500);
  document.body.append(el);
}

// Some TV browsers allow sound without a tap. On the rest, any tap or remote button will do.
if (tv) {
  sound.onstart = () => $$("[data-sound]").forEach((x) => x.remove());
  sound.ontrouble = (why) => $$("[data-sound]").forEach((x) => { x.textContent = `🔇 ما اشتغلت، جربوا كمان مرة (${why})`; });
  sound.enable();
  for (const type of ["click", "keydown"]) addEventListener(type, () => { if (!sound.on) sound.enable(true); });
}

// ---- taps ----
document.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b || !state) return;
  const d = b.dataset;
  if (d.vote) {
    if (state.phase !== "voting") return;
    navigator.vibrate?.(25);
    net.send({ t: "vote", id: Number(d.vote), round: state.round.id });
  } else if (d.react) net.send({ t: "react", e: d.react });
  else if ("share" in d) share(state);
  else if ("poke" in d) {
    b.dataset.say = pick(POKES, Math.random() * POKES.length);
    b.classList.remove("poked");
    void b.offsetWidth; // restart the jump
    b.classList.add("poked");
  } else if (d.tab) { tab = d.tab; draw(); scrollTo(0, 0); }
  else if ("host" in d) { b.disabled = true; net.send(hostControls(state)[0].send); }
});
