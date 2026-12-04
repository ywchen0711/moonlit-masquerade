// Hand-drawn SVG art: playing cards, opera masks, constellations, talismans, logo.
import { rankLabel } from './cards.js';
import { MASKS, CONSTS } from './data.js';
import { HAND_ORDER } from './cards.js';

export const SUIT_COLOR = { S: '#1f2b4d', H: '#c8322f', C: '#24785a', D: '#d0701a' };
export const SUIT_CHAR = { S: '♠', H: '♥', C: '♣', D: '♦' };

const SUIT_INNER = {
  H: '<path d="M0,.9C-.2,.7-1,.25-1,-.3C-1,-.75-.6,-.95-.32,-.95C-.12,-.95 0,-.8 0,-.62C0,-.8 .12,-.95 .32,-.95C.6,-.95 1,-.75 1,-.3C1,.25 .2,.7 0,.9Z"/>',
  D: '<path d="M0,-1C.25,-.6 .5,-.3 .78,0C.5,.3 .25,.6 0,1C-.25,.6 -.5,.3 -.78,0C-.5,-.3 -.25,-.6 0,-1Z"/>',
  S: '<path d="M0,-.95C.2,-.68 1,-.3 1,.18C1,.58 .66,.76 .4,.76C.22,.76 .1,.68 .05,.6L.2,1H-.2L-.05,.6C-.1,.68 -.22,.76 -.4,.76C-.66,.76 -1,.58 -1,.18C-1,-.3 -.2,-.68 0,-.95Z"/>',
  C: '<circle cx="0" cy="-.47" r=".4"/><circle cx="-.46" cy=".15" r=".4"/><circle cx=".46" cy=".15" r=".4"/><circle cx="0" cy=".05" r=".22"/><path d="M-.1,.1H.1L.24,1H-.24Z"/>',
};

export function suitShape(s, x, y, size, flip = false, color = SUIT_COLOR[s]) {
  return `<g transform="translate(${x} ${y}) scale(${size})${flip ? ' rotate(180)' : ''}" fill="${color}">${SUIT_INNER[s]}</g>`;
}
export function suitIcon(s, px = 14) {
  return `<svg class="suit-ic" width="${px}" height="${px}" viewBox="-1.1 -1.1 2.2 2.2" aria-hidden="true">${suitShape(s, 0, 0, 1)}</svg>`;
}

const PIPS = {
  2: [[50, 32], [50, 108]],
  3: [[50, 32], [50, 70], [50, 108]],
  4: [[33, 32], [67, 32], [33, 108], [67, 108]],
  5: [[33, 32], [67, 32], [50, 70], [33, 108], [67, 108]],
  6: [[33, 32], [67, 32], [33, 70], [67, 70], [33, 108], [67, 108]],
  7: [[33, 32], [67, 32], [50, 51], [33, 70], [67, 70], [33, 108], [67, 108]],
  8: [[33, 32], [67, 32], [50, 51], [33, 70], [67, 70], [50, 89], [33, 108], [67, 108]],
  9: [[33, 30], [67, 30], [33, 56], [67, 56], [50, 70], [33, 84], [67, 84], [33, 110], [67, 110]],
  10: [[33, 30], [67, 30], [50, 43], [33, 56], [67, 56], [33, 84], [67, 84], [50, 97], [33, 110], [67, 110]],
};

