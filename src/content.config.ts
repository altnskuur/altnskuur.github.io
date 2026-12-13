// İçerik koleksiyonları: Astro bu klasörleri build sırasında okur.
// Klasörler repo kökünde; Notion senkronu yazmaya devam ediyor.
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// "3_ssh-connection-3f4945c9.md" → "ssh-connection"
// Numara ve Notion id'si adresten çıkarılıyor, böylece numaralar kaysa da link değişmiyor.
const slugOf = (file: string) =>
  file.replace(/\.md$/, '').replace(/^\d+_/, '').replace(/-[0-9a-f]{8}$/, '');

const til = defineCollection({
  loader: glob({
    base: './til',
    pattern: '*.md',
    generateId: ({ entry }) => slugOf(entry),
  }),
  schema: z.object({
    technical: z.boolean().default(false),
    personal: z.boolean().default(true),
    date: z.coerce.date().optional(),
    edited: z.coerce.date().optional(),
    notion: z.string().optional(),
    // sağ panel için (issue #37). Henüz senkron yazmıyor; gelince kendiliğinden görünür.
    summary: z.string().optional(),
    tags: z.array(z.string()).optional(),
  }),
});

export const collections = { til };
