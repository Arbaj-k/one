const { chromium } = require('playwright');
const AxeBuilder = require('@axe-core/playwright').default;
const { spawn } = require('node:child_process');
const assert = require('node:assert/strict');

const server = spawn(process.execPath, ['-e', `
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=process.cwd(),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'};
http.createServer((req,res)=>{let p=decodeURIComponent(new URL(req.url,'http://localhost').pathname);if(p==='/'||p.endsWith('/'))p+='/index.html';p=path.join(root,p.replace(/^\\//,''));if(!p.startsWith(root)){res.writeHead(403).end();return}fs.readFile(p,(e,b)=>{if(e&&(!path.extname(p)||path.basename(p)==='index.html')){fs.readFile(path.join(root,'index.html'),(fallbackError,fallback)=>{if(fallbackError){res.writeHead(404).end('not found');return}res.setHeader('Content-Type','text/html');res.end(fallback.toString().replace('<head>','<head><base href="/">'))});return}if(e){res.writeHead(404).end('not found');return}res.setHeader('Content-Type',mime[path.extname(p)]||'application/octet-stream');res.end(b)})}).listen(4174,'127.0.0.1');
`], { stdio: 'ignore' });

(async () => {
  let browser;
  try {
    await new Promise(resolve => setTimeout(resolve, 600));
    browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    const pageErrors = [];
    page.on('pageerror', error => pageErrors.push(error.message));
    await page.goto('http://127.0.0.1:4174/', { waitUntil: 'domcontentloaded' });
    const welcome = page.locator('#onebuddy-welcome');
    if (await welcome.count()) await welcome.locator('button').click();
    await page.waitForSelector('#page-content');

    // Keyboard-only smoke: Tab must move focus to a real interactive element.
    await page.keyboard.press('Tab');
    const keyboardFocus = await page.evaluate(() => {
      const el = document.activeElement;
      return !!el && el !== document.body && el !== document.documentElement &&
        (el.matches('a,button,input,select,textarea,[tabindex]:not([tabindex="-1"])'));
    });
    assert.ok(keyboardFocus, 'Keyboard Tab must reach a focusable control after entering the workspace.');

    // axe-core checks semantic labels, ARIA relationships, landmarks, contrast and keyboard rules.
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'])
      .analyze();
    const violations = results.violations.map(v => ({
      id: v.id,
      impact: v.impact,
      help: v.help,
      nodes: v.nodes.slice(0, 8).map(n => ({ target: n.target, summary: n.failureSummary }))
    }));
    const blocking = results.violations.filter(v => v.impact === 'critical' || v.impact === 'serious');
    if (violations.length) console.error('Accessibility violations:', JSON.stringify(violations, null, 2));
    assert.equal(blocking.length, 0,
      `Critical/serious accessibility violations found: ${blocking.map(v => v.id).join(', ')}`);
    assert.deepEqual(pageErrors, [], 'Application must not throw browser runtime errors during accessibility smoke.');
    console.log(`Accessibility smoke passed: ${results.passes.length} axe rules passed; ${results.violations.length} non-blocking violations.`);
  } catch (error) {
    console.error(error);
    process.exitCode = 1;
  } finally {
    if (browser) await browser.close();
    server.kill();
  }
})();
