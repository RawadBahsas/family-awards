import { $, $$, esc, count, store, toast, avatar, finder, connect, hostControls, nextQuestion } from "/common.js";
import { sound } from "/music.js";
import qrcode from "/qrcode.js";
import { prepare, share } from "/share.js";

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
    $("#pintitle").textContent = s.setup ? "اختاروا رقم سري" : "غرفة التحكم";
    $("#pinhelp").textContent = s.setup ? "أول واحد بيوصل بيصير المدير. هالرقم بيشغّل اللعبة، فخلّيه سر. 6 خانات عالأقل." : "دخّل رقمك السري لتشغّل اللعبة.";
    return;
  }
  drawControl(); drawQuestions(); drawFamily(); drawSettings();
});

function drawControl() {
  const s = state;
  const next = nextQuestion(s);
  const r = s.round;
  const head = {
    lobby: "عم نستنى", voting: "التصويت مفتوح", closed: "سكّر التصويت", reveal: "انكشفت النتيجة", awards: "الجوائز النهائية عالشاشة",
  }[s.phase];
  let body = "";
  if (s.phase === "voting" || s.phase === "closed") {
    body = `<h1 dir="auto">${esc(r.emoji)} ${esc(r.text)}</h1><p>${!s.host.room ? "ما حدا فاتح اللعبة لسا." : s.host.voted === s.host.room ? `الكل صوّت (${s.host.voted}).` : `صوّت ${s.host.voted} من ${s.host.room}.`}</p>`;
  } else if (s.phase === "awards") body = `<h1>خلصت الحفلة</h1>`;
  else body = next ? `<h1 dir="auto"><small>الدور على</small> ${esc(next.emoji)} ${esc(next.text)}</h1>` : `<h1>خلصت كل الأسئلة</h1>`;
  const [main, ...others] = hostControls(s);
  const done = s.phase === "awards" || (s.phase === "lobby" && s.results.length > 0);
  if (done) prepare(s);
  paint("#control", `<p class="phase ${s.phase}">${head}<span>${s.host.room ? `${count(s.host.room, "person")} هون` : "ما حدا هون"}</span></p>${body}
    ${done ? `<button class="share" data-share>📤 ابعتوا النتايج عالواتساب</button>` : ""}
    <div class="btns">${main ? `<button class="big" data-ctl="0">${main.label}</button>` : ""}
    ${others.map((c, i) => `<button class="quiet" data-ctl="${i + 1}">${c.label}</button>`).join("")}
    ${s.phase === "lobby" ? "" : s.phase === "awards" ? "" : `<button class="quiet" data-lobby>${s.phase === "reveal" ? "ارجع للبداية" : "الغي السؤال"}</button>`}
    <a class="btn quiet" href="/">صوّت معهم</a></div>`);
}

function drawQuestions() {
  const { questions, questionId } = state.host;
  const live = state.phase === "voting" || state.phase === "closed";
  paint("#qlist", questions.map((q) => `<li class="${q.played ? "played" : ""} ${live && q.id === questionId ? "live" : ""}">
    <button class="text" data-editq="${q.id}" dir="auto">${esc(q.emoji)} ${esc(q.text)}${q.played ? "<small>خلص</small>" : ""}</button>
    <button data-ask="${q.id}" ${live && q.id === questionId ? "disabled" : ""}>${live && q.id === questionId ? "شغّال" : q.played ? "عيدو" : "اسأل"}</button></li>`).join("")
    + (questions.length ? `<li class="foot"><button class="link" data-clearq>احذف كل الأسئلة</button></li>` : `<li class="foot"><button data-restoreq>رجّع الأسئلة</button></li>`));
}

function drawFamily() {
  const people = state.people.filter((p) => !p.gone);
  paint("#plist", people.map((p) => `<li><button class="text person" data-editp="${p.id}">${avatar(p, "s")}<span dir="auto">${esc(p.name)}${p.nominee ? "" : "<small>مخفي من التصويت</small>"}</span></button>
    <button class="quiet" data-editp="${p.id}">عدّل</button></li>`).join("") || `<li class="foot">ما في حدا. ضيفوا العيلة فوق.</li>`);
}

