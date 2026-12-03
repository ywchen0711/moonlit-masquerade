// Node unit tests for the hand evaluator and scorer, plus a bot that plays many full runs.
// Run: node tools/test-engine.mjs
import { evaluate, rankChips } from '../js/cards.js';
import * as E from '../js/engine.js';
import { HANDS, handValue, MASKS, MASK_BY_ID, TALISMANS } from '../js/data.js';

let fails = 0, passes = 0;
function eq(a, b, msg) {
  if (JSON.stringify(a) === JSON.stringify(b)) passes++;
  else { fails++; console.log('FAIL', msg, 'got', JSON.stringify(a), 'want', JSON.stringify(b)); }
}
const C = s => s.split(' ').map((t, i) => {
  const suit = t.slice(-1), rk = t.slice(0, -1);
  const r = { A: 14, K: 13, Q: 12, J: 11 }[rk] || +rk;
  return { id: 1000 + i, r, s: suit, enh: null };
});

// ---- evaluator ----
const cases = [
  ['AS', 'high', [0]],
  ['2S 9H KC 4D 7S', 'high', [2]],
  ['KS KH', 'pair', [0, 1]],
  ['3S KS 7H KH 9C', 'pair', [1, 3]],
  ['3S 3H 7H 7C 9C', 'two', [0, 1, 2, 3]],
  ['5S 5H 5C 2D', 'three', [0, 1, 2]],
  ['5S 6H 7C 8D 9S', 'straight', [0, 1, 2, 3, 4]],
  ['AS 2H 3C 4D 5S', 'straight', [0, 1, 2, 3, 4]],
  ['10S JH QC KD AS', 'straight', [0, 1, 2, 3, 4]],
  ['QS KH AC 2D 3S', 'high', [2]],
  ['2H 9H KH 4H 7H', 'flush', [0, 1, 2, 3, 4]],
  ['4S 4H 4C 9D 9S', 'full', [0, 1, 2, 3, 4]],
  ['8S 8H 8C 8D KS', 'four', [0, 1, 2, 3]],
  ['5C 6C 7C 8C 9C', 'sflush', [0, 1, 2, 3, 4]],
  ['AD 2D 3D 4D 5D', 'sflush', [0, 1, 2, 3, 4]],
  ['7S 7H 7C 7D 7S', 'five', [0, 1, 2, 3, 4]],
  ['4H 4H 4H 9H 9H', 'fhouse', [0, 1, 2, 3, 4]],
  ['QD QD QD QD QD', 'ffive', [0, 1, 2, 3, 4]],
  ['2S 3S 4S 5S', 'high', [3]],
];
for (const [s, type, scoring] of cases) {
  const ev = evaluate(C(s));
  eq([ev.type, ev.scoring], [type, scoring], 'evaluate ' + s);
}
eq(evaluate(C('4S 4H 4C 9D 9S')).contains.has('two'), true, 'full contains two pair');
eq(evaluate(C('4S 4H 4C 9D 9S')).contains.has('three'), true, 'full contains three');
eq(evaluate(C('5C 6C 7C 8C 9C')).contains.has('straight'), true, 'sflush contains straight');

