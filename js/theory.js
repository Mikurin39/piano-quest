// 音楽理論の計算だけを置く場所（画面・音には触らない）
export const LET = 'CDEFGAB', LPC = [0, 2, 4, 5, 7, 9, 11], MAJ = LPC;
export const KEYS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
export const MINKEYS = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'];
export const mod = (n, m = 12) => ((n % m) + m) % m;
export const pretty = s => String(s).replace(/#/g, '♯').replace(/bb/g, '𝄫').replace(/b/g, '♭');
export function pcOf(name) {
  let p = LPC[LET.indexOf(name[0])];
  for (const c of name.slice(1)) p += c === '#' ? 1 : c === 'b' ? -1 : 0;
  return mod(p);
}
// 度数（'b3' '#5' 'bb7' '9'）→ 半音数
export function semi(tok) {
  const m = /^(b*|#*)(\d+)$/.exec(tok), n = +m[2] - 1;
  return MAJ[n % 7] + 12 * Math.floor(n / 7) + (m[1][0] === '#' ? m[1].length : -m[1].length);
}
// ルート名と度数 → 正しいつづりの音名（E♭ の ♭3 は G♭）
export function degName(root, tok) {
  const n = +/\d+/.exec(tok)[0] - 1, li = (LET.indexOf(root[0]) + n) % 7;
  let d = mod(pcOf(root) + semi(tok) - LPC[li]); if (d > 6) d -= 12;
  return LET[li] + (d > 0 ? '#'.repeat(d) : 'b'.repeat(-d));
}
export const SCALES = {
  major: ['メジャー（長音階）', '1 2 3 4 5 6 7'], minor: ['ナチュラルマイナー（自然短音階）', '1 2 b3 4 5 b6 b7'],
  harm: ['ハーモニックマイナー（和声短音階）', '1 2 b3 4 5 b6 7'], mel: ['メロディックマイナー（旋律短音階・上行）', '1 2 b3 4 5 6 7'],
  penta: ['メジャーペンタトニック', '1 2 3 5 6'], mpenta: ['マイナーペンタトニック', '1 b3 4 5 b7'],
  dorian: ['ドリアン', '1 2 b3 4 5 6 b7'], mixo: ['ミクソリディアン', '1 2 3 4 5 6 b7'], blues: ['ブルース', '1 b3 4 b5 5 b7'],
};
export const scaleToks = k => SCALES[k][1].split(' ');
export const CHORDS = {
  '': '1 3 5', m: '1 b3 5', dim: '1 b3 b5', aug: '1 3 #5', sus4: '1 4 5', M7: '1 3 5 7', 7: '1 3 5 b7', m7: '1 b3 5 b7',
  m7b5: '1 b3 b5 b7', dim7: '1 b3 b5 bb7', mM7: '1 b3 5 7', 6: '1 3 5 6', m6: '1 b3 5 6', add9: '1 3 5 9', M9: '1 3 5 7 9', 9: '1 3 5 b7 9',
  m9: '1 b3 5 b7 9', '7b9': '1 3 5 b7 b9', 13: '1 3 b7 13', '6/9': '1 3 5 6 9', '7sus4': '1 4 5 b7',
};
export const chordToks = q => CHORDS[q].split(' ');
export const chordNames = c => chordToks(c.q).map(t => degName(c.root, t));
export const chordPcs = c => chordToks(c.q).map(t => mod(pcOf(c.root) + semi(t)));
export const chordLabel = c => pretty(c.root + (c.q === 'm7b5' ? 'm7(b5)' : c.q === '7b9' ? '7(b9)' : c.q)) + (c.on ? '/' + pretty(c.on) : '');
const ROM = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7 };
// 'VIm7' 'bII7' 'V/3'（/3 は「3度をベースに」）→ キーの中の和音
export function chordOf(key, sym) {
  const [, acc, rom, rest] = /^([b#]?)(VII|VI|V|IV|III|II|I)(.*)$/.exec(sym);
  let q = rest, on;
  const m = /^(.*)\/(b?\d)$/.exec(rest); if (m && rest !== '6/9') { q = m[1]; on = m[2]; }
  const c = { root: degName(key, acc + ROM[rom]), q, sym }; if (!(q in CHORDS)) throw new Error('chord ' + sym);
  if (on) c.on = degName(c.root, on);
  return c;
}
export const symLabel = s => s.replace(/\/(b?\d)$/, '（$1度がベース）').replace('m7b5', 'm7(♭5)').replace(/^b/, '♭').replace(/^#/, '♯');
export const TRIADS = ['I', 'IIm', 'IIIm', 'IV', 'V', 'VIm', 'VIIdim'];
export const SEVENTHS = ['IM7', 'IIm7', 'IIIm7', 'IVM7', 'V7', 'VIm7', 'VIIm7b5'];
export const FUNC = ['T', 'S', 'T', 'S', 'D', 'T', 'D'];
export const INTERVALS = ['完全1度', '短2度', '長2度', '短3度', '長3度', '完全4度', '増4度（減5度）', '完全5度', '短6度', '長6度', '短7度', '長7度', '完全8度'];
export const near = (pc, center) => { let n = center - 6 + mod(pc - (center - 6)); return n; };
// 前の形から指がいちばん動かない転回形を選ぶ
export function voiceLead(chords, center = 62) {
  let prev = null;
  return chords.map(c => {
    let p = chordPcs(c); if (p.length > 4) p = p.filter((_, i) => i !== 0 && !(p.length > 5 && i === 2));
    const cand = [];
    for (let i = 0; i < p.length; i++) for (const o of [48, 60]) {
      const v = [o + p[i]]; for (let j = 1; j < p.length; j++) { let n = v[j - 1] + 1; n += mod(p[(i + j) % p.length] - n); v.push(n); }
      cand.push(v);
    }
    const mid = v => v.reduce((a, b) => a + b, 0) / v.length;
    const cost = v => prev ? v.reduce((a, n) => a + Math.min(...prev.map(x => Math.abs(x - n))), 0) + Math.abs(mid(v) - center) * .35 : Math.abs(mid(v) - center);
    cand.sort((a, b) => cost(a) - cost(b)); return prev = cand[0];
  });
}
export const bassOf = c => near(pcOf(c.on || c.root), 45);
// 弾いた音 → コード名（スタジオ用）
export function detect(notes) {
  if (!notes.length) return ''; const s = [...new Set(notes.map(n => mod(n)))], bass = mod(Math.min(...notes));
  if (s.length < 3) return '';
  const order = ['', 'm', '7', 'M7', 'm7', 'dim', 'aug', 'sus4', 'm7b5', 'dim7', 'mM7', 'add9', '6', 'm6', '7sus4', '9', 'M9', 'm9', '7b9', '13', '6/9'];
  const hit = [];
  for (const r of KEYS) for (const q of order) { const p = [...new Set(chordPcs({ root: r, q }))]; if (p.length === s.length && p.every(x => s.includes(x))) hit.push({ root: r, q }); }
  hit.sort((a, b) => (pcOf(b.root) === bass) - (pcOf(a.root) === bass));
  if (!hit.length) return ''; const c = hit[0];
  if (pcOf(c.root) !== bass) c.on = degName(c.root, chordToks(c.q).find(t => mod(pcOf(c.root) + semi(t)) === bass));
  return chordLabel(c);
}
export const noteName = (m, flat = true) => (flat ? KEYS : MINKEYS.map((x, i) => ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'][i]))[mod(m)];
export const SOLFA = ['ド', 'レ♭', 'レ', 'ミ♭', 'ミ', 'ファ', 'ファ♯／ソ♭', 'ソ', 'ラ♭', 'ラ', 'シ♭', 'シ'];
// 乱数（種を渡すと同じ並びになる＝テストできる）
export function rngOf(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const pick = (a, r) => a[Math.floor(r() * a.length)];
export function shuffle(a, r) { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
export function deck(a, n, r) { const o = []; while (o.length < n) { const s = shuffle(a, r); if (o.length && s.length > 1 && s[0] === o[o.length - 1]) s.push(s.shift()); o.push(...s); } return o.slice(0, n); }
