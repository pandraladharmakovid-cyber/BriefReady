/**
 * F39 — Automated WCAG 2.1 Level AA Colour Contrast, DOM Wiring & Citation Coverage Audit.
 *   - Parses css/base.css tokens directly and asserts >= 4.5:1 normal-text contrast
 *     across all 17 foreground/background UI colour combinations.
 *   - Verifies semantic HTML5 landmarks, skip link, ARIA live regions, tablist, and reduced-motion CSS.
 *   - Verifies every DOM element ID referenced in js/* exists in index.html.
 *   - Verifies 100% of citations across all 6 UI sample presets pass live verification.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SAMPLES } from '../js/data/samples.js';
import { analyse } from '../js/engine/pipeline.js';
import { verifyAnalysisLive } from '../js/engine/proof.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const baseCss = readFileSync(join(root, 'css', 'base.css'), 'utf8');
const indexHtml = readFileSync(join(root, 'index.html'), 'utf8');

function extractTokens(css) {
  const map = {};
  const re = /--([a-z0-9-]+)\s*:\s*(#[0-9a-fA-F]{6})\b/g;
  let m;
  while ((m = re.exec(css)) !== null) {
    map[`--${m[1]}`] = m[2].toLowerCase();
  }
  return map;
}

function relativeLuminance(hex) {
  const channels = [1, 3, 5].map((i) => {
    const s = parseInt(hex.slice(i, i + 2), 16) / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrastRatio(fgHex, bgHex) {
  const l1 = relativeLuminance(fgHex);
  const l2 = relativeLuminance(bgHex);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function walkJs(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) walkJs(full, out);
    else if (entry.endsWith('.js')) out.push(full);
  }
  return out;
}

test('WCAG 2.1 AA contrast: all 17 foreground/background UI colour pairs >= 4.5:1', () => {
  const t = extractTokens(baseCss);
  const pairs = [
    ['Body ink on page background', t['--ink'], t['--bg']],
    ['Body ink on white panel', t['--ink'], t['--panel']],
    ['Muted text on white panel', t['--muted'], t['--panel']],
    ['Muted text on page background', t['--muted'], t['--bg']],
    ['Primary button text on accent', t['--accent-ink'], t['--accent']],
    ['Sample chip accent on chip background', t['--accent'], '#f6f8fd'],
    ['Confirmed badge ink on bg', t['--confirmed-ink'], t['--confirmed-bg']],
    ['Unclear badge ink on bg', t['--unclear-ink'], t['--unclear-bg']],
    ['Missing / High-priority badge ink on bg', t['--missing-ink'], t['--missing-bg']],
    ['To-be-confirmed badge ink on bg', t['--tbc-ink'], t['--tbc-bg']],
    ['User-confirmed badge (#1d4ed8 on #e7f0ff)', '#1d4ed8', '#e7f0ff'],
    ['Client-reply badge ink on bg', t['--reply-ink'], t['--reply-bg']],
    ['Contradiction badge ink on bg', t['--conflict-ink'], t['--conflict-bg']],
    ['Original text ink on confirmed mark', t['--ink'], t['--confirmed-mark']],
    ['Original text ink on unclear mark', t['--ink'], t['--unclear-mark']],
    ['Original text ink on vague mark', t['--ink'], t['--vague-mark']],
    ['Original text ink on conflict mark', t['--ink'], t['--conflict-mark']],
  ];

  for (const [label, fg, bg] of pairs) {
    assert.ok(fg && bg, `missing token for ${label}`);
    const ratio = contrastRatio(fg, bg);
    assert.ok(
      ratio >= 4.5,
      `${label} (${fg} on ${bg}) failed WCAG AA: ${ratio.toFixed(2)}:1 < 4.5:1`
    );
  }
});

test('semantic HTML & accessibility landmarks present in index.html', () => {
  assert.match(indexHtml, /<html[^>]*\blang="en"/);
  assert.match(indexHtml, /class="skip-link"/);
  assert.match(indexHtml, /<header\b/);
  assert.match(indexHtml, /<main\b/);
  assert.match(indexHtml, /<footer\b/);
  assert.match(indexHtml, /aria-live="polite"/);
  assert.match(indexHtml, /role="tablist"/);
  assert.match(baseCss, /prefers-reduced-motion:\s*reduce/);
});

test('DOM wiring: every static element ID queried in js/* exists in index.html', () => {
  const htmlIds = new Set([...indexHtml.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
  const dynamicIds = new Set([
    'checklist-progress',
    'scope-followup-input',
    'client-reply-input',
    'h-shared-brief',
  ]);
  const missing = [];
  for (const file of walkJs(join(root, 'js'))) {
    const code = readFileSync(file, 'utf8');
    for (const m of code.matchAll(/(?:\bel|getElementById)\(\s*['"]([^'"]+)['"]\s*\)/g)) {
      const id = m[1];
      if (!htmlIds.has(id) && !dynamicIds.has(id)) {
        missing.push(`${file} -> #${id}`);
      }
    }
  }
  assert.deepEqual(missing, []);
});

for (const sample of SAMPLES) {
  test(`UI sample preset "${sample.id}": passes live citation & guardrail proof`, () => {
    const r = analyse(sample.text);
    const proof = verifyAnalysisLive(r);
    assert.equal(proof.ok, true);
  });
}
