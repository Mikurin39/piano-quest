// 記録の保存。log は端末の中（localStorage）、録音は IndexedDB、同期は設定した人だけ
import { merge, validEntry, dayOf } from './progress.js';
const K = 'pianoquest.v1';
const defaults = { epoch: 0, mins: 20, vol: .8, names: true, midiSound: true, skipDiag: false, sync: null, cursor: 0, sent: [] };
export const S = { log: [], set: { ...defaults }, warn: '', lock: false };
export const hooks = { warn: () => { } };
function read() { try { const j = JSON.parse(localStorage.getItem(K) || '{}'); return { log: (j.log || []).filter(validEntry), set: { ...defaults, ...(j.set || {}) } }; } catch { let safe = false; try { const raw = localStorage.getItem(K); localStorage.setItem(K + '.broken', raw); safe = localStorage.getItem(K + '.broken') === raw; if (safe) localStorage.removeItem(K); } catch { } S.lock = !safe; S.warn = safe ? '前の記録を読み込めませんでした。元のデータは別名で残しています。バックアップがあれば、設定から読み込んでください。' : '記録を読み込めませんでした。元のデータを守るため、いまは保存を止めています。ページを開き直してください。'; return { log: [], set: { ...defaults } }; } }
export function load() { Object.assign(S, read()); }
export function save() { if (S.lock) { hooks.warn(); return false; } try { localStorage.setItem(K, JSON.stringify({ log: S.log, set: S.set })); if (S.warn.startsWith('この端末')) S.warn = ''; return true; } catch { S.warn = 'この端末に記録を保存できませんでした。画面を閉じる前に、設定からバックアップを書き出してください。'; hooks.warn(); return false; } }
// 別のタブで「全部消す」をしていたら、古い記録を戻さない
function fresh() { if (S.lock) return S.log; const d = read(); if (d.set.epoch > S.set.epoch) { S.log = d.log; S.set = d.set; } return merge(d.log, S.log); }
export function add(e) { const at = Date.now(); const x = { id: at.toString(36) + Math.random().toString(36).slice(2, 7), at, day: dayOf(at), ...e }; S.log = merge(fresh(), [x]); save(); syncSoon(); return x; }
export function put(k, v) { S.log = fresh(); if (!S.lock) S.set = { ...read().set }; S.set[k] = v; save(); }
export function onOther(cb) { addEventListener('storage', e => { if (e.key === K) { if (e.newValue === null) S.log = []; else S.log = fresh(); cb(); } }); }
export function wipe() { S.log = []; S.set = { ...defaults, vol: S.set.vol, epoch: Date.now() }; save(); return new Promise(r => { const q = indexedDB.deleteDatabase('pianoquest'); dbp = null; q.onsuccess = q.onerror = q.onblocked = () => r(); }); }
export const exportText = () => JSON.stringify({ app: 'piano-quest', v: 1, at: new Date().toISOString(), log: S.log }, null, 1);
export function importText(t) { const j = JSON.parse(t); if (j.app !== 'piano-quest' || !Array.isArray(j.log)) throw new Error('Piano Quest のバックアップではありません'); const n = S.log.length; S.log = merge(S.log, j.log.filter(validEntry)); if (!save()) throw new Error('この端末に保存できませんでした'); syncSoon(); return S.log.length - n; }
// ---- 録音 ----
let dbp;
const db = () => dbp ||= new Promise((ok, ng) => { const q = indexedDB.open('pianoquest', 1); q.onupgradeneeded = () => q.result.createObjectStore('recs', { keyPath: 'id' }); q.onsuccess = () => { q.result.onversionchange = () => { q.result.close(); dbp = null; }; ok(q.result); }; q.onerror = () => { dbp = null; ng(q.error); }; });
const tx = async (mode, f) => { const d = await db(); return new Promise((ok, ng) => { const t = d.transaction('recs', mode), q = f(t.objectStore('recs')); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => ng(t.error); }); };
export const recs = { put: r => tx('readwrite', s => s.put(r)), all: () => tx('readonly', s => s.getAll()).then(a => a.sort((x, y) => y.at - x.at)), del: id => tx('readwrite', s => s.delete(id)) };
// ---- 端末どうしの同期（自分のスプレッドシート経由・任意） ----
let timer, busy;
export const sync = { state: '', on: () => { } };
export function syncSoon() { if (!S.set.sync) return; clearTimeout(timer); timer = setTimeout(() => syncNow().catch(() => { }), 1500); }
export async function syncNow() {
  const c = S.set.sync; if (!c || busy) return; busy = true; const ep = S.set.epoch; sync.state = '同期しています…'; sync.on();
  try {
    const sent = new Set(S.set.sent), push = S.log.filter(e => !sent.has(e.id)).slice(0, 400);
    const r = await fetch(c.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ key: c.key, since: S.set.cursor, push }) }), j = await r.json();
    if (S.set.sync !== c || S.set.epoch !== ep) return; // 途中で全消しや設定変更があれば、古い返事は使わない
    if (!j.ok) throw new Error(j.error || '同期先がエラーを返しました');
    const got = j.rows.filter(validEntry); S.log = merge(S.log, got); S.set.sent = [...new Set([...S.set.sent, ...push.map(e => e.id), ...got.map(e => e.id)])]; S.set.cursor = j.cursor; save();
    sync.state = `同期できました（${new Date().toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' })}）`; const more = S.log.some(e => !S.set.sent.includes(e.id)); busy = false; if (more) await syncNow();
  } catch (e) { sync.state = '同期できませんでした。記録はこの端末に残っています。（' + e.message + '）'; throw e; } finally { busy = false; sync.on(); }
}
