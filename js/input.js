// 弾く入口をひとつにまとめる：画面の鍵盤・パソコンのキー・MIDI
import { note, ctx, heard } from './audio.js'; import { mod, noteName, KEYS } from './theory.js'; import { S } from './store.js';
const held = new Map(); let handler = null, board = null, oct = 60;
export const setHandler = h => { handler = h; };
export const heldMidi = new Set();
export function down(n, v = .75, src = 'touch') {
  const k = src + n; if (held.has(k)) return; const at = heard(); if (src === 'midi') heldMidi.add(n);
  held.set(k, src === 'midi' && !S.set.midiSound ? null : note(n, 0, 0, v)); board?.press(n, true); if (src === 'midi') board?.reveal(n); handler?.down?.(n, v, src, at);
}
export function up(n, src = 'touch') { const k = src + n; if (!held.has(k)) return; held.get(k)?.off(); held.delete(k); if (src === 'midi') heldMidi.delete(n); board?.press(n, false); handler?.up?.(n, src); }
export function releaseAll() { for (const k of [...held.keys()]) { const m = /^(\D+)(\d+)$/.exec(k); up(+m[2], m[1]); } }
const PC = { KeyA: 0, KeyW: 1, KeyS: 2, KeyE: 3, KeyD: 4, KeyF: 5, KeyT: 6, KeyG: 7, KeyY: 8, KeyH: 9, KeyU: 10, KeyJ: 11, KeyK: 12, KeyO: 13, KeyL: 14, KeyP: 15, Semicolon: 16 }, pcDown = {};
addEventListener('keydown', e => {
  if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || e.target.matches?.('input:not([type=checkbox]):not([type=range]),textarea,select') || !board) return;
  if (e.code === 'KeyZ' || e.code === 'KeyX') { oct = Math.max(36, Math.min(72, oct + (e.code === 'KeyX' ? 12 : -12))); board.reveal(oct); return; }
  if (e.code in PC) { e.preventDefault(); pcDown[e.code] = oct + PC[e.code]; down(pcDown[e.code], .75, 'pc'); }
});
addEventListener('keyup', e => { if (e.code in pcDown) { up(pcDown[e.code], 'pc'); delete pcDown[e.code]; } });
addEventListener('blur', releaseAll);
export const midi = { state: 'off', names: [], on: () => { } };
export async function connectMidi() {
  if (!navigator.requestMIDIAccess) { midi.state = 'no'; midi.on(); return; }
  try {
    const a = await navigator.requestMIDIAccess(); const bind = () => { for (const n of [...heldMidi]) up(n, 'midi'); midi.names = []; a.inputs.forEach(i => { midi.names.push(i.name || 'MIDIキーボード'); i.onmidimessage = e => { const [st, n, v] = e.data, c = st & 0xf0; if (c === 0x90 && v) down(n, .25 + v / 127 * .7, 'midi'); else if (c === 0x80 || c === 0x90) up(n, 'midi'); }; }); midi.state = midi.names.length ? 'ok' : 'none'; midi.on(); };
    a.onstatechange = bind; bind();
  } catch { midi.state = 'denied'; midi.on(); }
}
// 画面の鍵盤。toggle=true のときは、押した鍵が選ばれたまま残る（スマホでも和音を作れる）
export function piano({ lo = 36, hi = 84, center = 62 } = {}) {
  const el = document.createElement('div'); el.className = 'piano'; const view = document.createElement('div'); view.className = 'pview'; const strip = document.createElement('div'); strip.className = 'pstrip'; const keys = new Map(); let w = 0;
  for (let n = lo; n <= hi; n++) { const b = [1, 3, 6, 8, 10].includes(mod(n)), k = document.createElement('div'); k.className = b ? 'k bk' : 'k wk'; k.dataset.n = n; k.style.setProperty('--i', b ? w : w++); const l = document.createElement('span'); l.textContent = b ? '' : 'CDEFGAB'[[0, 2, 4, 5, 7, 9, 11].indexOf(mod(n))] + (mod(n) === 0 ? Math.floor(n / 12) - 1 : ''); k.append(l); k.setAttribute('aria-label', noteName(n) + (Math.floor(n / 12) - 1)); strip.append(k); keys.set(n, k); }
  strip.style.setProperty('--w', w); view.append(strip);
  const bar = document.createElement('div'); bar.className = 'pbar'; const mk = (t, a, d) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.setAttribute('aria-label', a); b.onclick = () => view.scrollBy({ left: d * view.clientWidth * .55, behavior: 'smooth' }); return b; }; const where = document.createElement('span'); bar.append(mk('← 低い音', '低い音へ', -1), where, mk('高い音 →', '高い音へ', 1)); el.append(bar, view);
  const pts = new Map(), at = e => { const k = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.k'); return k && strip.contains(k) ? +k.dataset.n : null; };
  strip.addEventListener('pointerdown', e => { if (e.button) return; ctx(); const n = at(e); if (n == null) return; e.preventDefault(); try { strip.setPointerCapture(e.pointerId); } catch { } pts.set(e.pointerId, n); down(n, .75, 'touch'); });
  const end = e => { if (pts.has(e.pointerId)) { up(pts.get(e.pointerId), 'touch'); pts.delete(e.pointerId); } }; strip.addEventListener('pointerup', end); strip.addEventListener('pointercancel', end); strip.addEventListener('contextmenu', e => e.preventDefault());
  const xOf = n => { const k = keys.get(Math.max(lo, Math.min(hi, n))); return k.offsetLeft + k.offsetWidth / 2; };
  const label = () => { if (!view.clientWidth) return; const ks = [...keys].filter(([, k]) => k.offsetLeft >= view.scrollLeft - 4 && k.offsetLeft + k.offsetWidth <= view.scrollLeft + view.clientWidth + 4); if (ks.length) { const f = n => KEYS[mod(n)].replace('b', '♭') + (Math.floor(n / 12) - 1); where.textContent = `${f(ks[0][0])}〜${f(ks[ks.length - 1][0])}`; } bar.classList.toggle('all', strip.offsetWidth <= view.clientWidth + 2); };
  view.addEventListener('scroll', label); new ResizeObserver(() => label()).observe(view);
  const api = { el, toggle: false, press(n, on) { keys.get(n)?.classList.toggle('on', on); }, mark(ns, cls) { [].concat(ns).forEach(n => keys.get(n)?.classList.add(cls)); }, unmark(cls) { keys.forEach(k => k.classList.remove(cls)); }, flash(ns, ms) { ns.forEach(n => { const k = keys.get(n); if (!k) return; k.classList.add('lit'); clearTimeout(k._t); k._t = setTimeout(() => k.classList.remove('lit'), ms); }); },
    center(n) { view.scrollLeft = xOf(n) - view.clientWidth / 2; label(); }, reveal(n) { const x = xOf(n); if (x < view.scrollLeft + 10 || x > view.scrollLeft + view.clientWidth - 10) api.center(n); } };
  board = api; requestAnimationFrame(() => api.center(center)); return api;
}
export const dropBoard = () => { releaseAll(); board = null; handler = null; };
