// 画面を組み立てる小さな道具
export function h(tag, at = {}, ...kids) {
  const [t, ...cl] = tag.split('.'), e = document.createElement(t || 'div'); if (cl.length) e.className = cl.join(' ');
  for (const [k, v] of Object.entries(at || {})) { if (v == null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'style') e.style.cssText = v; else if (k === 'class') e.className += ' ' + v; else if (k in e && k !== 'list' && typeof v !== 'string') e[k] = v; else e.setAttribute(k, v === true ? '' : v); }
  for (const c of kids.flat(9)) if (c != null && c !== false) e.append(c.nodeType ? c : String(c)); return e;
}
export const s = (tag, at = {}, ...kids) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in at) e.setAttribute(k, at[k]); e.append(...kids.flat()); return e; };
export const btn = (label, on, cls = '', at = {}) => h('button.btn' + (cls ? '.' + cls : ''), { type: 'button', onclick: on, ...at }, label);
export const bar = (pct, { goal, should, label } = {}) => h('div.bar', { role: 'progressbar', 'aria-valuenow': pct, 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-label': label || '進み具合' }, h('i', { style: `width:${Math.min(100, pct)}%` }), goal != null && h('b', { style: `left:${goal}%`, title: `2月末の目標 ${goal}%` }), should != null && h('u', { style: `left:${should}%`, title: `今日の予定 ${should}%` }));
let tt; export function toast(m) { document.querySelector('.toast')?.remove(); clearTimeout(tt); const e = h('div.toast', { role: 'status' }, m); document.body.append(e); tt = setTimeout(() => e.remove(), 3600); }
export const seg = (opts, val, on, label) => h('div.seg', { role: 'group', 'aria-label': label }, opts.map(([v, t]) => h('button', { type: 'button', 'aria-pressed': String(v === val), onclick: e => { [...e.currentTarget.parentNode.children].forEach(x => x.setAttribute('aria-pressed', 'false')); e.currentTarget.setAttribute('aria-pressed', 'true'); on(v); } }, t)));
export const select = (label, opts, val, on) => h('label.field', {}, h('span', {}, label), h('select', { onchange: e => on(e.target.value) }, opts.map(([v, t]) => h('option', { value: v, selected: v === val }, t))));