function faceFigure(r, s) {
  const col = SUIT_COLOR[s];
  let hat = '';
  if (r === 13) {
    hat = `<path d="M36,49 L36,35 L43,42 L50,30 L57,42 L64,35 L64,49 Z" fill="#e2b13c" stroke="#5a4310" stroke-width="1.2"/>
      <circle cx="50" cy="34" r="2.2" fill="${col}"/><rect x="36" y="45" width="28" height="4" fill="#c99a2a"/>
      <path d="M44,66 C46,74 54,74 56,66" fill="#2a2a2a"/>`;
  } else if (r === 12) {
    hat = `<circle cx="50" cy="38" r="8" fill="#2a2320"/>
      <path d="M38,58 C36,40 64,40 62,58 C58,49 42,49 38,58Z" fill="#2a2320"/>
      <path d="M56,35 L68,30" stroke="#e2b13c" stroke-width="2"/><circle cx="68" cy="30" r="3" fill="${col}" stroke="#e2b13c"/>
      <circle cx="40" cy="40" r="2.6" fill="${col}"/><circle cx="60" cy="41" r="2" fill="#e2b13c"/>`;
  } else {
    hat = `<path d="M39,49 L41,37 L59,37 L61,49 Z" fill="#23232b"/>
      <ellipse cx="31" cy="44" rx="8" ry="3" fill="#23232b"/><ellipse cx="69" cy="44" rx="8" ry="3" fill="#23232b"/>
      <rect x="44" y="40" width="12" height="3" fill="${col}"/>`;
  }
  return `<rect x="21" y="19" width="58" height="102" rx="5" fill="${col}" fill-opacity=".1" stroke="${col}" stroke-opacity=".55" stroke-width="1.2"/>
    <path d="M27,121 C27,92 37,79 50,79 C63,79 73,92 73,121 Z" fill="${col}"/>
    <path d="M42,80 L50,94 L58,80" fill="#f7f0de" stroke="#f7f0de" stroke-width="1"/>
    <path d="M31,104 C40,100 60,100 69,104" stroke="#e2b13c" stroke-width="2" fill="none"/>
    ${suitShape(s, 50, 110, 5.5, false, '#f7f0de')}
    <rect x="46" y="68" width="8" height="12" fill="#efd2ad"/>
    <circle cx="50" cy="58" r="12" fill="#f3dcbc" stroke="#3a2a1a" stroke-width="1"/>
    <path d="M43,56 h5 M52,56 h5" stroke="#2a1a10" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M47,64 C49,66 51,66 53,64" stroke="#b23a2a" stroke-width="1.5" fill="none"/>
    <circle cx="43.5" cy="61" r="2" fill="#e88a7a" opacity=".6"/><circle cx="56.5" cy="61" r="2" fill="#e88a7a" opacity=".6"/>
    ${hat}`;
}

const ENH = {
  gild: { bg: '#fbf3dc', edge: '#d4a12a', pill: '#c99417', txt: '+4' },
  jade: { bg: '#e2f2e5', edge: '#3f9d77', pill: '#2f7d5b', txt: '+40' },
  ember: { bg: '#fdeede', edge: '#e0592a', pill: '#d1491f', txt: '×1.5' },
};

export function cardSVG(c) {
  const col = SUIT_COLOR[c.s];
  const e = c.enh ? ENH[c.enh] : null;
  const bg = e ? e.bg : '#fbf6e9';
  const rl = rankLabel(c.r);
  const fs = rl === '10' ? 17 : 20;
  const corner = `<text x="12" y="23" font-size="${fs}" font-weight="700" fill="${col}" text-anchor="middle" font-family="Georgia,'Times New Roman',serif" ${rl === '10' ? 'letter-spacing="-1.5"' : ''}>${rl}</text>${suitShape(c.s, 12, 33, 5.5)}`;
  let center = '';
  if (c.r === 14) {
    center = `<circle cx="50" cy="70" r="30" fill="none" stroke="${col}" stroke-opacity=".25" stroke-width="1.5"/>
      <circle cx="50" cy="70" r="25" fill="none" stroke="#d4a12a" stroke-opacity=".6" stroke-width="1" stroke-dasharray="2 3"/>
      ${suitShape(c.s, 50, 70, 19)}`;
  } else if (c.r >= 11) {
    center = faceFigure(c.r, c.s) + painting(`${rankLabel(c.r)}_${c.s}`, 21, 19, 58, 102, 5)
      + `<rect x="21" y="19" width="58" height="102" rx="5" fill="none" stroke="${col}" stroke-width="1.4"/>`;
  } else {
    center = PIPS[c.r].map(([x, y]) => suitShape(c.s, x, y, 8.5, y > 72)).join('');
  }
  const pill = e ? `<rect x="29" y="122" width="42" height="15" rx="7.5" fill="${e.pill}" stroke="#fff" stroke-width="1"/><text x="50" y="133.5" font-size="12" font-weight="700" fill="#fff" text-anchor="middle" font-family="Georgia,serif">${e.txt}</text>` : '';
  return `<svg viewBox="0 0 100 140" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect x="1.5" y="1.5" width="97" height="137" rx="9" fill="${bg}" stroke="${e ? e.edge : '#c4b493'}" stroke-width="${e ? 3.5 : 1.5}"/>
    <rect x="6" y="6" width="88" height="128" rx="6" fill="none" stroke="${col}" stroke-opacity=".14"/>
    ${center}
    ${corner}
    <g transform="rotate(180 50 70)">${corner}</g>
    ${pill}
  </svg>`;
}

export function cardBackSVG() {
  return `<svg viewBox="0 0 100 140" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect x="1.5" y="1.5" width="97" height="137" rx="9" fill="#26336b" stroke="#c9a24b" stroke-width="2"/>
    <rect x="8" y="8" width="84" height="124" rx="5" fill="#1b2550" stroke="#c9a24b" stroke-opacity=".6"/>
    <g stroke="#c9a24b" stroke-opacity=".25" fill="none">
      ${[20, 40, 60, 80, 100, 120].map(y => `<path d="M8,${y} q10,-8 21,0 t21,0 t21,0 t21,0"/>`).join('')}
    </g>
    <circle cx="50" cy="70" r="20" fill="#f3e3b0"/>
    <circle cx="58" cy="64" r="18" fill="#1b2550"/>
    <circle cx="50" cy="70" r="26" fill="none" stroke="#c9a24b" stroke-width="1.2"/>
    ${painting('back', 8, 8, 84, 124, 5)}
  </svg>`;
}

