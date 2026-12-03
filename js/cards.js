// Playing-card helpers and the poker hand evaluator (pure, no DOM).
export const SUITS = ['S', 'H', 'C', 'D'];
export const RANKS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];
export const HAND_ORDER = ['high', 'pair', 'two', 'three', 'straight', 'flush', 'full', 'four', 'sflush', 'five', 'fhouse', 'ffive'];
export const SECRET_HANDS = ['five', 'fhouse', 'ffive'];

export function rankLabel(r) {
  return r === 14 ? 'A' : r === 13 ? 'K' : r === 12 ? 'Q' : r === 11 ? 'J' : String(r);
}
export function rankChips(c) {
  return c.r === 14 ? 11 : c.r >= 11 ? 10 : c.r;
}
export const isFace = c => c.r >= 11 && c.r <= 13;
export const isOdd = c => c.r === 14 || (c.r <= 10 && c.r % 2 === 1);
export const isEven = c => c.r <= 10 && c.r % 2 === 0;

// Evaluate 1..5 played cards. Returns {type, scoring (indices into cards), contains (Set)}.
export function evaluate(cards) {
  const n = cards.length;
  if (!n) return null;
  const byRank = new Map();
  cards.forEach((c, i) => {
    if (!byRank.has(c.r)) byRank.set(c.r, []);
    byRank.get(c.r).push(i);
  });
  const groups = [...byRank.entries()].map(([r, idx]) => ({ r, idx }))
    .sort((a, b) => b.idx.length - a.idx.length || b.r - a.r);
  const counts = groups.map(g => g.idx.length);
  const flush = n === 5 && cards.every(c => c.s === cards[0].s);
  let straight = false;
  if (n === 5 && groups.length === 5) {
    const rs = groups.map(g => g.r).sort((a, b) => a - b);
    straight = rs[4] - rs[0] === 4 || rs.join(',') === '2,3,4,5,14';
  }
  const all = cards.map((_, i) => i);
  let type, scoring;
  if (counts[0] === 5) { type = flush ? 'ffive' : 'five'; scoring = all; }
  else if (counts[0] === 3 && counts[1] === 2) { type = flush ? 'fhouse' : 'full'; scoring = all; }
  else if (counts[0] === 4) { type = 'four'; scoring = groups[0].idx; }
  else if (straight && flush) { type = 'sflush'; scoring = all; }
  else if (flush) { type = 'flush'; scoring = all; }
  else if (straight) { type = 'straight'; scoring = all; }
  else if (counts[0] === 3) { type = 'three'; scoring = groups[0].idx; }
  else if (counts[0] === 2 && counts[1] === 2) { type = 'two'; scoring = [...groups[0].idx, ...groups[1].idx]; }
  else if (counts[0] === 2) { type = 'pair'; scoring = groups[0].idx; }
  else { type = 'high'; scoring = [groups[0].idx[0]]; }
  scoring = scoring.slice().sort((a, b) => a - b);
  const contains = new Set(['high', type]);
  if (counts[0] >= 2) contains.add('pair');
  if (counts[0] >= 3) contains.add('three');
  if (counts[0] >= 4) contains.add('four');
  if (counts.filter(c => c >= 2).length >= 2) contains.add('two');
  if (counts[0] >= 3 && counts[1] >= 2) contains.add('full');
  if (straight) contains.add('straight');
  if (flush) contains.add('flush');
  return { type, scoring, contains };
}