function drawSettings() {
  const form = $("#setform"), key = JSON.stringify(state.host.settings);
  if (drawn.settings !== key) {
    drawn.settings = key;
    form.title.value = state.host.settings.title;
    form.timer.value = String(state.host.settings.timer);
  }
  if (document.activeElement !== $("#music")) $("#music").value = state.host.settings.music;
  $("#newpin").hidden = state.host.pinFixed;
  if (!$("#qr").innerHTML) {
    const q = qrcode(0, "M");
    q.addData(location.origin); q.make();
    $("#qr").innerHTML = q.createSvgTag({ scalable: true, margin: 2 });
    $("#joinurl").textContent = location.host;
  }
}

let listening = false;
async function listen() {
  const button = $("#listen");
  if (listening) return sound.stop();
  listening = true;
  button.textContent = "■ وقّف";
  await sound.demo();
  listening = false;
  button.textContent = "▶ اسمع الموسيقى";
}

// ---- dialogs ----
function ask(title, text, yes, onYes) {
  dlg.innerHTML = `<form method="dialog"><h2>${esc(title)}</h2><p>${esc(text)}</p><div class="btns"><button value="yes" class="danger">${esc(yes)}</button><button value="" class="quiet">لا خلص</button></div></form>`;
  dlg.onclose = () => { if (dlg.returnValue === "yes") onYes(); };
  dlg.returnValue = "";
  dlg.showModal();
}
function editQuestion(q) {
  dlg.innerHTML = `<form method="dialog"><h2>عدّل السؤال</h2>
    <label>إيموجي <input name="emoji" value="${esc(q.emoji)}" maxlength="16"></label>
    <label>السؤال <textarea name="text" rows="3" maxlength="160" dir="auto">${esc(q.text)}</textarea></label>
    <div class="btns"><button value="save">احفظ</button><button value="" class="quiet">إلغاء</button><button value="del" class="danger">احذف</button></div></form>`;
  dlg.onclose = () => {
    const f = $("form", dlg);
    if (dlg.returnValue === "save") net.send({ t: "saveQuestion", id: q.id, text: f.text.value, emoji: f.emoji.value });
    if (dlg.returnValue === "del") net.send({ t: "deleteQuestion", id: q.id });
  };
  dlg.returnValue = "";
  dlg.showModal();
}
function editPerson(p) {
  let photo, photoFull; // undefined: unchanged, null: removed, string: new JPEG
  dlg.innerHTML = `<form method="dialog"><h2>عدّل الشخص</h2>
    <div class="photo"><span id="pv">${avatar(p, "xl")}</span><div class="btns"><label class="btn quiet">اختار صورة<input type="file" accept="image/*" hidden></label><button type="button" class="quiet" data-nophoto ${p.photo ? "" : "hidden"}>شيل الصورة</button></div></div>
    <label>الاسم <input name="name" value="${esc(p.name)}" maxlength="24" dir="auto"></label>
    <label>إيموجي بدل الشخصية الكرتونية <input name="emoji" value="${esc(p.emoji)}" maxlength="16"></label>
    <label class="check"><input type="checkbox" name="nominee" ${p.nominee ? "checked" : ""}> فينا نصوّت لهالشخص</label>
    <div class="btns"><button value="save">احفظ</button><button value="" class="quiet">إلغاء</button><button value="del" class="danger">احذف</button></div></form>`;
  $("input[type=file]", dlg).onchange = async (e) => {
    try {
      ({ photo, photoFull } = await shrink(e.target.files[0]));
      $("#pv").innerHTML = `<span class="av xl"><img src="data:image/jpeg;base64,${photo}" alt=""></span>`;
      $("[data-nophoto]", dlg).hidden = false;
    } catch { toast("هالملف مو صورة."); }
  };
  $("[data-nophoto]", dlg).onclick = (e) => { photo = photoFull = null; e.target.hidden = true; $("#pv").innerHTML = avatar({ ...p, photo: 0 }, "xl"); };
  dlg.onclose = () => {
    const f = $("form", dlg);
    if (dlg.returnValue === "save") net.send({ t: "savePerson", id: p.id, name: f.name.value, emoji: f.emoji.value, nominee: f.nominee.checked, photo, photoFull });
    if (dlg.returnValue === "del") net.send({ t: "deletePerson", id: p.id });
  };
  dlg.returnValue = "";
  dlg.showModal();
}
/** Two JPEGs, made in the browser so uploads stay small: a square for the lists and the whole photo for the winner screen. */
async function shrink(file) {
  const img = await createImageBitmap(file);
  const jpeg = (sx, sy, sw, sh, w, h, quality) => {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    c.getContext("2d").drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
    return c.toDataURL("image/jpeg", quality).split(",")[1];
  };
  const side = Math.min(img.width, img.height);
  const photo = jpeg((img.width - side) / 2, (img.height - side) / 2, side, side, 320, 320, 0.85);
  const scale = Math.min(1, 1100 / Math.max(img.width, img.height));
  let photoFull, quality = 0.86;
  // The server takes messages up to 400,000 characters.
  do photoFull = jpeg(0, 0, img.width, img.height, Math.round(img.width * scale), Math.round(img.height * scale), quality);
  while (photoFull.length > 320_000 && (quality -= 0.12) > 0.2);
  return { photo, photoFull };
}

