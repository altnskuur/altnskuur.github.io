// records → collection: eski sayfadaki (portfolio.html) mantığın aynısı, iki yerde kullanılıyor:
// build sırasında ilk kartları çizmek için (sayfa boş gelmesin) ve tarayıcıda filtre / shuffle / pop-up için.
// Kayıtlar Notion'daki Collection DB'den gelir (scripts/notion_sync.py). Medya repoya girmez:
// link medyanın kendisidir (YouTube, Drive, Instagram ya da doğrudan bir resim linki).

export const COL_ICON = {
  drive: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 4 21 19H3z"/></svg>',
  youtube: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>',
  instagram: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/></svg>',
  local: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="12" cy="12" r="3.2"/></svg>',
};
export const SHUFFLE_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/></svg>';
export const CLOSE_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>';
const COL_SOURCE = { drive: 'drive', youtube: 'youtube', instagram: 'instagram', local: 'photo' };

export function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
export function prettyDate(iso) {
  if (!iso) return '';
  const d = new Date(iso.length === 10 ? iso + 'T12:00:00Z' : iso);
  return isNaN(d) ? iso : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).toLowerCase();
}
// link neyi gösteriyor → { source, kind: photo|video|note, thumb, full, embed, open, ratio }
export function mediaOf(e) {
  const link = (e.link || '').trim();
  const cover = /^https?:/i.test(e.cover || '') ? e.cover : '';
  let m;
  if (!link) return { kind: 'note' };
  if ((m = link.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/))) {
    const short = /\/shorts\//.test(link);
    return { source: 'youtube', kind: 'video', ratio: short ? '9 / 16' : '16 / 9',
      thumb: cover || `https://i.ytimg.com/vi/${m[1]}/hqdefault.jpg`,
      embed: `https://www.youtube-nocookie.com/embed/${m[1]}?autoplay=1&rel=0`,
      open: `https://www.youtube.com/watch?v=${m[1]}` };
  }
  if ((m = link.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:.*&)?id=)([\w-]{10,})/))) {
    const video = /^video$/i.test(e.type || '');
    return { source: 'drive', kind: video ? 'video' : 'photo', id: m[1], ratio: video ? '16 / 9' : '',
      thumb: cover || `https://drive.google.com/thumbnail?id=${m[1]}&sz=w800`,
      full: `https://drive.google.com/thumbnail?id=${m[1]}&sz=w2000`,
      embed: `https://drive.google.com/file/d/${m[1]}/preview`,
      open: `https://drive.google.com/file/d/${m[1]}/view` };
  }
  if ((m = link.match(/instagram\.com\/(?:[\w.]+\/)?(p|reel|tv)\/([\w-]+)/))) {
    return { source: 'instagram', kind: m[1] === 'p' ? 'photo' : 'video', ratio: '4 / 5', thumb: cover,
      embed: `https://www.instagram.com/${m[1]}/${m[2]}/embed/`,
      open: `https://www.instagram.com/${m[1]}/${m[2]}/` };
  }
  if (/^https?:/i.test(link) && /\.(jpe?g|png|gif|webp|avif)(\?|$)/i.test(link)) {         // doğrudan bir resim linki
    return { source: 'local', kind: 'photo', thumb: cover || link, full: link, open: link };
  }
  return { source: 'link', kind: 'note', open: link };                                    // başka bir link: not + "open ↗"
}

// books, films / series and music (Kind in Notion) are in the same grid, with a drawn cover while Cover is empty
export const SHELF_FILTERS = { books: 'book', tapes: 'film', plates: 'music' };
export const isShelf = (e) => Object.values(SHELF_FILTERS).includes(e.kind);

const tint = (s) => [...s].reduce((h, c) => (h * 31 + c.codePointAt(0)) >>> 0, 7) % 6;
// the year it was read or watched (Date, or the day it was added); something only wanted has no year yet
const yearTag = (e) => {
  const year = e.progress === 'want to' ? '' : (e.date || e.added || '').slice(0, 4);
  return year ? `<span class="cover-year">${esc(year)}</span>` : '';
};
export function cover(e) {
  const ribbon = e.kind === 'book' ? '<span class="cover-ribbon"></span>' : '';
  if (e.cover) return `<span class="cover cover-${e.kind} has-img tint-${tint(e.title)}">${ribbon}<img class="cover-img" src="${esc(e.cover)}" alt="" loading="lazy" referrerpolicy="no-referrer"></span>`;
  const name = `<span class="cover-name">${esc(e.title)}</span>`;
  const by = e.by ? `<span class="cover-by">${esc(e.by)}</span>` : '';
  const inside = {
    book: `${name}<i class="cover-rule"></i><span class="cover-foot">${by}${yearTag(e)}</span>`,
    film: name + yearTag(e),
    music: name + by,
  }[e.kind];
  return `<span class="cover cover-${e.kind} tint-${tint(e.title)}">${ribbon}${e.kind === 'music' ? '<span class="cover-disc"></span>' : ''}<span class="cover-face">${inside}</span>${e.kind === 'film' ? '<span class="cover-reels"><i></i><i></i></span>' : ''}</span>`;
}

