const { chromium } = require('playwright');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const root = process.cwd();
const mime = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'};
const server = http.createServer((req,res)=>{
  let pathname = decodeURIComponent(new URL(req.url,'http://localhost').pathname);
  if(pathname==='/' || pathname.endsWith('/')) pathname += '/index.html';
  const file = path.resolve(root, '.'+pathname);
  if(!file.startsWith(root)){res.writeHead(403).end();return}
  fs.readFile(file,(error,body)=>{
    if(error){res.writeHead(404).end('not found');return}
    res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');
    res.end(body);
  });
});

(async()=>{
 let browser;
 try{
  await new Promise(resolve=>server.listen(4174,'127.0.0.1',resolve));
  browser=await chromium.launch({headless:true});
  const page=await browser.newPage();
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:4174/',{waitUntil:'domcontentloaded'});
  await page.waitForSelector('#page-content');
  await page.locator('.stat-card[data-page="expenses"]').first().click();
  await page.locator('[data-money-tab="split"]').click();

  const form=page.locator('#split-bill-form');
  await form.locator('[name="title"]').fill('Split equal test');
  await form.locator('[name="group"]').fill('Regression group');
  await form.locator('[name="total"]').fill('1000');
  await form.locator('[name="date"]').fill(new Date().toISOString().slice(0,10));
  await form.locator('[name="payer"]').fill('You');
  await form.locator('[name="upiId"]').fill('rahul@upi');
  await form.locator('[name="participants"]').fill('You, Rahul, Aman');
  await form.locator('button[type="submit"]').click();
  await page.getByRole('heading',{name:'Split equal test',exact:true}).waitFor();
  let saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('student-brain-data-v1-guest')||'{}'));
  let bill=saved.splitBills.find(x=>x.title==='Split equal test');
  assert.ok(bill,'Equal split bill must be persisted.');
  assert.equal(bill.participants.length,3);
  assert.deepEqual(bill.participants.map(x=>x.share),[333.34,333.33,333.33]);
  assert.equal(Math.round(bill.participants.reduce((n,x)=>n+x.share,0)*100),100000);
  assert.deepEqual(saved.expenses.filter(x=>x.splitBillId===bill.id).map(x=>[x.person,x.kind,x.amount]).sort(),[['Aman','lent',333.33],['Rahul','lent',333.33]]);

  page.once('dialog',dialog=>dialog.accept('100'));
  await page.locator('[data-action="split-settle"][data-person="Rahul"]').click();
  await page.waitForFunction(()=>{const d=JSON.parse(localStorage.getItem('student-brain-data-v1-guest')||'{}');return d.expenses?.some(x=>x.splitBillId&&x.person==='Rahul'&&x.kind==='lent_repayment'&&Number(x.amount)===100)},null,{timeout:5000});
  saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('student-brain-data-v1-guest')||'{}'));
  assert.ok(saved.expenses.some(x=>x.splitBillId===bill.id&&x.person==='Rahul'&&x.kind==='lent_repayment'&&Number(x.amount)===100));

  await page.locator('[data-money-tab="split"]').click();
  const custom=page.locator('#split-bill-form');
  await custom.locator('[name="title"]').fill('Split custom test');
  await custom.locator('[name="total"]').fill('1000');
  await custom.locator('[name="date"]').fill(new Date().toISOString().slice(0,10));
  await custom.locator('[name="payer"]').fill('Rahul');
  await custom.locator('[name="participants"]').fill('You, Rahul, Aman');
  await custom.locator('input[name="method"][value="custom"]').check();
  await custom.locator('[name="customShares"]').fill('You: 500\nRahul: 300\nAman: 200');
  await custom.locator('button[type="submit"]').click();
  await page.getByRole('heading',{name:'Split custom test',exact:true}).waitFor();
  saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('student-brain-data-v1-guest')||'{}'));
  const customBill=saved.splitBills.find(x=>x.title==='Split custom test');
  assert.ok(customBill);
  assert.deepEqual(Object.fromEntries(customBill.participants.map(x=>[x.name,x.share])),{You:500,Rahul:300,Aman:200});
  assert.ok(saved.expenses.some(x=>x.splitBillId===customBill.id&&x.kind==='borrowed'&&x.person==='Rahul'&&Number(x.amount)===500));

  await page.locator('[data-money-tab="split"]').click();
  const invalid=page.locator('#split-bill-form');
  await invalid.locator('[name="title"]').fill('Invalid split test');
  await invalid.locator('[name="total"]').fill('1000');
  await invalid.locator('[name="date"]').fill(new Date().toISOString().slice(0,10));
  await invalid.locator('[name="payer"]').fill('You');
  await invalid.locator('[name="participants"]').fill('You, Rahul, Aman');
  await invalid.locator('input[name="method"][value="custom"]').check();
  await invalid.locator('[name="customShares"]').fill('You: 400\nRahul: 300\nAman: 200');
  await invalid.locator('button[type="submit"]').click();
  await page.waitForTimeout(250);
  saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('student-brain-data-v1-guest')||'{}'));
  assert.ok(!saved.splitBills.some(x=>x.title==='Invalid split test'));

  await page.evaluate(()=>{window.__splitOpened=[];window.open=(...args)=>{window.__splitOpened.push(args);return null}});
  await page.locator('[data-action="split-share-whatsapp"]').first().click();
  const opened=await page.evaluate(()=>window.__splitOpened);
  assert.ok(opened.length===1&&opened[0][0].startsWith('https://wa.me/?text='));
  assert.deepEqual(errors,[]);
  console.log('Split Bills browser regression passed: equal shares, custom shares, Udhaar integration, partial repayment, invalid totals and WhatsApp UPI validation.');
 }catch(error){console.error(error);process.exitCode=1}
 finally{if(browser)await browser.close();server.close();}
})();