import { $, $$, esc, plural, calm, avatar, finder, names, connect, hostControls, sound, confetti } from "/common.js";
import qrcode from "/qrcode.js";

const tv = document.body.classList.contains("tv");
const app = $("#app"), tabs = $("#tabs"), bar = $("#hostbar");
let state, find, tab = "play", drawn = "", timers = [], revealing = null;

const net = connect(tv ? "tv" : "play", (s) => {
  const moved = state && (s.phase !== state.phase || s.round?.id !== state.round?.id);
  state = s;
  find = finder(s);
  document.title = s.title;
  if (moved) tab = "play";
  draw();
});

const joinUrl = location.host;
function qr() {
  const q = qrcode(0, "M");
  q.addData(location.origin);
  q.make();
  return `<div class="qr">${q.createSvgTag({ scalable: true, margin: 2 })}</div>`;
}
const wait = (ms, fn) => timers.push(setTimeout(fn, ms));
/** Results minus the one still being revealed, so the Winners tab can't spoil it. */
const settled = () => state.results.filter((r) => r.id !== revealing);

// ---- drawing ----
function draw() {
  const active = state.people.filter((p) => !p.gone);
  const roster = active.map((p) => [p.id, p.name, p.emoji, p.photo, p.nominee].join()).join("|");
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
    $$(".confetti").forEach((c) => c.remove());
    revealing = null;
    drawn = key;
    document.body.dataset.view = key.split("|")[0];
    document.body.dataset.hue = state.round ? state.round.id % 6 : 0;
    app.innerHTML = view();
    view.after?.();
    if (fresh) scrollTo(0, 0);
  }
  if (view === voteView) patchVote();
  if (view === lobbyView) patchLobby();
  drawChrome();
}

function drawChrome() {
  tabs.hidden = tv || !settled().length;
  $$("button", tabs).forEach((b) => b.toggleAttribute("aria-current", b.dataset.tab === tab));
  const host = state.host && !tv;
  bar.hidden = !host;
  if (!host) return;
  const waiting = state.phase === "voting" ? ` (${state.voted} in)` : "";
  bar.innerHTML = hostControls(state).slice(0, 1).map((c, i) => `<button data-host="${i}">${c.label}${waiting}</button>`).join("") + `<a href="/admin">Host desk</a>`;
}

function lobbyView() {
  const people = state.people.filter((p) => p.nominee && !p.gone);
  return `<div class="page lobby">
    <div>
      <h1 dir="auto">${esc(state.title)}</h1>
      <p class="lead">${tv ? `Scan to join, or open <b>${esc(joinUrl)}</b>` : "You're in! The first question will pop up here when the game starts."}</p>
      <p class="sub"><b class="room"></b></p>
      <div class="crowd">${people.map((p) => `<figure>${avatar(p)}<figcaption dir="auto">${esc(p.name)}</figcaption></figure>`).join("")}</div>
    </div>
    ${tv ? qr() : ""}
  </div>${soundButton()}`;
}
function patchLobby() { $(".room").textContent = `${plural(state.room, "player")} here`; }

function voteView() {
  const r = state.round;
  const list = state.people.filter((p) => p.nominee && !p.gone);
  return `<div class="page vote">
    <div class="ask"><p class="num">Question ${r.n}</p>
      <h1 dir="auto"><span class="qe">${esc(r.emoji)}</span> ${esc(r.text)}</h1></div>
    <div class="clock" hidden><i></i><b></b></div>
    <div class="ballots ${list.length > 12 ? "many" : ""}">${list.map((p) => `<button class="ballot" data-vote="${p.id}" aria-pressed="false" ${tv ? "disabled" : ""}>${avatar(p)}<b dir="auto">${esc(p.name)}</b></button>`).join("")}</div>
    <p class="status" role="status"></p>
  </div>${tv ? `<div class="corner">${qr()}<span>${esc(joinUrl)}</span></div>` : ""}${soundButton()}`;
}
function patchVote() {
  const open = state.phase === "voting";
  $(".vote").classList.toggle("shut", !open);
  $$("[data-vote]").forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.vote) === state.myVote)));
  const count = `${state.voted} of ${state.room} voted`;
  $(".status").innerHTML = !open ? "<b>Voting is closed.</b> The winner is coming up."
    : tv ? `<b>${count}</b>`
    : state.myVote ? `<b>You voted for <bdi>${esc(find(state.myVote).name)}</bdi>.</b> ${count}` : `<b>Tap a name to vote.</b> ${count}`;
  tick();
}
function tick() {
  const el = $(".clock");
  if (!el || !state) return;
  el.hidden = !state.endsAt;
  if (!state.endsAt) return;
  const left = Math.max(0, state.endsAt - net.now());
  $("i", el).style.transform = `scaleX(${Math.min(1, left / Math.max(1, state.endsAt - state.at))})`;
  $("b", el).textContent = `${Math.ceil(left / 1000)}s`;
}
setInterval(tick, 250);