// ---- Opera masks ----
const mir = s => s + `<g transform="translate(100 0) scale(-1 1)">${s}</g>`;
const FORE = [
  a => `<path d="M46,9 L54,9 L53,40 L47,40Z" fill="${a}"/>`,
  a => `<path d="M50,10 C59,20 44,24 53,33 C57,37 50,42 50,42 C50,42 40,36 44,28 C47,22 42,18 50,10Z" fill="${a}"/>`,
  a => `<circle cx="50" cy="25" r="7" fill="${a}"/><g stroke="${a}" stroke-width="2">${[0, 45, 90, 135, 180, 225, 270, 315].map(d => `<line x1="50" y1="15" x2="50" y2="12" transform="rotate(${d} 50 25)"/>`).join('')}</g>`,
  a => `<path d="M43,14 A10,10 0 1 0 58,31 A12,12 0 1 1 43,14Z" fill="${a}"/>`,
  a => `<path d="M50,12 L58,26 L50,40 L42,26Z" fill="${a}"/><circle cx="50" cy="26" r="2.5" fill="#111"/>`,
  a => `<circle cx="42" cy="22" r="3.4" fill="${a}"/><circle cx="50" cy="16" r="3.4" fill="${a}"/><circle cx="58" cy="22" r="3.4" fill="${a}"/><path d="M38,32 Q50,24 62,32" stroke="${a}" stroke-width="3" fill="none"/>`,
];
const PATCH = [
  a => mir(`<path d="M17,44 C23,33 40,35 46,48 C40,57 23,57 17,44Z" fill="${a}"/>`),
  () => mir(`<path d="M13,40 C26,29 44,37 47,50 C38,59 19,59 13,40Z" fill="#17171c"/>`),
  () => mir(`<path d="M20,46 C25,38 39,38 44,47 C39,54 25,54 20,46Z" fill="#fbf6ea"/>`),
  a => mir(`<circle cx="26" cy="62" r="6" fill="${a}" opacity=".75"/>`),
];
const BROW = [
  () => mir(`<path d="M19,37 C27,27 39,29 46,36" stroke="#111" stroke-width="4.5" fill="none" stroke-linecap="round"/>`),
  () => mir(`<path d="M18,34 C28,38 38,36 46,30" stroke="#111" stroke-width="5" fill="none" stroke-linecap="round"/>`),
  () => mir(`<path d="M22,36 Q33,30 44,38 Q33,34 22,36Z" fill="#111" stroke="#111" stroke-width="2"/>`),
];
const MOUTH = [
  () => `<path d="M42,77 Q50,73 58,77 Q50,83 42,77Z" fill="#b3202a"/>`,
  () => `<path d="M34,74 C40,80 60,80 66,74 C66,92 58,99 50,99 C42,99 34,92 34,74Z" fill="#17171c"/><path d="M43,76 Q50,79 57,76" stroke="#b3202a" stroke-width="2" fill="none"/>`,
  () => `<path d="M38,75 Q50,86 62,75 Q50,80 38,75Z" fill="#fbf6ea" stroke="#111" stroke-width="1.5"/>`,
];

function maskDrawing(id) {
  const idx = Math.max(0, MASKS.findIndex(m => m.id === id));
  const def = MASKS[idx];
  const [base, acc] = def.colors;
  const f = FORE[idx % FORE.length](acc);
  const p = PATCH[(idx >> 1) % PATCH.length](acc);
  const b = BROW[(idx >> 2) % BROW.length]();
  const m = MOUTH[(idx * 7 >> 2) % MOUTH.length]();
  const eyes = mir(`<path d="M27,47 C31,42.5 38,42.5 42,47 C38,51.5 31,51.5 27,47Z" fill="#fff" stroke="#111" stroke-width="1.2"/><circle cx="35" cy="47" r="2.8" fill="#111"/>`);
  const cheek = mir(`<path d="M22,58 C26,66 34,66 36,60" stroke="${acc}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`);
  return `<path d="M50,5 C77,5 91,23 91,47 C91,74 71,95 50,96 C29,95 9,74 9,47 C9,23 23,5 50,5Z" fill="${base}" stroke="#141418" stroke-width="2.5"/>
    <path d="M50,8 C70,8 84,20 87,38 C80,22 66,14 50,14 C34,14 20,22 13,38 C16,20 30,8 50,8Z" fill="#fff" opacity=".18"/>
    ${f}${p}${cheek}${b}${eyes}
    <path d="M47,57 C47,63 44,64 45,66 C48,68 52,68 55,66 C56,64 53,63 53,57" stroke="#141418" stroke-width="1.6" fill="none"/>
    ${m}`;
}