// ---- scorer: every hand type, level 1 and 3, no masks ----
function fakeRun() {
  const run = E.newRun(12345);
  E.startBlind(run);
  return run;
}
for (const [s] of cases) {
  for (const lvl of [1, 3]) {
    const run = fakeRun();
    const cards = C(s);
    const ev = evaluate(cards);
    run.levels[ev.type] = lvl;
    const res = E.scorePlay(run, cards, []);
    const hv = handValue(ev.type, lvl);
    const chips = hv.chips + ev.scoring.reduce((n, i) => n + rankChips(cards[i]), 0);
    eq([res.type, res.chips, res.mult, res.total], [ev.type, chips, hv.mult, chips * hv.mult], `score ${s} L${lvl}`);
  }
}
// explicit numbers
{
  const run = fakeRun();
  eq(E.scorePlay(run, C('KS KH 2C'), []).total, (12 + 20) * 2, 'pair of kings = 64');
  eq(E.scorePlay(run, C('5S 6H 7C 8D 9S'), []).total, (36 + 35) * 4, 'straight 5-9 = 284');
  eq(E.scorePlay(run, C('AS 2H 3C 4D 5S'), []).total, (36 + 25) * 4, 'wheel = 244');
  eq(E.scorePlay(run, C('AS'), []).total, (6 + 11) * 1, 'ace high = 17');
}
// enhancements + masks + order
{
  const run = fakeRun();
  const cards = C('KH KS');
  cards[0].enh = 'gild'; cards[1].enh = 'ember';
  // chips 12+10+10 =32 ; mult 2 +4 =6, ×1.5 = 9 ; total 288
  eq(E.scorePlay(run, cards, []).total, 288, 'gild+ember');
  const run2 = fakeRun();
  run2.masks = [{ uid: 1, id: 'cinnabar', st: {} }, { uid: 2, id: 'drunk', st: {} }];
  // pair 32 chips, mult 2+4=6 ×2 =12 => 384
  eq(E.scorePlay(run2, C('KH KS'), []).total, 384, 'add then x');
  run2.masks.reverse();
  // mult 2×2=4 +4 = 8 => 256
  eq(E.scorePlay(run2, C('KH KS'), []).total, 256, 'x then add');
  const run3 = fakeRun();
  run3.masks = [{ uid: 1, id: 'echo', st: {} }];
  // pair of 9: chips 12 + 9*3 + 9 = 48, mult 2 => 96
  eq(E.scorePlay(run3, C('9H 9S'), []).total, 96, 'echo retrigger');
  const run4 = fakeRun();
  run4.masks = [{ uid: 1, id: 'shadow', st: {} }, { uid: 2, id: 'emperor_crown', st: {} }];
  // pair 2s: chips 12+4 = 16, mult 2 ×1.5×1.5 (shadow) for one K held => 4.5 -> 72
  eq(E.scorePlay(run4, C('2H 2S'), C('KD 3C')).total, 72, 'shadow copies held');
  const run5 = fakeRun();
  run5.round.boss = 'odd';
  // pair of 3s debuffed: chips 12, mult 2 = 24
  eq(E.scorePlay(run5, C('3H 3S'), []).total, 24, 'odd boss debuff');
  run5.round.boss = 'drunk';
  eq(E.scorePlay(run5, C('3H 3S'), []).type, 'high', 'drunk downgrade');
  run5.round.boss = 'half';
  eq(E.scorePlay(run5, C('2H 3H 4H 5H 6H'), []).total, (110 + 9) * 8, 'half moon');
}
// every mask can score without throwing
{
  for (const m of MASKS) {
    const run = fakeRun();
    run.masks = [{ uid: 1, id: m.id, st: m.init ? m.init() : {} }, { uid: 2, id: 'cinnabar', st: {} }];
    const res = E.scorePlay(run, C('KH KS 5H 5D AS'), C('QC KD 2S'));
    if (!(res.total > 0 && Number.isFinite(res.total))) { fails++; console.log('FAIL mask', m.id, res.total); } else passes++;
  }
}
eq(MASKS.length >= 30, true, 'at least 30 masks');
eq(new Set(MASKS.map(m => m.id)).size, MASKS.length, 'unique mask ids');

// ---- save / load round trip ----
{
  const run = fakeRun();
  const s = E.serialize(run);
  const back = E.deserialize(s);
  eq(back.hand.map(c => c.id), run.hand.map(c => c.id), 'save hand');
  eq(back.hand[0] === back.deck.find(c => c.id === back.hand[0].id), true, 'relinked refs');
}

