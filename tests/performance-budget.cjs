'use strict';

const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const root = path.resolve(__dirname, '..');
const htmlPath = path.join(root, 'index.html');
assert.ok(fs.existsSync(htmlPath), 'index.html must exist');
const html = fs.readFileSync(htmlPath, 'utf8');

const MAX = {
  html: 30 * 1024,
  appJs: 500 * 1024,
  stylesCss: 250 * 1024,
  kuroCss: 140 * 1024,
  totalJs: 600 * 1024,
  totalCss: 450 * 1024
};
const bytes = file => fs.statSync(file).size;
const localAssets = new Set();
const patterns = [
  /<script\\b[^>]*\\bsrc\\s*=\\s*["']([^"'#]+)["'][^>]*>/gi,
  /<link\\b(?=[^>]*\\brel\\s*=\\s*["'][^"']*stylesheet[^"']*["'])[^>]*\\bhref\\s*=\\s*["']([^"'#]+)["'][^>]*>/gi
];

for (const pattern of patterns) {
  for (const match of html.matchAll(pattern)) {
    const raw = match[1].trim();
    if (/^(?:[a-z]+:)?\\/\\//i.test(raw) || raw.startsWith('data:')) continue;
    const pathname = decodeURIComponent(raw.split('?')[0].split('#')[0]).replace(/^\\.\\//, '');
    if (!pathname) continue;
    const resolved = path.resolve(root, pathname);
    assert.ok(resolved.startsWith(root + path.sep), 'Asset path must stay inside repository: ' + raw);
    assert.ok(fs.existsSync(resolved), 'Local entry asset referenced by index.html is missing: ' + pathname);
    if (/\\.(?:m?js)$/i.test(pathname) || /\\.css$/i.test(pathname)) localAssets.add(pathname);
  }
}

const js = [...localAssets].filter(file => /\\.m?js$/i.test(file));
const css = [...localAssets].filter(file => /\\.css$/i.test(file));
const total = files => files.reduce((sum, file) => sum + bytes(path.join(root, file)), 0);
const kib = value => (value / 1024).toFixed(1) + ' KiB';

assert.ok(bytes(htmlPath) <= MAX.html, 'index.html exceeds 30 KiB budget: ' + kib(bytes(htmlPath)));
if (fs.existsSync(path.join(root, 'app.js'))) assert.ok(bytes(path.join(root, 'app.js')) <= MAX.appJs, 'app.js exceeds 500 KiB budget');
if (fs.existsSync(path.join(root, 'styles.css'))) assert.ok(bytes(path.join(root, 'styles.css')) <= MAX.stylesCss, 'styles.css exceeds 250 KiB budget');
if (fs.existsSync(path.join(root, 'kuro-theme.css'))) assert.ok(bytes(path.join(root, 'kuro-theme.css')) <= MAX.kuroCss, 'kuro-theme.css exceeds 140 KiB budget');
assert.ok(total(js) <= MAX.totalJs, 'Referenced local JS exceeds 600 KiB budget: ' + kib(total(js)));
assert.ok(total(css) <= MAX.totalCss, 'Referenced local CSS exceeds 450 KiB budget: ' + kib(total(css)));

console.log('Phase 7 performance guardrails passed.');
console.log('HTML: ' + kib(bytes(htmlPath)) + '; referenced JS: ' + kib(total(js)) + '; referenced CSS: ' + kib(total(css)));
console.log('Checked ' + js.length + ' local JS and ' + css.length + ' local CSS entry assets.');
