// Prints Markdown release notes for a tag, built from the commit messages since the
// previous tag. Usage: node scripts/release-notes.mjs v0.1.5 > notes.md
import { execFileSync } from 'node:child_process';

const tag = process.argv[2];
if (!tag) throw new Error('Usage: node scripts/release-notes.mjs <tag>');

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();

let previousTag = '';
try {
  previousTag = git('describe', '--tags', '--abbrev=0', `${tag}^`);
} catch {
  // First release: no earlier tag, so include the whole history.
}

const range = previousTag ? `${previousTag}..${tag}` : tag;
const subjects = git('log', '--format=%s', '--no-merges', range)
  .split('\n')
  .filter(Boolean)
  // Skip the commits `npm version` makes, e.g. "0.1.4".
  .filter((subject) => !/^v?\d+\.\d+\.\d+$/.test(subject));

const groups = [
  { title: 'Features', pattern: /^feat(\(.+?\))?!?:\s*/i, items: [] },
  { title: 'Fixes', pattern: /^fix(\(.+?\))?!?:\s*/i, items: [] },
  { title: 'Other changes', pattern: /^\w+(\(.+?\))?!?:\s*/, items: [] },
];
const ungrouped = [];

for (const subject of subjects) {
  const group = groups.find(({ pattern }) => pattern.test(subject));
  const text = group ? subject.replace(group.pattern, '') : subject;
  const line = text.charAt(0).toUpperCase() + text.slice(1);
  (group ? group.items : ungrouped).push(line);
}
groups[2].items.push(...ungrouped);

const version = tag.replace(/^v/, '');
const lines = [];

for (const { title, items } of groups) {
  if (!items.length) continue;
  lines.push(`## ${title}`, '', ...items.map((item) => `- ${item}`), '');
}
if (!subjects.length) lines.push('No changes since the previous release.', '');

lines.push(
  '## Install',
  '',
  `- **Chrome / Edge / Brave:** download \`writemate-chrome-${version}.zip\`, unzip it, open \`chrome://extensions\`, turn on Developer mode and click **Load unpacked** on the unzipped folder.`,
  `- **Firefox:** download \`writemate-firefox-${version}.zip\` and load it from \`about:debugging#/runtime/this-firefox\` → **Load Temporary Add-on…** (the build is not signed by Mozilla yet).`,
  '',
);

const repoUrl = process.env.GITHUB_SERVER_URL && process.env.GITHUB_REPOSITORY
  ? `${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}`
  : '';
if (repoUrl) {
  lines.push(previousTag
    ? `**Full Changelog:** ${repoUrl}/compare/${previousTag}...${tag}`
    : `**Full Changelog:** ${repoUrl}/commits/${tag}`);
}

console.log(lines.join('\n'));
