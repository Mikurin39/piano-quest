// ピアノの音は計算で作る（音源ファイルなし・オフラインで鳴る）
let ac, out, buf = new Map(), live = new Set(), timers = [], stopFlag = 0;
export const A = { vol: .8 };
export function ctx() {
  if (!ac) {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { }
    ac = new (window.AudioContext || window.webkitAudioContext)();
    out = ac.createGain(); out.gain.value = A.vol; const c = ac.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 4; out.connect(c); c.connect(ac.destination); A.tap = c;
  }
  if (ac.state !== 'running') ac.resume();
  return ac;
}
export const setVol = v => { A.vol = v; if (out) out.gain.value = v; };
export const heard = () => { const c = ctx(); return c.currentTime - (c.outputLatency || c.baseLatency || 0); };
// 弦の倍音（少しずつ高くずれる）を重ね、高い倍音ほど早く消す
export function render(midi, sr) {
  const f = 440 * 2 ** ((midi - 69) / 12), len = Math.floor(sr * (midi < 50 ? 4.5 : midi < 70 ? 3.6 : 2.4)), o = new Float32Array(len);
  const B = .00012 * 2 ** ((midi - 48) / 14), N = Math.min(18, Math.floor(sr * .42 / f)), slow = .42 * 2 ** ((midi - 60) / 20);
  for (let k = 1; k <= N; k++) {
    const amp = (k === 1 ? 1 : k === 2 ? .62 : .72 / k ** 1.25) * (Math.abs(Math.sin(Math.PI * k / 7.6)) * .7 + .3) * Math.exp(-k * Math.max(0, midi - 50) / 260), dec = slow * (1 + k * .28);
    for (const [det, g] of [[1.0003, .55], [.9997, .45]]) {
      const w = 2 * Math.PI * f * k * Math.sqrt(1 + B * k * k) * det / sr, c = 2 * Math.cos(w); let y1 = -Math.sin(w + k), y2 = -Math.sin(2 * w + k);
      let e1 = .7, e2 = .3; const d1 = Math.exp(-dec * 3.2 / sr), d2 = Math.exp(-dec * .75 / sr);
      for (let i = 0; i < len; i++) { const y = c * y1 - y2; y2 = y1; y1 = y; e1 *= d1; e2 *= d2; o[i] += y * amp * g * (e1 + e2); }
    }
  }
  let s = 1; for (let i = 0; i < sr * .02; i++) { s = (s * 16807) % 2147483647; o[i] += (s / 2147483647 - .5) * .16 * (1 - i / (sr * .02)); }
  const at = sr * .003; let mx = 0; for (let i = 0; i < len; i++) { if (i < at) o[i] *= i / at; const r = (len - i) / (sr * .25); if (r < 1) o[i] *= r; mx = Math.max(mx, Math.abs(o[i])); }
  for (let i = 0; i < len; i++) o[i] /= mx; return o;
}
function sample(m) {
  const base = Math.round(m / 3) * 3;
  if (!buf.has(base)) { const d = render(base, 32000), b = ac.createBuffer(1, d.length, 32000); b.getChannelData(0).set(d); buf.set(base, b); }
  return [buf.get(base), 2 ** ((m - base) / 12)];
}
export function warm() { let m = 36; (function go() { if (m > 84 || !ac) return; sample(m); m += 3; setTimeout(go, 30); })(); }
export function note(m, when = 0, dur = 1.2, vel = .7) {
  const c = ctx(), [b, r] = sample(m), t = Math.max(when, c.currentTime), s = c.createBufferSource(), g = c.createGain(), l = c.createBiquadFilter();
  s.buffer = b; s.playbackRate.value = r; l.type = 'lowpass'; l.frequency.value = 1200 + 7000 * vel; g.gain.value = .42 * vel ** 1.3;
  s.connect(l); l.connect(g); g.connect(out); s.start(t);
  const h = { off(at = c.currentTime) { const x = Math.max(at, c.currentTime); g.gain.setValueAtTime(g.gain.value, x); g.gain.setTargetAtTime(0, x, .09); try { s.stop(x + .6); } catch { } }, kill() { try { s.stop(); } catch { } live.delete(h); } };
  if (dur) { g.gain.setValueAtTime(.42 * vel ** 1.3, t + dur); g.gain.setTargetAtTime(0, t + dur, .09); s.stop(t + dur + .7); }
  live.add(h); s.onended = () => live.delete(h); return h;
}
export function click(when, hi) {
  const c = ctx(), o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = hi ? 1500 : 1000; g.gain.setValueAtTime(.22, when); g.gain.exponentialRampToValueAtTime(.001, when + .06);
  o.connect(g); g.connect(out); o.start(when); o.stop(when + .07); const h = { kill() { try { o.stop(); } catch { } live.delete(h); } }; live.add(h); o.onended = () => live.delete(h);
}
export function stopAll() { stopFlag++; [...live].forEach(h => h.kill()); live.clear(); timers.forEach(clearTimeout); timers = []; }
// 予定表を鳴らす。onNote は画面の鍵盤を光らせる用。戻り値の done は最後まで鳴ると true、止めると false
export function play(events, { bpm = 90, onNote, gain = 1, clicks = 0, lead = .08, len, keep } = {}) {
  if (!keep) stopAll(); const c = ctx(), id = stopFlag, spb = 60 / bpm, t0 = c.currentTime + lead + clicks * spb;
  for (let i = 0; i < clicks; i++) click(t0 - (clicks - i) * spb, i % 4 === 0);
  let end = 0;
  for (const e of events) {
    if (e.click) { click(t0 + e.t * spb, e.hi); continue; }
    for (const n of e.n) note(n, t0 + e.t * spb, e.d * spb * .96, (e.v || .7) * gain);
    end = Math.max(end, e.t + e.d); if (onNote) timers.push(setTimeout(() => onNote(e.n, e.d * spb * 900), (t0 - c.currentTime + e.t * spb) * 1000));
  }
  const total = (len || end) * spb, stopAt = t0 + total; let lastT = c.currentTime, still = 0;
  const done = new Promise(res => { // 終わりは音の時計で決める。電話などで音が止まったら false
    const w = () => { if (id !== stopFlag) return res(false); const n = c.currentTime; if (n >= stopAt - .004) return res(true); still = n === lastT ? still + 1 : 0; lastT = n; if (still > 12) { stopAll(); return res(false); } setTimeout(w, Math.max(4, Math.min(150, (stopAt - n) * 1000))); }; w(); });
  return { t0, spb, done, total };
}
