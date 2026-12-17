import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const CONFIG = JSON.parse(await fs.readFile(path.join(__dirname, 'config.json'), 'utf-8'));

const GITHUB_TOKEN = process.env.GITHUB_TOKEN;

async function fetchGitHubData() {
  if (!GITHUB_TOKEN) {
    console.log('No GITHUB_TOKEN provided. Using sample data.');
    return getSampleData();
  }

  const query = `
    query($username: String!) {
      user(login: $username) {
        name
        login
        avatarUrl
        bio
        location
        twitterUsername
        company
        blog
        email
        websiteUrl
        repositories(first: 20, orderBy: {field: STARGAZERS, direction: DESC}) {
          totalCount
          nodes {
            name
            description
            url
            stargazerCount
            forkCount
            isFork
            languages(first: 10) {
              nodes {
                name
                color
              }
              totalCount
            }
            primaryLanguage {
              name
              color
            }
          }
        }
        contributionsCollection {
          totalContributions
          restrictedContributions
          commitContributions {
            date
            contributions
          }
          pullRequestContributions {
            date
            contributions
          }
          issueContributions {
            date
            contributions
          }
          totalCommitContributions
          longestStreak {
            startDate
            endDate
          }
          currentStreak {
            startDate
            endDate
          }
          totalRepositoriesWithContributions
        }
        followers(first: 10) {
          totalCount
        }
        following(first: 10) {
          totalCount
        }
        socialLinks {
          url
          platform
        }
      }
    }
  `;

  try {
    const response = await fetch('https://api.github.com/graphql', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${GITHUB_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ query, variables: { username: CONFIG.github.username } }),
    });

    if (!response.ok) {
      throw new Error(`GitHub API error: ${response.status}`);
    }

    const data = await response.json();

    if (!data.data?.user) {
      throw new Error('User not found');
    }

    return transformGitHubData(data.data.user);
  } catch (error) {
    console.error('Error fetching GitHub data:', error.message);
    return getSampleData();
  }
}

function transformGitHubData(user) {
  const repos = user.repositories.nodes || [];
  const languageData = {};

  repos.forEach(repo => {
    if (repo.primaryLanguage) {
      const lang = repo.primaryLanguage.name;
      languageData[lang] = (languageData[lang] || 0) + 1;
    }
  });

  const contributions = user.contributionsCollection;
  const commitDates = contributions.commitContributions?.map(c => c.date) || [];
  const prDates = contributions.pullRequestContributions?.map(c => c.date) || [];
  const issueDates = contributions.issueContributions?.map(c => c.date) || [];

  const allDates = [...commitDates, ...prDates, ...issueDates].sort();
  const currentStreak = calculateStreak(allDates);
  const longestStreak = contributions.longestStreak;

  return {
    name: user.name || user.login,
    username: user.login,
    avatarUrl: user.avatarUrl,
    bio: user.bio,
    location: user.location,
    totalContributions: contributions.totalContributions,
    totalRepositories: user.repositories.totalCount,
    followers: user.followers.totalCount,
    languages: Object.entries(languageData).sort((a, b) => b[1] - a[1]).slice(0, 10),
    currentStreak: currentStreak,
    longestStreak: longestStreak,
    socialLinks: user.socialLinks || []
  };
}

function calculateStreak(dates) {
  if (dates.length === 0) return { start: null, end: null, days: 0 };

  const sortedDates = [...new Set(dates)].sort((a, b) => new Date(a) - new Date(b));
  const streak = { start: sortedDates[0], end: sortedDates[sortedDates.length - 1], days: 1 };

  for (let i = 1; i < sortedDates.length; i++) {
    const prev = new Date(sortedDates[i - 1]);
    const curr = new Date(sortedDates[i]);
    const diffDays = Math.floor((curr - prev) / (1000 * 60 * 60 * 24));

    if (diffDays === 1) {
      streak.days++;
      streak.end = curr;
    } else {
      break;
    }
  }

  return streak;
}

function getSampleData() {
  return {
    name: "M.Umer",
    username: "Umeru91234",
    avatarUrl: "https://github.com/Umeru91234.png",
    bio: "I'm working on business solutions\nCloud services and PCAO-F FDE's\nRestaurant waste management system for restaurants\n2024",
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
    },
    socialLinks: []
  };
}

async function main() {
  const data = await fetchGitHubData();

  const dataDir = path.join(__dirname, 'data');
  await fs.mkdir(dataDir, { recursive: true });

  await fs.writeFile(
    path.join(dataDir, 'github.json'),
    JSON.stringify(data, null, 2),
    'utf-8'
  );

  console.log('GitHub data saved to profile/data/github.json');
}

main().catch(console.error);
