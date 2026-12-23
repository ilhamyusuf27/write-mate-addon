// Builds a Chromium-ready copy of the extension in dist/chrome.
// The root manifest.json works in both Firefox and Chromium, but Chromium
// warns about Firefox-only keys. This strips them for a clean package.
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const out = new URL('dist/chrome/', root);

await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });

for (const entry of ['background.js', 'content.js', 'icons', 'src']) {
  await cp(new URL(entry, root), new URL(entry, out), { recursive: true });
}

const manifest = JSON.parse(await readFile(new URL('manifest.json', root), 'utf8'));
delete manifest.browser_specific_settings;
manifest.background = { service_worker: manifest.background.service_worker, type: 'module' };

await writeFile(new URL('manifest.json', out), `${JSON.stringify(manifest, null, 2)}\n`);
console.log('Chromium build written to dist/chrome');
