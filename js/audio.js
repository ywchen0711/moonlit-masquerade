// Tiny Web Audio synth for sound effects. No audio files.
import { load, save } from './storage.js';

let ctx = null, master = null;
let muted = load('muted', false);

export const isMuted = () => muted;
export function setMuted(m) { muted = m; save('muted', m); }

export function unlock() {
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.45;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
  } catch (e) { ctx = null; }
}

function tone(freq, dur, { type = 'sine', vol = 0.25, when = 0, slide = 0, attack = 0.005 } = {}) {
  if (muted || !ctx) return;
  try {
    const t0 = ctx.currentTime + when;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master);
    o.start(t0); o.stop(t0 + dur + 0.02);
  } catch (e) { /* ignore */ }
}

function noise(dur, { vol = 0.2, freq = 2000, q = 1, when = 0, sweep = 0 } = {}) {
  if (muted || !ctx) return;
  try {
    const t0 = ctx.currentTime + when;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass'; f.Q.value = q;
    f.frequency.setValueAtTime(freq, t0);
    if (sweep) f.frequency.exponentialRampToValueAtTime(Math.max(50, freq + sweep), t0 + dur);
    const g = ctx.createGain();
    g.gain.value = vol;
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t0);
  } catch (e) { /* ignore */ }
}

const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28, 31, 33, 36];
const note = (base, step) => base * Math.pow(2, PENTA[Math.min(step, PENTA.length - 1)] / 12);

export const sfx = {
  click() { tone(520, 0.06, { type: 'triangle', vol: 0.12 }); },
  select() { tone(740, 0.07, { type: 'triangle', vol: 0.14 }); },
  deselect() { tone(500, 0.07, { type: 'triangle', vol: 0.12 }); },
  deal() { noise(0.08, { vol: 0.18, freq: 3200, q: 0.8 }); },
  discard() { noise(0.22, { vol: 0.22, freq: 1800, sweep: -1400, q: 0.7 }); },
  chips(step) { tone(note(330, step), 0.12, { type: 'triangle', vol: 0.18 }); },
  mult(step) { tone(note(220, step), 0.16, { type: 'square', vol: 0.09 }); tone(note(440, step), 0.12, { vol: 0.08 }); },
  xmult() { tone(523, 0.18, { type: 'sawtooth', vol: 0.07 }); tone(784, 0.25, { type: 'triangle', vol: 0.14, when: 0.05 }); tone(1046, 0.3, { vol: 0.1, when: 0.1 }); },
  money() { tone(1318, 0.08, { type: 'square', vol: 0.07 }); tone(1760, 0.14, { type: 'square', vol: 0.07, when: 0.07 }); },
  debuff() { tone(160, 0.18, { type: 'sawtooth', vol: 0.08, slide: -60 }); },
  gong() { tone(196, 0.9, { type: 'sine', vol: 0.25 }); tone(293, 0.7, { type: 'sine', vol: 0.1 }); noise(0.4, { vol: 0.08, freq: 600, q: 2 }); },
  total() { [0, 4, 7, 12].forEach((s, i) => tone(392 * Math.pow(2, s / 12), 0.35, { type: 'triangle', vol: 0.12, when: i * 0.04 })); },
  clear() { [0, 2, 4, 7, 9, 12].forEach((s, i) => tone(523 * Math.pow(2, s / 12), 0.3, { type: 'triangle', vol: 0.14, when: i * 0.08 })); },
  lose() { [7, 4, 2, 0, -5].forEach((s, i) => tone(392 * Math.pow(2, s / 12), 0.4, { type: 'sine', vol: 0.16, when: i * 0.16 })); },
  win() { [0, 4, 7, 12, 7, 12, 16, 19, 24].forEach((s, i) => tone(523 * Math.pow(2, s / 12), 0.4, { type: 'triangle', vol: 0.14, when: i * 0.11 })); },
  buy() { tone(880, 0.08, { type: 'square', vol: 0.06 }); tone(1320, 0.18, { type: 'triangle', vol: 0.14, when: 0.06 }); },
  error() { tone(140, 0.2, { type: 'sawtooth', vol: 0.08 }); },
  magic() { [0, 7, 12, 19].forEach((s, i) => tone(660 * Math.pow(2, s / 12), 0.25, { type: 'sine', vol: 0.1, when: i * 0.05 })); noise(0.3, { vol: 0.06, freq: 5000, q: 3 }); },
};
