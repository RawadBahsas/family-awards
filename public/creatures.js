// Goofy stand-ins for people without a photo. The same person always gets the same creature.
const INK = "#2b1038";
const SKINS = ["#ff7aa8", "#46cfa6", "#6fa3ff", "#ffb02e", "#b98bff", "#ff7d57", "#b5dc3a", "#4cc9e8"];

const BODIES = [
  "M50 20c26 0 38 18 38 42S74 97 50 97 12 86 12 62s12-42 38-42z",
  "M30 22h40c14 0 20 8 20 20v34c0 14-8 21-20 21H30c-12 0-20-7-20-21V42c0-12 6-20 20-20z",
  "M50 18c24 0 36 16 36 40v38l-12-9-12 10-12-10-12 10-12-10-12 9V58c0-24 12-40 36-40z",
  "M50 20c9-7 24-3 26 9 12 2 17 16 10 25 8 10 2 24-10 25-2 13-17 20-26 11-9 9-24 2-26-11-12-1-18-15-10-25-7-9-2-23 10-25 2-12 17-16 26-9z",
  "M22 14c5 1 10 6 13 11a45 45 0 0 1 30 0c3-5 8-10 13-11 4 9 3 17 1 23 6 7 9 16 9 25 0 23-15 35-38 35S12 85 12 62c0-9 3-18 9-25-2-6-3-14 1-23z",
  "M50 19c8 0 14 6 19 16l19 40c5 12-3 22-16 22H28c-13 0-21-10-16-22l19-40c5-10 11-16 19-16z",
];

const eye = (x, y, r, dx = 0, dy = 0) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="${INK}" stroke-width="2.5"/><circle cx="${x + dx}" cy="${y + dy}" r="${r * 0.45}" fill="${INK}"/>`;
const EYES = [
  eye(36, 50, 11, 2, 2) + eye(64, 50, 11, -2, 2),
  eye(50, 48, 16, 0, 3),
  eye(30, 52, 8, 1, 0) + eye(50, 45, 10, 0, 2) + eye(70, 52, 8, -1, 0),
  eye(38, 50, 9, 3, -2) + eye(63, 49, 13, 4, -3),
  eye(37, 50, 11, 0, 4) + eye(63, 50, 11, 0, 4) + `<path d="M25 48a12 12 0 0 1 24 0zM51 48a12 12 0 0 1 24 0z" fill="${INK}"/>`,
];

const line = `fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"`;
const MOUTHS = [
  `<path d="M32 69h36c0 12-8 18-18 18s-18-6-18-18z" fill="${INK}"/><path d="M36 69h28v5H36z" fill="#fff"/>`,
  `<path d="M34 71c8 8 24 8 32 0" ${line}/><path d="M50 76h13v8a6.5 6.5 0 0 1-13 0z" fill="#ff4f7b" stroke="${INK}" stroke-width="2.5"/>`,
  `<ellipse cx="50" cy="77" rx="8" ry="9" fill="${INK}"/>`,
  `<path d="M31 76l6-5 7 6 6-6 6 6 7-6 6 5" ${line}/>`,
  `<path d="M38 77c12 4 22 1 28-8" ${line}/>`,
  `<path d="M33 70c8 10 26 10 34 0" ${line}/><path d="M43 75h7v8h-7zM51 75h7v8h-7z" fill="#fff" stroke="${INK}" stroke-width="2"/>`,
  `<path d="M32 70c0 0 8 5 18 5s18-5 18-5c2 9-6 17-18 17s-20-8-18-17z" fill="${INK}"/><path d="M42 84c4-5 12-5 16 0-4 3-12 3-16 0z" fill="#ff4f7b"/>`,
];

// Body and hat outlines follow the text colour, so they can flip on dark screens.
const st = `stroke="currentColor" stroke-width="3" stroke-linejoin="round"`;
const wire = line.replace(INK, "currentColor");
const HATS = [
  `<path d="M36 25 50 0l14 25z" fill="#ff2e88" ${st}/><circle cx="50" cy="3" r="5" fill="#ffd23f" ${st}/>`,
  `<path d="M50 22c-2-8-14-8-12-17M50 22c2-8 14-8 12-17" ${wire}/><circle cx="37" cy="6" r="5" fill="#ffd23f" ${st}/><circle cx="63" cy="6" r="5" fill="#ffd23f" ${st}/>`,
  `<path d="M34 26 38 5h24l4 21z" fill="#c8102e" ${st}/><path d="M50 5c8 0 16 2 18 14" ${wire}/>`,
  `<path d="M50 24C46 14 38 12 34 14M50 24c-1-10 1-16 6-20M50 24c3-8 10-11 17-9" ${wire}/>`,
  `<g ${st}><circle cx="69" cy="15" r="6" fill="#fff"/><circle cx="79" cy="21" r="6" fill="#fff"/><circle cx="75" cy="31" r="6" fill="#fff"/><circle cx="64" cy="31" r="6" fill="#fff"/><circle cx="60" cy="21" r="6" fill="#fff"/><circle cx="70" cy="24" r="5" fill="#ffd23f"/></g>`,
  `<path d="M14 54C10 6 90 6 86 54" ${wire}/><rect x="6" y="46" width="13" height="22" rx="6" fill="#ffd23f" ${st}/><rect x="81" y="46" width="13" height="22" rx="6" fill="#ffd23f" ${st}/>`,
];

export function creature(id) {
  return `<svg class="creature" viewBox="0 0 100 100" style="--d:${-(id * 0.73) % 5}s"><path d="${BODIES[id % 6]}" fill="${SKINS[id % 8]}" ${st}/>`
    + `<g class="eyes">${EYES[id % 5]}</g><g class="mouth">${MOUTHS[(id * 3) % 7]}</g>${HATS[(id + Math.floor(id / 6)) % 6]}</svg>`;
}
