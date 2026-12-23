import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const manifest = JSON.parse(await readFile(new URL('../manifest.json', import.meta.url), 'utf8'));

assert.equal(manifest.manifest_version, 3, 'manifest_version must be 3');
assert.equal(manifest.name, 'WriteMate', 'extension name must be WriteMate');
assert.ok(manifest.permissions.includes('storage'), 'storage permission is required');
assert.ok(manifest.permissions.includes('activeTab'), 'activeTab permission is required');
assert.ok(manifest.permissions.includes('scripting'), 'scripting permission is required');
assert.ok(manifest.content_scripts?.[0]?.matches?.includes('<all_urls>'), 'content script must run on web pages');
assert.ok(manifest.options_ui?.page, 'settings/options page is required');
assert.equal(manifest.icons?.['48'], 'icons/icon-48.png', 'extension icon must use 48px logo asset');
assert.equal(manifest.action?.default_icon?.['48'], 'icons/icon-48.png', 'toolbar icon must use 48px logo asset');
assert.ok(
  manifest.web_accessible_resources?.some((entry) => entry.resources.includes('src/shared/prompts.js')),
  'shared prompt module must be web accessible for content imports'
);
assert.ok(manifest.background?.service_worker, 'background.service_worker is required for Chromium');
assert.ok(manifest.background?.scripts?.includes(manifest.background.service_worker), 'background.scripts is required for Firefox and must match service_worker');
assert.ok(manifest.host_permissions.includes('https://api.anthropic.com/*'), 'Anthropic host permission is required');
assert.ok(manifest.optional_host_permissions?.includes('https://*/*'), 'optional host permissions are required for custom base URLs');

console.log('manifest ok');
