// 伴奏の型・コード進行・練習曲（自作とパブリックドメインだけ）
import { chordOf, voiceLead, bassOf, near, pcOf, chordPcs, mod, scaleToks, semi, pick } from './theory.js';
export const PROGS = {
  oudou: ['王道進行', ['IVM7', 'V7', 'IIIm7', 'VIm'], '切なくて前に進む感じ。J-POPのサビの定番'],
  canon: ['カノン進行', ['I', 'V', 'VIm', 'IIIm', 'IV', 'I', 'IV', 'V'], 'ルートは「4度下がって2度上がる」のくり返し。転回形にすると、ベースが階段のように下りる'],
  junkan: ['循環進行（1625）', ['IM7', 'VIm7', 'IIm7', 'V7'], 'ぐるぐる回り続けられる。イントロや即興の土台'],
  iivi: ['II-V-I（ツー・ファイブ・ワン）', ['IIm7', 'V7', 'IM7', 'IM7'], 'ジャズの基本の終わり方。着地する感じが強い'],
  komuro: ['6451進行（小室進行）', ['VIm', 'IV', 'V', 'I'], 'マイナーから始まり明るく開ける'],
  pop4: ['1564進行（ポップパンク進行）', ['I', 'V', 'VIm', 'IV'], '洋楽ポップスの定番。明るく力強い'],
  marusa: ['4361進行（丸サ進行）', ['IVM7', 'III7', 'VIm7', 'I7'], 'おしゃれで夜っぽい。III7 が引っぱる'],
  blues3: ['1451（スリーコード）', ['I', 'IV', 'V', 'I'], 'いちばん基本。童謡や民謡の土台'],
};
export const STYLES = {
  block: ['全音符でのばす', 4], rootchord: ['ズン・チャ（低音→和音）', 4], pulse: ['4分でコードを刻む', 4], arp: ['アルペジオ（分散和音）', 4],
  alberti: ['アルベルティ・バス（ドソミソ）', 4], waltz: ['ワルツ（ズン・チャッ・チャッ）', 3],
  pops: ['ポップス（8ビート）', 4], ballad: ['バラード（広いアルペジオ）', 4], swing: ['ジャズ（スウィング）', 4], bossa: ['ボサノバ', 4], stride: ['ストライド（低音と和音を跳んで行き来）', 4],
};
// 和音の並び → 弾く予定表 [{t:拍, n:[音], d:長さ, v:強さ}]
export function accomp(chords, style, beats) {
  const B = beats || STYLES[style][1], R = voiceLead(chords), ev = [];
  chords.forEach((c, i) => {
    const t = i * B, r = R[i], b = bassOf(c), p = chordPcs(c), fifth = near(p.length > 2 ? p[2] : p[1], b + 7), next = bassOf(chords[(i + 1) % chords.length]);
    const add = (o, n, d, v = .6) => { if (o < B) ev.push({ t: t + o, n: [].concat(n), d: Math.min(d, B - o + .1), v }); };
    const tri = r.slice(-3), L = tri.map(n => n - 12);
    if (style === 'block') { add(0, [b, ...r], B); }
    else if (style === 'rootchord') for (let k = 0; k < B; k += 2) { add(k, k % 4 ? (c.on ? b : fifth) : b, 1, .75); add(k + 1, r, .7, .5); }
    else if (style === 'pulse') { add(0, b, B, .75); for (let k = 0; k < B; k++) add(k, r, .85, k ? .45 : .6); }
    else if (style === 'arp') { const a = [b, ...tri, tri[1] + 12 > 79 ? tri[1] : tri[0] + 12, ...[...tri].reverse()]; for (let k = 0; k < B * 2; k++) add(k / 2, a[k % 8 === 0 ? 0 : 1 + (k - 1) % 6], k ? 1 : 2, k ? .5 : .7); }
    else if (style === 'alberti') { const x = L.map(n => n + (n < 50 ? 12 : 0)).sort((a, z) => a - z); for (let k = 0; k < B * 2; k++) add(k / 2, x[[0, 2, 1, 2][k % 4]], .55, k % 4 ? .45 : .6); }
    else if (style === 'waltz') { add(0, b, 1, .8); for (let k = 1; k < B; k++) add(k, r, .5, .45); }
    else if (style === 'pops') { [0, 1.5, 2, 3.5].forEach(o => add(o, b, .6, .8)); for (let k = 0; k < B * 2; k++) add(k / 2, r, .42, k % 4 === 2 ? .62 : .4); }
    else if (style === 'ballad') { [b, b + 7 + (mod(b + 7 - p[2]) ? mod(p[2] - b) - 7 : 0), b + 12, near(p[1], b + 16), b + 12].forEach((n, k) => add(k / 2, n, 3, k ? .42 : .65)); add(2, r, 2, .5); }
    else if (style === 'swing') { [0, 1, 2, 3].forEach(k => add(k, [b, fifth, b + 12 > 57 ? near(p[1], b + 4) : b + 12, next + (next > b ? -1 : 1)][k], .9, .7)); add(0, r, 1, .5); add(1.67, r, .3, .55); }
    else if (style === 'bossa') { [[0, b], [1.5, fifth], [2, fifth], [3.5, b]].forEach(([o, n]) => add(o, n, 1, .65)); (i % 2 ? [.5, 1.5, 3] : [0, 1, 2.5, 3.5]).forEach(o => add(o, r, .45, .5)); }
    else if (style === 'stride') { for (let k = 0; k < B; k += 2) { add(k, [k % 4 ? fifth - 12 : b - 12, k % 4 ? fifth : b], .8, .75); add(k + 1, r, .5, .55); } }
  });
  return ev.sort((a, b) => a.t - b.t);
}
export const progChords = (key, syms) => syms.map(s => chordOf(key, s));
export const progEvents = (key, syms, style = 'block', beats) => accomp(progChords(key, syms), style, beats);
// 強い拍にコードの音を置いたメロディーを自動で作る（自作素材）
export function melodyOver(chords, key, r, dense = true) {
  const sc = scaleToks('major').map(t => mod(pcOf(key) + semi(t))), notes = []; for (let n = 60; n <= 79; n++) if (sc.includes(mod(n))) notes.push(n);
  let cur = pick([64, 67, 69], r); const ev = [];
  const chordTone = c => { const p = chordPcs(c).slice(0, 3), o = notes.filter(n => p.includes(mod(n)) && Math.abs(n - cur) <= 5); return pick(o.length ? o : notes.filter(n => p.includes(mod(n))), r); };
  chords.forEach((c, i) => {
    for (const s of [0, 2]) {
      cur = chordTone(c); const two = dense && r() < .6 && !(i === chords.length - 1 && s === 2);
      ev.push({ t: i * 4 + s, n: [cur], d: two ? 1 : 2, v: .8 });
      if (two) { const k = notes.reduce((a, n, j) => Math.abs(n - cur) < Math.abs(notes[a] - cur) ? j : a, 0), n = notes[Math.max(0, Math.min(notes.length - 1, k + (r() < .5 ? 1 : -1)))]; cur = n; ev.push({ t: i * 4 + s + 1, n: [n], d: 1, v: .65 }); }
    }
  });
  return ev;
}
// パブリックドメインの曲（ハ長調の「度数 長さ」で保存。0は休み、-5 は下のソ、8 は上のド）
export const SONGS = {
  twinkle: { name: 'きらきら星', by: 'フランス民謡', beats: 4, bpm: 88, mel: '1 1 1 1 5 1 5 1 6 1 6 1 5 2 4 1 4 1 3 1 3 1 2 1 2 1 1 2', ch: 'I I IV I IV I V I', per: 2 },
  joy: { name: '歓喜の歌', by: 'ベートーヴェン', beats: 4, bpm: 100, mel: '3 1 3 1 4 1 5 1 5 1 4 1 3 1 2 1 1 1 1 1 2 1 3 1 3 1.5 2 .5 2 2 3 1 3 1 4 1 5 1 5 1 4 1 3 1 2 1 1 1 1 1 2 1 3 1 2 1.5 1 .5 1 2', ch: 'I I I V I I I V I I I V I I V I', per: 2 },
  saints: { name: '聖者の行進', by: 'アメリカの伝承曲', beats: 4, bpm: 112, mel: '0 1 1 1 3 1 4 1 5 4 0 1 1 1 3 1 4 1 5 4 0 1 1 1 3 1 4 1 5 2 3 2 1 2 3 2 2 4', ch: 'I I I I I I I V', per: 4 },
  grace: { name: 'アメイジング・グレイス', by: '伝承曲（ニュー・ブリテン）', beats: 3, bpm: 80, mel: '0 2 -5 1 1 2 3 .5 1 .5 3 2 2 1 1 2 -6 1 -5 2 -5 1 1 2 3 .5 1 .5 3 2 2 1 5 3', ch: 'I I I IV I I I V', per: 3 },
};
export function songEvents(id, key = 'C') {
  const s = SONGS[id], a = s.mel.split(' ').map(Number), up = near(pcOf(key), 60), ev = []; let t = 0;
  for (let i = 0; i < a.length; i += 2) { const d = a[i], l = a[i + 1]; if (d) { const k = Math.abs(d), n = up + semi(String(k)) - (d < 0 ? 12 : 0); ev.push({ t, n: [n], d: l, v: .85 }); } t += l; }
  return { mel: ev, beats: t };
}
export function songBacking(id, key, style) {
  const s = SONGS[id], ch = s.ch.split(' ').map(x => chordOf(key, x)); return accomp(ch, style, s.per);
}