// ---- the reveal ----
function revealView() {
  const r = state.results.find((x) => x.id === state.round.id);
  if (!r) return "";
  if (!r.total) return `<div class="page reveal"><p class="lead">${esc(r.emoji)} ${esc(r.title)}</p><h1>Nobody voted!</h1><p>This title stays up for grabs.</p></div>`;
  const place = (n) => r.tally.filter((t) => t.place === n);
  const column = (n) => {
    const at = place(n);
    if (!at.length) return "";
    return `<div class="step p${n}" data-place="${n}">
      <div class="faces">${at.slice(0, 3).map((t) => avatar(find(t.p))).join("")}</div>
      <b dir="auto">${esc(at.length > 3 ? `${at.length}-way tie` : names(find, at.map((t) => t.p)))}</b>
      <div class="block"><span>${n}</span><small>${plural(at[0].votes, "vote")}${at.length > 1 ? " each" : ""}</small></div>
    </div>`;
  };
  const rest = r.tally.filter((t) => t.place > 3 || place(t.place).length > 3);
  return `<div class="page reveal">
    <p class="lead" dir="auto">${esc(r.emoji)} ${esc(r.title)}</p>
    <h1 class="who"><span class="drum">The votes are in...</span><span class="name" dir="auto">${esc(names(find, r.winners))}${r.winners.length > 1 ? "" : "!"}</span></h1>
    <p class="sub">${r.winners.length > 1 ? "It's a tie. They share the title." : r.winners.length && r.tally[0].votes === r.total && r.total > 1 ? "Every single vote." : `${plural(r.tally[0].votes, "vote")} out of ${r.total}`}</p>
    <div class="podium">${column(2)}${column(1)}${column(3)}</div>
    ${rest.length ? `<ul class="rest">${rest.map((t) => `<li>${avatar(find(t.p), "s")}<span dir="auto">${esc(find(t.p).name)}</span><b>${t.votes}</b></li>`).join("")}</ul>` : ""}
  </div>${soundButton()}`;
}
revealView.after = () => {
  const box = $(".reveal");
  const steps = $$(".step").sort((a, b) => b.dataset.place - a.dataset.place);
  if (!steps.length) return;
  const gone = net.now() - state.at;
  const finish = () => {
    steps.forEach((s) => s.classList.add("up"));
    box.classList.add("done");
    revealing = null;
  };
  if (calm || gone > 9000) return finish();
  revealing = state.round.id;
  let t = 2200;
  sound.drum(2.2);
  steps.forEach((s, i) => {
    const last = i === steps.length - 1;
    if (last && i) { const from = t; wait(Math.max(0, from - 500 - gone), () => sound.drum(1.3)); t += 800; }
    wait(Math.max(0, t - gone), () => {
      s.classList.add("up");
      if (!last) return sound.pop();
      finish();
      sound.fanfare();
      confetti();
      draw();
    });
    t += 1300;
  });
};

