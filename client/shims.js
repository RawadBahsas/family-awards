// Browser features (not language features, which Babel adds) that old TV browsers lack.
const E = Element.prototype;
if (!E.matches) E.matches = E.webkitMatchesSelector;
if (!E.closest) E.closest = function (sel) { let n = this; while (n && n.nodeType === 1) { if (n.matches(sel)) return n; n = n.parentNode; } return null; };
if (!E.append) E.append = function (...nodes) { for (const n of nodes) this.appendChild(n); };
if (!E.toggleAttribute) E.toggleAttribute = function (name, on) { if (on) this.setAttribute(name, ""); else this.removeAttribute(name); };
if (!("isConnected" in Node.prototype)) Object.defineProperty(Node.prototype, "isConnected", { get() { return document.contains(this); } });
if (!("scrollBehavior" in document.documentElement.style)) {
  const go = window.scrollTo.bind(window);
  window.scrollTo = (x, y) => (typeof x === "object" ? go(0, x.top || 0) : go(x, y));
}
if (!window.AudioContext) window.AudioContext = window.webkitAudioContext;
// connect() returns nothing on the oldest ones, so a.connect(b).connect(c) would fail.
if (window.AudioNode) {
  const connect = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (to, ...rest) { return connect.call(this, to, ...rest) || to; };
}
if (!window.fetch) {
  window.fetch = (url) => new Promise((resolve, reject) => {
    const x = new XMLHttpRequest();
    x.open("GET", url);
    x.responseType = "blob";
    x.onload = () => resolve({ ok: x.status < 400, blob: () => Promise.resolve(x.response) });
    x.onerror = reject;
    x.send();
  });
}
