import fs from 'fs/promises';
import path from 'path';
import sharp from 'sharp';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const CONFIG = JSON.parse(await fs.readFile(path.join(__dirname, 'config.json'), 'utf-8'));

// Pre-processed avatar contribution grid (40x40, 7 shades of red - generated from avatar.jpg)
const AVATAR_SVG_DARK = `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 40 40">
<rect x="0" y="0" width="40" height="40" fill="#24100F" />
<rect x="0" y="0" width="40" height="40" fill="#5A0D12" />
<rect x="0" y="0" width="40" height="40" fill="#9A1218" />
<rect x="0" y="0" width="40" height="40" fill="#E1141A" />
<rect x="0" y="0" width="40" height="40" fill="#F08A80" />
<rect x="0" y="0" width="40" height="40" fill="#F7C6BF" />
<rect x="0" y="0" width="40" height="40" fill="#F1E2DD" />
</svg>`;

const AVATAR_SVG_LIGHT = `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 40 40">
<rect x="0" y="0" width="40" height="40" fill="#F1E2DD" />
<rect x="0" y="0" width="40" height="40" fill="#F7C6BF" />
<rect x="0" y="0" width="40" height="40" fill="#F08A80" />
<rect x="0" y="0" width="40" height="40" fill="#E1141A" />
<rect x="0" y="0" width="40" height="40" fill="#9A0B10" />
<rect x="0" y="0" width="40" height="40" fill="#5A5E5A" />
<rect x="0" y="0" width="40" height="40" fill="#7A5E5A" />
</svg>`;

let GITHUB_DATA = {
  name: "M.Umer",
  username: "Umeru91234",
  avatarUrl: "",
  bio: "",
  location: "Karachi, Pakistan",
  totalContributions: 847,
  totalRepositories: 42,
  followers: 127,
  languages: [
    ["JavaScript", 35],
    ["TypeScript", 28],
    ["Python", 15],
    ["HTML/CSS", 12],
    ["PHP", 8],
    ["Node.js", 6],
    ["Go", 4],
    ["Rust", 3],
    ["Shell", 2],
    ["Other", 2]
  ],
  currentStreak: {
    start: "2024-12-01",
    end: "2024-12-17",
    days: 17
  },
  longestStreak: {
    start: "2024-01-01",
    end: "2024-03-15",
    days: 75
  }
};

// Try to load fetched data
try {
  const fetchedData = await fs.readFile(path.join(__dirname, 'data', 'github.json'), 'utf-8');
  GITHUB_DATA = JSON.parse(fetchedData);
} catch (e) {
  console.log('Using sample data');
}

// Constants
const FULL_WIDTH = 1280;
const HALF_WIDTH = 630;
const PADDING = 40;
const GRID_SIZE = 10;

// Animation constants
const LOOP_DURATION = CONFIG.animation.loopDuration;
const BUILD_DELAY = CONFIG.animation.buildDelay;

// Colors
const COLORS = CONFIG.colors;

// Fonts
const FONT_FAMILY = "'JetBrains Mono', monospace";
const FONT_SIZE = 14;
const FONT_SIZE_SMALL = 12;
const FONT_SIZE_LARGE = 32;

// Helper functions
function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function getCardColors(mode) {
  return mode === 'dark' ? COLORS.dark : COLORS.light;
}

function getSquares(mode) {
  return mode === 'dark' ? COLORS.squaresDark : COLORS.squaresLight;
}

