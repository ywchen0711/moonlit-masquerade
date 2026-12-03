// Headless browser test: serves the game on a fake host via request interception,
// checks for console errors, takes screenshots of each screen and lets a bot play full runs through the UI.
// Run: node tools/test-browser.cjs [outDir]
const { createRequire } = require('module');
const path = require('path');
const fs = require('fs');
const req = createRequire('C:/WulinBricks/package.json');
const puppeteer = req('puppeteer-core');

const ROOT = path.resolve(__dirname, '..');
const OUT = process.argv[2] || path.join(require('os').tmpdir(), 'mm-shots');
fs.mkdirSync(OUT, { recursive: true });
const BASE = 'https://game.test/moonlit-masquerade/';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.json': 'application/json' };

const errors = [];
let shots = 0;

async function newPage(browser, vp, lang) {
  const page = await browser.newPage();
  await page.setViewport(vp);
  await page.setRequestInterception(true);
  page.on('request', r => {
    const u = new URL(r.url());
    if (u.host !== 'game.test') return r.respond({ status: 404, body: '' });
    let p = decodeURIComponent(u.pathname.replace('/moonlit-masquerade/', '/'));
    if (p.endsWith('/')) p += 'index.html';
    const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f)) { errors.push('404 ' + u.pathname); return r.respond({ status: 404, body: 'nf' }); }
    r.respond({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
  });
  page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  await page.evaluateOnNewDocument(l => {
    try {
      if (!sessionStorage.getItem('init')) { localStorage.clear(); sessionStorage.setItem('init', '1'); }
      localStorage.setItem('moonlit-masquerade:speed', '3');
      if (l) localStorage.setItem('moonlit-masquerade:lang', JSON.stringify(l));
    } catch (e) {}
  }, lang);
  return page;
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function shot(page, name) {
  shots++;
  await page.screenshot({ path: path.join(OUT, name + '.png') });
}
async function state(page) {
  return page.evaluate(() => {
    const mm = window.__mm;
    const r = mm.run;
    return {
      phase: r && r.phase, busy: mm.busy, modal: !document.querySelector('#modal').classList.contains('hidden'),
      ante: r && r.ante, blind: r && r.blindIdx, boss: r && r.round && r.round.boss,
      hscroll: document.documentElement.scrollWidth > window.innerWidth + 1,
    };
  });
}
async function waitIdle(page) {
  for (let i = 0; i < 400; i++) {
    const s = await state(page);
    if (!s.busy) return s;
    await page.evaluate(() => document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true })));
    await sleep(40);
  }
  throw new Error('stuck busy');
}

// choose a play inside the page with the real scorer on a cloned run
async function botPick(page) {
  return page.evaluate(() => {
    const { E } = window.__mm; const run = window.__mm.run;
    const n = run.hand.length; const cands = [];
    const rec = (start, cur) => {
      if (cur.length) {
        const cards = cur.map(i => run.hand[i]);
        const p = E.preview(run, cards);
        cands.push({ idx: cur.slice(), v: p.chips * p.mult + p.scoring.length * 3 });
      }
      if (cur.length === 5) return;
      for (let i = start; i < n; i++) { cur.push(i); rec(i + 1, cur); cur.pop(); }
    };
    rec(0, []);
    cands.sort((a, b) => b.v - a.v);
    const best = cands[0];
    const need = run.round.target - run.round.score;
    let discard = null;
    if (best.v * 3 < need / Math.max(1, run.round.handsLeft) && run.round.discardsLeft > 0) {
      const keep = new Set(best.idx);
      discard = run.hand.map((_, i) => i).filter(i => !keep.has(i)).slice(0, 5);
      if (!discard.length) discard = null;
    }
    return { ids: (discard || best.idx).map(i => run.hand[i].id), discard: !!discard };
  });
}

