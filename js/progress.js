// 練習の記録（log）だけから、習熟度・XP・バッジ・メニューを計算する。
// 記録は「1回の練習＝1行」。別の端末の記録と足し合わせても、同じ結果になる。
import { SKILLS, PERFORM, MUST } from './skills.js';
import { DRILLS } from './drills.js';
export const GOAL_DAY = '2027-02-28';
export const dayOf = (ms = Date.now()) => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const addDay = (day, n) => { const [y, m, d] = day.split('-').map(Number); return dayOf(new Date(y, m - 1, d + n, 12).getTime()); };
export const diffDays = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
export const skillOf = id => SKILLS.find(s => s.id === id.split('.')[0]);
export const critName = id => (DRILLS[id] || PERFORM[id]).name;
export const critKind = id => DRILLS[id] ? DRILLS[id].kind : 'perform';
export const stages = id => DRILLS[id] && DRILLS[id].n.length || 1;
const passes = e => (e.t === 'drill' || e.t === 'perform') && e.pass;

// 1項目の達成度（0〜1）。最終ステージに合格で80%、別の日にもう一度合格で100%
export function critState(log, id) {
  const top = stages(id), rows = log.filter(e => e.c === id), won = rows.filter(passes);
  const lv = won.reduce((a, e) => Math.max(a, e.lv || 1), 0), days = [...new Set(won.filter(e => (e.lv || 1) === top).map(e => e.day))].sort();
  let v;
  if (days.length >= 2) v = 1; else if (days.length) v = .8;
  else v = [0, .25, .5][lv]; // 不合格の点数は%に入れない
  return { v, lv, days, tries: rows.length, last: rows.reduce((a, e) => Math.max(a, e.at), 0), next: days.length ? top : Math.min(top, lv + 1) };
}
export function mastery(log) {
  const o = {}; let sum = 0;
  for (const s of SKILLS) { let m = 0; const cs = {}; for (const [id, w] of s.crit) { cs[id] = critState(log, id); m += cs[id].v * w; } o[s.id] = { pct: Math.floor(m + 1e-9), crit: cs }; sum += m; }
  o.total = Math.floor(sum / SKILLS.length + 1e-9); return o;
}
export const diagOf = log => log.filter(e => e.t === 'diag').sort((a, b) => b.at - a.at)[0];
export function unlocked(log, m = mastery(log)) {
  const d = diagOf(log), ok = id => m[id].pct >= 40 || (d && d.res[id] === 1), u = {}; for (const s of SKILLS) u[s.id] = s.pre.every(ok); return u;
}
export function xpOf(e) {
  if (e.t === 'drill') { const n = DRILLS[e.c] && DRILLS[e.c].pct ? e.ok / 10 : e.ok; return Math.round(n * 2 + (e.pass ? 15 * (e.lv || 1) + (DRILLS[e.c]?.kind === 'test' ? 25 : 0) : 0)); }
  return { perform: 20 + (e.pass ? 60 : 0), lesson: 5, diag: 30, done: 40, free: 10 }[e.t] || 0;
}
export const need = lv => 60 * (lv - 1) * lv / 2;
export function level(log) { const xp = log.reduce((a, e) => a + xpOf(e), 0); let lv = 1; while (xp >= need(lv + 1)) lv++; return { xp, lv, from: need(lv), to: need(lv + 1), title: TITLES[Math.min(TITLES.length - 1, Math.floor((lv - 1) / 3))] }; }
const TITLES = ['はじめの一音', '音さがし', '和音のたまご', '進行の旅人', '伴奏の相棒', '耳コピ職人', 'アレンジャー', '即興の人', '連弾の主役'];
const active = e => ['drill', 'perform', 'free', 'diag'].includes(e.t);
export const activeDays = log => [...new Set(log.filter(active).map(e => e.day))].sort();
export function streak(log, today = dayOf()) { const s = new Set(activeDays(log)); let d = s.has(today) ? today : addDay(today, -1), n = 0; while (s.has(d)) { n++; d = addDay(d, -1); } return n; }
export function bestStreak(log) { let b = 0, n = 0, p; for (const d of activeDays(log)) { n = p && addDay(p, 1) === d ? n + 1 : 1; b = Math.max(b, n); p = d; } return b; }
export function badges(log, m = mastery(log)) {
  const won = log.filter(passes), has = f => won.some(f), sk = SKILLS.map(s => m[s.id].pct), bs = bestStreak(log);
  const list = [['出発', '実力診断を受ける', !!diagOf(log)], ['初合格', '課題に1つ合格する', won.length > 0], ['3日続いた', '3日続けて練習する', bs >= 3], ['1週間', '7日続けて練習する', bs >= 7], ['1か月', '30日続けて練習する', bs >= 30],
    ['満点', '10問以上の課題で全問正解する', has(e => e.t === 'drill' && e.n >= 10 && !DRILLS[e.c]?.pct && e.ok === e.n)], ['12キーの長調', 'メジャースケールの最終ステージに合格', has(e => e.c === 's2.major' && e.lv === 3)], ['12キーの短調', 'マイナースケールの最終ステージに合格', has(e => e.c === 's2.minor' && e.lv === 3)],
    ['ドレミの耳', '「ドレミで聞き取る」の最終ステージに合格', has(e => e.c === 's1.degree' && e.lv === 3)], ['進行ハンター', '進行当ての最終ステージに合格', has(e => e.c === 's6.ear' && e.lv === 3)], ['はじめての録音', '演奏課題を1つ録音する', log.some(e => e.t === 'perform')], ['耳コピ1曲', '耳コピの演奏課題に合格', has(e => e.c === 's8.perform')],
    ['8小節の即興', '即興課題に合格', has(e => e.c === 's10.improv')], ['連弾デビュー', '即興連弾の演奏課題に合格', has(e => e.c === 's10.duet')], ['スキル習得', 'どれか1つのスキルを100%にする', sk.some(x => x >= 100)], ['2月の約束', '全スキルが目標に届き、伴奏・耳コピ・即興の実技にも合格', SKILLS.every(s => m[s.id].pct >= s.goal && mustDone(log, s.id))]];
  return list.map(([name, how, got]) => ({ name, how, got }));
}
// ---- 2月末への計画 ----
export const mustDone = (log, id) => !MUST[id] || critState(log, MUST[id]).days.length > 0;
export function plan(log, today = dayOf(), m = mastery(log)) {
  const first = log.reduce((a, e) => e.day < a ? e.day : a, today), start = first < GOAL_DAY ? first : today, total = Math.max(1, diffDays(start, GOAL_DAY)), x = Math.min(1, diffDays(start, today) / total);
  const rows = SKILLS.map(s => { const f = Math.max(0, Math.min(1, (x - s.win[0]) / (s.win[1] - s.win[0]))); return { id: s.id, from: addDay(start, Math.round(total * s.win[0])), to: addDay(start, Math.round(total * s.win[1])), goal: s.goal, should: Math.round(s.goal * f), pct: m[s.id].pct }; });
  const G = SKILLS.reduce((a, s) => a + s.goal, 0), got = rows.reduce((a, r) => a + Math.min(r.pct, mustDone(log, r.id) ? r.goal : r.goal * .8), 0);
  return { start, left: Math.max(0, diffDays(today, GOAL_DAY)), rows, got: Math.floor(100 * got / G), should: Math.round(100 * rows.reduce((a, r) => a + r.should, 0) / G) };
}
// 今いる場所：開いているスキルのうち、2月末の目標に届いていない最初のもの
export function focus(log, m = mastery(log), today = dayOf()) {
  const u = unlocked(log, m), open = SKILLS.filter(s => u[s.id]), pl = plan(log, today, m).rows;
  const byGoal = open.filter(s => m[s.id].pct < s.goal || !mustDone(log, s.id)), rest = open.filter(s => !byGoal.includes(s) && m[s.id].pct < 100);
  const late = byGoal.filter(s => pl.find(r => r.id === s.id).should > m[s.id].pct); // 予定より遅れているものを先に
  return [...new Set([...late, ...byGoal, ...rest, ...open])];
}
const MIN = { test: 4, ear: 4, hand: 5, perform: 8 };
export function startLv(log, id) { const c = critState(log, id), d = diagOf(log); return c.tries || !d || d.res[id.split('.')[0]] !== 1 || stages(id) === 1 ? c.next : 2; }
export function makeMenu(log, mins = 20, today = dayOf()) {
  const past = log.filter(e => e.day < today), m = mastery(past), f = focus(past, m, today), items = [], used = new Set(); let left = mins;
  const add = it => { items.push(it); left -= it.min; if (it.c) used.add(it.c); };
  const crits = f.flatMap((s, i) => s.crit.map(([id]) => ({ id, s, i, st: m[s.id].crit[id] }))).filter(x => critKind(x.id) !== 'perform' || m[x.s.id].pct >= 30);
  const take = (kinds, why, filt = () => true) => {
    const a = crits.filter(x => !used.has(x.id) && kinds.includes(critKind(x.id)) && filt(x)).sort((a, b) => (a.st.v >= 1) - (b.st.v >= 1) || a.i - b.i || a.st.v - b.st.v || a.st.last - b.st.last)[0];
    if (!a || MIN[critKind(a.id)] > left + 1) return false; add({ c: a.id, lv: startLv(past, a.id), min: MIN[critKind(a.id)], why: typeof why === 'function' ? why(a) : why }); return true;
  };
  const ls = f.flatMap(s => s.lessons.map((_, i) => ({ s, i }))).find(x => !past.some(e => e.id === `lesson-${x.s.id}-${x.i}`));
  if (ls && ls.s === f[0]) add({ lesson: ls.s.id, i: ls.i, min: 3, why: '今日の考え方を1つ' });
  take(['ear'], '耳を起こす', x => x.i < 2 && x.st.v < 1) || take(['ear'], '耳の復習');
  take(['test', 'ear', 'hand', 'perform'], '別の日の合格で100%に', x => x.st.days.length === 1 && x.st.days[0] < today);
  take(['perform'], '2月末の目標に入る実技', x => Object.values(MUST).includes(x.id) && x.st.v < .8);
  take(['hand'], '手で覚える', x => x.i < 2);
  if (mins >= 30) take(['perform'], '録音して自分の音を聴く');
  let kinds = [['test'], ['hand'], ['ear']], k = 0, miss = 0;
  while (left >= 4 && miss < 3) { take(kinds[k++ % 3], x => x.st.v >= 1 ? '忘れないための復習' : '次のステージへ') ? miss = 0 : miss++; }
  if (left >= 2) add({ free: 1, min: Math.min(10, left), why: 'スタジオで、今日の音を使って自由に弾く' });
  return items;
}
export const itemDone = (log, it, today = dayOf()) => log.some(e => e.day === today && (it.c ? e.c === it.c : it.lesson ? e.id === `lesson-${it.lesson}-${it.i}` : e.t === 'free')) || !!it.lesson && log.some(e => e.id === `lesson-${it.lesson}-${it.i}`);
// 2つの端末の記録を足し合わせる（同じidは早い方を残す）
export function merge(a, b) { const m = new Map(); for (const e of [...a, ...b]) { const o = m.get(e.id); if (!o || e.at < o.at) m.set(e.id, e); } return [...m.values()].sort((x, y) => x.at - y.at || (x.id < y.id ? -1 : 1)); }
export const validEntry = e => !!e && typeof e.id === 'string' && Number.isFinite(e.at) && /^\d{4}-\d\d-\d\d$/.test(e.day) && ['drill', 'perform', 'lesson', 'diag', 'menu', 'done', 'free'].includes(e.t) && (!['drill', 'perform'].includes(e.t) || ((e.c in DRILLS || e.c in PERFORM) && Number.isFinite(e.ok) && e.n > 0)) && (e.t !== 'menu' || Array.isArray(e.items)) && (e.t !== 'diag' || (e.res && typeof e.res === 'object'));
