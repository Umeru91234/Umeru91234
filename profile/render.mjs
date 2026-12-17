import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import subsetFont from 'subset-font';
import * as simpleIcons from 'simple-icons';
import { fileURLToPath } from 'node:url';

const directory = path.dirname(fileURLToPath(import.meta.url));
const root = path.dirname(directory);
const config = JSON.parse(await fs.readFile(path.join(directory, 'config.json'), 'utf8'));
const fontPath = path.join(directory, 'node_modules', '@fontsource', 'jetbrains-mono', 'files', 'jetbrains-mono-latin-400-normal.woff2');
const fontBuffer = await fs.readFile(fontPath);
const FULL_WIDTH = 1280;
const HALF_WIDTH = 630;
const LOOP_DURATION = Math.max(10, Math.min(14, config.animation.loopDuration || 12));
const iconBySlug = new Map(
  Object.values(simpleIcons)
    .filter(icon => icon && typeof icon === 'object' && typeof icon.slug === 'string')
    .map(icon => [icon.slug, icon]),
);

const stackIconSlugs = {
  HTML5: 'html5',
  CSS3: 'css3',
  JavaScript: 'javascript',
  TypeScript: 'typescript',
  React: 'react',
  'Next.js': 'nextdotjs',
  'Tailwind CSS': 'tailwindcss',
  'Node.js': 'nodedotjs',
  Express: 'express',
  MongoDB: 'mongodb',
  PostgreSQL: 'postgresql',
  Git: 'git',
  GitHub: 'github',
  'VS Code': 'visualstudiocode',
  Figma: 'figma',
  Docker: 'docker',
};

const languageColors = {
  JavaScript: '#F1E05A',
  TypeScript: '#3178C6',
  Python: '#3572A5',
  'HTML/CSS': '#E34C26',
  PHP: '#4F5D95',
  'Node.js': '#339933',
  Go: '#00ADD8',
  Rust: '#DEA584',
  Shell: '#89E051',
  Other: '#8B8B8B',
};

