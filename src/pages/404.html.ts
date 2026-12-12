// 404 page = the home terminal, flagged with data-page="404".
// github pages serves dist/404.html for every unknown address; the terminal script
// sees the flag and greets the visitor with "cd <path> → ups, developer! ..." instead of the banner.
// built from public/index.html so there is only one terminal to maintain.
import home from '../../public/index.html?raw';

export function GET() {
  const html = home
    .replace('<html lang="en">', '<html lang="en" data-page="404">')
    .replace('<meta charset="UTF-8">', '<meta charset="UTF-8">\n    <meta name="robots" content="noindex">');
  if (!html.includes('<html lang="en" data-page="404">')) throw new Error('404 page: <html lang="en"> not found in public/index.html');
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
