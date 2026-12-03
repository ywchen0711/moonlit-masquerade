// UI layer: screens, rendering, input, score animation.
import * as E from './engine.js';
import { HANDS, handValue, MASK_BY_ID, TAL_BY_ID, CONSTS, BOSS_BY_ID, WATCHES } from './data.js';
import { HAND_ORDER, SECRET_HANDS, SUITS, RANKS, rankLabel } from './cards.js';
import { cardSVG, cardBackSVG, maskSVG, constSVG, talSVG, logoSVG, suitIcon, SUIT_COLOR } from './art.js';
import { t, L, initLang, setLang, getLang, TUTORIAL } from './i18n.js';
import { sfx, unlock, isMuted, setMuted } from './audio.js';
import * as S from './storage.js';

const $ = s => document.querySelector(s);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

let run = null;
let selIds = [];
let busy = false;
let turbo = false;
let sortMode = S.load('sort', 'rank');
let speed = S.load('speed', 1);
let dealIds = new Set();

// ---------- helpers ----------
function fmt(n) {
  if (!Number.isFinite(n)) return '∞';
  if (Math.abs(n) >= 1e12) return n.toExponential(2).replace('+', '');
  return Math.floor(n).toLocaleString('en-US');
}
function fmtMult(m) {
  if (Math.abs(m) >= 1e12) return m.toExponential(2).replace('+', '');
  const r = Math.round(m * 100) / 100;
  return Number.isInteger(r) ? r.toLocaleString('en-US') : r.toFixed(r * 10 % 1 === 0 ? 1 : 2);
}
const handName = h => L(HANDS[h].name);
const wait = ms => new Promise(r => setTimeout(r, turbo ? Math.min(ms, 50) : ms / speed));
function toast(msg, kind = '') {
  const tEl = $('#toast');
  const d = el('div', 'toast ' + kind, esc(msg));
  tEl.appendChild(d);
  setTimeout(() => d.classList.add('out'), 1900);
  setTimeout(() => d.remove(), 2400);
}
function persist() {
  if (!run) return;
  if (run.phase === 'over' || run.phase === 'won') S.remove('run');
  else S.saveRaw('run', E.serialize(run));
}
function loadSaved() {
  try {
    const raw = S.loadRaw('run');
    return raw ? E.deserialize(raw) : null;
  } catch (e) { return null; }
}
function errText(r) {
  switch (r.err) {
    case 'money': return t('errMoney');
    case 'maskSlots': return t('errMaskSlots');
    case 'itemSlots': return t('errItemSlots');
    case 'select': return r.need[0] === r.need[1] ? t('errSelect1', { a: r.need[0] }) : t('errSelect', { a: r.need[0], b: r.need[1] });
    case 'needPlay': return t('errNeedPlay');
    case 'facedown': return t('errFacedown');
    default: return '…';
  }
}

// ---------- screens ----------
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('hidden', s.id !== id));
  hideTip();
  if (id === 'game') requestAnimationFrame(layout);
}

function renderTitle() {
  const saved = loadSaved();
  const best = S.load('best', null);
  const lang = getLang();
  const fanCards = [{ r: 14, s: 'S' }, { r: 13, s: 'H' }, { r: 12, s: 'D', enh: 'gild' }, { r: 11, s: 'C' }, { r: 10, s: 'H' }];
  let rec = `<div class="rec-empty">${t('noRecord')}</div>`;
  if (best && best.runs) {
    rec = `<div class="rec-title">${t('best')}</div><div class="rec-row">
      <span>${t('bestNight', { n: best.bestNight })}</span><span>${t('wins', { n: best.wins })}</span><span>${t('bestHandRec', { n: fmt(best.bestHand) })}</span></div>`;
  }
  $('#title').innerHTML = `
    <div class="title-wrap">
      <div class="title-art">
        <div class="logo">${logoSVG()}</div>
        <div class="fan">${fanCards.map((c, i) => `<div class="fan-card" style="--i:${i - 2}">${cardSVG(c)}</div>`).join('')}</div>
      </div>
      <div class="title-text">
        <h1>${t('title')}</h1>
        <div class="alt-title">${lang === 'zh' ? 'Moonlit Masquerade' : '月下戲面'}</div>
        <p class="sub">${t('subtitle')}</p>
        <div class="menu-btns">
          ${saved ? `<button class="btn primary" id="tContinue">${t('continue')} · ${t('night', { n: saved.ante })}</button>` : ''}
          <button class="btn ${saved ? '' : 'primary'}" id="tNew">${t('newRun')}</button>
          <button class="btn" id="tHow">${t('howTo')}</button>
        </div>
        <div class="toggles">
          <div class="seg" role="group" aria-label="${t('language')}">
            <button data-lang="zh" class="${lang === 'zh' ? 'on' : ''}">中文</button><button data-lang="en" class="${lang === 'en' ? 'on' : ''}">English</button>
          </div>
          <button class="btn small" id="tSound">${t('sound')}：${isMuted() ? t('off') : t('on')}</button>
        </div>
        <div class="records">${rec}</div>
      </div>
    </div>`;
  if (saved) $('#tContinue').onclick = () => { sfx.click(); run = saved; enterGame(); };
  $('#tNew').onclick = () => {
    sfx.click();
    if (saved) confirmBox(t('confirmNew'), () => startNewRun());
    else startNewRun();
  };
  $('#tHow').onclick = () => { sfx.click(); showTutorial(); };
  $('#tSound').onclick = () => { setMuted(!isMuted()); sfx.click(); renderTitle(); };
  document.querySelectorAll('#title [data-lang]').forEach(b => {
    b.onclick = () => { setLang(b.dataset.lang); sfx.click(); renderTitle(); };
  });
}

function startNewRun() {
  run = E.newRun();
  selIds = [];
  persist();
  enterGame();
  if (!S.load('tutorialSeen', false)) showTutorial();
}

