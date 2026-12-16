// @ts-check
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://altnskuur.com',
  trailingSlash: 'ignore',
  // eski sitedeki gibi: kod blokları renklendirilmeden, sade
  markdown: { syntaxHighlight: false },
  // Bölüm adresleri kendi başına bir sayfa değil: her sekmenin kendi adresi var,
  // çıplak bölüm adresi varsayılan sekmeye gider. Kısa adresler de burada.
  redirects: {
    '/hello': '/hello/brief',
    '/stl': '/stl/core',
    '/records': '/records/collection',
    '/pickups': '/pickups/follow',
    '/cv': '/cv/short',
    '/knowledge': '/stl/knowledge',
    '/journal': '/records/journal',
    '/til': '/stl/til',
  },
});
