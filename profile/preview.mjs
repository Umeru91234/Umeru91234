import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';

const directory = path.dirname(fileURLToPath(import.meta.url));
const config = JSON.parse(await fs.readFile(path.join(directory, 'config.json'), 'utf8'));
const cardNames = [
  'header',
  'stats',
  'languages',
  'about',
  'stack',
  'streak',
  'projects-heading',
  ...config.projects.map((_, index) => `project-${index + 1}`),
  'links-heading',
  ...config.links.map((_, index) => `link-${index + 1}`),
  'footer',
];

function image(name, mode, alt) {
  return `<img src="cards/${name}-${mode}.svg" alt="${alt}">`;
}

function previewTheme(mode) {
  const projectRows = [0, 1].map(row => `
    <div class="pair">
      ${image(`project-${row * 2 + 1}`, mode, `${config.projects[row * 2].name} project card`)}
      ${image(`project-${row * 2 + 2}`, mode, `${config.projects[row * 2 + 1].name} project card`)}
    </div>`).join('');
  const links = config.links.map((link, index) =>
    image(`link-${index + 1}`, mode, `${link.name} profile link`),
  ).join('');

  return `<section class="theme theme-${mode}">
    ${image('header', mode, 'Pixel portrait, name, role and location')}
    <div class="pair">${image('stats', mode, 'Contribution and repository statistics')}${image('languages', mode, 'Programming language distribution')}</div>
    ${image('about', mode, 'Recent activity as a git log')}
    ${image('stack', mode, 'Technology stack')}
    ${image('streak', mode, 'Year contribution calendar and streaks')}
    ${image('projects-heading', mode, 'Selected projects')}
    ${projectRows}
    ${image('links-heading', mode, 'Social links')}
    <div class="link-row">${links}</div>
    ${image('footer', mode, 'Animated git push footer')}
  </section>`;
}

const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${config.header.name} · Profile cards preview</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; padding: 28px 18px 48px; background: #f0e9e5; color: #1e0b0c; font: 14px/1.5 system-ui, sans-serif; transition: background .2s, color .2s; }
    #mode-light, #mode-dark { position: absolute; width: 1px; height: 1px; opacity: 0; }
    .toolbar { max-width: 1280px; margin: 0 auto 18px; display: flex; justify-content: space-between; align-items: center; gap: 16px; }
    .toolbar h1 { margin: 0; font-size: 17px; font-weight: 650; letter-spacing: -.02em; }
    .switch { display: flex; gap: 4px; padding: 4px; border: 1px solid #d8c6c0; border-radius: 9px; background: #fffaf7; }
    .switch label { padding: 7px 12px; border-radius: 6px; cursor: pointer; color: #7a5e5a; }
    #mode-light:checked ~ .toolbar label[for="mode-light"], #mode-dark:checked ~ .toolbar label[for="mode-dark"] { background: #e1141a; color: #fff; }
    main { max-width: 1280px; margin: 0 auto; }
    .theme { display: block; }
    .theme-dark { display: none; }
    #mode-dark:checked ~ main .theme-light { display: none; }
    #mode-dark:checked ~ main .theme-dark { display: block; }
    .theme > img { display: block; width: 100%; height: auto; margin: 0 0 12px; }
    .pair { display: flex; gap: 2%; align-items: flex-start; margin: 0 0 12px; }
    .pair img { display: block; width: 49%; height: auto; }
    .link-row { display: flex; justify-content: space-between; gap: 2%; margin: 0 0 12px; }
    .link-row img { display: block; width: 23.5%; height: auto; }
    #mode-dark:checked ~ body { background: #090506; }
    body:has(#mode-dark:checked) { background: #090506; color: #fbf3ec; }
    body:has(#mode-dark:checked) .switch { background: #140a0b; border-color: #2e1a1c; }
    body:has(#mode-dark:checked) .toolbar { color: #fbf3ec; }
    body:has(#mode-dark:checked) .switch label { color: #a98f8b; }
    body:has(#mode-dark:checked) #mode-dark:checked ~ .toolbar label[for="mode-dark"] { color: #fff; }
    @media (max-width: 680px) {
      body { padding: 16px 8px 32px; }
      .toolbar h1 { font-size: 14px; }
      .switch label { padding: 6px 9px; }
      .pair { gap: 2%; }
      .link-row { gap: 1%; }
    }
  </style>
</head>
<body>
  <input type="radio" name="mode" id="mode-light" checked>
  <input type="radio" name="mode" id="mode-dark">
  <header class="toolbar">
    <h1>${config.header.name} / GitHub profile README</h1>
    <div class="switch" role="group" aria-label="Preview color theme">
      <label for="mode-light">Light</label>
      <label for="mode-dark">Dark</label>
    </div>
  </header>
  <main>
    ${previewTheme('light')}
    ${previewTheme('dark')}
  </main>
</body>
</html>`.replace(/[ \t]+$/gm, '');

await fs.writeFile(path.join(directory, 'preview.html'), html);

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.svg': 'image/svg+xml; charset=utf-8',
};
const server = http.createServer(async (request, response) => {
  const pathname = new URL(request.url, 'http://localhost').pathname;
  if (pathname === '/' || pathname === '/preview.html') {
    response.writeHead(200, { 'Content-Type': mimeTypes['.html'] });
    response.end(html);
    return;
  }

  const match = pathname.match(/^\/cards\/([a-z0-9-]+-(?:light|dark)\.svg)$/);
  if (!match || !cardNames.some(name => ['light', 'dark'].some(mode => match[1] === `${name}-${mode}.svg`))) {
    response.writeHead(404);
    response.end('Not found');
    return;
  }

  try {
    const body = await fs.readFile(path.join(directory, 'cards', match[1]));
    response.writeHead(200, { 'Content-Type': mimeTypes['.svg'] });
    response.end(body);
  } catch (error) {
    response.writeHead(error.code === 'ENOENT' ? 404 : 500);
    response.end(error.code === 'ENOENT' ? 'Render the cards first.' : 'Unable to read the card.');
  }
});

const port = Number(process.env.PORT || 4173);
server.listen(port, '127.0.0.1', () => {
  console.log(`Profile preview available at http://127.0.0.1:${port}/`);
});
