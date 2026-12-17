import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const cardsDir = path.join(__dirname, 'cards');

async function main() {
  const modes = ['light', 'dark'];
  const cards = {};

  for (const mode of modes) {
    const cardFiles = await fs.readdir(cardsDir);
    for (const file of cardFiles) {
      if (file.endsWith(`-${mode}.svg`)) {
        const name = file.replace(`-${mode}.svg`, '');
        const svg = await fs.readFile(path.join(cardsDir, file), 'utf-8');
        cards[name] = cards[name] || {};
        cards[name][mode] = svg;
      }
    }
  }

  const html = generateHTML(cards);
  const previewPath = path.join(__dirname, 'preview.html');
  await fs.writeFile(previewPath, html, 'utf-8');

  console.log('Preview generated at: profile/preview.html');
  console.log('Open this file in a browser to see the cards!');
}

function generateHTML(cards) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>GitHub Profile Cards Preview</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }

    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
      background: #f5f5f5;
      padding: 40px 20px;
    }

    .container {
      max-width: 1280px;
      margin: 0 auto;
    }

    h1 {
      text-align: center;
      margin-bottom: 40px;
      color: #333;
    }

    .mode-toggle {
      text-align: center;
      margin-bottom: 30px;
    }

    .mode-toggle button {
      padding: 10px 20px;
      margin: 0 5px;
      cursor: pointer;
      background: #fff;
      border: 2px solid #ddd;
      border-radius: 5px;
      font-size: 14px;
    }

    .mode-toggle button.active {
      background: #333;
      color: #fff;
      border-color: #333;
    }

    .grid {
      display: grid;
      grid-template-columns: 1fr;
      gap: 20px;
    }

    .card-row {
      display: flex;
      gap: 2%;
      width: 100%;
    }

    .card-row .card {
      width: 49%;
    }

    .card {
      background: #fff;
      padding: 20px;
      border-radius: 12px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.1);
    }

    .card svg {
      display: block;
      width: 100%;
      height: auto;
    }
  </style>
</head>
<body>
  <div class="container">
    <h1>GitHub Profile Cards Preview</h1>

    <div class="mode-toggle">
      <button id="lightBtn" class="active" onclick="setMode('light')">Light Mode</button>
      <button id="darkBtn" onclick="setMode('dark')">Dark Mode</button>
    </div>

    <div class="grid">
      <div class="card-row">
        <div class="card">${cards.header?.light || ''}</div>
        <div class="card">${cards.header?.dark || ''}</div>
      </div>

      <div class="card-row">
        <div class="card">${cards.stats?.light || ''}</div>
        <div class="card">${cards.stats?.dark || ''}</div>
      </div>

      <div class="card-row">
        <div class="card">${cards.languages?.light || ''}</div>
        <div class="card">${cards.languages?.dark || ''}</div>
      </div>

      <div class="card">${cards.about?.light || ''}</div>
      <div class="card">${cards.about?.dark || ''}</div>

      <div class="card">${cards.stack?.light || ''}</div>
      <div class="card">${cards.stack?.dark || ''}</div>

      <div class="card">${cards.streak?.light || ''}</div>
      <div class="card">${cards.streak?.dark || ''}</div>

      <div class="card">${cards.projects?.light || ''}</div>
      <div class="card">${cards.projects?.dark || ''}</div>

      <div class="card">${cards.links?.light || ''}</div>
      <div class="card">${cards.links?.dark || ''}</div>

      <div class="card">${cards.footer?.light || ''}</div>
      <div class="card">${cards.footer?.dark || ''}</div>
    </div>
  </div>

  <script>
    let currentMode = 'light';

    function setMode(mode) {
      currentMode = mode;
      document.querySelectorAll('.card').forEach(card => {
        card.style.display = 'none';
      });

      document.querySelectorAll('.card').forEach((card, index) => {
        if (index === 0) card.style.display = 'block';
        else if (index === 1) card.style.display = 'block';
      });

      document.querySelectorAll('.mode-toggle button').forEach(btn => {
        btn.classList.remove('active');
      });

      document.getElementById(mode + 'Btn').classList.add('active');
    }

    // Show both cards in pairs
    document.querySelectorAll('.card-row .card').forEach(card => {
      card.style.display = 'block';
    });
  </script>
</body>
</html>`;
}

main().catch(console.error);
