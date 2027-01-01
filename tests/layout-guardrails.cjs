'use strict';
const { chromium } = require('playwright');
const { spawn } = require('node:child_process');
const assert = require('node:assert/strict');

const server = spawn(process.execPath, ['-e', `
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=process.cwd(),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'};
http.createServer((req,res)=>{let p=decodeURIComponent(new URL(req.url,'http://localhost').pathname);if(p==='/'||p.endsWith('/'))p+='/index.html';p=path.join(root,p.replace(/^\\//,''));if(!p.startsWith(root)){res.writeHead(403).end();return}fs.readFile(p,(e,b)=>{if(e){res.writeHead(404).end('not found');return}res.setHeader('Content-Type',mime[path.extname(p)]||'application/octet-stream');res.end(b)})}).listen(4175,'127.0.0.1');
`], { stdio: 'ignore' });

(async () => {
  let browser;
  try {
    await new Promise(resolve => setTimeout(resolve, 500));
    browser = await chromium.launch({ headless: true });
    const routes = [['Today','overview'],['Tasks','tasks'],['Notes','notes'],['Vault','vault'],['Projects','projects'],['Money','expenses'],['Integrations','integrations'],['Shared','collaboration'],['Ask One','ask'],['Analytics','analytics'],['Personal memory','memory'],['Settings','settings']];
    const failures = [];
    for (const viewport of [{name:'mobile',width:390,height:844},{name:'desktop',width:1280,height:900}]) {
      const context = await browser.newContext({viewport:{width:viewport.width,height:viewport.height}});
      const page = await context.newPage();
      await page.goto('http://127.0.0.1:4175/',{waitUntil:'domcontentloaded'});
      const welcome=page.locator('#onebuddy-welcome');
      if(await welcome.count()) await welcome.locator('button').first().click();
      await page.waitForSelector('#page-content');
      for(const [label,route] of routes) {
        let nav=page.locator('[data-page="'+route+'"]:visible').first();
        if(!(await nav.count())) {
          const more=page.locator('[data-action="toggle-more-nav"]:visible').first();
          if(await more.count()) await more.click();
          nav=page.locator('[data-page="'+route+'"]:visible').first();
        }
        assert.ok(await nav.count(), 'Missing visible navigation: '+label+' ('+viewport.name+')');
        await nav.click();
        await page.waitForTimeout(150);
        const findings=await page.evaluate(()=>{
          const root=document.querySelector('#page-content')||document.body;
          const overflow=document.documentElement.scrollWidth>window.innerWidth+2;
          const clipped=[];
          for(const el of root.querySelectorAll('button,a,[role="button"],input,select,textarea')) {
            const s=getComputedStyle(el),r=el.getBoundingClientRect();
            if(s.display==='none'||s.visibility==='hidden'||r.width===0||r.height===0) continue;
            if(r.left < -2 || r.right > window.innerWidth+2) clipped.push((el.innerText||el.getAttribute('aria-label')||el.tagName).trim().slice(0,70));
            const label=(el.innerText||el.value||el.getAttribute('aria-label')||'').trim();
            if(/^(delete|save|edit|pin|ask ai|cancel|close)$/i.test(label)) {
              const range=document.createRange();range.selectNodeContents(el);
              if(range.getClientRects().length>1) clipped.push('wrapped action: '+label);
            }
          }
          return {overflow,clipped};
        });
        if(findings.overflow||findings.clipped.length) failures.push({viewport:viewport.name,route:label,...findings});
      }
      await context.close();
    }
    assert.deepEqual(failures, [], 'Layout regressions detected: '+JSON.stringify(failures));
    console.log('Site-wide layout guardrails passed: 12 routes x 2 viewports; no horizontal overflow, clipped controls or wrapped short action labels.');
  } catch(error) { console.error(error); process.exitCode=1; }
  finally { if(browser) await browser.close(); server.kill(); }
})();