function enterGame() {
  selIds = [];
  busy = false;
  buildSide();
  showScreen('game');
  renderAll();
  if (run.phase === 'over' || run.phase === 'won') showEnd();
}

// ---------- side panel ----------
function buildSide() {
  $('#side').innerHTML = `
    <div class="blind" id="sBlind">
      <div class="night" id="sNight"></div>
      <div class="bname" id="sBlindName"></div>
      <div class="brule" id="sRule"></div>
      <div class="btarget"><span>${t('target')}</span><b id="sTarget"></b></div>
    </div>
    <div class="score"><span>${t('roundScore')}</span><b id="sScore">0</b></div>
    <div class="calc" id="sCalc">
      <div class="hname" id="sHand">&nbsp;</div>
      <div class="cm"><span class="chipsBox" id="sChips">0</span><span class="xx">×</span><span class="multBox" id="sMult">0</span></div>
    </div>
    <div class="counters">
      <div class="ctr hands"><span>${t('hands')}</span><b id="sHands"></b></div>
      <div class="ctr discs"><span>${t('discards')}</span><b id="sDiscards"></b></div>
      <div class="ctr money"><span>${t('money')}</span><b id="sMoney"></b></div>
    </div>
    <div class="sidebtns">
      <button class="btn small" id="bHands">${t('handsInfo')}</button>
      <button class="btn small" id="bDeck">${t('deckInfo')}</button>
      <button class="btn small" id="bMenu">${t('menu')}</button>
    </div>`;
  $('#bHands').onclick = () => { sfx.click(); showHandsInfo(); };
  $('#bDeck').onclick = () => { sfx.click(); showDeck(); };
  $('#bMenu').onclick = () => { sfx.click(); showMenu(); };
  $('#masksLabel').textContent = t('masksLabel');
  $('#itemsLabel').textContent = t('itemsLabel');
}

function watchName(idx = run.blindIdx, ante = run.ante) {
  return idx === 2 ? L(BOSS_BY_ID[run.bosses[ante]].name) : L(WATCHES[idx].name);
}

function updateSide(opts = {}) {
  const r = run.round;
  const boss = run.blindIdx === 2 ? BOSS_BY_ID[run.bosses[run.ante]] : null;
  $('#sNight').textContent = t('nightOf', { n: run.ante }) + ' · ' + L(WATCHES[run.blindIdx].name);
  const inShop = run.phase === 'shop';
  $('#sBlindName').textContent = inShop ? t('shop') : watchName();
  $('#sRule').textContent = boss && !inShop ? L(boss.rule) : '';
  $('#sBlind').style.setProperty('--bc', boss ? boss.color : run.blindIdx === 1 ? '#3b5a9a' : '#2f6f5f');
  $('#sBlind').classList.toggle('boss', !!boss && !inShop);
  $('#sTarget').textContent = inShop ? '—' : fmt(r ? r.target : E.blindTarget(run));
  if (!opts.keepScore) $('#sScore').textContent = fmt(r ? r.score : 0);
  $('#sHands').textContent = r ? r.handsLeft : E.handsPerRound(run);
  $('#sDiscards').textContent = r ? r.discardsLeft : E.discardsPerRound(run);
  $('#sMoney').textContent = '$' + run.money;
  if (!opts.keepCalc) updateCalc();
}

function updateCalc() {
  const cards = selCards();
  if (run.phase === 'play' && cards.length) {
    if (cards.some(c => c.fd)) {
      setCalc('???', '?', '?');
    } else {
      const p = E.preview(run, cards);
      setCalc(`${handName(p.type)} <small>${t('level', { n: p.level })}</small>`, fmt(p.chips), fmtMult(p.mult));
    }
  } else setCalc('&nbsp;', '0', '0');
}
function setCalc(name, c, m) {
  $('#sHand').innerHTML = name;
  $('#sChips').textContent = c;
  $('#sMult').textContent = m;
}

// ---------- masks & items ----------
function renderMasks() {
  const box = $('#masks');
  box.innerHTML = '';
  for (let i = 0; i < run.maxMasks; i++) {
    const m = run.masks[i];
    if (!m) { box.appendChild(el('div', 'slot empty')); continue; }
    const d = MASK_BY_ID[m.id];
    const off = E.maskDisabled(run, i);
    const frozen = off && run.round && run.round.boss === 'cold';
    const e = el('div', `slot mask r${d.rarity}${off ? ' off' : ''}`, maskSVG(m.id) + (frozen ? `<span class="badge-frozen">${t('frozen')}</span>` : ''));
    e.dataset.uid = m.uid;
    e.title = L(d.name);
    e.setAttribute('role', 'button');
    e.setAttribute('aria-label', L(d.name));
    e.onclick = ev => { ev.stopPropagation(); if (!busy) maskTip(m.uid, e); };
    box.appendChild(e);
  }
  $('#masksLabel').textContent = `${t('masksLabel')} ${run.masks.length}/${run.maxMasks}`;
}

function renderItems() {
  const box = $('#items');
  box.innerHTML = '';
  for (let i = 0; i < run.maxItems; i++) {
    const it = run.items[i];
    if (!it) { box.appendChild(el('div', 'slot empty')); continue; }
    const d = TAL_BY_ID[it.id];
    const e = el('div', 'slot item', talSVG(d));
    e.title = L(d.name);
    e.setAttribute('role', 'button');
    e.setAttribute('aria-label', L(d.name));
    e.onclick = ev => { ev.stopPropagation(); if (!busy) itemTip(i, e); };
    box.appendChild(e);
  }
  $('#itemsLabel').textContent = `${t('itemsLabel')} ${run.items.length}/${run.maxItems}`;
}

