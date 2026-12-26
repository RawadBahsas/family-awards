// Pure scoring functions. A round is { id, text, emoji, votes: { personId: count } }.

/** "Who is the most generous?" becomes "Most generous", and "مين اخف دم؟" becomes "اخف دم". */
export function awardTitle(text) {
  const t = text
    .trim()
    .replace(/[?؟.!\s]+$/u, "")
    .replace(/^مين\s+/u, "")
    .replace(/^who(?:\s+is|\s+are|['’]s)?\s+(?:the\s+)?/i, "");
  return t ? t[0].toUpperCase() + t.slice(1) : text;
}

/** Tally, highest first, with shared places for ties (1, 1, 2, 3...). */
export function scoreRound(round) {
  const sorted = Object.entries(round.votes)
    .map(([p, votes]) => ({ p: Number(p), votes }))
    .sort((a, b) => b.votes - a.votes || a.p - b.p);
  let place = 0;
  let last = null;
  const tally = sorted.map((r) => {
    if (r.votes !== last) { place++; last = r.votes; }
    return { ...r, place };
  });
  return {
    id: round.id,
    text: round.text,
    emoji: round.emoji,
    title: awardTitle(round.text),
    total: tally.reduce((n, r) => n + r.votes, 0),
    tally,
    winners: tally.filter((r) => r.place === 1).map((r) => r.p),
  };
}

const best = (list, score) => {
  let top = 0;
  let out = [];
  for (const x of list) {
    const s = score(x);
    if (s > top) { top = s; out = [x]; } else if (s === top && s > 0) out.push(x);
  }
  return { top, out };
};

/** Leaderboard plus the fun extras, from scored rounds. */
export function computeAwards(results) {
  const by = new Map();
  const get = (p) => {
    if (!by.has(p)) by.set(p, { p, wins: 0, votes: 0, seconds: 0, named: 0, titles: [] });
    return by.get(p);
  };
  for (const r of results) {
    for (const t of r.tally) {
      const s = get(t.p);
      s.votes += t.votes;
      s.named++;
      if (t.place === 1) { s.wins++; s.titles.push({ emoji: r.emoji, title: r.title }); }
      if (t.place === 2) s.seconds++;
    }
  }
  const board = [...by.values()].sort((a, b) => b.wins - a.wins || b.votes - a.votes || a.p - b.p);
  let rank = 0;
  board.forEach((s, i) => {
    const prev = board[i - 1];
    if (!prev || prev.wins !== s.wins || prev.votes !== s.votes) rank = i + 1;
    s.rank = rank;
  });

  const extras = [];
  const person = (key, emoji, label, score, detail) => {
    const { top, out } = best(board, score);
    if (top) extras.push({ key, emoji, label, people: out.map((s) => s.p), detail: detail(top) });
  };
  const n = (c, one, many = one + "s") => `${c} ${c === 1 ? one : many}`;
  person("votes", "🗳️", "Crowd favourite", (s) => s.votes, (c) => `${n(c, "vote")} across the whole game`);
  person("seconds", "🥈", "Always the bridesmaid", (s) => s.seconds, (c) => `Runner-up ${n(c, "time")}`);
  person("range", "🎭", "Jack of all trades", (s) => s.named, (c) => `Got votes in ${n(c, "different question")}`);

  const played = results.filter((r) => r.total > 1);
  const contested = played.filter((r) => r.tally.length > 1);
  if (contested.length) {
    const gap = (r) => r.tally[0].votes - r.tally[1].votes;
    const r = contested.reduce((a, b) => (gap(b) < gap(a) || (gap(b) === gap(a) && b.total > a.total) ? b : a));
    extras.push({
      key: "closest", emoji: "📸", label: "Photo finish", people: r.tally.filter((t) => t.place === 1 || (gap(r) && t.place === 2)).map((t) => t.p),
      title: r.title, detail: gap(r) ? `Decided by ${n(gap(r), "vote")}` : "A dead heat",
    });
  }
  if (played.length) {
    const share = (r) => r.tally[0].votes / r.total;
    const r = played.reduce((a, b) => (share(b) > share(a) || (share(b) === share(a) && b.total > a.total) ? b : a));
    if (r.winners.length === 1) {
      extras.push({
        key: "landslide", emoji: "🌊", label: "Biggest landslide", people: r.winners,
        title: r.title, detail: `${r.tally[0].votes} of ${r.total} votes`,
      });
    }
  }
  return { board, champions: board.filter((s) => s.rank === 1 && s.wins).map((s) => s.p), extras };
}
