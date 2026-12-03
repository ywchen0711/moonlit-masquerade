// Traditional Chinese / English strings.
import { load, save } from './storage.js';

let lang = 'zh';

export function initLang() {
  let p = null;
  try { p = new URLSearchParams(location.search).get('lang'); } catch (e) { /* ignore */ }
  if (p === 'en' || p === 'zh') lang = p;
  else {
    const saved = load('lang', null);
    if (saved === 'en' || saved === 'zh') lang = saved;
    else {
      const nav = (navigator.languages && navigator.languages[0]) || navigator.language || '';
      lang = nav.toLowerCase().startsWith('zh') ? 'zh' : 'en';
    }
  }
  applyLang();
}
export function setLang(l) { lang = l; save('lang', l); applyLang(); }
export const getLang = () => lang;
function applyLang() {
  document.documentElement.lang = lang === 'zh' ? 'zh-Hant' : 'en';
  document.title = lang === 'zh' ? '月下戲面 Moonlit Masquerade' : 'Moonlit Masquerade 月下戲面';
}

// Pick from a {zh, en} object.
export const L = o => (o ? (o[lang] ?? o.en) : '');

export function t(key, vars) {
  const e = STR[key];
  let s = e ? (e[lang] ?? e.en) : key;
  if (vars) s = s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? ''));
  return s;
}