function maskDescHTML(id, st, extra = '') {
  const d = MASK_BY_ID[id];
  const cur = d.cur && st ? `<div class="tcur">${t('current', { v: d.cur(st, run) })}</div>` : '';
  return `<div class="tname">${esc(L(d.name))}</div><div class="tkind r${d.rarity}">${t('kindMask')} · ${t('rarity' + d.rarity)}</div>
    <div class="tdesc">${esc(L(d.desc))}</div>${cur}${extra}`;
}

function maskTip(uid, anchor) {
  const i = run.masks.findIndex(m => m.uid === uid);
  if (i < 0) return;
  const m = run.masks[i];
  sfx.click();
  const off = E.maskDisabled(run, i) ? `<div class="tcur warn">${t('disabledNow')}</div>` : '';
  const btns = [];
  if (i > 0) btns.push({ label: t('moveL'), fn: () => { E.moveMask(run, uid, -1); afterChange(); } });
  if (i < run.masks.length - 1) btns.push({ label: t('moveR'), fn: () => { E.moveMask(run, uid, 1); afterChange(); } });
  btns.push({ label: t('sell', { n: E.sellValue(m) }), cls: 'danger', fn: () => {
    const r = E.sellMask(run, uid);
    if (r.ok) { sfx.money(); afterChange(); }
  } });
  showTip(anchor, maskDescHTML(m.id, m.st, off), btns);
}

function itemTip(i, anchor) {
  const it = run.items[i];
  const d = TAL_BY_ID[it.id];
  sfx.click();
  showTip(anchor, `<div class="tname">${esc(L(d.name))}</div><div class="tkind">${t('kindTal')}</div><div class="tdesc">${esc(L(d.desc))}</div>`,
    [{ label: t('use'), cls: 'primary', fn: () => useItem(i) }]);
}

function useItem(i) {
  const it = run.items[i];
  const idx = selIdx();
  const r = E.useItem(run, i, idx);
  if (r.err) { sfx.error(); toast(errText(r), 'bad'); return; }
  sfx.magic();
  toast(t('usedTal', { n: L(TAL_BY_ID[it.id].name) }));
  if (r.hand) toast(t('levelUp', { h: handName(r.hand), n: run.levels[r.hand] }));
  if (TAL_BY_ID[it.id].need) {
    selIds = selIds.filter(id => run.hand.some(c => c.id === id));
    if (it.id === 'twin' && r.card) dealIds = new Set([r.card.id]);
    if (it.id === 'ash') selIds = [];
  }
  afterChange();
}

function afterChange() {
  hideTip();
  persist();
  renderAll();
}

// ---------- tip popover ----------
let tipAnchor = null;
function showTip(anchor, html, buttons = []) {
  const tip = $('#tip');
  tip.innerHTML = `<div class="tbody">${html}</div>` + (buttons.length ? `<div class="tbtns"></div>` : '');
  const bb = tip.querySelector('.tbtns');
  buttons.forEach(b => {
    const btn = el('button', 'btn small ' + (b.cls || ''), esc(b.label));
    btn.onclick = ev => { ev.stopPropagation(); b.fn(); };
    bb.appendChild(btn);
  });
  tip.classList.remove('hidden');
  tipAnchor = anchor;
  const r = anchor.getBoundingClientRect();
  const tw = tip.offsetWidth, th = tip.offsetHeight;
  const vw = window.innerWidth, vh = window.innerHeight;
  let x = r.left + r.width / 2 - tw / 2;
  x = Math.max(8, Math.min(vw - tw - 8, x));
  let y = r.bottom + 8;
  if (y + th > vh - 8) y = r.top - th - 8;
  if (y < 8) y = Math.max(8, (vh - th) / 2);
  tip.style.left = x + 'px';
  tip.style.top = y + 'px';
}
function hideTip() { $('#tip').classList.add('hidden'); tipAnchor = null; }

// ---------- stage ----------
function renderStage() {
  const stage = $('#stage');
  $('#game').dataset.phase = run.phase;
  if (run.phase === 'blind') return renderBlindSelect(stage);
  if (run.phase === 'cashout') return renderCashout(stage);
  if (run.phase === 'shop') return renderShop(stage);
  stage.innerHTML = `<div class="playrow" id="playRow"></div><div class="stage-msg" id="stageMsg"></div>`;
  updateStageMsg();
}
function updateStageMsg() {
  const m = $('#stageMsg');
  if (!m) return;
  m.textContent = run.phase === 'play' && !selIds.length && !busy ? t('selectHint') : '';
}

function bossToken(b, size = 56) {
  const ch = L(b.name).slice(0, 1);
  return `<svg viewBox="0 0 60 60" width="${size}" height="${size}" aria-hidden="true"><circle cx="30" cy="30" r="27" fill="${b.color}" stroke="#e9c46a" stroke-width="2.5"/>
    <circle cx="30" cy="30" r="21" fill="none" stroke="#e9c46a" stroke-opacity=".45" stroke-dasharray="2 3"/>
    <text x="30" y="38" text-anchor="middle" font-size="${getLang() === 'zh' ? 22 : 24}" font-weight="700" fill="#f7f0de" font-family="'Noto Serif TC','Songti TC',Georgia,serif">${esc(ch)}</text></svg>`;
}
let clipN = 0;
function moonToken(phase, size = 56) {
  const cid = 'mc' + (++clipN);
  const cover = phase === 0 ? '<circle cx="40" cy="24" r="22" fill="#1d2748"/>' : '<rect x="30" y="0" width="30" height="60" fill="#1d2748"/>';
  return `<svg viewBox="0 0 60 60" width="${size}" height="${size}" aria-hidden="true"><circle cx="30" cy="30" r="27" fill="#1d2748" stroke="#e9c46a" stroke-width="2"/>
    <clipPath id="${cid}"><circle cx="30" cy="30" r="21"/></clipPath><g clip-path="url(#${cid})"><circle cx="30" cy="30" r="21" fill="#f3e3b0"/>${cover}</g></svg>`;
}

