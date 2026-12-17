import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const directory = path.dirname(fileURLToPath(import.meta.url));
const config = JSON.parse(await fs.readFile(path.join(directory, 'config.json'), 'utf8'));
const token = process.env.GITHUB_TOKEN;

if (!token) {
  console.log('GITHUB_TOKEN is not set; skipping GitHub data fetch.');
  process.exit(0);
}

if (!/^[\w-]+$/.test(config.github.username)) {
  throw new Error('config.github.username must be a valid GitHub login.');
}

const now = new Date();
const from = new Date(now);
from.setUTCDate(from.getUTCDate() - 365);

const repositoryFields = `
  nodes {
    name
    description
    url
    stargazerCount
    primaryLanguage { name color }
    languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
      edges { size node { name color } }
    }
  }
  pageInfo { hasNextPage endCursor }
`;

const profileQuery = `
  query Profile($login: String!, $from: DateTime!, $to: DateTime!, $pullRequests: String!, $issues: String!) {
    user(login: $login) {
      login
      name
      avatarUrl
      followers(first: 1) { totalCount }
      repositories(ownerAffiliations: OWNER, privacy: PUBLIC, isFork: false, first: 100, orderBy: { field: UPDATED_AT, direction: DESC }) {
        totalCount
        ${repositoryFields}
      }
      contributionsCollection(from: $from, to: $to) {
        totalCommitContributions
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays { date contributionCount }
          }
        }
      }
    }
    pullRequests: search(query: $pullRequests, type: ISSUE, first: 1) { issueCount }
    issues: search(query: $issues, type: ISSUE, first: 1) { issueCount }
  }
`;

const repositoryPageQuery = `
  query Repositories($login: String!, $cursor: String!) {
    user(login: $login) {
      repositories(ownerAffiliations: OWNER, privacy: PUBLIC, isFork: false, first: 100, after: $cursor, orderBy: { field: UPDATED_AT, direction: DESC }) {
        ${repositoryFields}
      }
    }
  }
`;

async function graphQL(query, variables) {
  const response = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'github-profile-cards',
    },
    body: JSON.stringify({ query, variables }),
  });

  if (!response.ok) {
    throw new Error(`GitHub GraphQL request failed with HTTP ${response.status}.`);
  }

  const payload = await response.json();
  if (payload.errors?.length) {
    throw new Error(`GitHub GraphQL error: ${payload.errors.map(({ message }) => message).join('; ')}`);
  }
  return payload.data;
}

function calculateStreaks(days) {
  const active = days.filter(day => day.contributionCount > 0);
  let longest = { days: 0, startDate: null, endDate: null };
  let start = null;
  let previous = null;

  for (const day of days) {
    if (day.contributionCount === 0) {
      start = null;
      previous = null;
      continue;
    }

    const date = new Date(`${day.date}T00:00:00Z`);
    if (!previous || (date - previous) / 86400000 !== 1) start = day.date;
    previous = date;
    const length = (date - new Date(`${start}T00:00:00Z`)) / 86400000 + 1;
    if (length > longest.days) {
      longest = { days: length, startDate: start, endDate: day.date };
    }
  }

  const current = { days: 0, startDate: null, endDate: null };
  const lastDay = days[days.length - 1];
  const lastContributionDate = active.length ? active[active.length - 1].date : null;
  const yesterday = new Date(now);
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);
  const eligibleEnd = now.toISOString().slice(0, 10);
  const eligiblePrevious = yesterday.toISOString().slice(0, 10);
  let cursor = days.length - 1;

  if (lastDay && lastDay.date === eligibleEnd && lastDay.contributionCount === 0) cursor--;
  if (days[cursor]?.date === eligibleEnd || days[cursor]?.date === eligiblePrevious) {
    for (; cursor >= 0 && days[cursor].contributionCount > 0; cursor--) {
      current.days++;
      current.startDate = days[cursor].date;
      if (!current.endDate) current.endDate = days[cursor].date;
    }
  }

  return { current, longest };
}

async function main() {
  const login = config.github.username;
  const data = await graphQL(profileQuery, {
    login,
    from: from.toISOString(),
    to: now.toISOString(),
    pullRequests: `author:${login} type:pr`,
    issues: `author:${login} type:issue is:issue`,
  });

  const user = data.user;
  if (!user) throw new Error(`GitHub user "${login}" was not found.`);

  const repositories = [...user.repositories.nodes];
  let pageInfo = user.repositories.pageInfo;
  while (pageInfo.hasNextPage) {
    const next = await graphQL(repositoryPageQuery, { login, cursor: pageInfo.endCursor });
    const connection = next.user.repositories;
    repositories.push(...connection.nodes);
    pageInfo = connection.pageInfo;
  }

  const calendar = user.contributionsCollection.contributionCalendar;
  const days = calendar.weeks.flatMap(week => week.contributionDays);
  const languagesByName = new Map();
  for (const repository of repositories) {
    for (const { size, node } of repository.languages.edges) {
      const current = languagesByName.get(node.name) || { name: node.name, bytes: 0, color: node.color };
      current.bytes += size;
      languagesByName.set(node.name, current);
    }
  }

  const { current, longest } = calculateStreaks(days);
  const result = {
    source: 'github',
    fetchedAt: now.toISOString(),
    username: user.login,
    name: user.name || user.login,
    avatarUrl: user.avatarUrl,
    stats: {
      commits: user.contributionsCollection.totalCommitContributions,
      pullRequests: data.pullRequests.issueCount,
      issues: data.issues.issueCount,
      stars: repositories.reduce((sum, repository) => sum + repository.stargazerCount, 0),
      repositories: user.repositories.totalCount,
      followers: user.followers.totalCount,
    },
    contributions: {
      total: calendar.totalContributions,
      days,
      currentStreak: current,
      longestStreak: longest,
    },
    languages: [...languagesByName.values()].sort((a, b) => b.bytes - a.bytes),
    repositories: repositories.map(({ name, description, url, stargazerCount, primaryLanguage }) => ({
      name,
      description,
      url,
      stars: stargazerCount,
      language: primaryLanguage?.name || null,
    })),
  };

  const dataDirectory = path.join(directory, 'data');
  await fs.mkdir(dataDirectory, { recursive: true });
  await fs.writeFile(path.join(dataDirectory, 'github.json'), `${JSON.stringify(result, null, 2)}\n`);
  console.log(`Fetched public GitHub data for ${user.login}.`);
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