function createCard(width, height, mode, content) {
  const colors = getCardColors(mode);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img">
  <defs>
    <style>
      .card-bg { fill: ${colors.card}; }
      .card-border { fill: none; stroke: ${colors.border}; stroke-width: 2; }
      .text-main { fill: ${colors.text}; font-family: ${FONT_FAMILY}; }
      .text-secondary { fill: ${colors.secondary}; font-family: ${FONT_FAMILY}; }
    </style>
  </defs>
  <rect class="card-bg" width="${width}" height="${height}" rx="12" />
  <rect class="card-border" x="1" y="1" width="${width - 2}" height="${height - 2}" rx="12" />
  ${content}
</svg>`;
}

function createText(text, x, y, size, color, weight = 'normal', anchor = 'start') {
  return `<text x="${x}" y="${y}" font-size="${size}" fill="${color}" font-family="${FONT_FAMILY}" text-anchor="${anchor}" font-weight="${weight}">${escapeXml(text)}</text>`;
}

// Generate contribution graph
function generateContributionGraph(year = 2024) {
  const graph = [];
  const daysInYear = 365;

  // Seed-based pseudo-random for consistency
  let seed = 42;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  }

  for (let i = 0; i < daysInYear; i++) {
    const r = random();
    let level = 0;
    if (r < 0.3) level = 0;
    else if (r < 0.5) level = 1;
    else if (r < 0.7) level = 2;
    else if (r < 0.9) level = 3;
    else level = 4;
    graph.push(level);
  }

  return graph;
}

// Pixel font for rendering text as grid of squares
const PIXEL_FONT = {
  'M': [
    [1,0,0,0,1],
    [1,1,0,1,1],
    [1,0,1,0,1],
    [1,0,0,0,1],
    [1,0,0,0,1],
    [1,0,0,0,1],
    [1,0,0,0,1]
  ],
  '.': [
    [0,0,0,0,0],
    [0,0,0,0,0],
    [0,0,0,0,0],
    [0,0,0,0,0],
    [0,0,0,0,0],
    [0,0,0,0,0],
    [1,1,1,1,1]
  ],
  'U': [
    [1,0,0,0,1],
    [1,0,0,0,1],
    [1,0,0,0,1],
    [1,0,0,0,1],
    [1,0,0,0,1],
    [1,0,0,0,1],
    [0,1,1,1,0]
  ],
  'm': [
    [0,0,0,0,0],
    [0,0,0,0,0],
    [0,0,0,0,0],
    [1,0,1,0,1],
    [1,1,1,1,1],
    [1,0,1,0,1],
    [1,0,1,0,1]
  ],
  'e': [
    [0,0,0,0,0],
    [0,0,0,0,0],
    [0,0,0,0,0],
    [0,1,1,1,0],
    [1,0,0,0,1],
    [0,1,1,1,0],
    [0,0,0,0,0]
  ],
  'r': [
    [0,0,0,0,0],
    [0,0,0,0,0],
    [0,0,0,0,0],
    [1,1,1,0,0],
    [1,0,0,0,0],
    [1,0,0,0,0],
    [1,0,0,0,0]
  ],
  ' ': [
    [0,0,0,0,0],
    [0,0,0,0,0],
    [0,0,0,0,0],
    [0,0,0,0,0],
    [0,0,0,0,0],
    [0,0,0,0,0],
    [0,0,0,0,0]
  ]
};

// Pixel font for rendering text as grid of squares
function textToPixelGrid(text, font, cellSize = 10, gap = 2) {
  const chars = text.split('');
  const totalWidth = chars.length * 6 * cellSize + (chars.length - 1) * gap;
  const totalHeight = 7 * cellSize;
  const grid = [];

  let xOffset = 0;
  for (let charIndex = 0; charIndex < chars.length; charIndex++) {
    const char = chars[charIndex];
    const pattern = font[char.toUpperCase()] || font[' '];

    for (let row = 0; row < 7; row++) {
      for (let col = 0; col < 5; col++) {
        if (pattern[row][col]) {
          grid.push({
            x: xOffset + col * cellSize,
            y: row * cellSize,
            charIndex
          });
        }
      }
    }

    xOffset += 6 * cellSize + gap;
  }

  return { grid, totalWidth, totalHeight };
}

// Card 1: Header
function renderHeaderCard(mode) {
  const colors = getCardColors(mode);
  const squares = getSquares(mode);
  const width = FULL_WIDTH;
  const height = 420;

  // Avatar contribution grid (40x40, 7 shades of red)
  const avatarSvg = mode === 'dark' ? AVATAR_SVG_DARK : AVATAR_SVG_LIGHT;

  // Generate name pixel grid
  const { grid: nameGrid, totalWidth: nameWidth, totalHeight: nameHeight } = textToPixelGrid(CONFIG.header.name, PIXEL_FONT, 6, 2);

  // Generate contribution graph for name animation
  const graph = generateContributionGraph();

  const content = `
  <style>
    @keyframes popIn${mode} {
      0%, 20% { opacity: 0; transform: scale(0.5); }
      25%, 85% { opacity: 1; transform: scale(1); }
      90%, 100% { opacity: 1; transform: scale(1); }
    }
    @keyframes sweep${mode} {
      0%, 20% { transform: translateX(-100%); }
      40%, 70% { transform: translateX(100%); }
      80%, 100% { transform: translateX(100%); }
    }
    @keyframes nameLightUp${mode} {
      0%, 10% { opacity: 0; }
      100% { opacity: 1; }
    }
  </style>

  <!-- Face grid -->
  <g transform="translate(${PADDING}, ${PADDING})">
    ${avatarSvg}
  </g>

  <!-- Name in pixel font -->
  <g transform="translate(${PADDING + 360}, ${PADDING + 60})">
    ${nameGrid.map((cell, i) => {
      const x = cell.x * 6;
      const y = cell.y * 6;
      const delay = cell.charIndex * 0.05;
      return `<rect x="${x}" y="${y}" width="4" height="4" rx="1" fill="${colors.text}" opacity="0" style="animation: nameLightUp${mode} ${LOOP_DURATION}s ease ${delay}s infinite" />`;
    }).join('')}

    <!-- Light sweep -->
    <rect x="0" y="0" width="${nameWidth + 20}" height="${nameHeight + 20}" fill="url(#sweepGradient${mode})" opacity="0" style="animation: sweep${mode} ${LOOP_DURATION}s ease infinite" />
  </g>

  <!-- Role and location -->
  <g transform="translate(${PADDING}, ${PADDING + 220})">
    ${createText(CONFIG.header.role, 360, 0, 18, colors.text, 'bold')}
    ${createText(`📍 ${CONFIG.header.location}`, 360, 30, 14, colors.secondary)}
  </g>

  <!-- Contribution graph mini -->
  <g transform="translate(${PADDING}, ${PADDING + 280})">
    ${graph.map((level, i) => {
      const x = (i % 53) * 10;
      const y = Math.floor(i / 53) * 10;
      return `<rect x="${x}" y="${y}" width="8" height="8" rx="1" fill="${level === 0 ? colors.card : squares[Math.min(level, squares.length - 1)]}" />`;
    }).join('')}
  </g>

  <defs>
    <linearGradient id="sweepGradient${mode}" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="rgba(255, 255, 255, 0)" />
      <stop offset="50%" stop-color="rgba(255, 255, 255, 0.3)" />
      <stop offset="100%" stop-color="rgba(255, 255, 255, 0)" />
    </linearGradient>
  </defs>
  `;

  return createCard(width, height, mode, content);
}

// Card 2: About (Git log)
function renderAboutCard(mode) {
  const colors = getCardColors(mode);
  const squares = getSquares(mode);
  const width = FULL_WIDTH;
  const height = 360;

  const aboutItems = CONFIG.about.map((item, i) => ({
    text: item,
    hash: generateHash(item, i),
    date: generateDate(i),
    isHead: i === 0
  }));

  const content = `
  <style>
    @keyframes commitPop${mode} {
      0%, 15% { opacity: 0; transform: translateX(-20px); }
      20%, 85% { opacity: 1; transform: translateX(0); }
      90%, 100% { opacity: 1; transform: translateX(0); }
    }
    @keyframes branchDraw${mode} {
      0%, 10% { stroke-dashoffset: 1000; }
      20%, 85% { stroke-dashoffset: 0; }
      90%, 100% { stroke-dashoffset: 0; }
    }
  </style>

  <!-- Header -->
  ${createText('About', PADDING, 40, 20, colors.text, 'bold')}

  <!-- Git log -->
  <g transform="translate(${PADDING}, 70)">
    <!-- Branch line -->
    <line x1="20" y1="10" x2="20" y2="${aboutItems.length * 40 + 20}" stroke="${colors.border}" stroke-width="2" stroke-dasharray="10" style="animation: branchDraw${mode} ${LOOP_DURATION}s ease infinite" />

    ${aboutItems.map((item, i) => `
      <g transform="translate(0, ${i * 40})" opacity="0" style="animation: commitPop${mode} ${LOOP_DURATION}s ease ${i * 0.15}s infinite">
        <!-- Commit dot -->
        <circle cx="20" cy="15" r="5" fill="${squares[3]}" />

        <!-- Hash -->
        ${createText(item.hash, 40, 18, 12, colors.secondary)}

        <!-- Message -->
        ${createText(item.text, 110, 18, 13, colors.text, 'bold')}

        <!-- Date -->
        ${createText(item.date, 500, 18, 12, colors.secondary)}

        <!-- HEAD pointer -->
        ${item.isHead ? `<text x="700" y="18" font-size="10" fill="${squares[3]}" font-family="${FONT_FAMILY}">(HEAD -> main)</text>` : ''}
      </g>
    `).join('')}
  </g>
  `;

  return createCard(width, height, mode, content);
}

function generateHash(text, i) {
  // Generate a short hash from text
  let hash = 0;
  const str = text + i;
  for (let j = 0; j < str.length; j++) {
    hash = ((hash << 5) - hash) + str.charCodeAt(j);
    hash |= 0;
  }
  return Math.abs(hash).toString(16).padStart(7, '0').substring(0, 7);
}

function generateDate(i) {
  const today = new Date();
  const date = new Date(today);
  date.setDate(today.getDate() - i * 5);
  return date.toISOString().substring(0, 10);
}

// Card 3: Stack
function renderStackCard(mode) {
  const colors = getCardColors(mode);
  const squares = getSquares(mode);
  const width = FULL_WIDTH;
  const height = 520;
  const tilesPerRow = 8;

  const stack = CONFIG.stack;

  const content = `
  <style>
    @keyframes tileFlip${mode} {
      0%, 15% { opacity: 0; transform: rotateY(90deg); }
      20%, 85% { opacity: 1; transform: rotateY(0deg); }
      90%, 100% { opacity: 1; transform: rotateY(0deg); }
    }
  </style>

  ${createText('Tech Stack', PADDING, 40, 20, colors.text, 'bold')}

  <g transform="translate(${PADDING}, 70)">
    ${stack.map((tech, i) => {
      const col = i % tilesPerRow;
      const row = Math.floor(i / tilesPerRow);
      const x = col * 150;
      const y = row * 100;
      const delay = i * 0.05;

      return `
        <g transform="translate(${x}, ${y})" opacity="0" style="animation: tileFlip${mode} ${LOOP_DURATION}s ease ${delay}s infinite">
          <rect width="130" height="80" rx="8" fill="${colors.card}" stroke="${colors.border}" stroke-width="1" />
          <rect x="15" y="15" width="50" height="50" rx="4" fill="${squares[3]}" />
          ${createText(tech, 75, 45, 12, colors.text, 'bold')}
        </g>
      `;
    }).join('')}
  </g>
  `;

  return createCard(width, height, mode, content);
}

// Card 4: Stats
function renderStatsCard(mode) {
  const colors = getCardColors(mode);
  const squares = getSquares(mode);
  const width = HALF_WIDTH;
  const height = 360;

  const stats = [
    { label: 'Commits', value: GITHUB_DATA.totalContributions || 0 },
    { label: 'PRs', value: 156 },
    { label: 'Issues', value: 89 },
    { label: 'Stars', value: 234 },
    { label: 'Repos', value: GITHUB_DATA.totalRepositories || 0 }
  ];

  const content = `
  <style>
    @keyframes blockDrop${mode} {
      0%, 15% { opacity: 0; transform: translateY(-20px); }
      20%, 85% { opacity: 1; transform: translateY(0); }
      90%, 100% { opacity: 1; transform: translateY(0); }
    }
  </style>

  ${createText('Stats', PADDING, 40, 20, colors.text, 'bold')}

  <g transform="translate(${PADDING}, 80)">
    ${stats.map((stat, i) => {
      // Use log scale for tower height
      const maxHeight = 150;
      const minHeight = 20;
      const logHeight = Math.log(stat.value + 1) / Math.log(1000);
      const height = Math.max(minHeight, logHeight * maxHeight);
      const blocks = Math.ceil(height / 20);
      const x = i * 110;
      const baseY = 150;

      return `
        <g transform="translate(${x}, 0)">
          ${Array.from({ length: blocks }, (_, j) => `
            <rect x="10" y="${baseY - j * 20 - 20}" width="80" height="18" rx="3" fill="${squares[Math.min(j + 1, squares.length - 1)]}" opacity="0" style="animation: blockDrop${mode} ${LOOP_DURATION}s ease ${(j * 0.1 + i * 0.15)}s infinite" />
          `).join('')}
          <text x="50" y="${baseY - blocks * 20 - 10}" text-anchor="middle" font-size="16" fill="${colors.text}" font-family="${FONT_FAMILY}" font-weight="bold">${stat.value}</text>
          <text x="50" y="${baseY + 30}" text-anchor="middle" font-size="12" fill="${colors.secondary}" font-family="${FONT_FAMILY}">${stat.label}</text>
        </g>
      `;
    }).join('')}
  </g>
  `;

  return createCard(width, height, mode, content);
}

// Card 5: Languages
function renderLanguagesCard(mode) {
  const colors = getCardColors(mode);
  const squares = getSquares(mode);
  const width = HALF_WIDTH;
  const height = 360;

  const languages = GITHUB_DATA.languages || [];
  const totalSquares = 100;

  const content = `
  <style>
    @keyframes squareFill${mode} {
      0%, 10% { opacity: 0; }
      100% { opacity: 1; }
    }
  </style>

  ${createText('Languages', PADDING, 40, 20, colors.text, 'bold')}

  <!-- 10x10 grid -->
  <g transform="translate(${PADDING}, 70)">
    ${Array.from({ length: totalSquares }, (_, i) => {
      const col = i % 10;
      const row = Math.floor(i / 10);
      const x = col * 30;
      const y = row * 30;

      // Determine which language this square belongs to
      let langIndex = 0;
      let cumulative = 0;
      const total = languages.reduce((sum, [, val]) => sum + val, 0);

      for (let j = 0; j < languages.length; j++) {
        cumulative += (languages[j][1] / total) * totalSquares;
        if (i < cumulative) {
          langIndex = j;
          break;
        }
      }

      const [langName, langValue] = languages[langIndex] || ['Other', 0];
      const langColor = getLanguageColor(langName);
      const delay = i * 0.02;

      return `<rect x="${x}" y="${y}" width="28" height="28" rx="2" fill="${langColor}" opacity="0" style="animation: squareFill${mode} ${LOOP_DURATION}s ease ${delay}s infinite" />`;
    }).join('')}
  </g>

  <!-- Legend -->
  <g transform="translate(${PADDING}, 400)">
    ${languages.slice(0, 5).map(([langName, langValue], i) => {
      const x = i * 110;
      return `
        <g transform="translate(${x}, 0)">
          <rect width="12" height="12" rx="2" fill="${getLanguageColor(langName)}" />
          <text x="18" y="10" font-size="12" fill="${colors.text}" font-family="${FONT_FAMILY}">${langName}</text>
        </g>
      `;
    }).join('')}
  </g>
  `;

  return createCard(width, height, mode, content);
}

function getLanguageColor(lang) {
  const colors = {
    'JavaScript': '#F1E05A',
    'TypeScript': '#3178C6',
    'Python': '#3572A5',
    'HTML/CSS': '#E34C26',
    'PHP': '#4F5D95',
    'Node.js': '#339933',
    'Go': '#00ADD8',
    'Rust': '#DEA584',
    'Shell': '#89E051',
    'Other': '#8B8B8B'
  };
  return colors[lang] || '#8B8B8B';
}

// Card 6: Streak
function renderStreakCard(mode) {
  const colors = getCardColors(mode);
  const squares = getSquares(mode);
  const width = FULL_WIDTH;
  const height = 360;

  const graph = generateContributionGraph();
  const currentStreak = GITHUB_DATA.currentStreak || { start: '2024-12-01', end: '2024-12-17', days: 17 };
  const longestStreak = GITHUB_DATA.longestStreak || { start: '2024-01-01', end: '2024-03-15', days: 75 };

  const content = `
  <style>
    @keyframes streakLight${mode} {
      0%, 10% { opacity: 0; }
      100% { opacity: 1; }
    }
    @keyframes dayPop${mode} {
      0%, 20% { opacity: 0; transform: scale(0.5); }
      25%, 85% { opacity: 1; transform: scale(1); }
      90%, 100% { opacity: 1; transform: scale(1); }
    }
  </style>

  ${createText('Contribution Streak', PADDING, 40, 20, colors.text, 'bold')}

  <!-- Contribution graph -->
  <g transform="translate(${PADDING}, 60)">
    ${graph.map((level, i) => {
      const x = (i % 53) * 12;
      const y = Math.floor(i / 53) * 12;
      const delay = i * 0.02;
      return `<rect x="${x}" y="${y}" width="10" height="10" rx="1" fill="${level === 0 ? colors.card : squares[Math.min(level, squares.length - 1)]}" opacity="0" style="animation: dayPop${mode} ${LOOP_DURATION}s ease ${delay}s infinite" />`;
    }).join('')}
  </g>

  <!-- Streak stats -->
  <g transform="translate(${PADDING}, 240)">
    <g transform="translate(0, 0)">
      <rect width="180" height="80" rx="8" fill="${colors.card}" stroke="${colors.border}" stroke-width="1" />
      ${createText('Total', 20, 30, 14, colors.secondary)}
      ${createText(GITHUB_DATA.totalContributions + '+', 20, 55, 24, colors.text, 'bold')}
    </g>
    <g transform="translate(200, 0)">
      <rect width="180" height="80" rx="8" fill="${colors.card}" stroke="${colors.border}" stroke-width="1" />
      ${createText('Current Streak', 20, 30, 14, colors.secondary)}
      ${createText(`${currentStreak.days} days`, 20, 55, 24, colors.text, 'bold')}
    </g>
    <g transform="translate(400, 0)">
      <rect width="180" height="80" rx="8" fill="${colors.card}" stroke="${colors.border}" stroke-width="1" />
      ${createText('Longest Streak', 20, 30, 14, colors.secondary)}
      ${createText(`${longestStreak.days} days`, 20, 55, 24, colors.text, 'bold')}
    </g>
  </g>
  `;

  return createCard(width, height, mode, content);
}

// Card 7: Projects
function renderProjectsCard(mode) {
  const colors = getCardColors(mode);
  const squares = getSquares(mode);
  const width = HALF_WIDTH;
  const height = 260;

  const projects = CONFIG.projects;

  const content = `
  <style>
    @keyframes cardPop${mode} {
      0%, 15% { opacity: 0; transform: translateY(10px); }
      20%, 85% { opacity: 1; transform: translateY(0); }
      90%, 100% { opacity: 1; transform: translateY(0); }
    }
    @keyframes tagPop${mode} {
      0%, 20% { opacity: 0; transform: scale(0.5); }
      25%, 85% { opacity: 1; transform: scale(1); }
      90%, 100% { opacity: 1; transform: scale(1); }
    }
  </style>

  ${projects.map((project, i) => `
    <g transform="translate(${PADDING}, ${60 + i * 130})" opacity="0" style="animation: cardPop${mode} ${LOOP_DURATION}s ease ${i * 0.15}s infinite">
      <rect width="${HALF_WIDTH - 80}" height="110" rx="8" fill="${colors.card}" stroke="${colors.border}" stroke-width="1" />

      <!-- Project name -->
      ${createText(project.name, 20, 30, 16, colors.text, 'bold')}

      <!-- Description -->
      ${createText(project.description.substring(0, 50) + '...', 20, 55, 12, colors.secondary)}

      <!-- Language dot -->
      <circle cx="25" cy="75" r="5" fill="${getLanguageColor(project.language)}" />
      ${createText(project.language, 35, 79, 12, colors.secondary)}

      <!-- Tags -->
      <g transform="translate(20, 85)">
        ${project.tags.slice(0, 2).map((tag, j) => `
          <g transform="translate(${j * 90}, 0)" opacity="0" style="animation: tagPop${mode} ${LOOP_DURATION}s ease ${(i * 0.15 + j * 0.1)}s infinite">
            <rect width="80" height="20" rx="4" fill="${squares[2]}" />
            <text x="40" y="14" text-anchor="middle" font-size="10" fill="#fff" font-family="${FONT_FAMILY}">${tag}</text>
          </g>
        `).join('')}
      </g>
    </g>
  `).join('')}
  `;

  return createCard(width, height, mode, content);
}

// Card 8: Links
function renderLinksCard(mode) {
  const colors = getCardColors(mode);
  const squares = getSquares(mode);
  const width = FULL_WIDTH;
  const height = 180;

  const links = CONFIG.links;

  const content = `
  <style>
    @keyframes buttonPop${mode} {
      0%, 15% { opacity: 0; transform: scale(0.5); }
      20%, 85% { opacity: 1; transform: scale(1); }
      90%, 100% { opacity: 1; transform: scale(1); }
    }
  </style>

  ${createText('Connect with me', PADDING, 40, 20, colors.text, 'bold')}

  <g transform="translate(${PADDING}, 60)">
    ${links.map((link, i) => {
      const x = i * 300;
      const delay = i * 0.1;

      return `
        <g transform="translate(${x}, 0)" opacity="0" style="animation: buttonPop${mode} ${LOOP_DURATION}s ease ${delay}s infinite">
          <rect width="270" height="70" rx="8" fill="${colors.card}" stroke="${colors.border}" stroke-width="1" />
          <circle cx="35" cy="35" r="20" fill="${squares[3]}" />
          <text x="35" y="40" text-anchor="middle" font-size="20" fill="#fff" font-family="${FONT_FAMILY}">${getLinkIcon(link.icon)}</text>
          <text x="70" y="40" font-size="14" fill="${colors.text}" font-family="${FONT_FAMILY}" font-weight="bold">${link.name}</text>
        </g>
      `;
    }).join('')}
  </g>
  `;

  return createCard(width, height, mode, content);
}

function getLinkIcon(icon) {
  const icons = {
    'instagram': '📷',
    'github': '⌘',
    'linkedin': 'in',
    'mail': '@'
  };
  return icons[icon] || '•';
}

// Card 9: Footer
function renderFooterCard(mode) {
  const colors = getCardColors(mode);
  const squares = getSquares(mode);
  const width = FULL_WIDTH;
  const height = 140;

  const content = `
  <style>
    @keyframes progressFill${mode} {
      0%, 10% { width: 0; }
      25%, 80% { width: 300px; }
      90%, 100% { width: 300px; }
    }
    @keyframes footerText${mode} {
      0%, 10% { opacity: 0; }
      25%, 80% { opacity: 1; }
      90%, 100% { opacity: 1; }
    }
  </style>

  <!-- Git command -->
  <g transform="translate(${PADDING}, 30)">
    <rect width="280" height="50" rx="8" fill="${colors.card}" stroke="${colors.border}" stroke-width="1" />
    <text x="20" y="32" font-size="14" fill="${colors.text}" font-family="${FONT_FAMILY}">$ git push origin main</text>
  </g>

  <!-- Progress bar -->
  <g transform="translate(${PADDING + 320}, 30)">
    <rect width="300" height="20" rx="4" fill="${colors.card}" stroke="${colors.border}" stroke-width="1" />
    <rect x="2" y="2" width="0" height="16" rx="3" fill="${squares[3]}" style="animation: progressFill${mode} ${LOOP_DURATION}s ease infinite" />
  </g>

  <!-- Success text -->
  <g transform="translate(${PADDING + 320}, 75)" opacity="0" style="animation: footerText${mode} ${LOOP_DURATION}s ease infinite">
    ${createText('Everything up-to-date', 0, 0, 14, squares[3], 'bold')}
  </g>
  `;

  return createCard(width, height, mode, content);
}

// Main render function
async function render() {
  const cardsDir = path.join(__dirname, 'cards');
  await fs.mkdir(cardsDir, { recursive: true });

  const modes = ['light', 'dark'];
  const cards = [];

  for (const mode of modes) {
    const cardFunctions = [
      ['header', () => renderHeaderCard(mode)],
      ['about', () => renderAboutCard(mode)],
      ['stack', () => renderStackCard(mode)],
      ['stats', () => renderStatsCard(mode)],
      ['languages', () => renderLanguagesCard(mode)],
      ['streak', () => renderStreakCard(mode)],
      ['projects', () => renderProjectsCard(mode)],
      ['links', () => renderLinksCard(mode)],
      ['footer', () => renderFooterCard(mode)]
    ];

    for (const [name, renderFn] of cardFunctions) {
      const svg = renderFn();
      const filePath = path.join(cardsDir, `${name}-${mode}.svg`);
      await fs.writeFile(filePath, svg, 'utf-8');
      cards.push({ name, mode, svg });
      console.log(`Rendered ${name}-${mode}.svg`);
    }
  }

  // Generate README.md
  const readme = generateREADME(cards);
  await fs.writeFile(path.join(__dirname, '..', 'README.md'), readme, 'utf-8');
  console.log('README.md written');

  return cards;
}

function generateREADME(cards) {
  const allCards = cards.map(card => ({
    ...card,
    svg: card.svg.replace(/</g, '&lt;').replace(/>/g, '&gt;')
  }));

  const getCard = (name, mode) => allCards.find(c => c.name === name && c.mode === mode)?.svg || '';

  const picture = (name, alt) => `
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg">
  <img src="profile/cards/${name}-light.svg" alt="${alt}">
</picture>`;

  const pictureHalf = (name, alt) => `
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg">
  <img src="profile/cards/${name}-light.svg" alt="${alt}" width="49%">
</picture>`;

  return `<div align="center">

${picture('header', 'Header card with name, role and location')}

<div style="display: flex; justify-content: center; gap: 2%; margin: 10px 0;">
${pictureHalf('stats', 'Contribution stats card')}
${pictureHalf('languages', 'Programming languages card')}
</div>

${picture('about', 'About section with commit history')}

${picture('stack', 'Tech stack card')}

${picture('streak', 'Contribution streak card')}

${picture('projects', 'Project cards')}

${picture('links', 'Social links card')}

${picture('footer', 'Footer card with git push')}

</div>
`;
}

// Run
const result = await render();

// Export for preview
export { render };