function renderBlindSelect(stage) {
  const cards = [0, 1, 2].map(i => {
    const boss = i === 2 ? BOSS_BY_ID[run.bosses[run.ante]] : null;
    const state = i < run.blindIdx ? 'done' : i === run.blindIdx ? 'current' : 'later';
    return `<div class="bcard ${state}${boss ? ' boss' : ''}" style="--bc:${boss ? boss.color : '#2f4f7a'}">
      <div class="bwatch">${L(WATCHES[i].name)}</div>
      <div class="btoken">${boss ? bossToken(boss) : moonToken(i)}</div>
      <div class="bnm">${esc(watchName(i))}</div>
      <div class="btg"><span>${t('target')}</span><b>${fmt(E.blindTarget(run, run.ante, i))}</b></div>
      <div class="brw">${t('reward')} <b>$${E.BLIND_REWARD[i]}</b></div>
      <div class="brl">${boss ? esc(L(boss.rule)) : t('noRule')}</div>
      ${state === 'current' ? `<button class="btn primary" id="bStart">${t('start')}</button>` : `<div class="bstate">${state === 'done' ? t('cleared') : t('upcoming')}</div>`}
    </div>`;
  }).join('');
  stage.innerHTML = `<div class="panel blinds-panel"><h2>${t('night', { n: run.ante })}</h2><div class="blinds">${cards}</div></div>`;
  $('#bStart').onclick = () => {
    if (busy) return;
    unlock();
    const res = E.startBlind(run);
    selIds = [];
    dealIds = new Set(run.hand.map(c => c.id));
    E.sortHand(run, sortMode);
    if (run.round.boss) { sfx.gong(); toast(L(BOSS_BY_ID[run.round.boss].name) + ' — ' + L(BOSS_BY_ID[run.round.boss].rule), 'boss'); }
    else sfx.deal();
    if (res && res.gained) res.gained.forEach(id => toast(t('gotTal', { n: L(TAL_BY_ID[id].name) })));
    persist();
    renderAll();
  };
}

function renderCashout(stage) {
  const c = run.cash;
  const lines = c.lines.map(l => {
    let label = l.key === 'reward' ? t('cashReward') : l.key === 'handsLeft' ? t('cashHands', { n: l.n }) : l.key === 'interest' ? t('cashInterest') : L(MASK_BY_ID[l.mask].name);
    return `<div class="cline"><span>${esc(label)}</span><b>+$${l.amount}</b></div>`;
  }).join('');
  stage.innerHTML = `<div class="panel cash-panel"><h2>${t('clearedTitle')}</h2>
    <div class="cscore">${t('roundScore')} <b>${fmt(run.round ? run.round.score : 0)}</b> / ${fmt(run.round ? run.round.target : 0)}</div>
    <div class="clines">${lines}</div>
    <button class="btn primary big" id="bCollect">${t('collect', { n: c.total })}</button></div>`;
  $('#bCollect').onclick = () => {
    E.collectCash(run);
    sfx.money();
    persist();
    renderAll();
  };
}

function offerInfo(o) {
  if (o.kind === 'mask') { const d = MASK_BY_ID[o.id]; return { art: maskSVG(o.id), name: L(d.name), kind: t('kindMask'), cls: 'mask r' + d.rarity }; }
  if (o.kind === 'const') return { art: constSVG(o.id), name: L(CONSTS[o.id].name), kind: handName(o.id), cls: 'const' };
  const d = TAL_BY_ID[o.id];
  return { art: talSVG(d), name: L(d.name), kind: t('kindTal'), cls: 'tal' };
}
function offerDesc(o) {
  if (o.kind === 'mask') return maskDescHTML(o.id, null);
  if (o.kind === 'const') {
    const h = HANDS[o.id];
    return `<div class="tname">${esc(L(CONSTS[o.id].name))}</div><div class="tkind">${t('kindConst')}</div>
      <div class="tdesc">${esc(t('constDesc', { h: handName(o.id), n: run.levels[o.id], c: h.ic, m: h.im }))}</div>`;
  }
  const d = TAL_BY_ID[o.id];
  return `<div class="tname">${esc(L(d.name))}</div><div class="tkind">${t('kindTal')}</div><div class="tdesc">${esc(L(d.desc))}</div>`;
}

function renderShop(stage) {
  const offers = run.shop.offers.map((o, i) => {
    if (!o) return `<div class="offer sold"><div class="oart"></div><div class="oname">${t('sold')}</div></div>`;
    const info = offerInfo(o);
    const afford = run.money >= o.price;
    return `<div class="offer" data-i="${i}">
      <div class="oart ${info.cls}" data-i="${i}" role="button" aria-label="${esc(info.name)}">${info.art}</div>
      <div class="oname">${esc(info.name)}</div><div class="okind">${esc(info.kind)}</div>
      <button class="btn buy${afford ? '' : ' poor'}" data-i="${i}">${t('buy')} $${o.price}</button></div>`;
  }).join('');
  stage.innerHTML = `<div class="panel shop-panel">
    <div class="shop-head"><h2>${t('shop')}</h2><div class="shop-money">$${run.money}</div></div>
    <div class="offers">${offers}</div>
    <div class="shop-btns">
      <button class="btn${run.money >= run.shop.rerollCost ? '' : ' poor'}" id="bReroll">${t('reroll', { n: run.shop.rerollCost })}</button>
      <button class="btn primary" id="bNext">${t('nextWatch')}</button>
    </div></div>`;
  stage.querySelectorAll('.oart[data-i]').forEach(a => {
    a.onclick = ev => {
      ev.stopPropagation();
      const i = +a.dataset.i;
      const o = run.shop.offers[i];
      sfx.click();
      showTip(a, offerDesc(o), [{ label: `${t('buy')} $${o.price}`, cls: 'primary', fn: () => doBuy(i) }]);
    };
  });
  stage.querySelectorAll('.buy').forEach(b => { b.onclick = ev => { ev.stopPropagation(); doBuy(+b.dataset.i); }; });
  $('#bReroll').onclick = () => {
    const r = E.reroll(run);
    if (r.err) { sfx.error(); toast(errText(r), 'bad'); return; }
    sfx.deal();
    afterChange();
  };
  $('#bNext').onclick = () => {
    sfx.click();
    E.nextBlind(run);
    afterChange();
  };
}