const STR = {
  title: { zh: '月下戲面', en: 'Moonlit Masquerade' },
  subtitle: { zh: '撲克牌 × 戲曲面具的八夜挑戰', en: 'Eight nights of poker hands and opera masks' },
  continue: { zh: '繼續這一局', en: 'Continue run' },
  newRun: { zh: '開始新的一局', en: 'New run' },
  howTo: { zh: '玩法說明', en: 'How to play' },
  sound: { zh: '音效', en: 'Sound' },
  on: { zh: '開', en: 'On' },
  off: { zh: '關', en: 'Off' },
  best: { zh: '最佳紀錄', en: 'Best' },
  bestNight: { zh: '最遠到第 {n} 夜', en: 'Reached night {n}' },
  wins: { zh: '通關 {n} 次', en: '{n} wins' },
  bestHandRec: { zh: '單手最高 {n} 分', en: 'Best hand {n}' },
  noRecord: { zh: '還沒有紀錄，來玩第一局吧！', en: 'No records yet — play your first run!' },
  confirmNew: { zh: '已經有進行中的一局，要放棄它重新開始嗎？', en: 'You have a run in progress. Abandon it and start over?' },

  night: { zh: '第 {n} 夜', en: 'Night {n}' },
  nightOf: { zh: '第 {n} / 8 夜', en: 'Night {n} / 8' },
  target: { zh: '目標', en: 'Target' },
  roundScore: { zh: '本關分數', en: 'Score' },
  hands: { zh: '出牌', en: 'Hands' },
  discards: { zh: '棄牌', en: 'Discards' },
  money: { zh: '金錢', en: 'Money' },
  play: { zh: '出牌', en: 'Play' },
  discard: { zh: '棄牌', en: 'Discard' },
  sortRank: { zh: '依點數', en: 'By rank' },
  sortSuit: { zh: '依花色', en: 'By suit' },
  menu: { zh: '選單', en: 'Menu' },
  handsInfo: { zh: '牌型', en: 'Hands' },
  deckInfo: { zh: '牌組', en: 'Deck' },
  selectHint: { zh: '點選最多 5 張牌', en: 'Tap up to 5 cards' },
  level: { zh: '{n} 級', en: 'Lv {n}' },
  masksLabel: { zh: '面具', en: 'Masks' },
  itemsLabel: { zh: '符咒', en: 'Talismans' },
  emptySlot: { zh: '空', en: 'empty' },

  watchSmall: { zh: '小關', en: 'Small' },
  reward: { zh: '獎勵', en: 'Reward' },
  start: { zh: '開始這一關', en: 'Begin' },
  cleared: { zh: '已通過', en: 'Cleared' },
  upcoming: { zh: '之後', en: 'Upcoming' },
  bossRule: { zh: '頭目規則', en: 'Boss rule' },
  noRule: { zh: '沒有特殊規則', en: 'No special rule' },

  clearedTitle: { zh: '過關！', en: 'Watch cleared!' },
  cashReward: { zh: '過關獎勵', en: 'Watch reward' },
  cashHands: { zh: '剩餘出牌 ×{n}', en: 'Hands left ×{n}' },
  cashInterest: { zh: '利息（每 $5 得 $1，最多 $5）', en: 'Interest ($1 per $5, max $5)' },
  collect: { zh: '領取 ${n}', en: 'Collect ${n}' },

  shop: { zh: '夜市商店', en: 'Night Market' },
  reroll: { zh: '換一批 ${n}', en: 'Reroll ${n}' },
  nextWatch: { zh: '前往下一關', en: 'Next watch' },
  buy: { zh: '買', en: 'Buy' },
  sold: { zh: '已售出', en: 'Sold' },
  sell: { zh: '賣出 +${n}', en: 'Sell +${n}' },
  use: { zh: '使用', en: 'Use' },
  moveL: { zh: '◀ 左移', en: '◀ Left' },
  moveR: { zh: '右移 ▶', en: 'Right ▶' },
  close: { zh: '關閉', en: 'Close' },
  kindMask: { zh: '面具', en: 'Mask' },
  kindConst: { zh: '星宿', en: 'Constellation' },
  kindTal: { zh: '符咒', en: 'Talisman' },
  constDesc: { zh: '「{h}」升 1 級（目前 {n} 級）：+{c} 籌碼、+{m} 倍率', en: 'Level up {h} (now Lv {n}): +{c} Chips, +{m} Mult' },
  rarity1: { zh: '普通', en: 'Common' },
  rarity2: { zh: '少見', en: 'Uncommon' },
  rarity3: { zh: '稀有', en: 'Rare' },
  current: { zh: '目前 {v}', en: 'Currently {v}' },
  disabledNow: { zh: '（本手失效）', en: '(disabled this hand)' },

  errMoney: { zh: '錢不夠', en: 'Not enough money' },
  errMaskSlots: { zh: '面具欄已滿（最多 5 個）', en: 'Mask slots are full (max 5)' },
  errItemSlots: { zh: '符咒欄已滿（最多 2 張）', en: 'Talisman slots are full (max 2)' },
  errSelect: { zh: '請先選 {a}~{b} 張手牌', en: 'Select {a}–{b} cards in your hand first' },
  errSelect1: { zh: '請先選 {a} 張手牌', en: 'Select {a} card(s) in your hand first' },
  errNeedPlay: { zh: '這張符咒要在出牌時使用', en: 'Use this talisman while playing a watch' },
  errFacedown: { zh: '蓋著的牌不能用符咒', en: 'Face-down cards cannot be targeted' },
  errMax5: { zh: '最多只能選 5 張', en: 'You can select at most 5 cards' },
  usedTal: { zh: '使用了 {n}', en: 'Used {n}' },
  levelUp: { zh: '{h} 升到 {n} 級！', en: '{h} is now level {n}!' },
  gotTal: { zh: '煉丹童送你一張 {n}', en: 'Little Alchemist made a {n}' },
  thiefPaid: { zh: '偷燈鬼拿走 ${n}', en: 'Lantern Thief took ${n}' },

  again: { zh: '再一次！', en: 'Again!' },
  sealed: { zh: '封印', en: 'Sealed' },
  frozen: { zh: '凍結', en: 'Frozen' },

  winTitle: { zh: '天亮了！八夜全勝', en: 'Dawn breaks — you won!' },
  loseTitle: { zh: '燈火熄滅……', en: 'The lanterns go out…' },
  loseSub: { zh: '在第 {n} 夜 {w} 落敗', en: 'Defeated on night {n}, {w}' },
  winSub: { zh: '你撐過了月蝕之夜', en: 'You survived the Eclipse' },
  statBestHand: { zh: '單手最高分', en: 'Best hand' },
  statHands: { zh: '出牌次數', en: 'Hands played' },
  statDiscards: { zh: '棄牌次數', en: 'Discards' },
  statFav: { zh: '最常打的牌型', en: 'Most played hand' },
  statEarned: { zh: '總共賺到', en: 'Money earned' },
  statBought: { zh: '購買次數', en: 'Items bought' },
  statRerolls: { zh: '刷新次數', en: 'Rerolls' },
  statWatches: { zh: '通過關卡', en: 'Watches cleared' },
  statMasks: { zh: '最後的面具', en: 'Final masks' },
  statSeed: { zh: '種子碼', en: 'Seed' },
  newRecord: { zh: '新紀錄！', en: 'New record!' },
  toTitle: { zh: '回標題', en: 'Title screen' },
  playAgain: { zh: '再玩一局', en: 'Play again' },

  menuTitle: { zh: '選單', en: 'Menu' },
  resume: { zh: '回到遊戲', en: 'Resume' },
  speed: { zh: '動畫速度', en: 'Animation speed' },
  abandon: { zh: '放棄這一局', en: 'Abandon run' },
  confirmAbandon: { zh: '確定要放棄這一局嗎？', en: 'Really abandon this run?' },
  saveQuit: { zh: '存檔並回標題', en: 'Save & quit to title' },
  language: { zh: '語言', en: 'Language' },

  handsTitle: { zh: '牌型一覽', en: 'Poker hands' },
  colHand: { zh: '牌型', en: 'Hand' },
  colLv: { zh: '等級', en: 'Lv' },
  colScore: { zh: '籌碼 × 倍率', en: 'Chips × Mult' },
  colPlayed: { zh: '次數', en: 'Played' },
  deckTitle: { zh: '牌組（{n} 張，牌堆剩 {d} 張）', en: 'Deck ({n} cards, {d} left to draw)' },
  deckTitleShop: { zh: '牌組（{n} 張）', en: 'Deck ({n} cards)' },
  deckNote: { zh: '暗色的牌已經出過或在手上', en: 'Dimmed cards are in hand or already used' },

  tutNext: { zh: '下一頁', en: 'Next' },
  tutPrev: { zh: '上一頁', en: 'Back' },
  tutDone: { zh: '開始玩！', en: "Let's play!" },
};

