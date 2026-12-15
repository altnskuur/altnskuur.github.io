// /stl/core: the projects page and the project pop-up.
// Plain functions that return HTML strings. The page uses them at build time (first paint,
// search engines, no-JS) and the browser uses the same ones after every click.
// Data comes from core/index.json (scripts/core_sync.py) through src/lib/core.ts.
// Private projects only ever have: status, quarter, start month, weeks, appetite.

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const SLOTS = 3;
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const STATUS_ORDER = ['in progress', 'on hold', 'planned', 'done'];
const STATUS_DOT = { 'in progress': 'var(--accent)', 'on hold': 'var(--core-hold)', planned: 'var(--faint)', done: 'var(--muted)' };
const LOCK = '<svg class="core-lock" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
const ICON = {
  prev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>',
  next: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
};

// ------------------------------------------------------------------ dates

const day = (iso) => (iso ? new Date(iso.slice(0, 10) + 'T12:00:00Z') : null);
const iso = (d) => d.toISOString().slice(0, 10);
export const todayIso = (now = new Date()) => now.toLocaleDateString('en-CA', { timeZone: 'Europe/Istanbul' });
export function pretty(isoStr) {
  const d = day(isoStr);
  return d ? `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}` : '';
}
const monthLabel = (ym) => (ym ? `${MONTHS[+ym.slice(5, 7) - 1]} ${ym.slice(0, 4)}` : '');
export function quarterOf(isoStr) {
  const d = day(isoStr);
  return d ? `${d.getUTCFullYear()}-Q${Math.floor(d.getUTCMonth() / 3) + 1}` : null;
}
function quarterSpan(q) {
  const y = +q.slice(0, 4), n = +q.slice(-1);
  const start = new Date(Date.UTC(y, (n - 1) * 3, 1, 12)), end = new Date(Date.UTC(y, n * 3, 0, 12));
  return { start, end, label: `${MONTHS[(n - 1) * 3]} – ${MONTHS[n * 3 - 1]}` };
}
const weeksBetween = (a, b) => Math.max(0, Math.round((b - a) / (7 * 864e5)));
const appetiteWeeks = (a) => { const m = /(\d+)\s*week/.exec(a || ''); return m ? +m[1] : null; };
const appetiteShort = (a) => { const w = appetiteWeeks(a); return w ? `${w} weeks` : (a || '—').toLowerCase(); };

// ------------------------------------------------------------------ rows

// one list of rows for every view: public projects + censored private ones
export function buildRows(data) {
  const pub = (data.projects || []).map((p) => ({
    kind: 'pub', key: p.slug, title: p.title, code: p.code, status: p.status || 'planned',
    quarter: p.quarter || quarterOf(p.start), start: p.start, deadline: p.deadline, appetite: p.appetite,
    progress: p.progress, fields: p.fields || [], area: p.area, summary: p.summary, knowledge: p.knowledge || [],
    edited: p.edited, slug: p.slug,
  }));
  const priv = (data.private || []).map((p, i) => ({
    kind: 'priv', key: `private-${i + 1}`, status: p.status || 'planned', quarter: p.quarter || quarterOf(p.start_month && p.start_month + '-01'),
    start: p.start_month ? p.start_month + '-01' : null, startMonth: p.start_month, weeks: p.weeks, appetite: p.appetite,
  }));
  return [...pub, ...priv].sort((a, b) => (a.start || '9999').localeCompare(b.start || '9999'));
}

export function progressPct(v) {
  if (typeof v !== 'number' || isNaN(v)) return null;
  return Math.max(0, Math.min(100, Math.round(v <= 1 ? v * 100 : v)));
}

// ------------------------------------------------------------------ groups

export function groupsOf(rows, view, today) {
  const now = quarterOf(today);
  if (view === 'status') {
    return STATUS_ORDER.map((s) => ({ key: s, label: s, rows: rows.filter((r) => r.status === s) }))
      .filter((g) => g.rows.length);
  }
  const keys = [...new Set(rows.map((r) => r.quarter || 'unscheduled'))]
    .sort((a, b) => (a === 'unscheduled' ? -1 : b === 'unscheduled' ? 1 : b.localeCompare(a)));
  return keys.map((q) => ({
    key: q, label: q, rows: rows.filter((r) => (r.quarter || 'unscheduled') === q),
    span: q === 'unscheduled' ? '' : quarterSpan(q).label,
    tag: q === now ? 'now' : q > now && q !== 'unscheduled' ? (keys.filter((k) => k > now && k !== 'unscheduled').pop() === q ? 'next' : 'later') : '',
  }));
}