function doBuy(i) {
  const r = E.buy(run, i);
  if (r.err) { sfx.error(); toast(errText(r), 'bad'); return; }
  sfx.buy();
  if (r.offer.kind === 'const') toast(t('levelUp', { h: handName(r.offer.id), n: run.levels[r.offer.id] }));
  afterChange();
}

// ---------- hand ----------
function selIdx() {
  return selIds.map(id => run.hand.findIndex(c => c.id === id)).filter(i => i >= 0);
}
function selCards() { return selIdx().map(i => run.hand[i]); }

function renderHand(cards = run.hand, interactive = true) {
  const box = $('#hand');
  box.innerHTML = '';
  if (run.phase !== 'play' && interactive) return;
  cards.forEach((c, i) => {
    const e = el('div', 'card' + (c.fd ? ' fd' : '') + (selIds.includes(c.id) ? ' sel' : '') + (dealIds.has(c.id) ? ' deal' : ''), c.fd ? cardBackSVG() : cardSVG(c));
    e.dataset.id = c.id;
    e.dataset.hi = i;
    if (dealIds.has(c.id)) e.style.animationDelay = (i * 40) + 'ms';
    e.setAttribute('role', 'button');
    e.setAttribute('aria-label', c.fd ? '?' : rankLabel(c.r) + { S: '♠', H: '♥', C: '♣', D: '♦' }[c.s]);
    if (interactive) e.onclick = ev => { ev.stopPropagation(); toggleCard(c.id); };
    box.appendChild(e);
  });
  dealIds = new Set();
  layoutHand();
}

function toggleCard(id) {
  if (busy || run.phase !== 'play') return;
  unlock();
  hideTip();
  const k = selIds.indexOf(id);
  if (k >= 0) { selIds.splice(k, 1); sfx.deselect(); }
  else {
    if (selIds.length >= 5) { sfx.error(); toast(t('errMax5'), 'bad'); return; }
    selIds.push(id); sfx.select();
  }
  document.querySelectorAll('#hand .card').forEach(e => e.classList.toggle('sel', selIds.includes(+e.dataset.id)));
  updateCalc();
  renderActions();
  updateStageMsg();
}

function renderActions() {
  const a = $('#actions');
  if (run.phase !== 'play') { a.innerHTML = ''; return; }
  const r = run.round;
  const n = selIds.length;
  a.innerHTML = `
    <button class="btn act play" id="aPlay" ${!n || busy ? 'disabled' : ''}>${t('play')}<small>${r.handsLeft}</small></button>
    <button class="btn act sort" id="aSort" ${busy ? 'disabled' : ''}>${sortMode === 'rank' ? t('sortSuit') : t('sortRank')}</button>
    <button class="btn act disc" id="aDisc" ${!n || busy || r.discardsLeft <= 0 ? 'disabled' : ''}>${t('discard')}<small>${r.discardsLeft}</small></button>`;
  $('#aPlay').onclick = doPlay;
  $('#aDisc').onclick = doDiscard;
  $('#aSort').onclick = doSort;
}

function doSort() {
  if (busy || run.phase !== 'play') return;
  sortMode = sortMode === 'rank' ? 'suit' : 'rank';
  S.save('sort', sortMode);
  E.sortHand(run, sortMode);
  sfx.deal();
  persist();
  renderHand();
  renderActions();
}

function renderAll() {
  updateSide();
  renderMasks();
  renderItems();
  renderStage();
  renderHand();
  renderActions();
  layout();
}

// ---------- layout ----------
function layout() {
  const game = $('#game');
  if (game.classList.contains('hidden') || !run) return;
  const board = $('#board');
  const W = board.clientWidth, H = board.clientHeight || window.innerHeight;
  const root = document.documentElement.style;
  const mw = Math.max(34, Math.min(84, (W - 6 * 7 - 20) / 7.1, H * 0.13));
  root.setProperty('--mw', mw.toFixed(1) + 'px');
  const n = Math.max(run.hand.length, E.handSize(run));
  let cw = Math.min(118, W / (n * 0.66 + 0.34), (H * 0.27) / 1.4);
  cw = Math.max(40, cw);
  root.setProperty('--cw', cw.toFixed(1) + 'px');
  root.setProperty('--pw', Math.min(cw * 0.95, (W - 24) / 5.6).toFixed(1) + 'px');
  const ow = Math.max(58, Math.min(124, (W - 56) / 4.4, (H - 190) / 2.1));
  root.setProperty('--ow', ow.toFixed(1) + 'px');
  layoutHand();
}

function layoutHand() {
  const box = $('#hand');
  const cards = [...box.children];
  if (!cards.length) return;
  const W = box.clientWidth;
  const cw = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--cw')) || 70;
  const n = cards.length;
  const gap = cw * 0.08;
  let step, start;
  if (n * cw + (n - 1) * gap <= W) { step = cw + gap; start = (W - (n * cw + (n - 1) * gap)) / 2; }
  else { step = n > 1 ? (W - cw) / (n - 1) : 0; start = 0; }
  cards.forEach((e, i) => {
    e.style.left = (start + i * step).toFixed(1) + 'px';
    e.style.zIndex = i + 1;
  });
}

