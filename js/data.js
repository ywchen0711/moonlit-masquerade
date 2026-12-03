// Game content: hand types, night watches (blinds), bosses, masks, constellations, talismans.
import { isFace, isOdd, isEven } from './cards.js';

// Base chips / mult per hand type and the gain per level.
export const HANDS = {
  high:     { c: 6,   m: 1,  ic: 10, im: 1, name: { zh: '散牌', en: 'High Card' } },
  pair:     { c: 12,  m: 2,  ic: 15, im: 1, name: { zh: '一對', en: 'Pair' } },
  two:      { c: 22,  m: 2,  ic: 20, im: 1, name: { zh: '兩對', en: 'Two Pair' } },
  three:    { c: 32,  m: 3,  ic: 20, im: 2, name: { zh: '三條', en: 'Three of a Kind' } },
  straight: { c: 36,  m: 4,  ic: 30, im: 3, name: { zh: '順子', en: 'Straight' } },
  flush:    { c: 40,  m: 4,  ic: 15, im: 2, name: { zh: '同花', en: 'Flush' } },
  full:     { c: 48,  m: 4,  ic: 25, im: 2, name: { zh: '葫蘆', en: 'Full House' } },
  four:     { c: 70,  m: 6,  ic: 30, im: 3, name: { zh: '四條', en: 'Four of a Kind' } },
  sflush:   { c: 110, m: 8,  ic: 40, im: 4, name: { zh: '同花順', en: 'Straight Flush' } },
  five:     { c: 130, m: 11, ic: 35, im: 3, name: { zh: '五條', en: 'Five of a Kind' } },
  fhouse:   { c: 150, m: 13, ic: 40, im: 4, name: { zh: '同花葫蘆', en: 'Flush House' } },
  ffive:    { c: 180, m: 15, ic: 50, im: 3, name: { zh: '同花五條', en: 'Flush Five' } },
};
export function handValue(type, lvl) {
  const h = HANDS[type];
  return { chips: h.c + (lvl - 1) * h.ic, mult: h.m + (lvl - 1) * h.im };
}

// Target score base for each night (ante); watches multiply it.
export const ANTE_BASE = [180, 450, 850, 1500, 2600, 4300, 7000, 11000];
export const WATCHES = [
  { name: { zh: '初更', en: 'Dusk Watch' } },
  { name: { zh: '三更', en: 'Midnight Watch' } },
  { name: { zh: '五更', en: 'Dawn Watch' } },
];

export const BOSSES = [
  { id: 'drunk', color: '#b5652d', name: { zh: '醉月', en: 'Drunken Moon' },
    rule: { zh: '打出的牌型以低一級的牌型計分', en: 'Played hands score as the next lower hand type' } },
  { id: 'stage', color: '#6b4a8a', name: { zh: '沉默戲台', en: 'Silent Stage' },
    rule: { zh: '本局第一手牌，所有面具不觸發', en: 'Masks do nothing on the first hand' } },
  { id: 'tide', color: '#2b6f9e', name: { zh: '漲潮', en: 'Rising Tide' },
    rule: { zh: '每打出一手牌，目標分數提高 12%', en: 'Each hand played raises the target by 12%' } },
  { id: 'kite', color: '#3f8f6f', name: { zh: '斷線紙鳶', en: 'Broken Kite' },
    rule: { zh: '每次出牌或棄牌後，最多只補 3 張牌', en: 'After each play or discard, draw at most 3 cards' } },
  { id: 'odd', color: '#4b4f6e', name: { zh: '單影', en: 'Lone Shadows' },
    rule: { zh: 'A、3、5、7、9 被封印，不計分', en: 'Aces, 3s, 5s, 7s and 9s are sealed and do not score' } },
  { id: 'gong', color: '#8a6d2f', name: { zh: '破鑼', en: 'Cracked Gong' },
    rule: { zh: '所有牌型都以 1 級計算', en: 'All hands count as level 1' } },
  { id: 'cold', color: '#5d8fb5', name: { zh: '寒夜', en: 'Frost Night' },
    rule: { zh: '每手牌都有一個隨機面具被凍結', en: 'One random mask is frozen for each hand' } },
  { id: 'half', color: '#9a8a4a', name: { zh: '半月', en: 'Half Moon' },
    rule: { zh: '每手只有前 3 張計分牌有效', en: 'Only the first 3 scoring cards count' } },
  { id: 'thief', color: '#a2413b', name: { zh: '偷燈鬼', en: 'Lantern Thief' },
    rule: { zh: '每次棄牌要付 $2', en: 'Each discard costs $2' } },
  { id: 'fog', color: '#6c7a89', name: { zh: '霧鎖', en: 'Fog Lock' },
    rule: { zh: '抽到的牌有 1/4 機率蓋著', en: 'Each drawn card has a 1 in 4 chance to be face down' } },
  { id: 'eclipse', final: true, color: '#7a1f2b', name: { zh: '月蝕', en: 'Eclipse' },
    rule: { zh: '最終之夜：目標 ×2.5，最左邊的面具失效', en: 'Final night: 2.5× target, and the leftmost mask is disabled' } },
];
export const BOSS_BY_ID = Object.fromEntries(BOSSES.map(b => [b.id, b]));