async function playRun(page, tag, maxSteps = 600, shotPlan = {}) {
  const seen = new Set();
  for (let step = 0; step < maxSteps; step++) {
    const s = await waitIdle(page);
    if (s.hscroll) errors.push(`${tag}: horizontal scroll in phase ${s.phase}`);
    if (s.modal) {
      const end = await page.$('.end');
      if (end) { if (!seen.has('end')) { seen.add('end'); await sleep(300); await shot(page, `${tag}-end`); } return s; }
      await page.keyboard.press('Escape');
      continue;
    }
    if (s.phase === 'blind') {
      if (s.blind === 2 && !seen.has('bossSel') && shotPlan.boss) { seen.add('bossSel'); await shot(page, `${tag}-boss-select`); }
      await page.click('#bStart');
      await sleep(80);
      if (s.blind === 2 && !seen.has('bossPlay') && shotPlan.boss) { seen.add('bossPlay'); await sleep(250); await shot(page, `${tag}-boss-play`); }
    } else if (s.phase === 'play') {
      const pick = await botPick(page);
      for (const id of pick.ids) await page.click(`#hand .card[data-id="${id}"]`);
      if (!seen.has('sel') && shotPlan.play) { seen.add('sel'); await sleep(150); await shot(page, `${tag}-play-select`); }
      await page.click(pick.discard ? '#aDisc' : '#aPlay');
      if (!pick.discard && !seen.has('anim') && shotPlan.play) { seen.add('anim'); await sleep(700); await shot(page, `${tag}-play-scoring`); }
    } else if (s.phase === 'cashout') {
      if (!seen.has('cash') && shotPlan.shop) { seen.add('cash'); await shot(page, `${tag}-cashout`); }
      await page.click('#bCollect');
    } else if (s.phase === 'shop') {
      if (!seen.has('shop') && shotPlan.shop) { seen.add('shop'); await sleep(150); await shot(page, `${tag}-shop`); }
      // buy what we can afford
      for (let k = 0; k < 4; k++) {
        const ok = await page.evaluate(() => {
          const run = window.__mm.run;
          const i = run.shop.offers.findIndex(o => o && o.price <= run.money && !(o.kind === 'mask' && run.masks.length >= 5) && !(o.kind === 'tal' && run.items.length >= 2));
          if (i < 0) return false;
          document.querySelector(`.buy[data-i="${i}"]`).click();
          return true;
        });
        if (!ok) break;
        await sleep(30);
      }
      await page.click('#bNext');
    } else if (s.phase === 'over' || s.phase === 'won') {
      await sleep(200);
    }
    await sleep(20);
  }
  throw new Error(tag + ': run did not finish');
}

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: 'new',
    args: ['--disable-gpu', '--use-gl=swiftshader', '--no-sandbox', '--autoplay-policy=no-user-gesture-required'],
  });
  try {
    // ---- desktop zh ----
    const page = await newPage(browser, { width: 1280, height: 800 }, null);
    await page.goto(BASE + '?lang=zh', { waitUntil: 'load' });
    await sleep(300);
    await shot(page, 'desk-title-zh');
    await page.click('#tNew');
    await sleep(200);
    await shot(page, 'desk-tutorial');
    for (let i = 0; i < 6; i++) { const b = await page.$('#tuNext') || await page.$('#tuDone'); if (b) await b.click(); await sleep(60); }
    await sleep(150);
    await shot(page, 'desk-blind-select');
    // hands info + deck modals
    await page.click('#bHands'); await sleep(150); await shot(page, 'desk-hands-info'); await page.keyboard.press('Escape');
    await playRun(page, 'desk', 1500, { play: true, shop: true, boss: true });
    // test tip on mask exists in a second run? check title has records after the run
    await page.click('#eTitle');
    await sleep(200);
    await shot(page, 'desk-title-after');

    // ---- English, tip popups, sell / use ----
    const p2 = await newPage(browser, { width: 1280, height: 800 }, null);
    await p2.goto(BASE + '?lang=en', { waitUntil: 'load' });
    await sleep(200);
    await shot(p2, 'desk-title-en');
    // seed a run with masks and items through the engine and continue it
    await p2.evaluate(() => {
      const { E } = window.__mm;
      const run = E.newRun(42);
      run.masks = [
        { uid: 90, id: 'cinnabar', st: {} }, { uid: 91, id: 'golden_lotus', st: {} }, { uid: 92, id: 'shadow', st: {} },
        { uid: 93, id: 'emperor_crown', st: {} }, { uid: 94, id: 'drunk', st: {} }];
      run.items = [{ kind: 'tal', id: 'gild' }, { kind: 'tal', id: 'fortune' }];
      run.money = 30;
      run.ante = 3; run.blindIdx = 2; run.bosses[3] = 'cold';
      localStorage.setItem('moonlit-masquerade:run', E.serialize(run));
      localStorage.setItem('moonlit-masquerade:tutorialSeen', 'true');
    });
    await p2.reload({ waitUntil: 'load' });
    await sleep(200);
    await p2.click('#tContinue');
    await sleep(200);
    await shot(p2, 'en-boss-select');
    await p2.click('#bStart');
    await sleep(400);
    await shot(p2, 'en-boss-play');
    await p2.click('#masks .mask[data-uid="93"]');
    await sleep(150);
    await shot(p2, 'en-mask-tip');
    await p2.click('#hand .card');
    await p2.click('#items .slot.item');
    await sleep(100);
    const useBtn = await p2.$('#tip .btn.primary');
    await useBtn.click();
    await sleep(200);
    await shot(p2, 'en-after-gild');
    const enh = await p2.evaluate(() => window.__mm.run.deck.filter(c => c.enh === 'gild').length);
    if (enh !== 1) errors.push('gild talisman did not apply, count=' + enh);
    await p2.click('#bMenu'); await sleep(150); await shot(p2, 'en-menu'); await p2.keyboard.press('Escape');
    await p2.click('#bDeck'); await sleep(150); await shot(p2, 'en-deck'); await p2.keyboard.press('Escape');
    await playRun(p2, 'en', 1500, { play: false, shop: true });

    // ---- phones ----
    for (const [tag, vp] of [['phone-portrait', { width: 375, height: 667, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }],
      ['phone-landscape', { width: 740, height: 360, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }],
      ['phone-small', { width: 320, height: 568, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }]]) {
      const pp = await newPage(browser, vp, 'zh');
      await pp.goto(BASE, { waitUntil: 'load' });
      await sleep(200);
      await shot(pp, tag + '-title');
      await pp.tap('#tNew');
      await sleep(150);
      await pp.keyboard.press('Escape');
      await pp.tap('#bStart');
      await sleep(400);
      const cw = await pp.evaluate(() => document.querySelector('#hand .card').getBoundingClientRect().width);
      const vis = await pp.evaluate(() => {
        const cards = [...document.querySelectorAll('#hand .card')].map(c => c.getBoundingClientRect());
        const minStep = Math.min(...cards.slice(1).map((r, i) => r.left - cards[i].left));
        const act = document.querySelector('#actions').getBoundingClientRect();
        return { minStep, bottom: act.bottom, vh: innerHeight };
      });
      if (cw < 40) errors.push(`${tag}: cards too small (${cw}px)`);
      if (vis.minStep < 26) errors.push(`${tag}: card tap strip too narrow (${vis.minStep}px)`);
      if (vis.bottom > vis.vh + 1) errors.push(`${tag}: actions off screen (${vis.bottom} > ${vis.vh})`);
      const ids = await pp.evaluate(() => window.__mm.run.hand.slice(0, 2).map(c => c.id));
      for (const id of ids) await pp.tap(`#hand .card[data-id="${id}"]`);
      await sleep(150);
      await shot(pp, tag + '-play');
      await playRun(pp, tag, 1500, { shop: true, boss: tag === 'phone-portrait' });
      console.log(tag, 'card width', cw.toFixed(1), 'min strip', vis.minStep.toFixed(1));
    }
  } catch (e) {
    errors.push('test crashed: ' + e.stack);
  }
  await browser.close();
  console.log('screenshots:', shots, 'in', OUT);
  if (errors.length) { console.log('ERRORS:\n' + errors.join('\n')); process.exit(1); }
  console.log('OK: no errors');
})();
