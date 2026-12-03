// Run state machine, scoring and shop logic. Pure JS: no DOM, runs in node too.
import { SUITS, RANKS, HAND_ORDER, SECRET_HANDS, evaluate, rankChips, isOdd } from './cards.js';
import { HANDS, handValue, ANTE_BASE, BOSSES, MASKS, MASK_BY_ID, TALISMANS, TAL_BY_ID } from './data.js';

export const MAX_ANTE = 8;
export const BLIND_MULT = [1, 1.5, 1.8];
export const BLIND_REWARD = [3, 4, 5];
export const REROLL_BASE = 5;
export const CONST_PRICE = 3;
export const TAL_PRICE = 3;

// ---- seeded RNG (state lives in run.rng so saves resume identically) ----
export function rand(run) {
  let t = (run.rng = (run.rng + 0x6D2B79F5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const randInt = (run, n) => Math.floor(rand(run) * n);
export const pick = (run, arr) => arr[randInt(run, arr.length)];
function shuffle(run, a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = randInt(run, i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function newDeck() {
  const d = [];
  let id = 1;
  for (const s of SUITS) for (const r of RANKS) d.push({ id: id++, r, s, enh: null });
  return d;
}

export function newRun(seed) {
  if (seed == null) seed = Math.floor(Math.random() * 2147483647);
  const run = {
    v: 1, seed, rng: seed | 0, ante: 1, blindIdx: 0, money: 4,
    deck: newDeck(), nextCardId: 53, draw: [], hand: [], pile: [],
    masks: [], items: [], maxMasks: 5, maxItems: 2, nextUid: 1,
    levels: {}, played: {}, phase: 'blind', round: null, shop: null, cash: null,
    bosses: {}, usedBosses: [],
    stats: { hands: 0, discards: 0, cardsPlayed: 0, cardsDiscarded: 0, bestHand: 0, bestHandType: null,
      earned: 0, bought: 0, sold: 0, rerolls: 0, constellations: 0, talismans: 0, blinds: 0, totalScore: 0 },
  };
  for (const k of HAND_ORDER) { run.levels[k] = 1; run.played[k] = 0; }
  rollBoss(run);
  return run;
}

function rollBoss(run) {
  if (run.ante >= MAX_ANTE) { run.bosses[run.ante] = 'eclipse'; return; }
  let pool = BOSSES.filter(b => !b.final && !run.usedBosses.includes(b.id));
  if (!pool.length) pool = BOSSES.filter(b => !b.final);
  const b = pick(run, pool);
  run.bosses[run.ante] = b.id;
  run.usedBosses.push(b.id);
}

export function blindTarget(run, ante = run.ante, idx = run.blindIdx) {
  const base = ANTE_BASE[Math.min(ante, MAX_ANTE) - 1];
  const m = idx === 2 && run.bosses[ante] === 'eclipse' ? 2.5 : BLIND_MULT[idx];
  return Math.round(base * m);
}

const sumMask = (run, key) => run.masks.reduce((n, m) => n + (MASK_BY_ID[m.id][key] || 0), 0);
export const handSize = run => Math.max(1, 8 + sumMask(run, 'handSize'));
export const handsPerRound = run => 4 + sumMask(run, 'hands');
export const discardsPerRound = run => 3 + sumMask(run, 'discards');

export function sortHand(run, mode) {
  const so = { S: 0, H: 1, C: 2, D: 3 };
  run.hand.sort((a, b) => {
    if (!!a.fd !== !!b.fd) return a.fd ? 1 : -1;
    return mode === 'suit' ? (so[a.s] - so[b.s] || b.r - a.r) : (b.r - a.r || so[a.s] - so[b.s]);
  });
}

// ---- Round flow ----
export function startBlind(run) {
  if (run.phase !== 'blind') return false;
  const boss = run.blindIdx === 2 ? run.bosses[run.ante] : null;
  run.round = { target: blindTarget(run), score: 0, handsLeft: handsPerRound(run), discardsLeft: discardsPerRound(run),
    handsPlayed: 0, boss, frozen: null };
  run.deck.forEach(c => { c.fd = false; });
  run.draw = shuffle(run, run.deck.slice());
  run.hand = []; run.pile = [];
  run.phase = 'play';
  const gained = [];
  for (const m of run.masks) {
    if (m.id === 'alchemist' && run.items.length < run.maxItems) {
      const t = pick(run, TALISMANS).id;
      run.items.push({ kind: 'tal', id: t });
      gained.push(t);
    }
  }
  drawCards(run, true);
  pickFrozen(run);
  return { gained };
}

function pickFrozen(run) {
  run.round.frozen = run.round.boss === 'cold' && run.masks.length ? pick(run, run.masks).uid : null;
}

export function drawCards(run, initial) {
  let need = handSize(run) - run.hand.length;
  if (!initial && run.round.boss === 'kite') need = Math.min(need, 3);
  const drawn = [];
  while (need-- > 0 && run.draw.length) {
    const c = run.draw.pop();
    c.fd = run.round.boss === 'fog' && rand(run) < 0.25;
    run.hand.push(c);
    drawn.push(c);
  }
  return drawn;
}

export function isDebuffed(run, card) {
  return !!(run.round && run.round.boss === 'odd' && isOdd(card));
}

// Masks that act during scoring, in order, with Shadow Puppet resolved.
export function activeMasks(run) {
  const r = run.round;
  const out = [];
  if (r && r.boss === 'stage' && r.handsPlayed === 0) return out;
  run.masks.forEach((m, i) => {
    if (maskDisabled(run, i)) return;
    let def = MASK_BY_ID[m.id], st = m.st;
    if (def.id === 'shadow') {
      const nx = run.masks[i + 1];
      if (!nx || nx.id === 'shadow') return;
      def = MASK_BY_ID[nx.id]; st = nx.st;
    }
    out.push({ uid: m.uid, def, st, own: m });
  });
  return out;
}
export function maskDisabled(run, i) {
  const r = run.round;
  if (!r || run.phase !== 'play') return false;
  const m = run.masks[i];
  if (r.boss === 'cold' && r.frozen === m.uid) return true;
  if (r.boss === 'eclipse' && i === 0) return true;
  if (r.boss === 'stage' && r.handsPlayed === 0) return true;
  return false;
}

export function scoredType(run, type) {
  if (run.round && run.round.boss === 'drunk') return HAND_ORDER[Math.max(0, HAND_ORDER.indexOf(type) - 1)];
  return type;
}
export function levelOf(run, type) {
  return run.round && run.round.boss === 'gong' ? 1 : run.levels[type];
}

// Quick preview for the UI (no randomness, no masks).
export function preview(run, cards) {
  const ev = evaluate(cards);
  if (!ev) return null;
  const type = scoredType(run, ev.type);
  const lvl = levelOf(run, type);
  return { type, realType: ev.type, level: lvl, ...handValue(type, lvl), scoring: ev.scoring };
}

// Full scoring of a played hand. Returns events for the animation.
export function scorePlay(run, played, held) {
  const r = run.round;
  const ev = evaluate(played);
  const type = scoredType(run, ev.type);
  const lvl = levelOf(run, type);
  const hv = handValue(type, lvl);
  let chips = hv.chips, mult = hv.mult, money = 0;
  const events = [];
  let scoring = ev.scoring.slice();
  if (r && r.boss === 'half') scoring = scoring.slice(0, 3);
  const masks = activeMasks(run);
  const ctx = { run, type, realType: ev.type, contains: ev.contains, played, held,
    scoring: scoring.map(i => played[i]),
    handsLeftAfter: r ? r.handsLeft - 1 : 0, discardsLeft: r ? r.discardsLeft : 0,
    rand: () => rand(run) };
  const push = (base, eff) => {
    if (!eff) return;
    if (eff.chips) { chips += eff.chips; events.push({ ...base, chips: eff.chips, c: chips, m: mult }); }
    if (eff.mult) { mult += eff.mult; events.push({ ...base, mult: eff.mult, c: chips, m: mult }); }
    if (eff.xmult && eff.xmult !== 1) { mult = Math.round(mult * eff.xmult * 1e6) / 1e6; events.push({ ...base, xmult: eff.xmult, c: chips, m: mult }); }
    if (eff.money) { money += eff.money; events.push({ ...base, money: eff.money, c: chips, m: mult }); }
  };
  for (const e of masks) if (e.def.id === e.own.id && e.def.beforeScore) e.def.beforeScore(ctx, e.st);

  scoring.forEach((pi, k) => {
    const card = played[pi];
    if (isDebuffed(run, card)) { events.push({ k: 'card', i: pi, debuff: true, c: chips, m: mult }); return; }
    const extra = [];
    for (const e of masks) if (e.def.retrig) {
      const n = e.def.retrig(ctx, card, k) || 0;
      for (let j = 0; j < n; j++) extra.push(e.uid);
    }
    for (let t = 0; t <= extra.length; t++) {
      if (t > 0) events.push({ k: 'card', i: pi, uid: extra[t - 1], again: true, c: chips, m: mult });
      const B = { k: 'card', i: pi };
      push(B, { chips: rankChips(card) });
      if (card.enh === 'jade') push(B, { chips: 40 });
      if (card.enh === 'gild') push(B, { mult: 4 });
      if (card.enh === 'ember') push(B, { xmult: 1.5 });
      for (const e of masks) if (e.def.onCard) push({ k: 'card', i: pi, uid: e.uid }, e.def.onCard(ctx, card, e.st));
    }
  });
  held.forEach((card, hi) => {
    if (isDebuffed(run, card)) return;
    for (const e of masks) if (e.def.onHeld) push({ k: 'held', i: hi, uid: e.uid }, e.def.onHeld(ctx, card, e.st));
  });
  for (const e of masks) if (e.def.indep) push({ k: 'mask', uid: e.uid }, e.def.indep(ctx, e.st));
  const total = Math.floor(chips * mult + 1e-9);
  return { type, realType: ev.type, level: lvl, base: hv, scoring, events, chips, mult, total, money };
}

export function playHand(run, sel) {
  const r = run.round;
  if (run.phase !== 'play' || !sel.length || sel.length > 5 || r.handsLeft <= 0) return null;
  const set = new Set(sel);
  const played = sel.map(i => run.hand[i]);
  const held = run.hand.filter((_, i) => !set.has(i));
  played.forEach(c => { c.fd = false; });
  const res = scorePlay(run, played, held);
  res.played = played;
  res.held = held;
  res.scoreBefore = r.score;
  r.handsLeft--; r.handsPlayed++;
  r.score += res.total;
  run.money += res.money;
  const st = run.stats;
  st.hands++; st.cardsPlayed += played.length; st.totalScore += res.total; st.earned += res.money;
  if (res.total > st.bestHand) { st.bestHand = res.total; st.bestHandType = res.type; }
  run.played[res.type] = (run.played[res.type] || 0) + 1;
  run.hand = held;
  run.pile.push(...played);
  if (r.score >= r.target) {
    clearBlind(run);
    res.cleared = true;
  } else {
    if (r.boss === 'tide') r.target = Math.ceil(r.target * 1.12);
    if (r.handsLeft <= 0) { run.phase = 'over'; res.over = true; }
    else {
      res.drawn = drawCards(run);
      if (!run.hand.length) { run.phase = 'over'; res.over = true; }
      else pickFrozen(run);
    }
  }
  return res;
}

export function discardCards(run, sel) {
  const r = run.round;
  if (run.phase !== 'play' || r.discardsLeft <= 0 || !sel.length || sel.length > 5) return null;
  let cost = 0;
  if (r.boss === 'thief') { cost = Math.min(2, Math.max(0, run.money)); run.money -= cost; }
  const set = new Set(sel);
  const cards = sel.map(i => run.hand[i]);
  run.hand = run.hand.filter((_, i) => !set.has(i));
  cards.forEach(c => { c.fd = false; });
  run.pile.push(...cards);
  r.discardsLeft--;
  run.stats.discards++; run.stats.cardsDiscarded += cards.length;
  for (const m of run.masks) { const d = MASK_BY_ID[m.id]; if (d.onDiscard) d.onDiscard(run, m.st, cards); }
  const drawn = drawCards(run);
  if (!run.hand.length) run.phase = 'over';
  return { cards, drawn, cost };
}

function clearBlind(run) {
  const r = run.round;
  run.stats.blinds++;
  for (const m of run.masks) { const d = MASK_BY_ID[m.id]; if (d.onBlindCleared) d.onBlindCleared(run, m.st); }
  run.deck.forEach(c => { c.fd = false; });
  if (run.ante >= MAX_ANTE && run.blindIdx === 2) { run.phase = 'won'; return; }
  const lines = [{ key: 'reward', amount: BLIND_REWARD[run.blindIdx] }];
  if (r.handsLeft > 0) lines.push({ key: 'handsLeft', amount: r.handsLeft, n: r.handsLeft });
  const interest = Math.min(5, Math.floor(Math.max(0, run.money) / 5));
  if (interest > 0) lines.push({ key: 'interest', amount: interest });
  run.masks.forEach((m, i) => {
    let d = MASK_BY_ID[m.id];
    if (d.id === 'shadow') { const nx = run.masks[i + 1]; d = nx && nx.id !== 'shadow' ? MASK_BY_ID[nx.id] : null; }
    if (d && d.roundEnd) lines.push({ key: 'mask', mask: m.id, amount: d.roundEnd(run, m.st) });
  });
  run.cash = { lines, total: lines.reduce((n, l) => n + l.amount, 0) };
  run.phase = 'cashout';
}

export function collectCash(run) {
  if (run.phase !== 'cashout') return false;
  run.money += run.cash.total;
  run.stats.earned += run.cash.total;
  run.cash = null;
  run.round = null;
  run.hand = []; run.draw = []; run.pile = [];
  run.phase = 'shop';
  run.shop = { offers: genOffers(run), rerollCost: REROLL_BASE };
  return true;
}

// ---- Shop ----
function randMask(run, exclude, rarity) {
  if (!rarity) { const x = rand(run); rarity = x < 0.66 ? 1 : x < 0.93 ? 2 : 3; }
  let pool = MASKS.filter(m => m.rarity === rarity && !exclude.has(m.id));
  if (!pool.length) pool = MASKS.filter(m => !exclude.has(m.id));
  return pool.length ? pick(run, pool) : null;
}
export function availableConsts(run) {
  return HAND_ORDER.filter(h => !SECRET_HANDS.includes(h) || run.played[h] > 0);
}
function genOffers(run) {
  const o = [];
  const owned = new Set(run.masks.map(m => m.id));
  for (let i = 0; i < 2; i++) {
    const d = randMask(run, owned);
    if (d) { owned.add(d.id); o.push({ kind: 'mask', id: d.id, price: d.cost }); }
  }
  for (let i = 0; i < 2; i++) {
    if (rand(run) < 0.5) o.push({ kind: 'const', id: pick(run, availableConsts(run)), price: CONST_PRICE });
    else o.push({ kind: 'tal', id: pick(run, TALISMANS).id, price: TAL_PRICE });
  }
  return o;
}

function addMask(run, id) {
  const d = MASK_BY_ID[id];
  run.masks.push({ uid: run.nextUid++, id, st: d.init ? d.init() : {} });
}

export function buy(run, i) {
  if (run.phase !== 'shop') return { err: 'phase' };
  const o = run.shop.offers[i];
  if (!o) return { err: 'gone' };
  if (run.money < o.price) return { err: 'money' };
  if (o.kind === 'mask' && run.masks.length >= run.maxMasks) return { err: 'maskSlots' };
  if (o.kind === 'tal' && run.items.length >= run.maxItems) return { err: 'itemSlots' };
  run.money -= o.price;
  run.stats.bought++;
  if (o.kind === 'mask') addMask(run, o.id);
  else if (o.kind === 'const') { run.levels[o.id]++; run.stats.constellations++; }
  else run.items.push({ kind: 'tal', id: o.id });
  run.shop.offers[i] = null;
  return { ok: true, offer: o };
}

export function reroll(run) {
  if (run.phase !== 'shop') return { err: 'phase' };
  if (run.money < run.shop.rerollCost) return { err: 'money' };
  run.money -= run.shop.rerollCost;
  run.shop.rerollCost++;
  run.stats.rerolls++;
  for (const m of run.masks) { const d = MASK_BY_ID[m.id]; if (d.onReroll) d.onReroll(run, m.st); }
  run.shop.offers = genOffers(run);
  return { ok: true };
}

export const sellValue = m => Math.max(1, Math.floor(MASK_BY_ID[m.id].cost / 2));
export function sellMask(run, uid) {
  const i = run.masks.findIndex(m => m.uid === uid);
  if (i < 0 || run.phase === 'over' || run.phase === 'won') return { err: 'gone' };
  const v = sellValue(run.masks[i]);
  run.masks.splice(i, 1);
  run.money += v;
  run.stats.sold++;
  if (run.round && run.round.frozen === uid) pickFrozen(run);
  return { ok: true, value: v };
}
export function moveMask(run, uid, dir) {
  const i = run.masks.findIndex(m => m.uid === uid);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= run.masks.length) return false;
  [run.masks[i], run.masks[j]] = [run.masks[j], run.masks[i]];
  return true;
}

export function mostPlayed(run) {
  let best = 'pair', n = -1;
  for (const h of HAND_ORDER) if (run.played[h] >= n) { n = run.played[h]; best = h; }
  return n > 0 ? best : 'pair';
}

// Use a held talisman. sel = hand indices in the order they were selected.
export function useItem(run, idx, sel = []) {
  const it = run.items[idx];
  if (!it) return { err: 'gone' };
  const def = TAL_BY_ID[it.id];
  if (def.need) {
    if (run.phase !== 'play') return { err: 'needPlay' };
    if (sel.length < def.need[0] || sel.length > def.need[1]) return { err: 'select', need: def.need };
  }
  const cards = sel.map(i => run.hand[i]).filter(Boolean);
  if (def.need && cards.some(c => c.fd)) return { err: 'facedown' };
  const out = { ok: true, id: it.id };
  switch (it.id) {
    case 'gild': case 'jade': case 'ember': cards.forEach(c => { c.enh = it.id; }); break;
    case 'dye': { const s = cards[0].s; cards.forEach(c => { c.s = s; }); break; }
    case 'ascend': cards.forEach(c => { c.r = c.r === 14 ? 2 : c.r + 1; }); break;
    case 'ash': {
      const ids = new Set(cards.map(c => c.id));
      run.deck = run.deck.filter(c => !ids.has(c.id));
      run.hand = run.hand.filter(c => !ids.has(c.id));
      break;
    }
    case 'twin': {
      const c = cards[0];
      const copy = { id: run.nextCardId++, r: c.r, s: c.s, enh: c.enh, fd: false };
      run.deck.push(copy);
      run.hand.push(copy);
      out.card = copy;
      break;
    }
    case 'fortune': { const g = Math.min(Math.max(0, run.money), 20); run.money += g; run.stats.earned += g; out.gain = g; break; }
    case 'starchart': { const h = mostPlayed(run); run.levels[h]++; out.hand = h; break; }
    case 'summon': {
      if (run.masks.length >= run.maxMasks) return { err: 'maskSlots' };
      const d = randMask(run, new Set(run.masks.map(m => m.id)), 1);
      if (!d) return { err: 'maskSlots' };
      addMask(run, d.id); out.mask = d.id; break;
    }
  }
  run.items.splice(idx, 1);
  run.stats.talismans++;
  return out;
}

export function nextBlind(run) {
  if (run.phase !== 'shop') return false;
  run.shop = null;
  run.blindIdx++;
  if (run.blindIdx > 2) { run.blindIdx = 0; run.ante++; rollBoss(run); }
  run.phase = 'blind';
  return true;
}

// ---- Save / load ----
export function serialize(run) {
  const ids = a => a.map(c => c.id);
  return JSON.stringify({ ...run, draw: ids(run.draw), hand: ids(run.hand), pile: ids(run.pile) });
}
export function deserialize(str) {
  const run = JSON.parse(str);
  if (!run || run.v !== 1 || !Array.isArray(run.deck)) return null;
  const byId = new Map(run.deck.map(c => [c.id, c]));
  const map = a => (a || []).map(id => byId.get(id)).filter(Boolean);
  run.draw = map(run.draw); run.hand = map(run.hand); run.pile = map(run.pile);
  for (const m of run.masks) if (!MASK_BY_ID[m.id]) return null;
  return run;
}

export { HANDS, HAND_ORDER, handValue, evaluate };