// ---------- play & discard ----------
async function doPlay() {
  if (busy || run.phase !== 'play') return;
  const idx = selIdx();
  if (!idx.length) return;
  unlock();
  hideTip();
  busy = true; turbo = false;
  const oldScore = run.round.score;
  const target = run.round.target;
  const res = E.playHand(run, idx);
  if (!res) { busy = false; return; }
  selIds = [];
  persist();
  renderActions();
  updateStageMsg();
  // show held cards and the played row
  renderHand(res.held, false);
  const row = $('#playRow');
  row.innerHTML = '';
  const scoringSet = new Set(res.scoring);
  res.played.forEach((c, i) => {
    const e = el('div', 'pcard' + (scoringSet.has(i) ? ' scoring' : ' idle'), cardSVG(c));
    e.style.animationDelay = (i * 60) + 'ms';
    row.appendChild(e);
  });
  sfx.deal();
  const typeLabel = handName(res.type) + (res.type !== res.realType ? ` <small>(${handName(res.realType)})</small>` : '');
  setCalc(`${typeLabel} <small>${t('level', { n: res.level })}</small>`, fmt(res.base.chips), fmtMult(res.base.mult));
  $('#sCalc').classList.add('flash');
  await wait(520);
  $('#sCalc').classList.remove('flash');

  let step = 0;
  for (const ev of res.events) {
    let target = null;
    if (ev.k === 'card') target = row.children[ev.i];
    else if (ev.k === 'held') target = $('#hand').children[ev.i];
    else target = maskEl(ev.uid);
    if (ev.uid != null && ev.k !== 'mask') bump(maskEl(ev.uid));
    bump(target);
    if (ev.debuff) { pop(target, t('sealed'), 'debuff'); sfx.debuff(); }
    else if (ev.again) { pop(target, t('again'), 'again'); sfx.click(); }
    else if (ev.chips) { pop(target, '+' + fmt(ev.chips), 'chips'); sfx.chips(step); bumpBox('#sChips'); }
    else if (ev.mult) { pop(target, '+' + fmtMult(ev.mult), 'mult'); sfx.mult(step); bumpBox('#sMult'); }
    else if (ev.xmult) { pop(target, '×' + fmtMult(ev.xmult), 'xmult'); sfx.xmult(); bumpBox('#sMult'); }
    else if (ev.money) { pop(target, '+$' + ev.money, 'money'); sfx.money(); }
    $('#sChips').textContent = fmt(ev.c);
    $('#sMult').textContent = fmtMult(ev.m);
    step = Math.min(step + 1, 15);
    await wait(ev.k === 'card' && !ev.uid ? 300 : 380);
  }
  // total
  $('#sChips').textContent = fmt(res.chips);
  $('#sMult').textContent = fmtMult(res.mult);
  await wait(200);
  sfx.total();
  const tot = el('div', 'total-burst' + (res.total >= target - oldScore ? ' big' : ''), fmt(res.total));
  $('#stage').appendChild(tot);
  await countUp($('#sScore'), oldScore, oldScore + res.total, 600);
  if (res.money) $('#sMoney').textContent = '$' + run.money;
  await wait(500);
  tot.remove();
  row.classList.add('leave');
  await wait(260);
  busy = false;
  if (run.phase === 'over' || run.phase === 'won') {
    if (run.phase === 'won') sfx.win(); else sfx.lose();
    renderAll();
    showEnd();
    return;
  }
  if (res.cleared) sfx.clear();
  dealIds = new Set((res.drawn || []).map(c => c.id));
  E.sortHand(run, sortMode);
  persist();
  renderAll();
}

async function doDiscard() {
  if (busy || run.phase !== 'play') return;
  const idx = selIdx();
  if (!idx.length || run.round.discardsLeft <= 0) return;
  unlock();
  hideTip();
  busy = true;
  document.querySelectorAll('#hand .card.sel').forEach(e => e.classList.add('toss'));
  sfx.discard();
  await wait(260);
  const r = E.discardCards(run, idx);
  selIds = [];
  busy = false;
  if (!r) { renderAll(); return; }
  if (r.cost) toast(t('thiefPaid', { n: r.cost }), 'bad');
  dealIds = new Set(r.drawn.map(c => c.id));
  E.sortHand(run, sortMode);
  persist();
  renderAll();
  if (run.phase === 'over') { sfx.lose(); showEnd(); }
}

