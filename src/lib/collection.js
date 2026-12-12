// records → collection: eski sayfadaki (portfolio.html) mantığın aynısı, iki yerde kullanılıyor:
// build sırasında ilk kartları çizmek için (sayfa boş gelmesin) ve tarayıcıda filtre / shuffle / pop-up için.
// Medya dosyaları repoya girmez: link medyanın kendisidir (YouTube, Drive, Instagram) ya da collection/images/.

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
// kendi dosyalarımız sitenin kökündeki collection/ klasöründe
const own = (p) => '/collection/' + p.replace(/^\/+/, '');

// link neyi gösteriyor → { source, kind: photo|video|note, thumb, full, embed, open, ratio }
export function mediaOf(e) {
  const link = (e.link || '').trim();
  const cover = e.cover ? (/^[a-z]+:/i.test(e.cover) ? e.cover : own(e.cover)) : '';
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
  if (!/^[a-z]+:/i.test(link) || /\.(jpe?g|png|gif|webp|avif)(\?|$)/i.test(link)) {     // kendi fotoğrafım: collection/images/
    const src = /^[a-z]+:/i.test(link) ? link : own(link);
    return { source: 'local', kind: 'photo', thumb: cover || src, full: src, open: src };
  }
  return { source: 'link', kind: 'note', open: link };                                    // başka bir link: not + "open ↗"
}

export function visible(list, filter) {
  const want = { photos: 'photo', videos: 'video', notes: 'note' }[filter];
  return want ? list.filter((e) => e.media.kind === want) : list;
}

export function card(e, i) {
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
    <article class="pop-card${md.kind === 'note' ? ' is-note' : ''}">
      ${media}
      <div class="pop-body">
        <h2>${esc(e.title)}</h2>
        ${e.note ? e.note.split(/\n\s*\n/).map((p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('') : ''}
        <div class="pop-meta"><span>${esc(src + prettyDate(e.date))}</span>
        ${md.open ? `<a href="${esc(md.open)}" target="_blank" rel="noopener noreferrer">${openLabel} ↗</a>` : ''}</div>
      </div>
    </article>`;
}
