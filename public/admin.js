import { $, $$, esc, plural, store, toast, avatar, finder, connect, hostControls, nextQuestion } from "/common.js";
import qrcode from "/qrcode.js";

let state, find;
const drawn = {};
const dlg = $("#dlg");
/** Redraw a block only when its content changed, so nothing jumps while the host is scrolling. */
const paint = (id, html) => { if (drawn[id] !== html) { drawn[id] = html; $(id).innerHTML = html; } };

const net = connect("desk", (s) => {
  state = s;
  find = finder(s);
  $("#login").hidden = !!s.host;
  $("#desk").hidden = !s.host;
  if (!s.host) {
    $("#pintitle").textContent = s.setup ? "Choose your host PIN" : "Host desk";
    $("#pinhelp").textContent = s.setup ? "You're the first one here. This PIN lets you run the game, so keep it to yourself. Use at least 6 characters." : "Enter your PIN to run the game.";
    return;
  }
  drawControl(); drawQuestions(); drawFamily(); drawSettings();
});

function drawControl() {
  const s = state;
  const next = nextQuestion(s);
  const r = s.round;
  const head = {
    lobby: "In the lobby", voting: "Voting is open", closed: "Voting is closed", reveal: "Winner revealed", awards: "Final awards are showing",
  }[s.phase];
  let body = "";
  if (s.phase === "voting" || s.phase === "closed") {
    body = `<h1 dir="auto">${esc(r.emoji)} ${esc(r.text)}</h1><p>${!s.room ? "Nobody has the game open yet." : s.voted === s.room ? `Everyone has voted (${s.voted}).` : `${s.voted} of ${s.room} have voted.`}</p>`;
  } else if (s.phase === "awards") body = `<h1>That's a wrap</h1>`;
  else body = next ? `<h1 dir="auto"><small>Up next</small> ${esc(next.emoji)} ${esc(next.text)}</h1>` : `<h1>Every question has been played</h1>`;
  const [main, ...others] = hostControls(s);
  paint("#control", `<p class="phase ${s.phase}">${head}<span>${plural(s.room, "player")} here</span></p>${body}
    <div class="btns">${main ? `<button class="big" data-ctl="0">${main.label}</button>` : ""}
    ${others.map((c, i) => `<button class="quiet" data-ctl="${i + 1}">${c.label}</button>`).join("")}
    ${s.phase === "lobby" ? "" : s.phase === "awards" ? "" : `<button class="quiet" data-lobby>${s.phase === "reveal" ? "Lobby" : "Cancel question"}</button>`}
    <a class="btn quiet" href="/">Vote too</a></div>`);
}

function drawQuestions() {
  const { questions, questionId } = state.host;
  const live = state.phase === "voting" || state.phase === "closed";
  paint("#qlist", questions.map((q) => `<li class="${q.played ? "played" : ""} ${live && q.id === questionId ? "live" : ""}">
    <button class="text" data-editq="${q.id}" dir="auto">${esc(q.emoji)} ${esc(q.text)}${q.played ? "<small>Played</small>" : ""}</button>
    <button data-ask="${q.id}" ${live && q.id === questionId ? "disabled" : ""}>${live && q.id === questionId ? "Live" : q.played ? "Replay" : "Ask"}</button></li>`).join("")
    + (questions.length ? `<li class="foot"><button class="link" data-clearq>Delete all questions</button></li>` : `<li class="foot">No questions yet. Paste your list above.</li>`));
}

function drawFamily() {
  const people = state.people.filter((p) => !p.gone);
  paint("#plist", people.map((p) => `<li><button class="text person" data-editp="${p.id}">${avatar(p, "s")}<span dir="auto">${esc(p.name)}${p.nominee ? "" : "<small>Hidden from voting</small>"}</span></button>
    <button class="quiet" data-editp="${p.id}">Edit</button></li>`).join("") || `<li class="foot">Nobody yet. Add your family above.</li>`);
}

function drawSettings() {
  const form = $("#setform"), key = JSON.stringify(state.host.settings);
  if (drawn.settings !== key) {
    drawn.settings = key;
    form.title.value = state.host.settings.title;
    form.timer.value = String(state.host.settings.timer);
  }
  $("#newpin").hidden = state.host.pinFixed;
  if (!$("#qr").innerHTML) {
    const q = qrcode(0, "M");
    q.addData(location.origin); q.make();
    $("#qr").innerHTML = q.createSvgTag({ scalable: true, margin: 2 });
    $("#joinurl").textContent = location.host;
  }
}

