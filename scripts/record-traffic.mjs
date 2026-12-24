#!/usr/bin/env node
/**
 * Saves this repo's GitHub traffic, stars, release downloads and npm downloads
 * as CSV files, because GitHub only keeps 14 days of traffic. Run daily by .github/workflows/traffic.yml, which
 * stores the files on the traffic-data branch.
 *
 * Usage:
 *   TRAFFIC_TOKEN=... GITHUB_REPOSITORY=owner/repo node scripts/record-traffic.mjs <folder>
 *
 * The token needs read access to the repo's "Administration" permission.
 *
 * Each run merges all 14 days GitHub returns, so a missed run loses nothing
 * as long as another one succeeds within two weeks.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const folder = process.argv[2];
const repo = process.env.GITHUB_REPOSITORY;
const token = process.env.TRAFFIC_TOKEN;

function fail(message) {
  console.error(process.env.GITHUB_ACTIONS ? `::error::${message}` : message);
  process.exit(1);
}

if (!folder || !repo) fail('Usage: GITHUB_REPOSITORY=owner/repo TRAFFIC_TOKEN=... node scripts/record-traffic.mjs <folder>');
if (!token) fail('No token. Add the TRAFFIC_ACTION_TOKEN secret (see docs/development.md, "Traffic stats").');

async function get(path) {
  const response = await fetch(`https://api.github.com/repos/${repo}${path}`, {
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'User-Agent': 'record-traffic',
      'X-GitHub-Api-Version': '2022-11-28',
    },
    signal: AbortSignal.timeout(30_000),
  });
  if (response.ok) return response.json();
  const hint = {
    401: ' The token has expired or was revoked. Create a new one and update the TRAFFIC_ACTION_TOKEN secret.',
    403: ' The token needs "Administration: Read-only" on this repository.',
    404: ' The token can\'t see this repository.',
  }[response.status] ?? '';
  return fail(`GitHub answered ${response.status} for ${path || 'the repository'}.${hint}`);
}

/** npm's stats are a bonus: if they're down, warn and still save the GitHub ones. */
async function getNpm(path) {
  try {
    const response = await fetch(`https://api.npmjs.org/${path}`, { signal: AbortSignal.timeout(30_000) });
    if (!response.ok) throw new Error(`npm answered ${response.status}`);
    return await response.json();
  } catch (error) {
    const message = `Skipped ${path}: ${error.message}`;
    console.warn(process.env.GITHUB_ACTIONS ? `::warning::${message}` : message);
    return null;
  }
}

/** The data lines of a CSV file, without its header. */
function readRows(file) {
  const path = join(folder, file);
  return existsSync(path) ? readFileSync(path, 'utf8').split('\n').slice(1).filter(Boolean) : [];
}

function writeRows(file, header, rows) {
  writeFileSync(join(folder, file), [header, ...rows].join('\n') + '\n');
}

const text = (value) => `"${String(value).replace(/\s+/g, ' ').replaceAll('"', '""')}"`;

/** One row per day. The latest day is still counting, so keep the highest number seen. */
function mergeDaily(file, entries) {
  const days = new Map(
    readRows(file).map((row) => {
      const [date, count, uniques] = row.split(',');
      return [date, { count: Number(count), uniques: Number(uniques) }];
    }),
  );
  for (const { timestamp, count, uniques } of entries) {
    const date = timestamp.slice(0, 10);
    const old = days.get(date) ?? { count: 0, uniques: 0 };
    days.set(date, { count: Math.max(old.count, count), uniques: Math.max(old.uniques, uniques) });
  }
  const sorted = [...days].sort(([a], [b]) => a.localeCompare(b));
  writeRows(file, 'date,count,uniques', sorted.map(([date, d]) => `${date},${d.count},${d.uniques}`));
  return sorted;
}

/** GitHub only gives rolling 14-day totals for these, so keep one snapshot per day. */
function addSnapshot(file, header, rows) {
  const today = new Date().toISOString().slice(0, 10);
  const earlier = readRows(file).filter((row) => !row.startsWith(`${today},`));
  writeRows(file, `snapshot_date,${header}`, [...earlier, ...rows.map((row) => `${today},${row}`)]);
}

// Fetch everything first, so a failure never leaves half-updated files.
const npmName = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).name;
const [[views, clones, referrers, paths, info, releases], npmDays, npmVersions] = await Promise.all([
  Promise.all(
    ['/traffic/views', '/traffic/clones', '/traffic/popular/referrers', '/traffic/popular/paths', '', '/releases?per_page=100'].map(get),
  ),
  getNpm(`downloads/range/last-month/${npmName}`),
  getNpm(`versions/${encodeURIComponent(npmName)}/last-week`),
]);