export function defaultOpen(groups, view, today) {
  if (view === 'status') return (groups.find((g) => g.key === 'in progress') || groups[0] || {}).key;
  const now = quarterOf(today);
  return (groups.find((g) => g.key === now) || groups.find((g) => g.key < now) || groups[0] || {}).key;
}

function countLabel(g, view) {
  if (view === 'status' && g.key === 'in progress') return `${g.rows.length} of ${SLOTS}`;
  return String(g.rows.length);
}

// ------------------------------------------------------------------ list rows

function bar(pct, kind) {
  if (kind === 'priv') return '<span class="core-bar hatched" aria-hidden="true"></span><span class="core-pct">—</span>';
  if (pct == null) return '<span class="core-bar" aria-hidden="true"></span><span class="core-pct">—</span>';
  return `<span class="core-bar" aria-hidden="true"><span style="width:${pct}%"></span></span><span class="core-pct">${pct}%</span>`;
}

export function rowHtml(r, selected) {
  const sel = r.key === selected ? ' selected' : '';
  const dot = `<span class="core-dot" style="background:${STATUS_DOT[r.status] || 'var(--faint)'}" aria-hidden="true"></span>`;
  if (r.kind === 'priv') {
    return `<li><button class="core-row is-private${sel}" data-core-row="${esc(r.key)}" aria-label="private project, ${esc(r.status)}">
      <span class="core-code">•••-••</span>
      <span class="core-main"><span class="core-title"><span class="core-redact" aria-hidden="true"></span><span class="core-pill">private project</span></span>
        <span class="core-sub">${dot}${esc(r.status)}</span></span>
      <span class="core-side-col"><span class="core-prog">${bar(null, 'priv')}</span><span class="core-when">${esc(monthLabel(r.startMonth))} ${LOCK}</span></span>
    </button></li>`;
  }
  const pct = progressPct(r.progress);
  const kw = r.fields.length ? r.fields.map((f) => esc(f.toLowerCase())).join(' · ') : esc((r.area || '').toLowerCase());
  return `<li><a class="core-row${sel}" href="/stl/core/${esc(r.slug)}" data-core-row="${esc(r.key)}">
      <span class="core-code">${esc(r.code || '')}</span>
      <span class="core-main"><span class="core-title">${esc(r.title)}</span>
        <span class="core-sub">${dot}${esc(r.status)}${kw ? ` · ${kw}` : ''}</span></span>
      <span class="core-side-col"><span class="core-prog">${bar(pct, 'pub')}</span><span class="core-when">${esc(pretty(r.start))}</span></span>
    </a></li>`;
}

export function listHtml(rows, view, openKey, selected, today) {
  const groups = groupsOf(rows, view, today);
  if (!groups.length) return '<p class="note">no projects yet.</p>';
  return groups.map((g) => {
    const open = g.key === openKey;
    return `<section class="core-group${open ? ' open' : ''}">
      <button class="core-ghead" data-core-group="${esc(g.key)}" aria-expanded="${open}">
        <span class="core-glabel">${esc(g.label)}</span>
        ${g.span ? `<span class="core-gspan">${esc(g.span)}</span>` : ''}
        ${g.tag ? `<span class="core-tag">${esc(g.tag)}</span>` : ''}
        <span class="core-gcount">${esc(countLabel(g, view))}</span>
      </button>
      <div class="core-gbody"><div><ul class="core-rows">${g.rows.map((r) => rowHtml(r, selected)).join('')}</ul></div></div>
    </section>`;
  }).join('');
}

// ------------------------------------------------------------------ right column