// ---- winners and awards ----
const crown = `<svg class="crown" viewBox="0 0 64 44" aria-hidden="true"><path d="M8 34 3 8l15 11L32 2l14 17L61 8l-5 26z"/><rect x="8" y="37" width="48" height="6" rx="2"/></svg>`;
function board(rows) {
  return `<ol class="board">${rows.map((s) => `<li>
    <span class="rank">${s.rank}</span>${avatar(find(s.p), "s")}<b dir="auto">${esc(find(s.p).name)}</b>
    <span class="wins">${plural(s.wins, "win")}<small>${plural(s.votes, "vote")}</small></span></li>`).join("")}</ol>`;
}
function winnersView() {
  const list = settled();
  const hiding = list.length !== state.results.length;
  return `<div class="page winners">
    <h1>Winners so far</h1>
    <div class="cols"><section>
    ${[...list].reverse().map((r) => `<details class="win"><summary>
        <span class="faces">${r.winners.slice(0, 3).map((p) => avatar(find(p), "s")).join("") || avatar({ id: 0, name: "?", emoji: "🤷" }, "s")}</span>
        <span><small dir="auto">${esc(r.emoji)} ${esc(r.title)}</small><b dir="auto">${esc(names(find, r.winners) || "No votes")}</b></span></summary>
        <ul class="bars">${r.tally.map((t) => `<li><span dir="auto">${esc(find(t.p).name)}</span><i style="--w:${t.votes / r.tally[0].votes}"></i><b>${t.votes}</b></li>`).join("")}</ul>
      </details>`).join("")}
    </section>${hiding ? "" : `<section><h2>Most titles</h2>${board(state.awards.board)}</section>`}</div>
  </div>`;
}

function awardsView() {
  const a = state.awards;
  const champs = a.champions;
  const titled = a.board.filter((s) => s.wins);
  const chips = (s) => s.titles.map((t) => `<li dir="auto">${esc(t.emoji)} ${esc(t.title)}</li>`).join("");
  return `<div class="page awards">
    <div class="champ">
      <p class="lead">And the family champion is…</p>
      <div class="after">
        <div class="faces">${champs.slice(0, 3).map((p) => `<span class="crowned">${crown}${avatar(find(p), "xl")}</span>`).join("")}</div>
        <h1 dir="auto">${esc(names(find, champs) || "Nobody yet")}</h1>
        <p>${champs.length ? `${plural(titled[0].wins, "title")} out of ${plural(state.results.length, "question")}` : "No votes were cast."}</p>
      </div>
    </div>
    <div class="after cols">
      <section><h2>Most titles</h2>${board(a.board)}</section>
      ${a.extras.length ? `<section><h2>Special mentions</h2><ul class="extras">${a.extras.map((x) => `<li><span class="big-e">${x.emoji}</span><div><small>${x.label}</small><b dir="auto">${esc(names(find, x.people))}</b><p>${x.title ? `<bdi>${esc(x.title)}</bdi><br>` : ""}${esc(x.detail)}</p></div></li>`).join("")}</ul></section>` : ""}
      ${titled.length ? `<section class="cabinet"><h2>Trophy cabinet</h2><ul>${titled.map((s) => `<li>${avatar(find(s.p))}<div><b dir="auto">${esc(find(s.p).name)}</b><ul class="titles">${chips(s)}</ul></div></li>`).join("")}</ul></section>` : ""}
    </div>
  </div>${soundButton()}`;
}
awardsView.after = () => {
  const box = $(".awards");
  const gone = net.now() - state.at;
  if (tv) wait(Math.max(0, 12000 - gone), glide);
  if (calm || gone > 6000) return box.classList.add("done");
  sound.drum(2.8);
  wait(Math.max(0, 2800 - gone), () => { box.classList.add("done"); sound.fanfare(); confetti(); });
};

/** Nobody can scroll the TV, so pan slowly through long results. */
function glide() {
  const down = scrollY < 10;
  scrollTo({ top: down ? document.body.scrollHeight : 0, behavior: "smooth" });
  wait(12000, glide);
}

// Only the TV plays sound: a roomful of phones drumming out of step is chaos.
const soundButton = () => (tv && !sound.on ? `<button class="soundbtn" data-sound>Turn on sound</button>` : "");

// ---- taps ----
document.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b || !state) return;
  const d = b.dataset;
  if (d.vote) { if (state.phase === "voting") net.send({ t: "vote", id: Number(d.vote), round: state.round.id }); }
  else if (d.tab) { tab = d.tab; draw(); scrollTo(0, 0); }
  else if (d.host) { b.disabled = true; net.send(hostControls(state)[d.host].send); }
  else if ("sound" in d) { sound.enable(); sound.pop(); $$("[data-sound]").forEach((x) => x.remove()); }
});
