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
    const routes = [
      ['Today', 'overview'], ['Tasks', 'tasks'], ['Notes', 'notes'],
      ['Vault', 'vault'], ['Projects', 'projects'], ['Money', 'expenses'],
      ['Integrations', 'integrations'], ['Shared', 'collaboration'],
      ['Ask One', 'ask'], ['Analytics', 'analytics'],
      ['Personal memory', 'memory'], ['Settings', 'settings']
    ];
    const reports = [];
    for (const viewport of [
      { name: 'mobile', width: 390, height: 844 },
      { name: 'desktop', width: 1280, height: 900 }
    ]) {
      const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height } });
      const page = await context.newPage();
      const pageErrors = [];
      page.on('pageerror', error => pageErrors.push(error.message));
      await page.goto('http://127.0.0.1:4174/', { waitUntil: 'domcontentloaded' });
      const welcome = page.locator('#onebuddy-welcome');
      if (await welcome.count()) {
        const close = welcome.locator('button').first();
        if (await close.isVisible()) await close.click();
      }
      await page.waitForSelector('#page-content');

      for (const [label, route] of routes) {
        const nav = page.locator('[data-page="' + route + '"]').first();
        if (!(await nav.count())) throw new Error('Missing navigation control for ' + label);
        const visibleNav = page.locator('[data-page="' + route + '"]:visible').first();
        if (!(await visibleNav.count())) {
          const more = page.locator('[data-action="toggle-more-nav"]').first();
          if (await more.count() && await more.isVisible()) await more.click();
        }
        const target = page.locator('[data-page="' + route + '"]:visible').first();
        if (!(await target.count())) throw new Error('No visible navigation control for ' + label + ' at ' + viewport.name);
        await target.click();
        await page.waitForTimeout(180);
        await page.locator('#page-content').waitFor({ state: 'visible' });
        const results = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'])
          .analyze();
        const violations = results.violations.map(v => ({
          id: v.id, impact: v.impact, help: v.help,
          nodes: v.nodes.slice(0, 6).map(n => ({ target: n.target, summary: n.failureSummary }))
        }));
        reports.push({ viewport: viewport.name, route: label, passes: results.passes.length, violations });
        const blocking = results.violations.filter(v => v.impact === 'critical' || v.impact === 'serious');
        assert.equal(blocking.length, 0,
          label + ' (' + viewport.name + ') has critical/serious accessibility violations: ' +
          blocking.map(v => v.id).join(', '));
        assert.deepEqual(pageErrors, [], label + ' (' + viewport.name + ') triggered browser runtime errors.');
      }
      await context.close();
    }
    const nonBlocking = reports.flatMap(r => r.violations.map(v => ({
      viewport: r.viewport, route: r.route, id: v.id, impact: v.impact, help: v.help, nodes: v.nodes
    })));
    if (nonBlocking.length) console.error('Non-blocking accessibility findings:', JSON.stringify(nonBlocking, null, 2));
    console.log('Workspace accessibility audit passed: ' + reports.length + ' route/viewport combinations; ' +
      reports.reduce((sum, r) => sum + r.passes, 0) + ' axe rule checks passed; ' +
      nonBlocking.length + ' non-blocking route findings.');
  } catch (error) {
    console.error(error);
    process.exitCode = 1;
  } finally {
    if (browser) await browser.close();
    server.kill();
  }
})();