function segments(rows) {
  if (!rows.length) return '';
  return `<div class="core-seg" style="grid-template-columns:repeat(${rows.length},minmax(0,1fr))">${rows.map((r) => {
    if (r.kind === 'priv') return '<span class="hatched" title="private project"></span>';
    const pct = progressPct(r.progress) ?? 0;
    return `<span title="${esc(r.title)}: ${pct}%"><i style="width:${pct}%"></i></span>`;
  }).join('')}</div>`;
}

export function statsHtml(rows, view, openKey, today) {
  const t = day(today);
  if (view === 'timeline') {
    const running = rows.filter((r) => r.status === 'in progress').length;
    return `<div class="core-card"><div class="core-kicker">timeline</div>
      <p class="core-big">${running} of ${SLOTS} slots in use</p>
      <p class="core-small">three lanes, one per slot. a fourth lane appears only when more than three ran at once.</p>
      <p class="core-small">running projects reach today. paused ones end where their appetite ran out; finished ones at their deadline, or after their appetite.</p></div>`;
  }
  const g = groupsOf(rows, view, today).find((x) => x.key === openKey);
  if (!g) return '';
  const n = (s) => g.rows.filter((r) => r.status === s).length;
  const kn = g.rows.reduce((s, r) => s + (r.knowledge ? r.knowledge.length : 0), 0);
  let head = '';
  if (view === 'quarter' && g.key !== 'unscheduled') {
    const { start, end } = quarterSpan(g.key);
    if (g.tag === 'now') {
      const total = weeksBetween(start, end) * 7 || 1, done = Math.round((t - start) / 864e5), left = Math.max(0, Math.round((end - t) / 864e5));
      head = `<p class="core-big">${left} days left</p><div class="core-days"><span style="width:${Math.min(100, Math.round(done / total * 100))}%"></span></div>`;
    } else {
      head = `<p class="core-big">${esc(g.tag === 'next' || g.tag === 'later' ? 'coming up' : 'closed quarter')}</p>`;
    }
  } else if (view === 'status' && g.key === 'in progress') {
    head = `<p class="core-big">${g.rows.length} of ${SLOTS} slots in use</p>`;
  } else {
    head = `<p class="core-big">${g.rows.length} ${g.rows.length === 1 ? 'project' : 'projects'}</p>`;
  }
  const parts = [[n('in progress'), 'running'], [n('on hold'), 'on hold'], [n('planned'), 'planned'], [n('done'), 'closed']]
    .filter(([c]) => c).map(([c, w]) => `${c} ${w}`);
  const priv = g.rows.filter((r) => r.kind === 'priv').length;
  return `<div class="core-card">
    <div class="core-kicker">${esc(g.label)}${g.span ? ` · ${esc(g.span)}` : ''}</div>
    ${head}
    ${segments(g.rows)}
    <p class="core-small">${parts.join(' · ')}${priv ? ` (${priv} of them private)` : ''}${kn ? ` · ${kn} knowledge ${kn === 1 ? 'page' : 'pages'}` : ''}.</p>
  </div>`;
}

function tile(k, v) { return `<div class="core-tile"><span>${esc(k)}</span><b>${v}</b></div>`; }