function maskEl(uid) { return document.querySelector(`#masks .mask[data-uid="${uid}"]`); }
function bump(e) {
  if (!e) return;
  e.classList.remove('bump');
  void e.offsetWidth;
  e.classList.add('bump');
}
function bumpBox(sel) { bump($(sel)); }
function pop(target, text, cls) {
  if (!target) return;
  const r = target.getBoundingClientRect();
  const p = el('div', 'pop ' + cls, esc(text));
  p.style.left = (r.left + r.width / 2) + 'px';
  p.style.top = (r.top + Math.min(r.height * 0.25, 30)) + 'px';
  if (turbo || speed > 1) p.style.animationDuration = (turbo ? 0.35 : 0.9 / speed) + 's';
  $('#fx').appendChild(p);
  setTimeout(() => p.remove(), 1000);
}
function countUp(node, from, to, ms) {
  return new Promise(res => {
    const dur = turbo ? 60 : ms / speed;
    const t0 = performance.now();
    const tick = now => {
      const k = Math.min(1, (now - t0) / dur);
      node.textContent = fmt(from + (to - from) * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(tick); else { node.textContent = fmt(to); res(); }
    };
    requestAnimationFrame(tick);
  });
}

// ---------- modals ----------
function openModal(html, cls = '') {
  hideTip();
  const m = $('#modal');
  m.className = cls;
  m.innerHTML = `<div class="mbox">${html}</div>`;
  m.classList.remove('hidden');
  return m;
}
function closeModal() { $('#modal').classList.add('hidden'); $('#modal').innerHTML = ''; }
function modalOpen() { return !$('#modal').classList.contains('hidden'); }

function confirmBox(msg, yes) {
  const m = openModal(`<p class="mmsg">${esc(msg)}</p><div class="mbtns"><button class="btn" id="cNo">${t('close')}</button><button class="btn danger" id="cYes">OK</button></div>`, 'small');
  m.querySelector('#cNo').onclick = () => { sfx.click(); closeModal(); };
  m.querySelector('#cYes').onclick = () => { sfx.click(); closeModal(); yes(); };
}

function showTutorial(page = 0) {
  const p = TUTORIAL[page][getLang()] || TUTORIAL[page].en;
  const art = tutArt(page);
  const m = openModal(`<div class="tut">
    <div class="tut-step">${page + 1} / ${TUTORIAL.length}</div>
    <h2>${p[0]}</h2><div class="tut-art">${art}</div><p>${p[1]}</p>
    <div class="mbtns">${page > 0 ? `<button class="btn" id="tuPrev">${t('tutPrev')}</button>` : `<button class="btn" id="tuClose">${t('close')}</button>`}
    ${page < TUTORIAL.length - 1 ? `<button class="btn primary" id="tuNext">${t('tutNext')}</button>` : `<button class="btn primary" id="tuDone">${t('tutDone')}</button>`}</div></div>`, 'tutm');
  const done = () => { S.save('tutorialSeen', true); closeModal(); };
  if (m.querySelector('#tuPrev')) m.querySelector('#tuPrev').onclick = () => { sfx.click(); showTutorial(page - 1); };
  if (m.querySelector('#tuClose')) m.querySelector('#tuClose').onclick = () => { sfx.click(); done(); };
  if (m.querySelector('#tuNext')) m.querySelector('#tuNext').onclick = () => { sfx.click(); showTutorial(page + 1); };
  if (m.querySelector('#tuDone')) m.querySelector('#tuDone').onclick = () => { sfx.click(); done(); };
}
function tutArt(page) {
  const mini = cs => cs.map(c => `<div class="tcard">${cardSVG(c)}</div>`).join('');
  switch (page) {
    case 0: return `<div class="tut-row">${moonToken(0, 48)}${moonToken(1, 48)}${bossToken(BOSS_BY_ID.eclipse, 48)}</div>`;
    case 1: return `<div class="tut-row">${mini([{ r: 9, s: 'H' }, { r: 9, s: 'C' }, { r: 4, s: 'S' }])}</div>`;
    case 2: return `<div class="tut-row formula"><span class="chipsBox">32</span><span class="xx">×</span><span class="multBox">2</span><span class="xx">=</span><b>64</b></div>`;
    case 3: return `<div class="tut-row">${['cinnabar', 'golden_lotus', 'drunk'].map(id => `<div class="tmask">${maskSVG(id)}</div>`).join('')}</div>`;
    case 4: return `<div class="tut-row"><div class="tmask">${constSVG('flush')}</div><div class="tmask">${talSVG(TAL_BY_ID.gild)}</div><div class="tmask">${maskSVG('fortune_god')}</div></div>`;
    default: return `<div class="tut-row keys"><kbd>1</kbd>…<kbd>8</kbd><kbd>Enter</kbd><kbd>D</kbd><kbd>S</kbd></div>`;
  }
}

function showHandsInfo() {
  const rows = HAND_ORDER.filter(h => !SECRET_HANDS.includes(h) || run.played[h] > 0 || run.levels[h] > 1).map(h => {
    const lv = run.levels[h];
    const v = handValue(h, lv);
    return `<tr><td>${handName(h)}</td><td>${lv}</td><td><span class="chips">${v.chips}</span> × <span class="mult">${v.mult}</span></td><td>${run.played[h] || 0}</td></tr>`;
  }).reverse().join('');
  const m = openModal(`<h2>${t('handsTitle')}</h2><table class="htable"><thead><tr><th>${t('colHand')}</th><th>${t('colLv')}</th><th>${t('colScore')}</th><th>${t('colPlayed')}</th></tr></thead><tbody>${rows}</tbody></table>
    <div class="mbtns"><button class="btn primary" id="mClose">${t('close')}</button></div>`);
  m.querySelector('#mClose').onclick = () => { sfx.click(); closeModal(); };
}

function showDeck() {
  const inDraw = new Set(run.draw.map(c => c.id));
  const playing = run.phase === 'play';
  const rows = SUITS.map(s => {
    const cs = run.deck.filter(c => c.s === s).sort((a, b) => b.r - a.r);
    return `<div class="drow">${suitIcon(s, 18)}<div class="dcards">${cs.map(c => `<span class="mini${playing && !inDraw.has(c.id) ? ' used' : ''}${c.enh ? ' e-' + c.enh : ''}" style="color:${SUIT_COLOR[s]}">${rankLabel(c.r)}</span>`).join('')}</div><span class="dcount">${cs.length}</span></div>`;
  }).join('');
  const title = playing ? t('deckTitle', { n: run.deck.length, d: run.draw.length }) : t('deckTitleShop', { n: run.deck.length });
  const m = openModal(`<h2>${title}</h2>${rows}${playing ? `<p class="note">${t('deckNote')}</p>` : ''}<div class="mbtns"><button class="btn primary" id="mClose">${t('close')}</button></div>`);
  m.querySelector('#mClose').onclick = () => { sfx.click(); closeModal(); };
}

function showMenu() {
  const lang = getLang();
  const m = openModal(`<h2>${t('menuTitle')}</h2>
    <div class="mlist">
      <button class="btn primary" id="mResume">${t('resume')}</button>
      <button class="btn" id="mHow">${t('howTo')}</button>
      <div class="mrow"><span>${t('sound')}</span><button class="btn small" id="mSound">${isMuted() ? t('off') : t('on')}</button></div>
      <div class="mrow"><span>${t('speed')}</span><div class="seg">${[1, 2, 3].map(s => `<button data-speed="${s}" class="${speed === s ? 'on' : ''}">${s}×</button>`).join('')}</div></div>
      <div class="mrow"><span>${t('language')}</span><div class="seg"><button data-lang="zh" class="${lang === 'zh' ? 'on' : ''}">中文</button><button data-lang="en" class="${lang === 'en' ? 'on' : ''}">EN</button></div></div>
      <button class="btn" id="mQuit">${t('saveQuit')}</button>
      <button class="btn danger" id="mAbandon">${t('abandon')}</button>
    </div>`);
  m.querySelector('#mResume').onclick = () => { sfx.click(); closeModal(); };
  m.querySelector('#mHow').onclick = () => { sfx.click(); showTutorial(); };
  m.querySelector('#mSound').onclick = () => { setMuted(!isMuted()); sfx.click(); showMenu(); };
  m.querySelectorAll('[data-speed]').forEach(b => { b.onclick = () => { speed = +b.dataset.speed; S.save('speed', speed); sfx.click(); showMenu(); }; });
  m.querySelectorAll('[data-lang]').forEach(b => { b.onclick = () => { setLang(b.dataset.lang); sfx.click(); buildSide(); renderAll(); showMenu(); }; });
  m.querySelector('#mQuit').onclick = () => { sfx.click(); persist(); closeModal(); renderTitle(); showScreen('title'); };
  m.querySelector('#mAbandon').onclick = () => {
    sfx.click();
    confirmBox(t('confirmAbandon'), () => { run.phase = 'over'; recordEnd(); S.remove('run'); renderTitle(); showScreen('title'); });
  };
}

let recorded = null;
function recordEnd() {
  if (recorded === run) return recorded.__rec;
  const best = S.load('best', { bestNight: 0, wins: 0, bestHand: 0, runs: 0 });
  const rec = { night: run.ante > best.bestNight, hand: run.stats.bestHand > best.bestHand };
  best.runs++;
  best.bestNight = Math.max(best.bestNight, run.ante);
  best.bestHand = Math.max(best.bestHand, run.stats.bestHand);
  if (run.phase === 'won') best.wins++;
  S.save('best', best);
  recorded = run;
  run.__rec = rec;
  return rec;
}

function showEnd() {
  const won = run.phase === 'won';
  const rec = recordEnd();
  S.remove('run');
  const st = run.stats;
  const fav = HAND_ORDER.reduce((a, h) => (run.played[h] > (run.played[a] || 0) ? h : a), 'high');
  const masks = run.masks.map(m => `<div class="emask" title="${esc(L(MASK_BY_ID[m.id].name))}">${maskSVG(m.id)}</div>`).join('') || '—';
  const stat = (k, v, nr) => `<div class="estat"><span>${t(k)}</span><b>${v}${nr ? ` <em>${t('newRecord')}</em>` : ''}</b></div>`;
  const m = openModal(`<div class="end ${won ? 'won' : 'lost'}">
    <div class="end-art">${won ? logoSVG() : bossToken(BOSS_BY_ID[run.bosses[run.ante]] || BOSS_BY_ID.eclipse, 72)}</div>
    <h2>${won ? t('winTitle') : t('loseTitle')}</h2>
    <p class="end-sub">${won ? t('winSub') : t('loseSub', { n: run.ante, w: watchName() })}</p>
    <div class="estats">
      ${stat('statBestHand', `${fmt(st.bestHand)}${st.bestHandType ? ' · ' + handName(st.bestHandType) : ''}`, rec.hand)}
      ${stat('statWatches', st.blinds, rec.night)}
      ${stat('statFav', run.played[fav] ? handName(fav) : '—')}
      ${stat('statHands', st.hands)}
      ${stat('statDiscards', st.discards)}
      ${stat('statEarned', '$' + st.earned)}
      ${stat('statBought', st.bought)}
      ${stat('statRerolls', st.rerolls)}
    </div>
    <div class="emasks-label">${t('statMasks')}</div><div class="emasks">${masks}</div>
    <div class="eseed">${t('statSeed')} ${run.seed}</div>
    <div class="mbtns"><button class="btn" id="eTitle">${t('toTitle')}</button><button class="btn primary" id="eAgain">${t('playAgain')}</button></div>
  </div>`, 'endm');
  m.querySelector('#eTitle').onclick = () => { sfx.click(); closeModal(); renderTitle(); showScreen('title'); };
  m.querySelector('#eAgain').onclick = () => { sfx.click(); closeModal(); startNewRun(); };
}

// ---------- input ----------
document.addEventListener('pointerdown', () => { unlock(); if (busy) turbo = true; }, { capture: true });
document.addEventListener('click', ev => {
  if (!$('#tip').contains(ev.target) && tipAnchor) hideTip();
});
document.addEventListener('keydown', ev => {
  unlock();
  if (ev.key === 'Escape') { if (modalOpen()) closeModal(); hideTip(); return; }
  if (modalOpen() || !run || $('#game').classList.contains('hidden')) return;
  if (busy) { turbo = true; return; }
  if (run.phase === 'play') {
    if (/^[1-9]$/.test(ev.key)) {
      const c = run.hand[+ev.key - 1];
      if (c) toggleCard(c.id);
    } else if (ev.key === 'Enter') { ev.preventDefault(); doPlay(); }
    else if (ev.key === 'd' || ev.key === 'D') doDiscard();
    else if (ev.key === 's' || ev.key === 'S') doSort();
  } else if (ev.key === 'Enter') {
    const b = $('#bStart') || $('#bCollect');
    if (b) { ev.preventDefault(); b.click(); }
  }
});
let rz = 0;
window.addEventListener('resize', () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(() => { layout(); if (tipAnchor) hideTip(); }); });

// ---------- boot ----------
initLang();
renderTitle();
showScreen('title');
window.__mm = { get run() { return run; }, E, get busy() { return busy; } };
