// @ts-check
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://altnskuur.com',
  trailingSlash: 'ignore',
  // eski sitedeki gibi: kod blokları renklendirilmeden, sade
  markdown: { syntaxHighlight: false },
});