mkdirSync(folder, { recursive: true });
const viewDays = mergeDaily('views.csv', views.views);
const cloneDays = mergeDaily('clones.csv', clones.clones);
// Unique people over 14 days can't be worked out from the daily numbers, so save GitHub's own totals.
addSnapshot('totals-14d.csv', 'views,unique_visitors,clones,unique_cloners', [
  `${views.count},${views.uniques},${clones.count},${clones.uniques}`,
]);
addSnapshot('referrers.csv', 'referrer,count_14d,uniques_14d', referrers.map((r) => `${text(r.referrer)},${r.count},${r.uniques}`));
addSnapshot('paths.csv', 'path,title,count_14d,uniques_14d', paths.map((p) => `${text(p.path)},${text(p.title)},${p.count},${p.uniques}`));

// subscribers_count is what GitHub's page calls "watching"; watchers_count is a copy of the stars.
addSnapshot('repo.csv', 'stars,forks,watching,open_issues_and_prs', [
  `${info.stargazers_count},${info.forks_count},${info.subscribers_count},${info.open_issues_count}`,
]);
const assets = releases.flatMap((r) => r.assets.map((a) => ({ tag: r.tag_name, name: a.name, count: a.download_count })));
addSnapshot('release-downloads.csv', 'release,file,downloads_total', assets.map((a) => `${text(a.tag)},${text(a.name)},${a.count}`));

if (npmDays) {
  const days = new Map(readRows('npm-downloads.csv').map((row) => row.split(',')).map(([date, n]) => [date, Number(n)]));
  for (const { day, downloads } of npmDays.downloads) {
    // npm reports 0 for days before the first publish and days it hasn't counted yet.
    if (downloads > 0) days.set(day, Math.max(days.get(day) ?? 0, downloads));
  }
  writeRows('npm-downloads.csv', 'date,downloads', [...days].sort(([a], [b]) => a.localeCompare(b)).map((d) => d.join(',')));
}
if (npmVersions) {
  addSnapshot('npm-versions.csv', 'version,downloads_7d', Object.entries(npmVersions.downloads).map(([v, n]) => `${text(v)},${n}`));
}
const npmTotal = readRows('npm-downloads.csv').reduce((sum, row) => sum + Number(row.split(',')[1]), 0);
const releaseTotal = assets.reduce((sum, a) => sum + a.count, 0);

const months = new Map();
for (const [key, days] of [['views', viewDays], ['clones', cloneDays]]) {
  for (const [date, { count }] of days) {
    const month = months.get(date.slice(0, 7)) ?? { views: 0, clones: 0 };
    month[key] += count;
    months.set(date.slice(0, 7), month);
  }
}
writeFileSync(join(folder, 'README.md'), `# Usage stats for [${repo}](https://github.com/${repo})

Collected daily from GitHub and npm by a [public workflow](https://github.com/${repo}/actions/workflows/traffic.yml). Last updated ${new Date().toISOString().slice(0, 10)} (UTC). Don't edit these files by hand.

| | Count |
|---|---:|
| Views, last 14 days | ${views.count} |
| Unique visitors, last 14 days | ${views.uniques} |
| Clones, last 14 days | ${clones.count} |
| Unique cloners, last 14 days | ${clones.uniques} |
| Stars | ${info.stargazers_count} |
| Forks | ${info.forks_count} |
| Release file downloads, all time | ${releaseTotal} |
| npm downloads recorded | ${npmTotal} |

Clones and npm downloads include automated traffic such as bots, mirrors and CI.

## By month

| Month | Views | Clones |
|---|---:|---:|
${[...months].sort(([a], [b]) => b.localeCompare(a)).map(([m, t]) => `| ${m} | ${t.views} | ${t.clones} |`).join('\n')}

- \`views.csv\` and \`clones.csv\`: one row per day (UTC). \`uniques\` is per day, so adding days together counts returning visitors more than once.
- \`totals-14d.csv\`: a daily snapshot of the four totals on GitHub's Traffic page, including unique visitors and unique cloners over the previous 14 days.
- \`referrers.csv\` and \`paths.csv\`: a daily snapshot of GitHub's top 10 over the previous 14 days. Snapshots overlap, so don't add them together.
- \`repo.csv\`: a daily snapshot of stars, forks, people watching, and open issues and pull requests.
- \`release-downloads.csv\`: a daily snapshot of the running download total for each release file.
- \`npm-downloads.csv\`: npm downloads per day. Days with none, or that npm hasn't counted yet, are left out.
- \`npm-versions.csv\`: a daily snapshot of npm downloads per version over the previous 7 days.

## Check these files are genuine

GitHub signs every file when the workflow saves it, and the signature is recorded in a public log. To check that a downloaded file is exactly what the workflow produced, use the [GitHub CLI](https://cli.github.com):

\`\`\`bash
gh attestation verify views.csv --repo ${repo} --signer-workflow ${repo}/.github/workflows/traffic.yml
\`\`\`

The [commit history](https://github.com/${repo}/commits/traffic-data) shows every daily update, with a link to the run that made it. Stars, release downloads and recent npm downloads can also be checked against GitHub and [npm](https://www.npmjs.com/package/${npmName}) directly.
`);

console.log(`Saved ${viewDays.length} days of views and ${cloneDays.length} days of clones.`);
