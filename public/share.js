// The final results as a picture for WhatsApp: the champion, then everyone with the questions they won.
import { count, finder, names, toast } from "/common.js";
import { creature } from "/creatures.js";

const W = 1080, EDGE = 32, GAP = 24, PAD = 24;
const MAX_H = 1920; // WhatsApp shrinks taller pictures until they can't be read, so long results go on to a second one
const C = { night: "#2b1038", ray: "#3a1a4d", paper: "#fff7ea", gold: "#ffc629", pink: "#ff3d8b", chip: "#ffe08a" };
const HEAD = "Lalezar, Rubik, sans-serif", BODY = "Rubik, sans-serif";
const FACES = ["#ffe08a", "#ffc4b5", "#b5ecd9", "#cbdeff", "#fcd3e6", "#e4f09f", "#ddcff7", "#ffd3a1"]; // as in style.css

const picture = (src) => new Promise((resolve) => {
  const img = new Image();
  img.onload = () => resolve(img);
  img.onerror = () => resolve(null);
  img.src = src;
});
/** A person's photo or creature, ready to draw. Emoji faces are drawn as text. */
function face(p, light) {
  if (p.photo) return picture(`/photo/${p.id}?v=${p.photo}`);
  if (p.emoji) return null;
  const svg = creature(p.id).replace("<svg ", `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300" color="${light ? C.paper : C.night}" `);
  return picture(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`);
}

function box(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}
function drawFace(g, p, img, x, y, s) {
  if (img && !p.photo) return g.drawImage(img, x, y, s, s);
  g.save();
  g.beginPath();
  g.arc(x + s / 2, y + s / 2, s / 2 - 2, 0, 7);
  g.fillStyle = FACES[p.id % 8];
  g.fill();
  g.save();
  g.clip();
  if (img) {
    const side = Math.min(img.width, img.height);
    g.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, x, y, s, s);
  } else {
    g.font = `${s * 0.55}px ${BODY}`;
    g.textAlign = "center";
    g.fillText(p.emoji || "👤", x + s / 2, y + s * 0.7);
  }
  g.restore();
  g.lineWidth = 4;
  g.strokeStyle = C.night;
  g.stroke();
  g.restore();
}
/** Shrink the text until it fits on one line. */
function fit(g, text, size, max, family) {
  do g.font = `400 ${size}px ${family}`; while (g.measureText(text).width > max && (size -= 2) > 20);
}
function wrap(g, text, max) {
  const lines = [""];
  for (const word of text.split(" ")) {
    const longer = `${lines[lines.length - 1]} ${word}`.trim();
    if (g.measureText(longer).width <= max || !lines[lines.length - 1]) lines[lines.length - 1] = longer;
    else lines.push(word);
  }
  return lines;
}

/** Work out one person's card: how tall it is, and how to draw it. */
function card(g, w, s, p, img) {
  const inner = w - PAD * 2, chipFont = `500 27px ${BODY}`;
  g.font = chipFont;
  let x = 0, y = 0, rowH = 0;
  const chips = s.titles.map((t) => {
    const lines = wrap(g, `${t.emoji} ${t.title}`, inner - 36);
    const cw = Math.min(inner, Math.max(...lines.map((l) => g.measureText(l).width)) + 36), ch = lines.length * 36 + 18;
    if (x && x + cw > inner) { x = 0; y += rowH + 10; rowH = 0; }
    const chip = { lines, x, y, w: cw, h: ch };
    x += cw + 10;
    rowH = Math.max(rowH, ch);
    return chip;
  });
  const top = PAD + 96 + 16;
  return {
    h: top + y + rowH + PAD,
    draw(left, y0) {
      const right = left + w - PAD;
      g.fillStyle = C.paper;
      box(g, left, y0, w, this.h, 28);
      g.fill();
      drawFace(g, p, img, right - 96, y0 + PAD, 96);
      g.fillStyle = C.night;
      g.textAlign = "right";
      fit(g, p.name, 48, inner - 116, HEAD);
      g.fillText(p.name, right - 116, y0 + PAD + 46);
      g.font = `600 27px ${BODY}`;
      g.fillStyle = "#b3005a";
      g.fillText(count(s.wins, "title"), right - 116, y0 + PAD + 86);
      g.font = chipFont;
      for (const c of chips) {
        g.fillStyle = C.chip;
        box(g, right - c.x - c.w, y0 + top + c.y, c.w, c.h, 16);
        g.fill();
        g.fillStyle = C.night;
        c.lines.forEach((l, i) => g.fillText(l, right - c.x - 18, y0 + top + c.y + 36 * i + 36));
      }
    },
  };
}

async function render(state) {
  const find = finder(state), { board, champions } = state.awards;
  const won = board.filter((s) => s.wins);
  const letters = state.title + won.map((s) => find(s.p).name).join("") + "أبجد هوز ABC 123";
  if (document.fonts) await Promise.all([`400 40px Lalezar`, `500 27px Rubik`, `600 27px Rubik`].map((f) => document.fonts.load(f, letters).catch(() => {})));
  const heroes = champions.slice(0, 3);
  const [bigFaces, faces] = await Promise.all([
    Promise.all(heroes.map((id) => face(find(id), true))),
    Promise.all(won.map((s) => face(find(s.p), false))),
  ]);

  const canvas = document.createElement("canvas"), g = canvas.getContext("2d");
  const reset = () => { g.direction = "rtl"; g.textBaseline = "alphabetic"; g.textAlign = "center"; };
  reset();

  // Lay the cards out: one column for a short game, two for a long one, and another picture when one is full.
  const columns = won.length > 4 ? 2 : 1;
  const w = (W - EDGE * 2 - GAP * (columns - 1)) / columns;
  const pages = [{ top: 640, cards: [] }];
  let ends = Array(columns).fill(640);
  won.forEach((s, i) => {
    const c = card(g, w, s, find(s.p), faces[i]);
    let col = ends.indexOf(Math.min(...ends));
    if (ends[col] + c.h > MAX_H - 90 && pages[pages.length - 1].cards.length) {
      pages.push({ top: 170, cards: [] });
      ends = Array(columns).fill(170);
      col = 0;
    }
    const page = pages[pages.length - 1];
    page.cards.push({ c, x: W - EDGE - w - col * (w + GAP), y: ends[col] });
    ends[col] += c.h + GAP;
    page.end = Math.max(...ends);
  });

  const files = [];
  for (const [n, page] of pages.entries()) {
    canvas.width = W;
    canvas.height = Math.ceil((page.end ?? page.top) + 66);
    reset();
    g.fillStyle = C.night;
    g.fillRect(0, 0, W, canvas.height);
    g.fillStyle = C.ray;
    for (let a = 0; a < 20; a++) {
      const from = (a * Math.PI) / 10, far = 2600;
      g.beginPath();
      g.moveTo(W / 2, 330);
      g.lineTo(W / 2 + Math.cos(from) * far, 330 + Math.sin(from) * far);
      g.lineTo(W / 2 + Math.cos(from + Math.PI / 20) * far, 330 + Math.sin(from + Math.PI / 20) * far);
      g.fill();
    }

    g.fillStyle = C.pink;
    fit(g, state.title, n ? 64 : 76, W - 100, HEAD);
    g.fillText(state.title, W / 2, 100);
    if (!n) {
      const size = heroes.length > 1 ? 190 : 230, step = size + 30, y = 420 - size;
      heroes.forEach((id, i) => {
        const x = W / 2 + ((heroes.length - 1) / 2 - i) * step - size / 2;
        drawFace(g, find(id), bigFaces[i], x, y, size);
        g.save();
        g.translate(x + size / 2 - 60, y - 48);
        g.rotate(-0.12);
        g.scale(1.7, 1.7);
        g.fillStyle = C.gold;
        g.fill(new Path2D("M8 34 3 8l15 11L32 2l14 17L61 8l-5 26z"));
        g.restore();
      });
      const crowned = names(find, champions) || "ولا حدا";
      g.fillStyle = C.gold;
      fit(g, crowned, 120, W - 120, HEAD);
      g.fillText(crowned, W / 2, 530);
      g.fillStyle = C.paper;
      g.font = `600 32px ${BODY}`;
      if (won.length) g.fillText(`${count(won[0].wins, "title")} من أصل ${count(state.results.length, "question")}`, W / 2, 592);
    }
    for (const { c, x, y } of page.cards) c.draw(x, y);

    g.textAlign = "center";
    g.fillStyle = C.paper;
    g.font = `500 26px ${BODY}`;
    const day = new Date().toLocaleDateString("ar-u-nu-latn", { day: "numeric", month: "long", year: "numeric" });
    g.fillText(`${day}${pages.length > 1 ? `  •  ${n + 1} من ${pages.length}` : ""}`, W / 2, canvas.height - 34);
    const blob = await new Promise((r) => canvas.toBlob(r, "image/png"));
    files.push(new File([blob], `family-awards${pages.length > 1 ? `-${n + 1}` : ""}.png`, { type: "image/png" }));
  }
  return files;
}

let made = { key: "", files: null };
/** Draw the picture ahead of the tap, because phones only open the share menu straight after one. */
export function prepare(state) {
  const key = JSON.stringify([state.title, state.awards.board, state.people.map((p) => [p.id, p.name, p.emoji, p.photo])]);
  if (key !== made.key) {
    made = { key, files: render(state) };
    made.files.catch((e) => { console.warn("Share picture:", e.message); made = { key: "", files: null }; });
  }
  return made.files;
}

export async function share(state) {
  let files;
  try { files = await prepare(state); } catch { return toast("ما زبطت الصورة. جربوا مرة تانية."); }
  if (navigator.canShare?.({ files })) {
    try { await navigator.share({ files }); } catch (e) {
      if (e.name === "NotAllowedError") toast("الصورة جاهزة! اكبسوا كمان مرة.");
      else if (e.name !== "AbortError") save(files);
    }
  } else save(files);
}
/** For browsers that can't share pictures, such as most computers. */
function save(files) {
  for (const f of files) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(f);
    a.download = f.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }
  toast("انحفظت الصورة عندكم. فيكم تبعتوها عالواتساب.");
}
