import { getCollection, type CollectionEntry } from 'astro:content';

export type Til = CollectionEntry<'til'> & { title: string; n: number };

// Başlık notun ilk "# " satırından, numara dosya adının başından okunuyor.
export async function getTils(): Promise<Til[]> {
  const all = await getCollection('til');
  return all
    .map((e) => ({
      ...e,
      title: e.body?.match(/^#\s+(.+)$/m)?.[1]?.trim() ?? e.id,
      n: Number(e.filePath?.match(/(\d+)_[^/]+$/)?.[1] ?? 0),
    }))
    .sort((a, b) => b.n - a.n);
}

// eski sitedeki kurallar: stl = teknik notlar, records = kişisel notlar
export const isTechnical = (t: Til) => t.data.technical;
export const isPersonal = (t: Til) => t.data.personal !== false;

// "oct 18, 2026"
export function prettyDate(d?: Date) {
  return d ? d.toLocaleDateString('en-US', { timeZone: 'Europe/Istanbul', month: 'short', day: 'numeric', year: 'numeric' }).toLowerCase() : '';
}

// "oct 22, 2026 · 15:26" (eski sitedeki biçim; sayfa build anında üretildiği için saat İstanbul saatiyle)
export function prettyDateTime(d?: Date) {
  if (!d) return '';
  const tz = { timeZone: 'Europe/Istanbul' } as const;
  const date = d.toLocaleDateString('en-US', { ...tz, month: 'short', day: 'numeric', year: 'numeric' }).toLowerCase();
  const time = d.toLocaleTimeString('en-GB', { ...tz, hour: '2-digit', minute: '2-digit' });
  return `${date} · ${time}`;
}

// iki liste: adresleri ve sayfa başlıkları
export const STL_TIL = { url: '/stl/til', title: 'today i learned · Uğur Altınışık' };
export const RECORDS_TIL = { url: '/records/til', title: 'bits of my life · Uğur Altınışık' };