// Paintings (img/, painted by tools/art.py) laid over the drawn art; the drawing shows until they load or if one is missing.
let clipN = 0;
const painting = (name, x, y, w, h, rx) => {
  const id = 'pc' + (++clipN);
  return `<clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}"/></clipPath>
    <image href="img/${name}.webp" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id})"/>`;
};

export function maskSVG(id) {
  return `<svg viewBox="0 0 100 112" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <g transform="translate(0 6)">${maskDrawing(id)}</g>
    ${painting(id, 0, 0, 100, 112, 7)}
  </svg>`;
}

// ---- Constellation (hand upgrade) ----
let constN = 0;
export function constSVG(hand) {
  const gid = 'cg' + (++constN);
  const i = HAND_ORDER.indexOf(hand);
  let seed = (i + 3) * 9301;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const n = 4 + (i % 4);
  const pts = [];
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 + rnd() * 0.8;
    const r = 14 + rnd() * 22;
    pts.push([50 + Math.cos(a) * r, 50 + Math.sin(a) * r]);
  }
  const lines = pts.map((p, k) => (k ? `L${p[0].toFixed(1)},${p[1].toFixed(1)}` : `M${p[0].toFixed(1)},${p[1].toFixed(1)}`)).join(' ');
  return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs><radialGradient id="${gid}" cx="50%" cy="40%" r="60%"><stop offset="0" stop-color="#3a4e9a"/><stop offset="1" stop-color="#121a3a"/></radialGradient></defs>
    <circle cx="50" cy="50" r="46" fill="url(#${gid})" stroke="#c9a24b" stroke-width="2"/>
    <circle cx="50" cy="50" r="40" fill="none" stroke="#c9a24b" stroke-opacity=".35" stroke-dasharray="1 4"/>
    <path d="${lines}" stroke="#e9c46a" stroke-opacity=".7" stroke-width="1.2" fill="none"/>
    ${pts.map(p => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.6" fill="#fff6d0"/>`).join('')}
    <text x="50" y="58" font-size="26" text-anchor="middle" fill="#f7f0de" fill-opacity=".9" font-family="'Noto Serif TC','Songti TC','PMingLiU',serif" font-weight="700">${CONSTS[hand].glyph}</text>
  </svg>`;
}

// ---- Talisman ----
export function talSVG(t) {
  return `<svg viewBox="0 0 70 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect x="3" y="3" width="64" height="94" rx="3" fill="#f0cf63" stroke="#a5781d" stroke-width="2"/>
    <rect x="8" y="8" width="54" height="84" fill="none" stroke="#b3202a" stroke-width="1.2"/>
    <path d="M35,12 L35,22 M27,17 L43,17" stroke="#b3202a" stroke-width="2.2" stroke-linecap="round"/>
    <text x="35" y="58" font-size="30" text-anchor="middle" fill="#b3202a" font-family="'Noto Serif TC','Songti TC','PMingLiU',serif" font-weight="900">${t.glyph}</text>
    <path d="M20,70 C28,64 42,76 50,68 M22,76 C30,72 40,82 48,76" stroke="#b3202a" stroke-width="2" fill="none" stroke-linecap="round"/>
    <rect x="27" y="80" width="16" height="10" fill="#b3202a"/>
  </svg>`;
}

let logoN = 0;
export function logoSVG() {
  const gid = 'moonG' + (++logoN);
  return `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs><radialGradient id="${gid}" cx="45%" cy="40%" r="60%"><stop offset="0" stop-color="#fff7da"/><stop offset=".7" stop-color="#f0d68a"/><stop offset="1" stop-color="#d7a94a"/></radialGradient></defs>
    <circle cx="100" cy="100" r="92" fill="url(#${gid})"/>
    <circle cx="70" cy="70" r="10" fill="#e2c072" opacity=".5"/><circle cx="140" cy="130" r="14" fill="#e2c072" opacity=".4"/><circle cx="125" cy="55" r="6" fill="#e2c072" opacity=".5"/>
    <g transform="translate(40 38) scale(1.2)">${maskDrawing('cinnabar')}</g>
    ${painting('cinnabar', 14, 14, 172, 172, 86)}
    <circle cx="100" cy="100" r="88" fill="none" stroke="#e2c072" stroke-width="5"/>
  </svg>`;
}
