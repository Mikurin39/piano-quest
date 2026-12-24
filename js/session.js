// 練習・テスト・診断を1問ずつ進める画面
import { h, btn, bar } from './ui.js'; import { DRILLS, makeDrill, judge, judgeStep, judgePattern, judgeImprov, preview } from './drills.js';
import { play, stopAll, heard, ctx } from './audio.js'; import { piano, setHandler, heldMidi } from './input.js'; import { pretty, noteName, chordLabel, chordNames } from './theory.js';
import { S, add } from './store.js'; import { critName, skillOf, mastery, level, xpOf } from './progress.js';
const KIND = { ear: '耳', hand: '手', test: '理解', perform: '演奏' };

export function drillView(id, lv, go) {
  const d = DRILLS[id], sk = skillOf(id), qs = makeDrill(id, lv, Date.now() % 1e9), root = h('div.session'), t0 = Date.now(), before = mastery(S.log), lvB = level(S.log).lv; let ok = 0; const miss = [];
  const quit = () => { stopAll(); go('#/skill/' + sk.id); };
  runQs(root, qs, { title: critName(id), kind: d.kind, need: d.pass[Math.min(lv, d.n.length) - 1], quit, on: (good, q) => { if (d.pct) ok = good; else if (good) ok++; else miss.push(q); }, end: () => {
    const l = Math.min(lv, d.n.length) - 1, n = d.pct ? 100 : qs.length, pass = ok >= d.pass[l], e = add({ t: 'drill', c: id, lv, ok, n, pass, sec: Math.round((Date.now() - t0) / 1000) }), m = mastery(S.log), L = level(S.log), last = lv >= d.n.length, two = m[sk.id].crit[id].days.length >= 2;
    root.replaceChildren(h('section.result', { class: pass ? 'pass' : '' }, h('p.over', {}, `${critName(id)}　ステージ${lv}`), h('h1', {}, pass ? '合格' : 'もう少し'), h('p.score', {}, d.pct ? `${ok}点` : `${ok} / ${n}問`, h('small', {}, `合格は${d.pass[l]}${d.pct ? '点' : '問'}から`)),
      h('dl', {}, h('dt', {}, sk.name), h('dd', {}, `${before[sk.id].pct}% → ${m[sk.id].pct}%`), h('dt', {}, 'もらったXP'), h('dd', {}, `＋${xpOf(e)}`), L.lv > lvB && [h('dt', {}, 'レベルアップ'), h('dd', {}, `Lv.${L.lv} ${L.title}`)]), bar(m[sk.id].pct, { goal: sk.goal, label: sk.name }),
      pass && h('p', {}, !last ? '次のステージに進めます。' : two ? 'この課題は100%です。別の日にもできた、本物の力です。' : '80%まで来ました。別の日にもう一度合格すると100%になります。'),
      miss.length > 0 && h('div.review', {}, h('h2', {}, 'まちがえた問題'), miss.map(q => h('div.rv', {}, h('p', {}, q.ask), h('p', {}, q.why), (q.score || q.demo || q.scores) && btn('聴く', () => { const x = q.scores ? { bpm: q.scores[0].bpm, events: q.scores[+(q.ans === 'B')].events } : q.score || q.demo; play(x.events, { bpm: x.bpm }); }, 'sub')))),
      h('div.row', {}, pass && !last ? btn('次のステージへ', () => go(`#/drill/${id}/${lv + 1}`)) : btn('もう一度', () => go(`#/drill/${id}/${lv}`)), pass && !last && btn('同じステージをもう一度', () => go(`#/drill/${id}/${lv}`), 'sub'), btn('ホームへ', () => go('#/'), 'sub')))); scrollTo(0, 0); root.querySelector('h1').tabIndex = -1; root.querySelector('h1').focus(); } });
  return root;
}
export function runQs(root, qs, o) {
  let i = 0; const head = h('header.shead', {}, btn('やめる', o.quit, 'text'), h('div', {}, h('strong', {}, o.title), h('span.count')), h('span.kind.' + (o.kind || 'test'), {}, KIND[o.kind] || '診断')), prog = h('div.dots'), body = h('div.qbody'); root.append(head, prog, body);
  qs.forEach(() => prog.append(h('i')));
  const show = () => {
    stopAll(); setHandler(null); if (i >= qs.length) return o.end(); head.querySelector('.count').textContent = qs.length > 1 ? `${i + 1} / ${qs.length}` : ''; prog.children[i].className = 'now';
    const q = qs[i], fb = h('div.fb', { 'aria-live': 'polite' }); body.replaceChildren(); let done = false;
    const finish = (good, detail) => {
      if (done || !body.isConnected || i >= qs.length || qs[i] !== q) return; done = true; stopAll(); setHandler(null); const g = typeof good === 'number' ? good >= o.need : good; prog.children[i].className = o.quiet ? 'done' : g ? 'ok' : 'ng'; o.on(good, q);
      const next = () => { i++; show(); }; if (o.quiet) return next(); const nb = btn(i + 1 < qs.length ? '次へ' : '結果を見る', next), sc = q.scores ? null : q.score || q.demo;
      fb.replaceChildren(h('div.verdict', { class: g ? 'good' : 'bad' }, h('strong', {}, typeof good === 'number' ? `${good}点（合格は${o.need}点から）` : g ? '正解' : 'ちがいました'), detail || h('p', {}, q.why)), h('div.row', {}, nb, sc && btn(q.score ? 'もう一度聴く' : '正しい音を聴く', () => play(sc.events, { bpm: sc.bpm, onNote: q._pn && ((n, ms) => q._pn.flash(n, ms)) }), 'sub'))); nb.focus({ preventScroll: true }); fb.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    };
    VIEW[q.type](body, q, finish); if (o.quiet) body.append(btn('わからない', () => finish(false), 'text')); body.append(fb);
  }; show();
}
function player(q, onNote) { let left = q.maxPlays || Infinity; const b = btn('音を聴く', () => { if (left <= 0) return; left--; play(q.score.events, { bpm: q.score.bpm, onNote }); label(); }, 'listen'); const label = () => { b.textContent = left === Infinity ? '音を聴く' : left > 0 ? `音を聴く（あと${left}回）` : 'もう聴けません'; b.disabled = left <= 0; }; label(); if (ctx().state === 'running') { setTimeout(() => b.isConnected && left > 0 && b.click(), 350); } return b; }
const VIEW = {
  choice(el, q, fin) {
    el.append(h('h1.ask', {}, q.ask)); if (q.score) el.append(player(q)); if (q.scores) el.append(h('div.ab', {}, q.scores.map(s => btn(`${s.label} を聴く`, () => play(s.events, { bpm: s.bpm }), 'listen'))));
    const bs = q.choices.map((c, i) => h('button.choice', { type: 'button', onclick: () => { bs.forEach((b, j) => { b.disabled = true; if (q.choices[j].v === q.ans) b.classList.add('right'); }); if (c.v !== q.ans) bs[i].classList.add('wrong'); fin(judge(q, c.v)); } }, h('kbd', {}, i + 1), c.label)); el.append(h('div.choices', { class: bs.length > 6 ? 'many' : '' }, bs)); el.dataset.keys = '1';
  },
  set(el, q, fin) { chordInput(el, q, `<${q.ask}`, ns => fin(judge(q, ns)), () => { }); },
  prog(el, q, fin) {
    let i = 0, prev = null, miss = 0; const row = h('ol.steps', {}, q.steps.map(s => h('li', {}, h('small', {}, s.sym), s.label))), msg = h('p.msg', { 'aria-live': 'polite' }); row.children[0].className = 'now';
    const c = chordInput(el, q, q.ask, ns => { const r = judgeStep(q, i, ns, prev); if (r !== 'ok') { miss++; msg.textContent = r === 'far' ? '音は合っています。1つ前の形から4半音より遠くへ動いた指があるので、近い形で押さえ直しましょう。' : `${q.steps[i].label} は ${q.steps[i].names.join('・')} です。押さえ直しましょう。`; c.clear(); return; }
      row.children[i].className = 'ok'; prev = ns; msg.textContent = ''; i++; if (i === q.steps.length) return fin(miss === 0, h('p', {}, miss ? `最後まで弾けました。押さえ直しが${miss}回あったので、この問題は不正解に数えます。` : q.why)); row.children[i].className = 'now'; c.clear(); }, () => { }); c.head.after(row, msg); if (q.lead) row.after(h('p.hint', {}, '2つめからは、指の動きを4半音以内におさめます。'));
  },
  seq(el, q, fin) {
    el.append(h('h1.ask', {}, q.ask)); const pn = q._pn = piano({ center: q.center }); let a = [], lock = false; if (q.score) el.append(player(q)); const dots = h('div.slots'), draw = () => dots.replaceChildren(...q.target.map((_, i) => h('span', { class: a[i] != null ? 'in' : '' }, a[i] != null ? pretty(noteName(a[i])) : ''))); draw();
    el.append(dots, h('div.row.tight', {}, btn('1つ戻す', () => { if (!lock) { a.pop(); draw(); } }, 'sub'), btn('全部消す', () => { if (!lock) { a = []; draw(); } }, 'sub')), pn.el); if (q.given) { pn.mark(q.given, 'given'); if (q.free) el.append(h('p.hint', {}, '水色の鍵が最初の音です。')); }
    setHandler({ down(n) { if (lock) return; a.push(n); draw(); if (a.length === q.target.length) { lock = true; setTimeout(() => { if (!el.isConnected || !dots.isConnected) return; const good = judge(q, a); dots.replaceChildren(...q.target.map((t, i) => h('span', { class: (a[i] - t) % 12 === 0 && (q.anyOct || !i || a[i] - a[i - 1] === t - q.target[i - 1]) ? 'ok' : 'ng' }, q.names[i]))); fin(good); }, 500); } } });
  },
  slots(el, q, fin) {
    el.append(h('h1.ask', {}, q.ask), player(q)); const v = Array(q.slots).fill(null); let cur = 0; const row = h('div.bars'), optEl = h('div.opts'), draw = () => { row.replaceChildren(...v.map((x, i) => h('button.barbox', { type: 'button', class: i === cur ? 'now' : '', onclick: () => { cur = i; draw(); } }, q.bars && h('span.mel', {}, q.bars[i].map(m => h(m.strong ? 'b' : 'i', {}, m.n))), h('strong', {}, x ? q.options.find(o => o[0] === x)[2] : '？')))); ans.disabled = v.includes(null); pv.disabled = ans.disabled; };
    q.options.forEach(o => optEl.append(h('button.opt', { type: 'button', onclick: () => { v[cur] = o[0]; const e = v.indexOf(null); cur = e >= 0 ? e : Math.min(q.slots - 1, cur + 1); draw(); } }, h('strong', {}, o[2]), h('small', {}, o[1]))));
    const ans = btn('これで答える', () => { const g = judge(q, v); [...row.children].forEach((b, i) => { b.disabled = true; b.classList.add(q.accept[i].includes(v[i]) ? 'ok' : 'ng'); }); optEl.querySelectorAll('button').forEach(b => b.disabled = true); ans.disabled = true; fin(g); }), pv = btn('選んだコードで聴く', () => { const x = preview(q, v); play(x.events, { bpm: x.bpm }); }, 'sub'); draw(); el.append(q.bars && h('p.hint', {}, '太字が強い拍の音です。') || '', row, optEl, h('div.row', {}, ans, pv));
  },
  pattern(el, q, fin) {
    const cells = q.events.map(e => h('i', {}, e.nm)), per = q.events.length / q.chords.length, grid = h('div.grid', {}, q.chords.map((c, i) => h('div.gbar', {}, h('strong', {}, c), h('div', { style: `--n:${per}` }, cells.slice(i * per, i * per + per))))); const pn = q._pn = piano({ center: q.center });
    timed(el, q, pn, grid, { len: q.chords.length * 4, demo: () => play([...q.events, ...clicks(q.chords.length * 4)], { bpm: q.bpm, clicks: 4, onNote: (n, ms) => pn.flash(n, ms) }), events: clicks(q.chords.length * 4), tick: b => cells.forEach((c, i) => c.classList.toggle('now', b >= q.events[i].t && b < q.events[i].t + q.events[i].d)), end: H => { const r = judgePattern(q.events, q.bpm, H); cells.forEach((c, i) => c.className = r.marks[i] ? 'ok' : 'ng'); fin(r.pct, h('p', {}, `${r.pct}点。拍に合って弾けた音は ${r.marks.filter(Boolean).length} / ${r.marks.length}、よけいな音は ${r.extra} です。`)); } }); el.append(h('p.hint', {}, '画面の鍵盤ではオクターブがちがっていても正解です。MIDIでは音の高さも見ます。Bluetoothのイヤホンは音が遅れるので、本体の音か有線をおすすめします。'));
  },
  improv(el, q, fin) {
    const cs = q.chords.map(c => h('div.gbar.chordbar', {}, h('strong', {}, chordLabel(c)), h('small', {}, chordNames(c).map(pretty).join('・')))), grid = h('div.grid.eight', {}, cs), pn = q._pn = piano({ center: q.center });
    el.append(h('p.hint', {}, `使いやすい5つの音：${q.hint}`)); timed(el, q, pn, grid, { len: q.chords.length * 4, demo: () => play(q.backing, { bpm: q.bpm, clicks: 4 }), demoLabel: '伴奏だけ聴く', events: q.backing.map(e => ({ ...e, v: e.v * .7 })), tick: b => cs.forEach((c, i) => c.classList.toggle('now', Math.floor(b / 4) === i)), end: H => { const r = judgeImprov(q, H); fin(r.pct, h('ul.check', {}, r.items.map(x => h('li', { class: x[1] ? 'ok' : 'ng' }, h('span', {}, x[1] ? 'できた' : 'まだ'), x[0], h('small', {}, x[2]))))); } });
  },
};
const clicks = n => Array.from({ length: n }, (_, i) => ({ t: i, click: 1, hi: i % 4 === 0 }));
function timed(el, q, pn, grid, o) {
  const st = h('p.count', { 'aria-live': 'off' }, `テンポ ${q.bpm}。「始める」のあと4つ数えてから弾きます。`), go = btn('始める', run), dm = btn(o.demoLabel || 'お手本を聴く', o.demo, 'sub'); el.prepend(h('h1.ask', {}, q.ask)); el.append(grid, st, h('div.row', {}, go, dm), pn.el);
  function run() {
    const H = [], P = play(o.events, { bpm: q.bpm, clicks: 4, len: o.len }); go.disabled = dm.disabled = true; setHandler({ down(n, v, src, at) { H.push({ t: at - P.t0, n, src }); }, up(n) { const x = H.findLast(h => h.n === n && h.d == null); if (x) x.d = Math.max(.05, heard() - P.t0 - x.t); } });
    (function loop() { if (!el.isConnected || !go.disabled) return; const b = (heard() - P.t0) / P.spb; st.textContent = b < 0 ? `あと ${Math.min(4, Math.ceil(-b))}` : `${Math.min(o.len / 4, Math.floor(b / 4) + 1)}小節目`; o.tick(b); requestAnimationFrame(loop); })();
    P.done.then(full => { setTimeout(() => { if (!el.isConnected) return; go.disabled = dm.disabled = false; setHandler(null); if (full) { st.textContent = ''; H.forEach(x => { x.d ??= Math.max(.05, heard() - P.t0 - x.t); }); o.end(H); } else st.textContent = '途中で音が止まったので、採点していません。もう一度「始める」を押してください。'; }, full ? 250 : 0); });
  }
}
// 和音の入力。画面とPCキーは「押すと選ばれ、もう一度で外れる」。MIDIは押さえたまま少し待つと答えになる
function chordInput(el, q, ask, submit) {
  const head = h('h1.ask', {}, ask.replace(/^</, '')), pn = q._pn = piano({ center: q.center }), sel = new Set(), list = h('div.slots.chips'); let tm, lock = false, wait = false;
  const draw = () => { pn.unmark('sel'); pn.mark([...sel], 'sel'); list.replaceChildren(...[...sel].sort((a, b) => a - b).map(n => h('span.in', {}, pretty(noteName(n))))); ok.disabled = !sel.size; };
  const ok = btn('これで答える', () => { if (sel.size) send([...sel]); }), clear = () => { sel.clear(); lock = false; draw(); }; const send = ns => { lock = true; submit(ns.sort((a, b) => a - b)); if (!el.querySelector('.verdict') && lock) lock = false; };
  setHandler({ down(n, v, src) { if (lock) return; if (src === 'midi') { sel.clear(); heldMidi.forEach(x => sel.add(x)); clearTimeout(tm); if (!wait) tm = setTimeout(() => { const need = q.steps ? Math.min(...q.steps.map(s => s.pcs.length)) : q.pcs.filter(x => !q.opt?.includes(x)).length; if (heldMidi.size >= need) { wait = true; send([...heldMidi]); } }, 550); } else sel.has(n) ? sel.delete(n) : sel.add(n); draw(); }, up(n, src) { if (src === 'midi') { clearTimeout(tm); if (!heldMidi.size) wait = false; } } });
  el.append(head, list, h('div.row.tight', {}, ok, btn('全部消す', clear, 'sub'), btn('鳴らす', () => sel.size && play([{ t: 0, n: [...sel], d: 2, v: .7 }], { bpm: 60 }), 'sub')), pn.el, h('p.hint', {}, '鍵をタップすると選べます。もう一度タップで外れます。MIDIは押さえたまま待つと答えになります。')); draw(); return { clear, head };
}
