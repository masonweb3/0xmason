import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';

test('styleguide typography rows stay two-column on desktop and stack cleanly on mobile without overflow', () => {
  const css = readFileSync(new URL('../src/app/(frontend)/globals.css', import.meta.url), 'utf8');

  assert.match(css, /\.sg-row\s*\{[^}]*grid-template-columns:\s*200px\s+minmax\(0,\s*1fr\);/);
  assert.match(css, /\.sg-row\s*>\s*\*\s*\{[^}]*min-width:\s*0;[^}]*max-width:\s*100%;[^}]*overflow-wrap:\s*anywhere;/);

  const phoneMediaMatch = css.match(/@media\s*\(max-width:\s*767px\)\s*\{([\s\S]*?)\n\}/);
  assert.ok(phoneMediaMatch, 'expected @media (max-width: 767px) block in globals.css');
  const phoneCss = phoneMediaMatch[1];

  assert.match(phoneCss, /\.sg-row\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\);/);
  assert.match(phoneCss, /\.sg-spacing\s*\{[^}]*flex-wrap:\s*wrap;/);
});