// ---- events ----
document.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b || !state) return;
  const d = b.dataset;
  if (d.sec) {
    $$("#sections button").forEach((x) => x.toggleAttribute("aria-current", x === b));
    for (const id of ["questions", "family", "settings"]) $(`#${id}`).hidden = id !== d.sec;
  } else if (b.id === "listen") listen();
  else if ("share" in d) share(state);
  else if (d.ctl) net.send(hostControls(state)[d.ctl].send);
  else if ("lobby" in d) {
    if (state.phase === "reveal" || !state.host.voted) net.send({ t: "lobby" });
    else ask("تلغي السؤال؟", "الأصوات بتنمسح والسؤال بيرجع عالقائمة.", "الغي السؤال", () => net.send({ t: "lobby" }));
  } else if (d.ask) {
    const id = Number(d.ask), q = state.host.questions.find((x) => x.id === id);
    const go = () => { net.send({ t: "ask", id }); scrollTo({ top: 0, behavior: "smooth" }); };
    if (q.played) ask("تعيد هالسؤال؟", "النتيجة القديمة بتنمسح.", "عيدو", go);
    else if ((state.phase === "voting" || state.phase === "closed") && state.host.voted) ask("تنط عن السؤال الحالي؟", "لسا ما انكشفت نتيجتو، فأصواتو بتنمسح.", "نط عنو", go);
    else go();
  } else if (d.editq) editQuestion(state.host.questions.find((q) => q.id === Number(d.editq)));
  else if (d.editp) editPerson(find(Number(d.editp)));
  else if ("clearq" in d) ask("تحذف كل الأسئلة؟", "القائمة بتفضى، وفيكم ترجعوها بعدين. النتايج القديمة بتضل.", "احذف الكل", () => net.send({ t: "clearQuestions" }));
  else if ("restoreq" in d) net.send({ t: "restoreQuestions" });
  else if (b.id === "reset") ask("تمسح كل النتايج؟", "كل الأصوات والفايزين بيروحوا، وما في رجعة.", "امسح النتايج", () => net.send({ t: "reset" }));
  else if (b.id === "logout") { net.send({ t: "logout", token: store.get("token") }); store.set("token", null); }
  else if (b.id === "share") {
    const data = { title: state.title, text: "تعوا نلعب! صوّتوا مين الأكتر بالعيلة 😂", url: location.origin };
    if (navigator.share) navigator.share(data).catch(() => {});
    else navigator.clipboard.writeText(location.origin).then(() => toast("انتسخ الرابط."), () => toast(location.origin));
  }
});
$("#music").addEventListener("change", (e) => { net.send({ t: "settings", music: Number(e.target.value) }); e.target.blur(); });
const onSubmit = (id, fn) => $(id).addEventListener("submit", (e) => { e.preventDefault(); fn(e.target); });
onSubmit("#pinform", (f) => { net.send({ t: "pin", pin: f.pin.value }); f.reset(); });
onSubmit("#newpin", (f) => { if (net.send({ t: "setpin", pin: f.pin.value })) toast("تغيّر الرقم السري."); f.reset(); });
onSubmit("#addq", (f) => { if (f.text.value.trim() && net.send({ t: "addQuestions", text: f.text.value })) f.reset(); });
onSubmit("#addp", (f) => { if (f.text.value.trim() && net.send({ t: "addPeople", text: f.text.value })) f.reset(); });
onSubmit("#setform", (f) => { if (net.send({ t: "settings", title: f.title.value, timer: Number(f.timer.value) })) toast("انحفظ."); });
