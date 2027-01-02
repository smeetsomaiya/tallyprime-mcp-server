# Usage stats for [smeetsomaiya/tallyprime-mcp-server](https://github.com/smeetsomaiya/tallyprime-mcp-server)

Collected daily from GitHub and npm by a [public workflow](https://github.com/smeetsomaiya/tallyprime-mcp-server/actions/workflows/traffic.yml). Last updated 2027-01-02 (UTC). Don't edit these files by hand.

| | Count |
|---|---:|
| Views, last 14 days | 135 |
| Unique visitors, last 14 days | 38 |
| Clones, last 14 days | 333 |
| Unique cloners, last 14 days | 171 |
| Stars | 2 |
| Forks | 0 |
| Release file downloads, all time | 24 |
| npm downloads recorded | 1007 |

Clones and npm downloads include automated traffic such as bots, mirrors and CI.

## By month

| Month | Views | Clones |
|---|---:|---:|
| 2026-12 | 140 | 355 |

- `views.csv` and `clones.csv`: one row per day (UTC). `uniques` is per day, so adding days together counts returning visitors more than once.
- `totals-14d.csv`: a daily snapshot of the four totals on GitHub's Traffic page, including unique visitors and unique cloners over the previous 14 days.
- `referrers.csv` and `paths.csv`: a daily snapshot of GitHub's top 10 over the previous 14 days. Snapshots overlap, so don't add them together.
- `repo.csv`: a daily snapshot of stars, forks, people watching, and open issues and pull requests.
- `release-downloads.csv`: a daily snapshot of the running download total for each release file.
- `npm-downloads.csv`: npm downloads per day. Days with none, or that npm hasn't counted yet, are left out.
- `npm-versions.csv`: a daily snapshot of npm downloads per version over the previous 7 days.

## Check these files are genuine

GitHub signs every file when the workflow saves it, and the signature is recorded in a public log. To check that a downloaded file is exactly what the workflow produced, use the [GitHub CLI](https://cli.github.com):

```bash
gh attestation verify views.csv --repo smeetsomaiya/tallyprime-mcp-server --signer-workflow smeetsomaiya/tallyprime-mcp-server/.github/workflows/traffic.yml
```

The [commit history](https://github.com/smeetsomaiya/tallyprime-mcp-server/commits/traffic-data) shows every daily update, with a link to the run that made it. Stars, release downloads and recent npm downloads can also be checked against GitHub and [npm](https://www.npmjs.com/package/tallyprime-mcp-server) directly.
