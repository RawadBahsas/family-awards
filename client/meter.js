// How the TV page really runs on the TV itself: frame rate after each screen change, and what the music player goes through.
// Sent to /tv-report, because nobody can open developer tools on a TV.
import { sound } from "/music.js";

const started = performance.now();
const id = Math.random().toString(36).slice(2, 8);
const secs = () => ((performance.now() - started) / 1000).toFixed(1);
let log = [], sending, sent = 0, run = 0;

export const meter = { slow: false };

export function note(what, detail = "") {
  log.push(`${secs()} ${what} ${detail}`.trim());
  if (log.length > 60) log.shift();
  clearTimeout(sending);
  sending = setTimeout(send, 5000);
}
function send() {
  if (sent++ > 300) return;
  const x = new XMLHttpRequest();
  x.open("POST", "/tv-report");
  x.setRequestHeader("Content-Type", "application/json");
  x.send(JSON.stringify({
    id, browser: navigator.userAgent, screen: `${innerWidth}x${innerHeight}@${devicePixelRatio}`,
    cores: navigator.hardwareConcurrency || 0, memory: navigator.deviceMemory || 0, slow: meter.slow, log,
  }));
  log = [];
}

/** Count frames for four seconds after a screen change. A TV that can't keep up with a winner screen loses the moving extras. */
export function watch(view, again) {
  const mine = ++run, from = performance.now();
  let frames = 0, last = from, worst = 0;
  requestAnimationFrame(function frame() {
    const now = performance.now(), cut = mine !== run;
    if (cut && now - from < 1000) return;
    frames++;
    worst = Math.max(worst, now - last);
    last = now;
    if (!cut && now - from < 4000) return requestAnimationFrame(frame);
    const fps = Math.round(frames / ((now - from) / 1000));
    if (view === "winner" && !cut && fps < 35 && !document.hidden) {
      meter.slow = true;
      document.body.classList.add("slow");
    }
    // Loading the page makes the first count on the waiting screen low, so count twice before stopping the ribbon.
    if (view === "lobby" && !cut && fps < 35 && !document.hidden) {
      if (again) document.body.classList.add("still"); else watch(view, true);
    }
    note(`screen ${view}`, `${fps} fps, longest freeze ${Math.round(worst)} ms`);
  });
}

/** Write down everything the music player reports. */
export function listen() {
  sound.log = (what, detail) => note(`music ${what}`, detail);
}