export function cardHtml(r, today) {
  if (!r) return '';
  const t = day(today);
  if (r.kind === 'priv') {
    const weeks = r.weeks != null ? `${r.weeks} weeks` : '—';
    return `<div class="core-card">
      <div class="core-kicker">•••-•• · ${esc(r.quarter || '')}</div>
      <p class="core-ptitle"><span class="core-redact" aria-hidden="true"></span><span class="core-pill">private project</span></p>
      <div class="core-tiles">${tile('started', esc(monthLabel(r.startMonth)) || '—')}${tile(r.status === 'done' ? 'ran' : r.status === 'in progress' ? 'running' : 'since start', esc(weeks))}${tile('appetite', esc(appetiteShort(r.appetite)))}${tile('deadline', LOCK)}</div>
      <p class="core-small">this one belongs to work i can't share. it still takes one of my three slots while it runs, so it shows here without a name.</p>
      <p class="core-small">its knowledge stays private.</p>
    </div>`;
  }
  const s = day(r.start), d = day(r.deadline);
  const ran = s ? weeksBetween(s, r.status === 'done' && d ? d : t) : null;
  const toDeadline = d && r.status !== 'done' ? Math.round((d - t) / 864e5) : null;
  const pct = progressPct(r.progress);
  return `<div class="core-card">
    <div class="core-kicker">${esc(r.code || 'core')} · ${esc(r.quarter || '')}</div>
    <p class="core-ptitle">${esc(r.title)}</p>
    <div class="core-tiles">${tile('started', esc(pretty(r.start)) || '—')}${tile(r.status === 'done' ? 'ran' : r.status === 'in progress' ? 'running' : 'since start', ran != null ? `${ran} weeks` : '—')}${tile('appetite', esc(appetiteShort(r.appetite)))}${toDeadline != null ? tile(toDeadline < 0 ? 'deadline passed' : 'to deadline', `${Math.abs(toDeadline)} days${toDeadline < 0 ? ' ago' : ''}`) : tile('deadline', esc(pretty(r.deadline)) || '—')}</div>
    ${pct != null ? `<div class="core-progress"><span class="core-bar"><span style="width:${pct}%"></span></span><span class="core-pct">${pct}%</span></div>` : ''}
    ${r.summary ? `<p class="core-summary">${esc(r.summary)}</p>` : '<p class="core-small"><i>no summary yet.</i></p>'}
    ${r.knowledge.length ? `<p class="core-small">${r.knowledge.length} knowledge ${r.knowledge.length === 1 ? 'page' : 'pages'} came out of it.</p>` : ''}
    <a class="core-open" href="/stl/core/${esc(r.slug)}" data-core-open="${esc(r.slug)}">open project →</a>
  </div>`;
}

// ------------------------------------------------------------------ timeline

// pxMonth: the page passes its own width / 12, so a whole year fits without scrolling on wide screens
export function timelineHtml(rows, offset, today, pxMonth = 55) {
  const PX_MONTH = Math.max(48, Math.floor(pxMonth));
  const t = day(today);
  // window: 12 months ending 3 months after today, shifted by offset quarters
  const end = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 4 + offset * 3, 1, 12));
  const start = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() - 12, 1, 12));
  const x = (d) => ((d - start) / (864e5 * 30.4375)) * PX_MONTH;
  const width = 12 * PX_MONTH;
  const spans = rows.filter((r) => r.start).map((r) => {
    const s = day(r.start);
    let e;
    if (r.status === 'in progress') e = t;
    else if (r.status === 'on hold') e = new Date(Math.min(+t, +s + (appetiteWeeks(r.appetite) || 4) * 7 * 864e5));
    else if (r.kind === 'pub' && r.deadline && r.status === 'done') e = day(r.deadline);
    else e = new Date(+s + (appetiteWeeks(r.appetite) || 4) * 7 * 864e5);
    if (e < s) e = s;
    return { r, s, e };
  }).sort((a, b) => a.s - b.s);
  // pack into lanes: first free lane, lane 4+ = "over"
  const laneEnd = [];
  spans.forEach((sp) => {
    let i = laneEnd.findIndex((le) => le < sp.s);
    if (i === -1) { i = laneEnd.length; laneEnd.push(sp.e); } else laneEnd[i] = sp.e;
    sp.lane = i;
  });
  const visible = spans.filter((sp) => sp.e >= start && sp.s <= end);
  const lanes = Math.max(SLOTS, ...visible.map((sp) => sp.lane + 1));
  const months = Array.from({ length: 12 }, (_, i) => new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + i, 1, 12)));
  const todayX = x(t);
  const bars = visible.map((sp) => {
    const left = Math.max(0, x(sp.s)), right = Math.min(width, x(sp.e));
    const w = Math.max(6, right - left);
    const running = sp.r.status === 'in progress';
    if (sp.r.kind === 'priv') {
      return `<button class="core-tbar hatched${running ? ' running' : ''}" data-core-row="${esc(sp.r.key)}" style="left:${left}px;width:${w}px;top:${sp.lane * 40 + 14}px" aria-label="private project">private</button>`;
    }
    return `<button class="core-tbar s-${esc(sp.r.status.replace(' ', '-'))}${running ? ' running' : ''}" title="${esc(sp.r.title)}" data-core-row="${esc(sp.r.key)}" style="left:${left}px;width:${w}px;top:${sp.lane * 40 + 14}px">${esc(sp.r.title)}</button>`;
  }).join('');
  return `<div class="core-tl-tools"><button data-core-shift="-1">‹ earlier</button><span>·</span><button data-core-shift="0">today</button><span>·</span><button data-core-shift="1">later ›</button></div>
  <div class="core-tl-scroll"><div class="core-tl" style="width:${width}px">
    <div class="core-tl-months">${months.map((m) => `<span style="width:${PX_MONTH}px">${MONTHS[m.getUTCMonth()]}${m.getUTCMonth() === 0 ? ` ${m.getUTCFullYear()}` : ''}</span>`).join('')}</div>
    <div class="core-tl-lanes" style="height:${lanes * 40 + 4}px">
      ${Array.from({ length: lanes }, (_, i) => `<div class="core-lane${i >= SLOTS ? ' over' : ''}" style="top:${i * 40}px"><span>${i >= SLOTS ? 'over' : `slot ${i + 1}`}</span></div>`).join('')}
      ${todayX >= 0 && todayX <= width ? `<div class="core-today" style="left:${todayX}px"><span>today</span></div>` : ''}
      ${bars}
    </div>
  </div></div>`;
}