export function visible(list, filter) {
  if (SHELF_FILTERS[filter]) return list.filter((e) => e.kind === SHELF_FILTERS[filter]);
  const want = { photos: 'photo', videos: 'video', notes: 'note' }[filter];
  return want ? list.filter((e) => !isShelf(e) && e.media.kind === want) : list;
}

export function card(e, i) {
  if (isShelf(e)) {
    return `<button class="col-card col-cover" data-col="${i}" aria-label="${esc([e.title, e.by].filter(Boolean).join(', '))}">${cover(e)}</button>`;
  }
  const md = e.media;
  if (md.kind === 'note' || (!md.thumb && md.source !== 'instagram')) {
    return `<button class="col-card col-note" data-col="${i}">
      <b>${esc(e.title)}</b>${e.note ? `<span>${esc(e.note)}</span>` : ''}
      <em>${esc(prettyDate(e.date))}</em></button>`;
  }
  const media = md.thumb
    ? `<img src="${esc(md.thumb)}" alt="${esc(e.title)}" loading="lazy" referrerpolicy="no-referrer"${md.ratio ? ` style="aspect-ratio:${md.ratio}"` : ''}>`
    : `<div class="col-blank" style="aspect-ratio:${md.ratio}">${COL_ICON.instagram}</div>`;
  return `<button class="col-card" data-col="${i}" aria-label="${esc(e.title)}">
    ${media}
    <span class="col-src" title="${COL_SOURCE[md.source] || ''}">${COL_ICON[md.source] || ''}</span>
    ${md.kind === 'video' ? '<span class="col-play">' + COL_ICON.youtube + '</span>' : ''}
    <span class="col-cap">${esc(e.title)}</span></button>`;
}

export function grid(list) {
  return list.length ? list.map(card).join('') : '<p class="note">nothing here yet.</p>';
}

// status, by, date and html of a book, tape or plate are prepared at build (shelfEntries in shelf.ts)
function shelfBody(e) {
  return `<div class="pop-shelf"><div class="pop-cover">${cover(e)}</div>
      <div class="pop-body">
        <h2>${esc(e.title)}</h2>
        <p class="pop-sub">${esc([e.by, e.status].filter(Boolean).join(' · '))}</p>
        ${e.html}
        <div class="pop-meta"><span>${esc(prettyDate(e.date))}</span>
        ${e.link ? `<a href="${esc(e.link)}" target="_blank" rel="noopener noreferrer">${esc(e.linkLabel)} ↗</a>` : ''}</div>
      </div></div>`;
}

export function popup(e, many) {
  const md = e.media;
  let media = '';
  if (md.kind === 'video' || md.source === 'instagram') {
    media = `<div class="pop-frame${md.source === 'instagram' ? ' ig' : ''}" style="aspect-ratio:${md.ratio || '16 / 9'}">
      <iframe src="${esc(md.embed)}" title="${esc(e.title)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>`;
  } else if (md.kind === 'photo') {
    media = `<div class="pop-photo"><img src="${esc(md.full)}" alt="${esc(e.title)}" referrerpolicy="no-referrer"></div>`;
  }
  const src = md.source && md.source !== 'link' ? `${COL_SOURCE[md.source]}${md.kind !== 'note' ? ' · ' + md.kind : ''} · ` : '';
  const openLabel = { drive: 'open in drive', youtube: 'open on youtube', instagram: 'open on instagram', local: 'open full size', link: 'open link' }[md.source];
  return `
    <button class="pop-close" aria-label="close">${CLOSE_ICON}</button>
    ${many ? `<button class="pop-nav prev" data-step="-1" aria-label="previous">‹</button><button class="pop-nav next" data-step="1" aria-label="next">›</button>` : ''}
    <article class="pop-card${isShelf(e) ? ' is-shelf' : md.kind === 'note' ? ' is-note' : ''}">
      ${isShelf(e) ? shelfBody(e) : `      ${media}
      <div class="pop-body">
        <h2>${esc(e.title)}</h2>
        ${e.note ? e.note.split(/\n\s*\n/).map((p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('') : ''}
        <div class="pop-meta"><span>${esc(src + prettyDate(e.date))}</span>
        ${md.open ? `<a href="${esc(md.open)}" target="_blank" rel="noopener noreferrer">${openLabel} ↗</a>` : ''}</div>
      </div>`}
    </article>`;
}
