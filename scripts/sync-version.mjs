// Runs from the npm "version" hook: copies package.json's version into manifest.json
// so `npm version patch|minor|major` bumps both and tags the commit.
import { readFile, writeFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const { version } = JSON.parse(await readFile(new URL('package.json', root), 'utf8'));
const manifestUrl = new URL('manifest.json', root);
const raw = await readFile(manifestUrl, 'utf8');

const updated = raw.replace(/("version"\s*:\s*")[^"]*(")/, `$1${version}$2`);
if (updated === raw && !raw.includes(`"version": "${version}"`)) {
  throw new Error('Could not find "version" in manifest.json');
}

await writeFile(manifestUrl, updated);
console.log(`manifest.json version set to ${version}`);
