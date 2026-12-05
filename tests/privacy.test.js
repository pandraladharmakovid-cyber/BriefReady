/**
 * F38 — Privacy-first local mode, enforced by test.
 * Scans all shipped JS + index.html for network calls, external URLs,
 * code evaluation, and storage outside the opt-in storage module.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const STORAGE_ALLOWED = join('js', 'utils', 'storage.js');

const FORBIDDEN = [
  { name: 'fetch()', re: /\bfetch\s*\(/ },
  { name: 'XMLHttpRequest', re: /XMLHttpRequest/ },
  { name: 'sendBeacon', re: /sendBeacon/ },
  { name: 'WebSocket', re: /WebSocket\s*\(/ },
  { name: 'external URL (http/https)', re: /https?:\/\/(?!localhost|127\.0\.0\.1)/ },
  { name: 'eval()', re: /\beval\s*\(/ },
  { name: 'new Function()', re: /new\s+Function\s*\(/ },
];

function walk(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      if (entry === 'node_modules' || entry === '.git' || entry === 'uploads') continue;
      walk(full, out);
    } else if (entry.endsWith('.js')) {
      out.push(full);
    }
  }
  return out;
}

const jsFiles = walk(join(root, 'js'));
const htmlFiles = [join(root, 'index.html')];

test('privacy: no network APIs or external URLs in shipped code', () => {
  assert.ok(jsFiles.length >= 30, `expected the full JS tree, found ${jsFiles.length} files`);
  const offenders = [];
  for (const file of [...jsFiles, ...htmlFiles]) {
    const code = readFileSync(file, 'utf8');
    for (const f of FORBIDDEN) {
      if (f.re.test(code)) offenders.push(`${relative(root, file)} → ${f.name}`);
    }
  }
  assert.deepEqual(offenders, [], `privacy violations found:\n${offenders.join('\n')}`);
});

test('privacy: browser storage only inside the opt-in storage module', () => {
  const offenders = [];
  for (const file of jsFiles) {
    const rel = relative(root, file);
    if (rel === STORAGE_ALLOWED) continue;
    const code = readFileSync(file, 'utf8');
    if (/localStorage|sessionStorage|indexedDB/.test(code)) offenders.push(rel);
  }
  assert.deepEqual(offenders, [], `storage used outside opt-in module:\n${offenders.join('\n')}`);
});