// ------------------------------------------------------------------ pop-up

// a top-level task with sub-items is a group (opens like an accordion); one without is a single row.
// a course whose tasks have no sub-items at all shows as one numbered list.
function unitHtml(u, pslug) {
  const title = u.title === 'untitled' ? '<i>untitled</i>' : esc(u.title);
  if (u.note) {
    return `<button class="core-unit has-note" data-core-note="${esc(u.note)}" data-core-note-title="${esc(u.title)}" data-core-note-meta="${esc([u.n, u.status].filter(Boolean).join(' · '))}" data-core-note-edited="${esc(u.edited || '')}">
      ${u.n ? `<span class="core-n">${esc(u.n)}</span>` : ''}<span class="core-ut">${title} →</span><span class="core-us">${esc(u.status)}</span></button>`;
  }
  return `<div class="core-unit">${u.n ? `<span class="core-n">${esc(u.n)}</span>` : ''}<span class="core-ut">${title}</span><span class="core-us">${esc(u.status)}</span></div>`;
}

export function syllabusHtml(p, openGroup) {
  const groups = p.syllabus || [];
  if (!groups.length) return '<p class="core-small">no syllabus yet.</p>';
  if (groups.every((g) => !g.units.length)) return `<div class="core-flat">${groups.map((g) => unitHtml(g, p.slug)).join('')}</div>`;
  return groups.map((g, i) => {
    if (!g.units.length) return `<div class="core-sgroup leaf">${unitHtml(g, p.slug)}</div>`;
    const withNotes = g.units.filter((u) => u.note).length;
    const meta = [g.status, withNotes ? `${withNotes} / ${g.units.length} with notes` : `${g.units.length} units`].filter(Boolean).join(' · ');
    const open = i === openGroup;
    return `<div class="core-sgroup${open ? ' open' : ''}">
      <button class="core-shead" data-core-sgroup="${i}" aria-expanded="${open}">
        <span class="core-n">${esc(g.n)}</span><span class="core-ut">${esc(g.title)}</span><span class="core-us">${esc(meta)}</span><span class="core-caret" aria-hidden="true">›</span>
      </button>
      <div class="core-gbody"><div><div class="core-units">${g.units.map((u) => unitHtml(u, p.slug)).join('')}</div></div></div>
    </div>`;
  }).join('');
}

// first group that has notes opens by default
export function defaultSyllabusGroup(p) {
  const i = (p.syllabus || []).findIndex((g) => g.units.some((u) => u.note));
  return i === -1 ? (p.syllabus || []).findIndex((g) => g.units.length) : i;
}