// ---- bot ----
function combos(n, k, start = 0, cur = [], out = []) {
  if (cur.length === k) { out.push(cur.slice()); return out; }
  for (let i = start; i < n; i++) { cur.push(i); combos(n, k, i + 1, cur, out); cur.pop(); }
  return out;
}
function bestPlay(run) {
  const cands = [];
  for (let k = 1; k <= Math.min(5, run.hand.length); k++) {
    for (const idx of combos(run.hand.length, k)) {
      const cards = idx.map(i => run.hand[i]);
      const p = E.preview(run, cards);
      const chips = p.chips + p.scoring.reduce((n, i) => n + rankChips(cards[i]), 0);
      const val = chips * p.mult - k * 0.01;
      cands.push({ idx, val, type: p.type });
    }
  }
  cands.sort((a, b) => b.val - a.val);
  let best = null;
  for (const c of cands.slice(0, 12)) {
    const sim = E.deserialize(E.serialize(run));
    const set = new Set(c.idx);
    const r = E.scorePlay(sim, c.idx.map(i => sim.hand[i]), sim.hand.filter((_, i) => !set.has(i)));
    const val = r.total - c.idx.length * 0.01;
    if (!best || val > best.val) best = { idx: c.idx, val, type: c.type };
  }
  return best;
}
function botRun(seed, smart = true) {
  const run = E.newRun(seed);
  let guard = 0;
  while (run.phase !== 'over' && run.phase !== 'won') {
    if (++guard > 5000) throw new Error('bot stuck in phase ' + run.phase);
    if (run.phase === 'blind') E.startBlind(run);
    else if (run.phase === 'play') {
      // use talismans that need no selection or one card
      for (let i = run.items.length - 1; i >= 0; i--) {
        const t = run.items[i];
        if (['fortune', 'starchart', 'summon'].includes(t.id)) E.useItem(run, i, []);
        else if (['gild', 'jade', 'ember'].includes(t.id)) E.useItem(run, i, [0]);
      }
      const b = bestPlay(run);
      const need = run.round.target - run.round.score;
      if (smart && b.val < need / Math.max(1, run.round.handsLeft) && run.round.discardsLeft > 0) {
        const keep = new Set(b.idx);
        const dis = run.hand.map((_, i) => i).filter(i => !keep.has(i)).slice(0, 5);
        if (dis.length) { E.discardCards(run, dis); continue; }
      }
      const res = E.playHand(run, b.idx);
      if (!res) throw new Error('play failed');
      if (!Number.isFinite(res.total)) throw new Error('bad total');
    } else if (run.phase === 'cashout') E.collectCash(run);
    else if (run.phase === 'shop') {
      for (let pass = 0; pass < 2; pass++) {
        run.shop.offers.forEach((o, i) => {
          if (!o) return;
          if (o.kind === 'mask' && run.masks.length >= run.maxMasks && run.money >= o.price + 2) {
            // sell weakest (first) mask to make room sometimes
            if (MASK_BY_ID[o.id].rarity > 1) E.sellMask(run, run.masks[0].uid);
          }
          if (run.money >= o.price) E.buy(run, i);
        });
        if (run.money >= run.shop.rerollCost + 6) E.reroll(run);
      }
      E.nextBlind(run);
    }
    // random save/load round trip to make sure state survives
    if (guard % 7 === 0) {
      const back = E.deserialize(E.serialize(run));
      Object.assign(run, back);
    }
  }
  if (process.env.DIAG && seed % 20 === 0) console.log("ante", run.ante, "money", run.money, "masks", run.masks.map(m => m.id).join(","), "best", run.stats.bestHand, "lv", JSON.stringify(run.levels), "target", run.round && run.round.target, "score", run.round && run.round.score);
  return run;
}
const N = +(process.env.N || 120);
const dist = {};
let wins = 0;
const t0 = Date.now();
for (let s = 1; s <= N; s++) {
  try {
    const r = botRun(s * 7919);
    const k = r.phase === "won" ? "win" : "ante" + r.ante + "." + r.blindIdx + (r.round && r.round.boss ? r.round.boss : "");
    dist[k] = (dist[k] || 0) + 1;
    if (r.phase === 'won') wins++;
    passes++;
  } catch (e) { fails++; console.log('FAIL bot seed', s, e.stack); }
}
console.log('bot results over', N, 'runs:', JSON.stringify(dist), 'wins', wins, 'time', Date.now() - t0, 'ms');
console.log(`passes ${passes} fails ${fails}`);
process.exit(fails ? 1 : 0);