// ---- dialogs ----
function ask(title, text, yes, onYes) {
  dlg.innerHTML = `<form method="dialog"><h2>${esc(title)}</h2><p>${esc(text)}</p><div class="btns"><button value="yes" class="danger">${esc(yes)}</button><button value="" class="quiet">Keep it</button></div></form>`;
  dlg.onclose = () => { if (dlg.returnValue === "yes") onYes(); };
  dlg.returnValue = "";
  dlg.showModal();
}
function editQuestion(q) {
  dlg.innerHTML = `<form method="dialog"><h2>Edit question</h2>
    <label>Emoji <input name="emoji" value="${esc(q.emoji)}" maxlength="16"></label>
    <label>Question <textarea name="text" rows="3" maxlength="160" dir="auto">${esc(q.text)}</textarea></label>
    <div class="btns"><button value="save">Save</button><button value="" class="quiet">Cancel</button><button value="del" class="danger">Delete</button></div></form>`;
  dlg.onclose = () => {
    const f = $("form", dlg);
    if (dlg.returnValue === "save") net.send({ t: "saveQuestion", id: q.id, text: f.text.value, emoji: f.emoji.value });
    if (dlg.returnValue === "del") net.send({ t: "deleteQuestion", id: q.id });
  };
  dlg.returnValue = "";
  dlg.showModal();
}
function editPerson(p) {
  let photo; // undefined: unchanged, null: removed, string: new JPEG
  dlg.innerHTML = `<form method="dialog"><h2>Edit family member</h2>
    <div class="photo"><span id="pv">${avatar(p, "xl")}</span><div class="btns"><label class="btn quiet">Choose photo<input type="file" accept="image/*" hidden></label><button type="button" class="quiet" data-nophoto ${p.photo ? "" : "hidden"}>Remove photo</button></div></div>
    <label>Name <input name="name" value="${esc(p.name)}" maxlength="24" dir="auto"></label>
    <label>Emoji, used when there is no photo <input name="emoji" value="${esc(p.emoji)}" maxlength="16"></label>
    <label class="check"><input type="checkbox" name="nominee" ${p.nominee ? "checked" : ""}> People can vote for them</label>
    <div class="btns"><button value="save">Save</button><button value="" class="quiet">Cancel</button><button value="del" class="danger">Remove</button></div></form>`;
  $("input[type=file]", dlg).onchange = async (e) => {
    try {
      photo = await shrink(e.target.files[0]);
      $("#pv").innerHTML = `<span class="av xl"><img src="data:image/jpeg;base64,${photo}" alt=""></span>`;
      $("[data-nophoto]", dlg).hidden = false;
    } catch { toast("That file couldn't be opened as a photo."); }
  };
  $("[data-nophoto]", dlg).onclick = (e) => { photo = null; e.target.hidden = true; $("#pv").innerHTML = avatar({ ...p, photo: 0 }, "xl"); };
  dlg.onclose = () => {
    const f = $("form", dlg);
    if (dlg.returnValue === "save") net.send({ t: "savePerson", id: p.id, name: f.name.value, emoji: f.emoji.value, nominee: f.nominee.checked, photo });
    if (dlg.returnValue === "del") net.send({ t: "deletePerson", id: p.id });
  };
  dlg.returnValue = "";
  dlg.showModal();
}
/** Centre-crop to a small square JPEG in the browser, so uploads stay tiny. */
async function shrink(file) {
  const img = await createImageBitmap(file);
  const side = Math.min(img.width, img.height), c = document.createElement("canvas");
  c.width = c.height = 320;
  c.getContext("2d").drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 320, 320);
  return c.toDataURL("image/jpeg", 0.85).split(",")[1];
}

// ---- events ----
document.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b || !state) return;
  const d = b.dataset;
  if (d.sec) {
    $$("#sections button").forEach((x) => x.toggleAttribute("aria-current", x === b));
    for (const id of ["questions", "family", "settings"]) $(`#${id}`).hidden = id !== d.sec;
  } else if (d.ctl) net.send(hostControls(state)[d.ctl].send);
  else if ("lobby" in d) {
    if (state.phase === "reveal" || !state.voted) net.send({ t: "lobby" });
    else ask("Cancel this question?", "The votes so far are thrown away and it goes back in the list.", "Cancel question", () => net.send({ t: "lobby" }));
  } else if (d.ask) {
    const id = Number(d.ask), q = state.host.questions.find((x) => x.id === id);
    const go = () => { net.send({ t: "ask", id }); scrollTo({ top: 0, behavior: "smooth" }); };
    if (q.played) ask("Play this one again?", "Its earlier result will be replaced.", "Play again", go);
    else if ((state.phase === "voting" || state.phase === "closed") && state.voted) ask("Skip the current question?", "It hasn't been revealed, so its votes will be thrown away.", "Skip it", go);
    else go();
  } else if (d.editq) editQuestion(state.host.questions.find((q) => q.id === Number(d.editq)));
  else if (d.editp) editPerson(find(Number(d.editp)));
  else if ("clearq" in d) ask("Delete all questions?", "This empties your question list. Finished results stay.", "Delete all", () => net.send({ t: "clearQuestions" }));
  else if (b.id === "reset") ask("Clear all results?", "Every vote and winner is erased. This can't be undone.", "Clear results", () => net.send({ t: "reset" }));
  else if (b.id === "logout") { net.send({ t: "logout", token: store.get("token") }); store.set("token", null); }
  else if (b.id === "share") {
    const data = { title: state.title, text: "Join the family game", url: location.origin };
    if (navigator.share) navigator.share(data).catch(() => {});
    else navigator.clipboard.writeText(location.origin).then(() => toast("Link copied."), () => toast(location.origin));
  }
});
const onSubmit = (id, fn) => $(id).addEventListener("submit", (e) => { e.preventDefault(); fn(e.target); });
onSubmit("#pinform", (f) => { net.send({ t: "pin", pin: f.pin.value }); f.reset(); });
onSubmit("#newpin", (f) => { if (net.send({ t: "setpin", pin: f.pin.value })) toast("PIN changed."); f.reset(); });
onSubmit("#addq", (f) => { if (f.text.value.trim() && net.send({ t: "addQuestions", text: f.text.value })) f.reset(); });
onSubmit("#addp", (f) => { if (f.text.value.trim() && net.send({ t: "addPeople", text: f.text.value })) f.reset(); });
onSubmit("#setform", (f) => { if (net.send({ t: "settings", title: f.title.value, timer: Number(f.timer.value) })) toast("Saved."); });
