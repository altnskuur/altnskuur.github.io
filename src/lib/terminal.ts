// The home terminal (src/terminal/index.html) is built here, for two pages:
//   dist/index.html  →  altnskuur.com/
//   dist/404.html    →  every unknown address (same terminal, data-page="404")
// The hello-world files of the terminal (brief.md, autobiography.md) are not written
// in the terminal: they are put together from the same src/data files the ui uses,
// so a text lives in one place only.
import fs from 'node:fs';
import path from 'node:path';
import template from '../terminal/index.html?raw';
import site from '../data/site.json';
import panel from '../data/panel.json';
import domains from '../data/domains.json';

const data = (name: string) => fs.readFileSync(path.join(process.cwd(), 'src/data', name), 'utf8');

// terminal style: no empty line right after a heading
const tidy = (md: string) => md.trim().replace(/^(#{1,6} .*)\n\n/gm, '$1\n');

// "what i'm doing" = site.json now list, one line per verb
function nowLines() {
  const items = panel as Record<string, { body?: string }>;
  return (site.now as [string, [string, string][]][])
    .map(([verb, words]) => `- ${verb}: ` + words
      .map(([word, id]) => word + (/open\.spotify\.com/.test(items[id]?.body || '') ? ' (my spotify playlist)' : ''))
      .join(', '))
    .join('\n');
}

export function terminalFiles() {
  return {
    'brief.md': `# brief\n\n${tidy(data('brief.md'))}\n\n## what i'm doing\n${nowLines()}\n\n${tidy(data('next.md'))}`,
    'autobiography.md': `# autobiography\n\n${tidy(data('autobiography.md'))}`,
  };
}

function fill(html: string, marker: string, value: string) {
  const parts = html.split(marker);
  if (parts.length !== 2) throw new Error(`terminal: expected one ${marker} in src/terminal/index.html, found ${parts.length - 1}`);
  return parts.join(JSON.stringify(value));
}

export function terminalPage(kind: 'home' | '404') {
  let html = template;
  for (const [name, text] of Object.entries(terminalFiles())) html = fill(html, `/*@${name}@*/""`, text);
  html = fill(html, '/*@journal-domains@*/""', domains.journal.join(','));
  if (kind === '404') {
    if (html.split('<html lang="en">').length !== 2) throw new Error('terminal: <html lang="en"> not found in src/terminal/index.html');
    html = html.replace('<html lang="en">', '<html lang="en" data-page="404">');
    html = html.replace('<meta charset="UTF-8">', '<meta charset="UTF-8">\n    <meta name="robots" content="noindex">');
  }
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