// ---- Masks (the passive effect pieces) ----
// Hooks: onCard(ctx, card, st) per scored card; onHeld(ctx, card, st) per card kept in hand;
// indep(ctx, st) after cards; retrig(ctx, card, k) extra triggers; roundEnd(run, st) money;
// onDiscard(run, st, cards); onBlindCleared(run, st); onReroll(run, st); beforeScore(ctx, st).
// handSize / hands / discards: passive modifiers. cur(st, run): current value text.
function M(id, rarity, cost, colors, zh, en, dzh, den, hooks = {}) {
  return { id, rarity, cost, colors, name: { zh, en }, desc: { zh: dzh, en: den }, ...hooks };
}
const fmtX = v => '×' + (Math.round(v * 100) / 100);

export const MASKS = [
  M('cinnabar', 1, 3, ['#c8372d', '#f2c14e'], '朱砂將', 'Cinnabar General', '+4 倍率', '+4 Mult',
    { indep: () => ({ mult: 4 }) }),
  M('jade_scholar', 1, 3, ['#f3efe4', '#3f9d77'], '白玉生', 'Jade Scholar', '+45 籌碼', '+45 Chips',
    { indep: () => ({ chips: 45 }) }),
  M('twin_mirror', 1, 4, ['#8fc6e8', '#2a4d7a'], '雙鏡童', 'Twin Mirror', '出牌含「一對」時 +8 倍率', '+8 Mult if the hand contains a Pair',
    { indep: ctx => ctx.contains.has('pair') ? { mult: 8 } : null }),
  M('drum', 2, 5, ['#8a2b2b', '#e9c46a'], '三更鼓', 'Third-Watch Drum', '出牌含「三條」時 +14 倍率', '+14 Mult if the hand contains Three of a Kind',
    { indep: ctx => ctx.contains.has('three') ? { mult: 14 } : null }),
  M('banner', 1, 4, ['#3f8f6f', '#f7f0de'], '順風旗', 'Tailwind Banner', '出牌含「順子」時 +12 倍率', '+12 Mult if the hand contains a Straight',
    { indep: ctx => ctx.contains.has('straight') ? { mult: 12 } : null }),
  M('brocade', 1, 4, ['#d98a2b', '#7a1f2b'], '錦繡囊', 'Brocade Pouch', '出牌含「同花」時 +70 籌碼', '+70 Chips if the hand contains a Flush',
    { indep: ctx => ctx.contains.has('flush') ? { chips: 70 } : null }),
  M('golden_lotus', 1, 4, ['#f2c14e', '#d97a1c'], '金蓮', 'Golden Lotus', '每張計分的 ♦ +25 籌碼', 'Each scored ♦ gives +25 Chips',
    { onCard: (ctx, c) => c.s === 'D' ? { chips: 25 } : null }),
  M('ink_bamboo', 1, 4, ['#d7e6d0', '#24785a'], '墨竹', 'Ink Bamboo', '每張計分的 ♣ +3 倍率', 'Each scored ♣ gives +3 Mult',
    { onCard: (ctx, c) => c.s === 'C' ? { mult: 3 } : null }),
  M('red_plum', 2, 6, ['#f4d3d0', '#c8322f'], '紅梅', 'Red Plum', '每張計分的 ♥ ×1.15 倍率', 'Each scored ♥ gives ×1.15 Mult',
    { onCard: (ctx, c) => c.s === 'H' ? { xmult: 1.15 } : null }),
  M('cold_pine', 1, 4, ['#c9d3e6', '#1f2b4d'], '寒松', 'Cold Pine', '每張計分的 ♠ +15 籌碼、+1 倍率', 'Each scored ♠ gives +15 Chips and +1 Mult',
    { onCard: (ctx, c) => c.s === 'S' ? { chips: 15, mult: 1 } : null }),
  M('lion', 1, 4, ['#e8a33a', '#c8372d'], '醒獅', 'Waking Lion', '每張計分的 J、Q、K +10 籌碼、+3 倍率', 'Each scored J, Q, K gives +10 Chips and +3 Mult',
    { onCard: (ctx, c) => isFace(c) ? { chips: 10, mult: 3 } : null }),
  M('abacus', 1, 4, ['#a67c52', '#3a2a1a'], '算盤翁', 'Abacus Elder', '每張計分的偶數牌（2/4/6/8/10）+18 籌碼', 'Each scored even card (2/4/6/8/10) gives +18 Chips',
    { onCard: (ctx, c) => isEven(c) ? { chips: 18 } : null }),
  M('odd_immortal', 1, 4, ['#b9a6e0', '#4b2a7a'], '單數仙', 'Odd Immortal', '每張計分的奇數牌（A/3/5/7/9）+3 倍率', 'Each scored odd card (A/3/5/7/9) gives +3 Mult',
    { onCard: (ctx, c) => isOdd(c) ? { mult: 3 } : null }),
  M('bell_keeper', 2, 5, ['#7d5a3c', '#e9c46a'], '守鐘人', 'Bell Keeper', '每過一關，永久 +2 倍率', 'Gains +2 Mult every time you clear a watch',
    { init: () => ({ v: 0 }), onBlindCleared: (run, st) => { st.v += 2; }, indep: (ctx, st) => st.v ? { mult: st.v } : null, cur: st => '+' + st.v }),
  M('lantern_child', 2, 5, ['#f6d8a8', '#e0592a'], '提燈童', 'Lantern Child', '每棄一張牌，永久 +4 籌碼', 'Gains +4 Chips for every card discarded',
    { init: () => ({ v: 0 }), onDiscard: (run, st, cards) => { st.v += 4 * cards.length; }, indep: (ctx, st) => st.v ? { chips: st.v } : null, cur: st => '+' + st.v }),
  M('drunk', 2, 6, ['#e7a0a0', '#8a2b4a'], '醉仙翁', 'Tipsy Sage', '×2 倍率；手牌上限 −1', '×2 Mult; −1 hand size',
    { handSize: -1, indep: () => ({ xmult: 2 }) }),
  M('iron_judge', 2, 6, ['#2a2a2a', '#d9d9d9'], '鐵面判官', 'Iron-Faced Judge', '計分牌剛好 5 張時 ×2 倍率', '×2 Mult if exactly 5 cards score',
    { indep: ctx => ctx.scoring.length === 5 ? { xmult: 2 } : null }),
  M('lone_star', 2, 5, ['#1f2b4d', '#f2e6b0'], '孤星客', 'Lone Star', '只打出 1 張牌時 ×3 倍率', '×3 Mult if you play exactly 1 card',
    { indep: ctx => ctx.played.length === 1 ? { xmult: 3 } : null }),
  M('fortune_god', 1, 5, ['#c8372d', '#f2c14e'], '財神', 'Fortune God', '每過一關結算時 +$4', 'Earn $4 when you clear a watch',
    { roundEnd: () => 4 }),
  M('miser', 2, 5, ['#6b6b3a', '#f2c14e'], '守財奴', 'Miser', '每持有 $4，+1 倍率', '+1 Mult for every $4 you hold',
    { indep: ctx => { const v = Math.floor(Math.max(0, ctx.run.money) / 4); return v ? { mult: v } : null; }, cur: (st, run) => '+' + Math.floor(Math.max(0, run.money) / 4) }),
  M('monk', 1, 4, ['#e0c38a', '#7a4a1f'], '空缽僧', 'Empty-Bowl Monk', '沒有剩餘棄牌時 +15 倍率', '+15 Mult when you have no discards left',
    { indep: ctx => ctx.discardsLeft === 0 ? { mult: 15 } : null }),
  M('last_lantern', 2, 6, ['#f0b04a', '#7a1f2b'], '末盞燈', 'Last Lantern', '本關最後一手牌 ×3 倍率', '×3 Mult on the last hand of a watch',
    { indep: ctx => ctx.handsLeftAfter === 0 ? { xmult: 3 } : null }),
  M('echo', 3, 7, ['#cfe3f0', '#5a3a8a'], '回音姬', 'Echo Maiden', '第一張計分牌額外觸發 2 次', 'The first scoring card triggers 2 extra times',
    { retrig: (ctx, c, k) => k === 0 ? 2 : 0 }),
  M('drummer', 2, 6, ['#d95f3b', '#2a2a2a'], '小鼓手', 'Little Drummer', '計分的 2、3、4、5 額外觸發 1 次', 'Scored 2s, 3s, 4s and 5s trigger 1 extra time',
    { retrig: (ctx, c) => c.r <= 5 ? 1 : 0 }),
  M('emperor_crown', 3, 8, ['#f2c14e', '#7a1f2b'], '帝冕', "Emperor's Crown", '手中每張留著的 K ×1.5 倍率', 'Each King held in hand gives ×1.5 Mult',
    { onHeld: (ctx, c) => c.r === 13 ? { xmult: 1.5 } : null }),
  M('moon_maiden', 2, 5, ['#f3e7f0', '#8a4a7a'], '月娘', 'Moon Maiden', '手中每張留著的 Q +7 倍率', 'Each Queen held in hand gives +7 Mult',
    { onHeld: (ctx, c) => c.r === 12 ? { mult: 7 } : null }),
  M('stone_guardian', 1, 4, ['#9a9a92', '#3a3a3a'], '石獅', 'Stone Guardian', '牌堆每剩 1 張牌 +2 籌碼', '+2 Chips for each card left in your draw pile',
    { indep: ctx => ctx.run.draw.length ? { chips: 2 * ctx.run.draw.length } : null, cur: (st, run) => '+' + 2 * (run.round ? run.draw.length : run.deck.length) }),
  M('star_official', 2, 5, ['#2b3f7a', '#e9c46a'], '星官', 'Star Official', '本局每使用過一個星宿 +3 倍率', '+3 Mult for each constellation used this run',
    { indep: ctx => ctx.run.stats.constellations ? { mult: 3 * ctx.run.stats.constellations } : null, cur: (st, run) => '+' + 3 * run.stats.constellations }),
  M('shattered_jade', 2, 6, ['#b8e0c8', '#2f7d5b'], '碎玉', 'Shattered Jade', '強化過的計分牌 ×1.4 倍率', 'Each scored enhanced card gives ×1.4 Mult',
    { onCard: (ctx, c) => c.enh ? { xmult: 1.4 } : null }),
  M('fox_spirit', 1, 4, ['#f3e2c4', '#d9601c'], '狐仙', 'Fox Spirit', '每張計分牌有 1/3 機率給 $1', 'Each scored card has a 1 in 3 chance to give $1',
    { onCard: ctx => ctx.rand() < 1 / 3 ? { money: 1 } : null }),
  M('dice_sprite', 1, 4, ['#f7f0de', '#c8372d'], '骰子精', 'Dice Sprite', '隨機 +0 ~ +20 倍率', 'Random +0 to +20 Mult',
    { indep: ctx => { const v = Math.floor(ctx.rand() * 21); return v ? { mult: v } : null; } }),
  M('shadow', 3, 8, ['#3a3a4a', '#9aa3c0'], '影戲偶', 'Shadow Puppet', '複製右邊那個面具的計分與結算能力', 'Copies the scoring and payout ability of the mask to its right'),
  M('alchemist', 2, 6, ['#6a8a4a', '#e0592a'], '煉丹童', 'Little Alchemist', '每關開始時，若有空位，得到一張隨機符咒', 'At the start of each watch, gain a random talisman if you have room'),
  M('scholar', 2, 6, ['#efe6cf', '#2a4d7a'], '趕考書生', 'Traveling Scholar', '每關 +1 次出牌', '+1 hand each watch', { hands: 1 }),
  M('comet', 1, 5, ['#c9d3e6', '#e0592a'], '掃帚星', 'Broom Comet', '每關 +1 次棄牌', '+1 discard each watch', { discards: 1 }),
  M('golden_toad', 3, 7, ['#c9a23a', '#3f6f3a'], '金蟾', 'Golden Toad', '商店每刷新一次，永久 ×0.25 倍率', 'Gains ×0.25 Mult every time you reroll the shop',
    { init: () => ({ v: 1 }), onReroll: (run, st) => { st.v = Math.round((st.v + 0.25) * 100) / 100; }, indep: (ctx, st) => st.v > 1 ? { xmult: st.v } : null, cur: st => fmtX(st.v) }),
  M('troupe_master', 1, 5, ['#7a1f2b', '#e9c46a'], '戲班主', 'Troupe Master', '每擁有一個面具 +3 倍率', '+3 Mult for each mask you own',
    { indep: ctx => ({ mult: 3 * ctx.run.masks.length }), cur: (st, run) => '+' + 3 * run.masks.length }),
  M('nine_tails', 2, 6, ['#f7f0de', '#d97a1c'], '九尾狐', 'Nine-Tailed Fox', '計分牌包含 ♠♥♣♦ 四種花色時 ×3 倍率', '×3 Mult if the scoring cards include all four suits',
    { indep: ctx => new Set(ctx.scoring.map(c => c.s)).size === 4 ? { xmult: 3 } : null }),
  M('rain_master', 1, 4, ['#9fc3d9', '#1f4d6b'], '雨師', 'Rain Master', '出牌不超過 3 張時 +20 籌碼、+5 倍率', '+20 Chips and +5 Mult if you play 3 or fewer cards',
    { indep: ctx => ctx.played.length <= 3 ? { chips: 20, mult: 5 } : null }),
  M('azure_dragon', 3, 8, ['#3f9db5', '#e9c46a'], '青龍', 'Azure Dragon', '計分的 J、Q、K 額外觸發 1 次', 'Scored J, Q and K trigger 1 extra time',
    { retrig: (ctx, c) => isFace(c) ? 1 : 0 }),
  M('night_owl', 1, 4, ['#5a4a3a', '#f2c14e'], '夜梟', 'Night Owl', '每剩 1 次棄牌 +3 倍率', '+3 Mult for each discard left',
    { indep: ctx => ctx.discardsLeft ? { mult: 3 * ctx.discardsLeft } : null }),
  M('poet', 2, 5, ['#e6dcc8', '#3a2a5a'], '吟遊墨客', 'Wandering Poet', '每次打出含「順子」的牌，永久 +2 倍率', 'Gains +2 Mult every time you play a hand containing a Straight',
    { init: () => ({ v: 0 }), beforeScore: (ctx, st) => { if (ctx.contains.has('straight')) st.v += 2; }, indep: (ctx, st) => st.v ? { mult: st.v } : null, cur: st => '+' + st.v }),
];
export const MASK_BY_ID = Object.fromEntries(MASKS.map(m => [m.id, m]));