const pixelGlyphs = Object.fromEntries(Object.entries({
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01111', '10000', '10000', '10111', '10001', '10001', '01111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '10101', '01010'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '10000', '11110', '00001', '00001', '11110'],
  '6': ['01110', '10000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
  '.': ['00000', '00000', '00000', '00000', '00000', '00110', '00110'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  '_': ['00000', '00000', '00000', '00000', '00000', '00000', '11111'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
}).map(([character, rows]) => [character, rows.map(row => [...row].map(pixel => pixel === '1'))]));

function escapeXml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function text(value, x, y, size, color, weight = 400, anchor = 'start', extra = '') {
  return `<text x="${x}" y="${y}" fill="${color}" font-family="JetBrainsMono, monospace" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}" ${extra}>${escapeXml(value)}</text>`;
}

function colorsFor(mode) {
  return {
    ...config.colors[mode],
    squares: config.colors[mode === 'dark' ? 'squaresDark' : 'squaresLight'],
  };
}

function interpolatePalette(colors, steps = 7) {
  const parse = color => color.match(/[a-f\d]{2}/gi).map(value => parseInt(value, 16));
  const points = colors.map(parse);
  return Array.from({ length: steps }, (_, index) => {
    const position = index * (points.length - 1) / (steps - 1);
    const start = Math.floor(position);
    const end = Math.min(points.length - 1, start + 1);
    const amount = position - start;
    return `#${points[start].map((value, channel) =>
      Math.round(value + (points[end][channel] - value) * amount).toString(16).padStart(2, '0'),
    ).join('')}`;
  });
}

function reveal(delay = 0) {
  return `style="animation: reveal ${LOOP_DURATION}s cubic-bezier(.2,.7,.2,1) ${delay.toFixed(3)}s infinite both; transform-box: fill-box; transform-origin: center"`;
}

function flipReveal(delay = 0) {
  return `style="animation: tileflip ${LOOP_DURATION}s cubic-bezier(.2,.7,.2,1) ${delay.toFixed(3)}s infinite both; transform-box: fill-box; transform-origin: center"`;
}

function dropReveal(delay = 0) {
  return `style="animation: blockdrop ${LOOP_DURATION}s cubic-bezier(.2,.7,.2,1) ${delay.toFixed(3)}s infinite both; transform-box: fill-box; transform-origin: center"`;
}

function stagger(index, total, span = 2.8) {
  return total <= 1 ? 0 : (index / (total - 1)) * span;
}

function commonStyle(mode, fontData) {
  const colors = colorsFor(mode);
  return `
    @font-face {
      font-family: JetBrainsMono;
      src: url(data:font/woff2;base64,${fontData}) format('woff2');
      font-style: normal;
      font-weight: 400;
    }
    @keyframes reveal {
      0%, 62% { opacity: 1; transform: scale(1); }
      65%, 69% { opacity: 0; transform: scale(.84); }
      100% { opacity: 1; transform: scale(1); }
    }
    @keyframes tileflip {
      0%, 62% { opacity: 1; transform: perspective(300px) rotateY(0); }
      65%, 69% { opacity: 0; transform: perspective(300px) rotateY(90deg); }
      100% { opacity: 1; transform: perspective(300px) rotateY(0); }
    }
    @keyframes blockdrop {
      0%, 62% { opacity: 1; transform: translateY(0); }
      65%, 69% { opacity: 0; transform: translateY(-14px); }
      100% { opacity: 1; transform: translateY(0); }
    }
    @keyframes sweep {
      0%, 68% { opacity: 0; transform: translateX(-140%); }
      72% { opacity: .48; }
      92%, 100% { opacity: 0; transform: translateX(140%); }
    }
    .card-bg { fill: ${colors.card}; }
    .card-border { fill: none; stroke: ${colors.border}; stroke-width: 2; }
    .muted { fill: ${colors.secondary}; }
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        animation: none !important;
        transform: none !important;
      }
    }
  `;
}

async function createCard(width, height, mode, content) {
  const usedText = [...content.matchAll(/<text\b[^>]*>([\s\S]*?)<\/text>/g)]
    .map(([, value]) => value
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'"))
    .join('') || ' ';
  const subset = await subsetFont(fontBuffer, [...new Set(usedText)].join(''), { targetFormat: 'woff2' });
  const fontData = subset.toString('base64');
  const colors = colorsFor(mode);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img">
    <defs>
      <style>${commonStyle(mode, fontData)}</style>
    </defs>
    <rect class="card-bg" width="${width}" height="${height}" rx="16"/>
    <rect class="card-border" x="1" y="1" width="${width - 2}" height="${height - 2}" rx="15"/>
    ${content}
  </svg>`;
  return svg.replace(/[ \t]+$/gm, '');
}

function dataForPreview() {
  const today = new Date();
  const days = [];
  for (let offset = 364; offset >= 0; offset--) {
    const date = new Date(today);
    date.setUTCDate(date.getUTCDate() - offset);
    const day = {
      date: date.toISOString().slice(0, 10),
      contributionCount: ((offset * 37 + 13) % 17) < 6 ? ((offset * 11) % 5) + 1 : 0,
    };
    if (offset <= 16 || (offset >= 110 && offset <= 184)) day.contributionCount = 1 + (offset % 4);
    days.push(day);
  }
  return {
    source: 'sample',
    stats: { commits: 847, pullRequests: 156, issues: 89, stars: 234, repositories: 42, followers: 127 },
    contributions: {
      total: days.reduce((sum, day) => sum + day.contributionCount, 0),
      days,
      currentStreak: { days: 17, startDate: days.at(-17).date, endDate: days.at(-1).date },
      longestStreak: { days: 75, startDate: days[180].date, endDate: days[254].date },
    },
    languages: [
      { name: 'JavaScript', bytes: 35, color: '#F1E05A' },
      { name: 'TypeScript', bytes: 28, color: '#3178C6' },
      { name: 'Python', bytes: 15, color: '#3572A5' },
      { name: 'HTML/CSS', bytes: 12, color: '#E34C26' },
      { name: 'PHP', bytes: 8, color: '#4F5D95' },
      { name: 'Other', bytes: 2, color: '#8B8B8B' },
    ],
  };
}

async function loadData() {
  try {
    const saved = JSON.parse(await fs.readFile(path.join(directory, 'data', 'github.json'), 'utf8'));
    if (saved.source === 'github') return saved;
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  return dataForPreview();
}

function sampleBadge(mode, x, y) {
  const colors = colorsFor(mode);
  return `<g>
    <rect x="${x}" y="${y - 14}" width="112" height="24" rx="5" fill="${colors.squares[1]}"/>
    ${text('SAMPLE DATA', x + 56, y + 2, 9, colors.text, 700, 'middle')}
  </g>`;
}

function pixelGrid(name, mode, left, top) {
  const colors = colorsFor(mode);
  const graphPalette = colors.squares;
  const foreground = mode === 'dark' ? '#FF5A5E' : '#9A0B10';
  const cell = 10;
  const gap = 3;
  const glyphs = [...name.toUpperCase()].map(character => pixelGlyphs[character] || pixelGlyphs[' ']);
  const width = glyphs.length * 6 - 1;
  const height = 7;
  const background = [];
  const letters = [];
  let column = 0;
  for (let charIndex = 0; charIndex < glyphs.length; charIndex++) {
    for (let row = 0; row < 7; row++) {
      for (let inner = 0; inner < 5; inner++) {
        const x = column + inner;
        const seed = ((x + 7) * 31 + (row + 3) * 17 + charIndex * 13) % 23;
        const level = seed < 8 ? 0 : seed < 13 ? 1 : seed < 17 ? 2 : 3;
        background.push(`<rect x="${left + x * (cell + gap)}" y="${top + row * (cell + gap)}" width="${cell}" height="${cell}" rx="2" fill="${graphPalette[level]}"/>`);
        if (glyphs[charIndex][row][inner]) {
          letters.push(`<rect x="${left + x * (cell + gap)}" y="${top + row * (cell + gap)}" width="${cell}" height="${cell}" rx="2" fill="${foreground}" ${reveal(stagger(x, width, config.animation.buildDelay * width))}/>`);
        }
      }
    }
    column += 6;
  }
  return {
    width: width * (cell + gap) - gap,
    height: height * (cell + gap) - gap,
    background: background.join(''),
    letters: letters.join(''),
  };
}

async function createPortraitCells() {
  const photoPath = path.join(directory, config.header.photo);
  const rotated = await sharp(photoPath).rotate(config.header.photoRotation).jpeg().toBuffer();
  const metadata = await sharp(rotated).metadata();
  const crop = config.header.photoCrop;
  const left = Math.round(metadata.width * crop.left);
  const top = Math.round(metadata.height * crop.top);
  const width = Math.round(metadata.width * crop.width);
  const height = Math.round(metadata.height * crop.height);
  if (left + width > metadata.width || top + height > metadata.height || width < 1 || height < 1) {
    throw new Error('header.photoCrop must describe a non-empty crop inside the source photo.');
  }

  const { data } = await sharp(rotated)
    .extract({ left, top, width, height })
    .resize(40, 40, { fit: 'fill', kernel: sharp.kernel.lanczos3 })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const luminanceValues = Array.from({ length: 1600 }, (_, index) => {
    const red = data[index * 3];
    const green = data[index * 3 + 1];
    const blue = data[index * 3 + 2];
    const luminance = .2126 * red + .7152 * green + .0722 * blue;
    const saturation = Math.max(red, green, blue) - Math.min(red, green, blue);
    return { luminance, empty: luminance > 242 && saturation < 22 };
  });
  const tonalRange = luminanceValues
    .filter(pixel => !pixel.empty)
    .map(pixel => pixel.luminance)
    .sort((a, b) => a - b);
  const low = tonalRange[Math.floor(tonalRange.length * .08)] ?? 0;
  const high = tonalRange[Math.floor(tonalRange.length * .92)] ?? 255;
  return luminanceValues.map(pixel => pixel.empty
    ? null
    : Math.max(0, Math.min(6, Math.round((pixel.luminance - low) / Math.max(1, high - low) * 6))));
}

function portraitMarkup(cells, mode, left, top, size = 7, gap = 1) {
  const palette = mode === 'dark'
    ? interpolatePalette(config.colors.squaresDark)
    : interpolatePalette(config.colors.squaresLight).reverse();
  return cells.map((shade, index) => {
    if (shade === null) return '';
    const x = left + (index % 40) * (size + gap);
    const y = top + Math.floor(index / 40) * (size + gap);
    return `<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="1.2" fill="${palette[shade]}"/>`;
  }).join('');
}

async function writePortraitAsset(cells) {
  const width = 40 * 8;
  const lightCells = portraitMarkup(cells, 'light', 0, 0);
  const darkCells = portraitMarkup(cells, 'dark', 0, 0);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${width}" viewBox="0 0 ${width} ${width}">
    <style>
      .dark { display: none; }
      @media (prefers-color-scheme: dark) { .light { display: none; } .dark { display: inline; } }
    </style>
    <g class="light">${lightCells}</g>
    <g class="dark">${darkCells}</g>
  </svg>`;
  await fs.writeFile(path.join(directory, 'avatar-contribution-40.svg'), svg);
}

function renderHeader(mode, portrait) {
  const colors = colorsFor(mode);
  const graph = pixelGrid(config.header.name, mode, 472, 76);
  const photo = portraitMarkup(portrait, mode, 78, 48, 7, 1);
  const squares = colors.squares;
  const miniGrid = Array.from({ length: 78 }, (_, index) => {
    const x = 472 + (index % 13) * 12;
    const y = 282 + Math.floor(index / 13) * 12;
    const level = ((index * 17 + 7) % 13) < 5 ? 0 : ((index * 9) % 4) + 1;
    return `<rect x="${x}" y="${y}" width="8" height="8" rx="1" fill="${level ? squares[level] : colors.card}"/>`;
  }).join('');

  return createCard(FULL_WIDTH, 420, mode, `
    <g>${photo}</g>
    <rect x="454" y="60" width="${graph.width + 38}" height="${graph.height + 38}" rx="10" fill="${colors.card}" stroke="${colors.border}"/>
    <g>${graph.background}</g>
    <g>${graph.letters}</g>
    <defs>
      <linearGradient id="header-sweep" x1="0" x2="1">
        <stop offset="0" stop-color="#fff" stop-opacity="0"/>
        <stop offset=".5" stop-color="#fff" stop-opacity=".85"/>
        <stop offset="1" stop-color="#fff" stop-opacity="0"/>
      </linearGradient>
    </defs>
    <rect x="454" y="60" width="${graph.width + 38}" height="${graph.height + 38}" fill="url(#header-sweep)" opacity="0" style="animation:sweep ${LOOP_DURATION}s ease-in-out infinite"/>
    ${text(config.header.role, 472, 220, 19, colors.text, 700)}
    <rect x="472" y="243" width="8" height="8" rx="1" fill="${squares[3]}"/>
    ${text(config.header.location, 492, 252, 14, colors.secondary)}
    ${miniGrid}
    ${text('GITHUB PROFILE', 472, 382, 10, colors.secondary, 600, 'start', 'letter-spacing="1.5"')}
    <rect x="77" y="48" width="322" height="322" rx="14" fill="none" stroke="${colors.border}" stroke-width="2"/>
  `);
}

function stableHash(value, index) {
  let hash = 2166136261;
  for (const character of `${value}:${index}`) {
    hash ^= character.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).slice(0, 7).padStart(7, '0');
}

function renderAbout(mode) {
  const colors = colorsFor(mode);
  const dates = ['today', 'this week', 'last month', '2024'];
  const items = config.about.map((message, index) => ({ message, date: dates[index] || 'earlier', hash: stableHash(message, index) }));
  const rowY = index => 106 + index * 49;
  const branchEnd = rowY(items.length - 1);
  return createCard(FULL_WIDTH, 320, mode, `
    ${text('ABOUT / GIT LOG', 52, 48, 16, colors.text, 700)}
    ${text('recent commits', 52, 72, 11, colors.secondary)}
    <path d="M66 91 V${branchEnd}" fill="none" stroke="${colors.squares[3]}" stroke-width="2" stroke-dasharray="${items.length * 48}" stroke-dashoffset="0" style="animation:branch ${LOOP_DURATION}s ease-in-out infinite"/>
    <style>@keyframes branch{0%,62%{stroke-dashoffset:0}65%,69%{stroke-dashoffset:${items.length * 48}}100%{stroke-dashoffset:0}}</style>
    ${items.map((item, index) => `
      <g ${reveal(stagger(index, items.length, 1.1))}>
        <rect x="60" y="${rowY(index) - 6}" width="12" height="12" rx="2" fill="${colors.squares[3]}"/>
        ${text(item.hash, 92, rowY(index) + 5, 11, colors.secondary)}
        ${text(item.message, 178, rowY(index) + 5, 13, colors.text, index === 0 ? 700 : 400)}
        ${text(item.date, 930, rowY(index) + 5, 11, colors.secondary)}
        ${index === 0 ? text('(HEAD -> main)', 1062, rowY(index) + 5, 11, colors.squares[3], 700) : ''}
      </g>`).join('')}
  `);
}

function iconMarkup(slug, left, top, size, fallbackColor) {
  const icon = iconBySlug.get(slug);
  if (!icon) {
    return `<g transform="translate(${left} ${top})" fill="none" stroke="${fallbackColor}" stroke-width="1.8" stroke-linecap="square" stroke-linejoin="round">
      <path d="M3 3h18v18H3zM7 8h10M7 12h10M7 16h6"/>
    </g>`;
  }
  return `<g transform="translate(${left} ${top}) scale(${size / 24})"><path d="${icon.path}" fill="#${icon.hex}"/></g>`;
}

function renderStack(mode) {
  const colors = colorsFor(mode);
  const tools = config.stack.slice(0, 16);
  return createCard(FULL_WIDTH, 264, mode, `
    ${text('TOOLKIT', 52, 48, 16, colors.text, 700)}
    ${text(`${tools.length} tools · 8 per row`, 1228, 48, 11, colors.secondary, 400, 'end')}
    ${tools.map((tool, index) => {
      const column = index % 8;
      const row = Math.floor(index / 8);
      const x = 52 + column * 148;
      const y = 72 + row * 88;
      return `<g ${flipReveal(stagger(index, tools.length, 2.2))}>
        <rect x="${x}" y="${y}" width="136" height="76" rx="8" fill="${colors.card}" stroke="${colors.border}"/>
        <rect x="${x + 10}" y="${y + 10}" width="56" height="56" rx="5" fill="${colors.squares[0]}"/>
        ${iconMarkup(stackIconSlugs[tool], x + 25, y + 25, 26, colors.text)}
        ${text(tool, x + 74, y + 43, 11, colors.text, 600)}
      </g>`;
    }).join('')}
  `);
}

function sampleLabel(mode, x, y) {
  const colors = colorsFor(mode);
  return `<g>
    <rect x="${x}" y="${y - 17}" width="98" height="22" rx="5" fill="${colors.squares[1]}"/>
    ${text('SAMPLE DATA', x + 49, y - 2, 8, colors.text, 700, 'middle')}
  </g>`;
}

function renderStats(mode, data) {
  const colors = colorsFor(mode);
  const stats = [
    ['Commits', data.stats.commits],
    ['PRs', data.stats.pullRequests],
    ['Issues', data.stats.issues],
    ['Stars', data.stats.stars],
    ['Repos', data.stats.repositories],
  ];
  const max = Math.max(1, ...stats.map(([, value]) => value));
  const baseY = 262;
  return createCard(HALF_WIDTH, 330, mode, `
    ${text('ACTIVITY', 30, 42, 16, colors.text, 700)}
    ${data.source === 'sample' ? sampleLabel(mode, 500, 37) : ''}
    <line x1="34" y1="${baseY}" x2="596" y2="${baseY}" stroke="${colors.border}" stroke-width="2"/>
    ${stats.map(([label, rawValue], index) => {
      const value = Number(rawValue) || 0;
      const towerHeight = value === 0 ? 12 : Math.max(22, Math.log1p(value) / Math.log1p(max) * 126);
      const blocks = Math.ceil(towerHeight / 13);
      const x = 48 + index * 111;
      return `<g>
        ${Array.from({ length: blocks }, (_, block) => `<rect x="${x}" y="${baseY - (block + 1) * 13}" width="58" height="10" rx="2" fill="${colors.squares[Math.min(1 + Math.floor(block / 2), 4)]}" ${dropReveal(stagger(block + index * blocks, blocks * stats.length, 2.2))}/>`).join('')}
        ${text(value.toLocaleString('en-US'), x + 29, baseY - towerHeight - 14, 11, colors.text, 700, 'middle')}
        ${text(label, x + 29, 285, 9, colors.secondary, 500, 'middle')}
      </g>`;
    }).join('')}
    ${text('logarithmic scale', 30, 312, 8, colors.secondary)}
  `);
}

function allocateLanguageSquares(languages) {
  const total = languages.reduce((sum, language) => sum + language.bytes, 0);
  if (!total) return [];
  const entries = languages.map(language => {
    const exact = language.bytes / total * 100;
    return { ...language, count: Math.floor(exact), fraction: exact % 1 };
  });
  let remaining = 100 - entries.reduce((sum, language) => sum + language.count, 0);
  for (const language of [...entries].sort((a, b) => b.fraction - a.fraction).slice(0, remaining)) language.count++;
  return entries.flatMap(language => Array.from({ length: language.count }, () => language));
}

function renderLanguages(mode, data) {
  const colors = colorsFor(mode);
  const known = data.languages.map(language => ({
    ...language,
    color: language.color || languageColors[language.name] || colors.squares[3],
  }));
  const selected = known.slice(0, 6);
  const otherBytes = known.slice(6).reduce((sum, language) => sum + language.bytes, 0);
  if (otherBytes) selected.push({ name: 'Other', bytes: otherBytes, color: colors.squares[2] });
  const cells = allocateLanguageSquares(selected);
  const grid = Array.from({ length: 100 }, (_, index) => {
    const x = 32 + (index % 10) * 21;
    const y = 80 + Math.floor(index / 10) * 21;
    const language = cells[index];
    return `<rect x="${x}" y="${y}" width="17" height="17" rx="2" fill="${language?.color || colors.squares[0]}" ${reveal(stagger(index, 100, 2.4))}/>`;
  }).join('');
  const legend = selected.slice(0, 7).map((language, index) => {
    const x = 275 + (index % 2) * 165;
    const y = 97 + Math.floor(index / 2) * 47;
    const total = selected.reduce((sum, item) => sum + item.bytes, 0);
    const percent = total ? Math.round(language.bytes / total * 100) : 0;
    return `<g>
      <rect x="${x}" y="${y - 11}" width="10" height="10" rx="2" fill="${language.color}"/>
      ${text(language.name, x + 18, y - 2, 9, colors.text, 500)}
      ${text(`${percent}%`, x + 145, y - 2, 9, colors.secondary, 500, 'end')}
    </g>`;
  }).join('');

  return createCard(HALF_WIDTH, 330, mode, `
    ${text('LANGUAGES', 30, 42, 16, colors.text, 700)}
    ${data.source === 'sample' ? sampleLabel(mode, 500, 37) : ''}
    <g>${grid}</g>
    ${legend}
    ${text('100 squares · 1% each', 275, 286, 9, colors.secondary)}
  `);
}

function dateLabel(date, sample) {
  if (!date) return sample ? 'sample period' : 'not available';
  return new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

function renderStreak(mode, data) {
  const colors = colorsFor(mode);
  const days = data.contributions.days;
  const first = days.length ? new Date(`${days[0].date}T00:00:00Z`) : new Date();
  first.setUTCDate(first.getUTCDate() - first.getUTCDay());
  const last = days.length ? new Date(`${days[days.length - 1].date}T00:00:00Z`) : first;
  const longest = data.contributions.longestStreak;
  const startLongest = longest.startDate ? new Date(`${longest.startDate}T00:00:00Z`) : null;
  const endLongest = longest.endDate ? new Date(`${longest.endDate}T00:00:00Z`) : null;
  const cells = days.map((day, index) => {
    const date = new Date(`${day.date}T00:00:00Z`);
    const week = Math.floor((date - first) / (7 * 86400000));
    const weekday = date.getUTCDay();
    const x = 54 + week * 13;
    const y = 118 + weekday * 13;
    const isLongest = startLongest && endLongest && date >= startLongest && date <= endLongest;
    const count = day.contributionCount;
    const level = count === 0 ? 0 : count < 2 ? 1 : count < 4 ? 2 : count < 8 ? 3 : 4;
    const fill = isLongest ? colors.squares[4] : (level ? colors.squares[level] : colors.squares[0]);
    return `<rect x="${x}" y="${y}" width="9" height="9" rx="1.5" fill="${fill}" ${reveal(stagger(index, days.length, 3.1))}/>`;
  }).join('');

  const monthLabels = [];
  let previousMonth = -1;
  for (const day of days) {
    const date = new Date(`${day.date}T00:00:00Z`);
    const month = date.getUTCMonth();
    if (month !== previousMonth && date.getUTCDate() <= 7) {
      const week = Math.floor((date - first) / (7 * 86400000));
      monthLabels.push(text(date.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' }), 54 + week * 13, 104, 8, colors.secondary));
      previousMonth = month;
    }
  }

  const current = data.contributions.currentStreak;
  const total = data.contributions.total;
  const sample = data.source === 'sample';
  return createCard(FULL_WIDTH, 300, mode, `
    ${text('CONTRIBUTION STREAK', 52, 46, 16, colors.text, 700)}
    ${text('LAST 12 MONTHS', 52, 73, 9, colors.secondary, 600, 'start', 'letter-spacing="1.3"')}
    ${sample ? sampleLabel(mode, 1114, 42) : ''}
    ${monthLabels.join('')}
    ${cells}
    <rect x="52" y="106" width="700" height="103" rx="7" fill="none" stroke="${colors.border}"/>
    <line x1="786" y1="68" x2="786" y2="252" stroke="${colors.border}" stroke-width="1"/>
    ${text('TOTAL CONTRIBUTIONS', 824, 97, 9, colors.secondary, 600, 'start', 'letter-spacing="1"')}
    ${text(Number(total || 0).toLocaleString('en-US'), 824, 144, 34, colors.text, 700)}
    <rect x="824" y="170" width="174" height="62" rx="8" fill="${colors.card}" stroke="${colors.border}"/>
    ${text('CURRENT STREAK', 840, 194, 8, colors.secondary, 600)}
    ${text(`${current.days} days`, 840, 218, 16, colors.text, 700)}
    ${text(`${dateLabel(current.startDate, sample)} – ${dateLabel(current.endDate, sample)}`, 840, 247, 8, colors.secondary)}
    <rect x="1016" y="170" width="210" height="62" rx="8" fill="${colors.card}" stroke="${colors.border}"/>
    ${text('LONGEST STREAK', 1032, 194, 8, colors.secondary, 600)}
    ${text(`${longest.days} days`, 1032, 218, 16, colors.text, 700)}
    ${text(`${dateLabel(longest.startDate, sample)} – ${dateLabel(longest.endDate, sample)}`, 1032, 247, 8, colors.secondary)}
    <rect x="824" y="270" width="9" height="9" rx="1.5" fill="${colors.squares[0]}"/>
    ${text('contribution day', 839, 278, 8, colors.secondary)}
    <rect x="932" y="270" width="9" height="9" rx="1.5" fill="${colors.squares[4]}"/>
    ${text('longest streak', 947, 278, 8, colors.secondary)}
  `);
}

function renderProjectsHeading(mode) {
  const colors = colorsFor(mode);
  return createCard(FULL_WIDTH, 118, mode, `
    ${text('SELECTED WORK', 52, 46, 16, colors.text, 700)}
    ${text('A few things I have built, shipped, and learned from.', 52, 77, 13, colors.secondary)}
    <g transform="translate(1110 36)">
      ${Array.from({ length: 16 }, (_, index) => {
        const shade = (index * 7) % 5;
        return `<rect x="${(index % 4) * 16}" y="${Math.floor(index / 4) * 16}" width="11" height="11" rx="2" fill="${colors.squares[shade + (shade === 4 ? 0 : 0)]}"/>`;
      }).join('')}
    </g>
  `);
}

function wrapText(value, maxLength, maxLines) {
  const words = value.split(/\s+/);
  const lines = [];
  let line = '';
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (candidate.length > maxLength && line) {
      lines.push(line);
      line = word;
      if (lines.length === maxLines) break;
    } else {
      line = candidate;
    }
  }
  if (lines.length < maxLines && line) lines.push(line);
  const usedWords = lines.join(' ').split(/\s+/).length;
  if (usedWords < words.length) lines[lines.length - 1] = `${lines.at(-1).replace(/[.,;:]$/, '')}…`;
  return lines;
}

function renderProject(project, index, mode) {
  const colors = colorsFor(mode);
  const descriptionLines = wrapText(project.description, 74, 3);
  const tags = project.tags.slice(0, 3);
  let tagX = 28;
  const tagMarkup = tags.map(tag => {
    const width = Math.max(78, Math.min(170, tag.length * 6.2 + 22));
    const markup = `<g ${reveal(stagger(index + tags.indexOf(tag), tags.length + 4, 1.4))}>
      <rect x="${tagX}" y="206" width="${width}" height="22" rx="4" fill="${colors.squares[1]}"/>
      ${text(tag, tagX + width / 2, 221, 8, colors.text, 500, 'middle')}
    </g>`;
    tagX += width + 9;
    return markup;
  }).join('');

  return createCard(HALF_WIDTH, 250, mode, `
    <rect x="1" y="1" width="${HALF_WIDTH - 2}" height="248" rx="15" fill="${colors.card}"/>
    <rect x="20" y="20" width="34" height="34" rx="6" fill="${colors.squares[0]}"/>
    <rect x="30" y="30" width="14" height="14" rx="2" fill="${colors.squares[3]}"/>
    ${text(project.name, 68, 43, 14, colors.text, 700)}
    ${descriptionLines.map((line, lineIndex) => text(line, 28, 91 + lineIndex * 19, 10, colors.secondary)).join('')}
    <rect x="28" y="164" width="9" height="9" rx="2" fill="${languageColors[project.language] || colors.squares[3]}"/>
    ${text(project.language, 45, 173, 9, colors.text, 500)}
    ${text(`REPO 0${index + 1}`, 600, 173, 8, colors.secondary, 500, 'end')}
    ${tagMarkup}
  `);
}

function renderLinksHeading(mode) {
  const colors = colorsFor(mode);
  return createCard(FULL_WIDTH, 104, mode, `
    ${text('LET’S CONNECT', 52, 46, 16, colors.text, 700)}
    ${text('Find me around the web.', 52, 74, 12, colors.secondary)}
    <rect x="1150" y="38" width="10" height="10" rx="2" fill="${colors.squares[1]}"/>
    <rect x="1165" y="38" width="10" height="10" rx="2" fill="${colors.squares[2]}"/>
    <rect x="1180" y="38" width="10" height="10" rx="2" fill="${colors.squares[3]}"/>
    <rect x="1195" y="38" width="10" height="10" rx="2" fill="${colors.squares[4]}"/>
  `);
}

function linkIcon(link) {
  const slug = { instagram: 'instagram', github: 'github', linkedin: 'linkedin' }[link.icon];
  return slug || null;
}

function renderLink(link, index, mode) {
  const colors = colorsFor(mode);
  const width = 295;
  const height = 102;
  const slug = linkIcon(link);
  const icon = slug
    ? iconMarkup(slug, 24, 34, 30, colors.text)
    : `<g transform="translate(25 34)" fill="none" stroke="${colors.text}" stroke-width="1.7" stroke-linecap="square" stroke-linejoin="round">
        <rect x="1" y="4" width="26" height="20" rx="2"/><path d="m2 6 12 9L26 6"/>
      </g>`;
  return createCard(width, height, mode, `
    <rect x="14" y="14" width="${width - 28}" height="${height - 28}" rx="8" fill="${colors.card}" stroke="${colors.border}"/>
    <rect x="24" y="27" width="44" height="44" rx="6" fill="${colors.squares[1]}"/>
    ${icon}
    ${text(link.name, 82, 54, 11, colors.text, 600)}
    ${text(index === 3 ? 'SAY HELLO' : 'OPEN PROFILE', 82, 72, 7, colors.secondary, 500)}
    ${Array.from({ length: 3 }, (_, square) => `<rect x="${width - 54 + square * 8}" y="47" width="5" height="5" rx="1" fill="${colors.squares[square + 2]}"/>`).join('')}
  `);
}

function renderFooter(mode) {
  const colors = colorsFor(mode);
  const squares = Array.from({ length: 34 }, (_, index) => {
    const x = 533 + index * 15;
    return `<rect x="${x}" y="48" width="10" height="10" rx="2" fill="${colors.squares[1 + (index % 4)]}" ${reveal(stagger(index, 34, 3.1))}/>`;
  }).join('');
  return createCard(FULL_WIDTH, 124, mode, `
    <rect x="42" y="34" width="430" height="54" rx="8" fill="${colors.card}" stroke="${colors.border}"/>
    ${text('$ git push origin main', 66, 67, 14, colors.text, 500)}
    ${squares}
    ${text('Everything up-to-date', 1048, 67, 11, colors.squares[3], 600)}
    ${text('END OF LOG', 42, 108, 8, colors.secondary, 500, 'start', 'letter-spacing="1.2"')}
  `);
}

function readmePicture(name, alt, width = '100%', href) {
  const picture = `<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg"><img src="profile/cards/${name}-light.svg" alt="${escapeXml(alt)}" width="${width}"></picture>`;
  return href ? `<a href="${escapeXml(href)}">${picture}</a>` : picture;
}

function generateReadme() {
  const projectRows = [0, 1].map(row => `
<div align="center">${row === 0
    ? readmePicture('project-1', `${config.projects[0].name} project card`, '49%', config.projects[0].url) + readmePicture('project-2', `${config.projects[1].name} project card`, '49%', config.projects[1].url)
    : readmePicture('project-3', `${config.projects[2].name} project card`, '49%', config.projects[2].url) + readmePicture('project-4', `${config.projects[3].name} project card`, '49%', config.projects[3].url)}</div>`).join('\n');
  const socialCards = config.links.map((link, index) =>
    readmePicture(`link-${index + 1}`, `${link.name} profile link`, '23%', link.url),
  ).join('');

  return `<div align="center">

${readmePicture('header', 'Pixel portrait, name, role and location')}

<div align="center">${readmePicture('stats', 'Contribution and repository statistics', '49%')}${readmePicture('languages', 'Programming language distribution', '49%')}</div>

${readmePicture('about', 'Recent activity as a git log')}

${readmePicture('stack', 'Technology stack')}

${readmePicture('streak', 'Year contribution calendar and streaks')}

${readmePicture('projects-heading', 'Selected work')}

${projectRows}

${readmePicture('links-heading', 'Social links')}

<div align="center">${socialCards}</div>

${readmePicture('footer', 'Animated git push footer')}

</div>
`;
}

async function render() {
  if (config.stack.length > 16) throw new Error('config.stack must contain no more than 16 tools.');
  if (config.header.name.length > 8) throw new Error('config.header.name must be no more than 8 characters.');
  const portrait = await createPortraitCells();
  await writePortraitAsset(portrait);
  const data = await loadData();
  const cardsDirectory = path.join(directory, 'cards');
  await fs.mkdir(cardsDirectory, { recursive: true });

  const cards = [];
  const fullCards = [
    ['header', mode => renderHeader(mode, portrait)],
    ['about', renderAbout],
    ['stack', renderStack],
    ['stats', mode => renderStats(mode, data)],
    ['languages', mode => renderLanguages(mode, data)],
    ['streak', mode => renderStreak(mode, data)],
    ['projects-heading', renderProjectsHeading],
    ...config.projects.map((project, index) => [`project-${index + 1}`, mode => renderProject(project, index, mode)]),
    ['links-heading', renderLinksHeading],
    ...config.links.map((link, index) => [`link-${index + 1}`, mode => renderLink(link, index, mode)]),
    ['footer', renderFooter],
  ];

  for (const mode of ['light', 'dark']) {
    for (const [name, renderCard] of fullCards) {
      const svg = await renderCard(mode);
      const filename = `${name}-${mode}.svg`;
      await fs.writeFile(path.join(cardsDirectory, filename), svg);
      cards.push(filename);
      console.log(`Rendered ${filename}`);
    }
  }

  for (const filename of ['projects-light.svg', 'projects-dark.svg', 'links-light.svg', 'links-dark.svg']) {
    await fs.rm(path.join(cardsDirectory, filename), { force: true });
  }
  await fs.writeFile(path.join(root, 'README.md'), generateReadme());
}

await render();