export const TUTORIAL = [
  { zh: ['八個夜晚，每晚三關', '每一夜有三關：<b>初更</b>、<b>三更</b>，以及有特殊規則的<b>五更頭目</b>。每關都有目標分數，在出牌次數用完前達到目標就能過關。撐過第 8 夜的月蝕就獲勝！'],
    en: ['Eight nights, three watches each', 'Every night has three watches: <b>Dusk</b>, <b>Midnight</b> and a <b>Dawn boss</b> with a special rule. Reach each watch\'s target score before you run out of hands. Survive the Eclipse on night 8 to win!'] },
  { zh: ['出牌與棄牌', '從 8 張手牌中點選最多 5 張。按<b>出牌</b>組成撲克牌型得分；按<b>棄牌</b>把不要的牌換掉。出牌與棄牌次數有限，要好好分配。'],
    en: ['Play and discard', 'Tap up to 5 of your 8 cards. <b>Play</b> them as a poker hand to score, or <b>Discard</b> them to draw new ones. Hands and discards are limited each watch.'] },
  { zh: ['分數 = 籌碼 × 倍率', '牌型決定基本的<span class="chips">籌碼</span>與<span class="mult">倍率</span>。每張計分的牌再加上自己的點數（2~10 照點數，J/Q/K 是 10，A 是 11）。最後籌碼乘上倍率就是得分。'],
    en: ['Score = Chips × Mult', 'The hand type gives base <span class="chips">Chips</span> and <span class="mult">Mult</span>. Every scoring card adds its value (2–10 as printed, J/Q/K 10, A 11). Chips times Mult is your score.'] },
  { zh: ['戲曲面具', '面具有各種被動能力，最多戴 5 個。計分時<b>由左到右</b>觸發，所以「×倍率」的面具放右邊通常比較強。點一下面具可以移動或賣掉。'],
    en: ['Opera masks', 'Masks have passive powers; you can wear up to 5. They trigger <b>left to right</b>, so ×Mult masks are usually stronger on the right. Tap a mask to move or sell it.'] },
  { zh: ['夜市商店', '過關會拿到錢：關卡獎勵、每剩一次出牌 $1，還有利息（每 $5 得 $1）。在夜市買<b>面具</b>、讓牌型升級的<b>星宿</b>，以及可以改造手牌的一次性<b>符咒</b>。'],
    en: ['The night market', 'Clearing a watch pays out: a reward, $1 per hand left and interest ($1 per $5 held). Buy <b>masks</b>, <b>constellations</b> that level up a hand type, and one-use <b>talismans</b> that change your cards.'] },
  { zh: ['小技巧', '每一夜的頭目規則都不同，開始前先看清楚。鍵盤：1~8 選牌、Enter 出牌、D 棄牌、S 切換排序。點右上的「牌型」可以看每種牌型的分數。'],
    en: ['Tips', 'Each night\'s boss has a different rule — read it before you begin. Keyboard: 1–8 select, Enter play, D discard, S sort. Tap "Hands" to see what each hand is worth.'] },
];