// ---- Constellations: each one raises one hand type by a level ----
export const CONSTS = {
  high:     { glyph: '角', name: { zh: '角宿', en: 'Horn Mansion' } },
  pair:     { glyph: '亢', name: { zh: '亢宿', en: 'Neck Mansion' } },
  two:      { glyph: '氐', name: { zh: '氐宿', en: 'Root Mansion' } },
  three:    { glyph: '房', name: { zh: '房宿', en: 'Room Mansion' } },
  straight: { glyph: '心', name: { zh: '心宿', en: 'Heart Mansion' } },
  flush:    { glyph: '尾', name: { zh: '尾宿', en: 'Tail Mansion' } },
  full:     { glyph: '箕', name: { zh: '箕宿', en: 'Basket Mansion' } },
  four:     { glyph: '斗', name: { zh: '斗宿', en: 'Dipper Mansion' } },
  sflush:   { glyph: '牛', name: { zh: '牛宿', en: 'Ox Mansion' } },
  five:     { glyph: '女', name: { zh: '女宿', en: 'Maiden Mansion' } },
  fhouse:   { glyph: '虛', name: { zh: '虛宿', en: 'Void Mansion' } },
  ffive:    { glyph: '危', name: { zh: '危宿', en: 'Rooftop Mansion' } },
};