function flow(list) {
  return list.map((r) => (/^https?:\/\//.test(r.href || '') ? `<a href="${esc(r.href)}" target="_blank" rel="noopener noreferrer">${esc(r.text)}</a>` : esc(r.text))).join('<span class="core-sep"> · </span>');
}

export function popupHead(p, crumb, hasNav) {
  return `<header class="core-phead">
    <nav class="core-crumb" aria-label="breadcrumb"><a href="/stl/core" data-core-close>stl</a><span>/</span><a href="/stl/core" data-core-close>core</a><span>/</span>${crumb ? `<button data-core-back>${esc(p.title)}</button><span>/</span><b>${esc(crumb)}</b>` : `<b>${esc(p.title)}</b>`}</nav>
    <div class="core-pnav">
      ${hasNav ? `<button class="core-ic" data-core-step="-1" aria-label="previous project">${ICON.prev}</button>` : ''}
      <button class="core-ic" data-core-close aria-label="close">${ICON.close}</button>
      ${hasNav ? `<button class="core-ic" data-core-step="1" aria-label="next project">${ICON.next}</button>` : ''}
    </div>
  </header>`;
}

export function projectHtml(p, kn, openGroup, hasNav, today) {
  const t = day(today), s = day(p.start), d = day(p.deadline);
  const pct = progressPct(p.progress);
  const weeks = s ? weeksBetween(s, p.status === 'done' && d ? d : t) : null;
  const meta = [p.status, p.area && p.area.toLowerCase(), ...(p.fields || []).map((f) => f.toLowerCase())].filter(Boolean).map(esc).join(' · ');
  const knRows = (p.knowledge || []).filter((k) => kn[k.slug]);
  return `${popupHead(p, null, hasNav)}
  <div class="core-pbody">
    <div class="core-ptop"><h2>${esc(p.title)}</h2><span>${esc([p.code, p.quarter].filter(Boolean).join(' · '))}</span></div>
    <p class="core-pmeta"><span class="core-dot" style="background:${STATUS_DOT[p.status] || 'var(--faint)'}" aria-hidden="true"></span>${meta}</p>
    <div class="core-strip">
      ${tile('started', esc(pretty(p.start)) || '—')}
      ${tile('deadline', esc(pretty(p.deadline)) || '—')}
      ${tile('appetite', esc(appetiteShort(p.appetite)) + (weeks != null ? ` <small>· ${weeks} used</small>` : ''))}
      <div class="core-tile"><span>progress</span><b class="core-progress">${pct != null ? `<span class="core-bar"><span style="width:${pct}%"></span></span>${pct}%` : '—'}</b></div>
    </div>
    ${p.summary ? `<p class="core-psummary">${esc(p.summary)}</p>` : '<p class="core-psummary empty">no summary yet.</p>'}
    <div class="core-cols">
      <section><h3>syllabus</h3>${syllabusHtml(p, openGroup)}
        <p class="core-legend"><b>dark</b> rows have my notes and open here. grey ones have no notes yet.</p></section>
      <section><h3>knowledge it left behind · ${knRows.length}</h3>
        ${knRows.length ? `<div class="core-kn">${knRows.map((k) => `<button class="core-knrow" data-core-kn="${esc(k.slug)}"><span>${esc(kn[k.slug].title)}</span><span aria-hidden="true">→</span></button>`).join('')}</div>` : '<p class="core-small">no knowledge pages yet.</p>'}
      </section>
    </div>
    ${(p.reading || []).length ? `<div class="core-flow"><h3>reading</h3><p>${flow(p.reading)}</p></div>` : ''}
    ${(p.watching || []).length ? `<div class="core-flow"><h3>watching</h3><p>${flow(p.watching)}</p></div>` : ''}
    <footer class="core-pfoot"><span>core · last edited ${esc(pretty(p.edited))}</span><a href="/stl/core/${esc(p.slug)}">altnskuur.com/stl/core/${esc(p.slug)}</a></footer>
  </div>`;
}

export function noteShellHtml(p, note, hasNav) {
  return `${popupHead(p, note.title, hasNav)}
  <div class="core-pbody">
    <button class="core-back" data-core-back>← back to ${esc(note.backTo || p.title)}</button>
    <div class="core-ptop"><h2>${esc(note.title)}</h2></div>
    ${note.meta ? `<p class="core-pmeta">${esc(note.meta)}</p>` : ''}
    <div class="core-note md-body" data-core-note-body><p class="core-small">loading…</p></div>
    ${note.url ? `<footer class="core-pfoot"><span></span><a href="${esc(note.url)}">${esc('altnskuur.com' + note.url)}</a></footer>` : ''}
  </div>`;
}