// ---- Talismans: one-use items ----
// need: [min, max] selected cards (null = none needed).
export const TALISMANS = [
  { id: 'gild', glyph: '金', need: [1, 2], name: { zh: '金箔符', en: 'Gilding Charm' },
    desc: { zh: '選 1~2 張牌貼上金箔：計分時 +4 倍率', en: 'Gild 1–2 selected cards: +4 Mult when scored' } },
  { id: 'jade', glyph: '玉', need: [1, 2], name: { zh: '玉髓符', en: 'Jade Charm' },
    desc: { zh: '選 1~2 張牌鑲玉：計分時 +40 籌碼', en: 'Inlay 1–2 selected cards with jade: +40 Chips when scored' } },
  { id: 'ember', glyph: '火', need: [1, 1], name: { zh: '火符', en: 'Ember Charm' },
    desc: { zh: '選 1 張牌點火：計分時 ×1.5 倍率', en: 'Kindle 1 selected card: ×1.5 Mult when scored' } },
  { id: 'dye', glyph: '染', need: [2, 3], name: { zh: '墨染符', en: 'Ink-Dye Charm' },
    desc: { zh: '選 2~3 張牌，全部染成第一張所選牌的花色', en: 'Turn 2–3 selected cards into the suit of the first one you selected' } },
  { id: 'ascend', glyph: '升', need: [1, 2], name: { zh: '升階符', en: 'Ascension Charm' },
    desc: { zh: '選 1~2 張牌，點數 +1（A 變成 2）', en: 'Raise the rank of 1–2 selected cards by 1 (A becomes 2)' } },
  { id: 'ash', glyph: '灰', need: [1, 2], name: { zh: '化灰符', en: 'Ash Charm' },
    desc: { zh: '把 1~2 張選取的牌從牌組中永久燒掉', en: 'Burn 1–2 selected cards out of your deck for good' } },
  { id: 'twin', glyph: '分', need: [1, 1], name: { zh: '分身符', en: 'Twin Charm' },
    desc: { zh: '複製 1 張選取的牌加入牌組與手牌', en: 'Copy 1 selected card into your deck and hand' } },
  { id: 'fortune', glyph: '財', need: null, name: { zh: '招財符', en: 'Fortune Charm' },
    desc: { zh: '金錢加倍（最多 +$20）', en: 'Double your money (max +$20)' } },
  { id: 'starchart', glyph: '星', need: null, name: { zh: '星盤符', en: 'Star-Chart Charm' },
    desc: { zh: '你打出最多次的牌型升 1 級', en: 'Level up your most played hand type' } },
  { id: 'summon', glyph: '召', need: null, name: { zh: '召面符', en: 'Summoning Charm' },
    desc: { zh: '召喚一個隨機普通面具（需有空位）', en: 'Summon a random common mask (needs a free slot)' } },
];
export const TAL_BY_ID = Object.fromEntries(TALISMANS.map(t => [t.id, t]));
