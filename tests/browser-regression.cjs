const { chromium } = require('playwright');
const { spawn } = require('node:child_process');
const assert = require('node:assert/strict');
const server = spawn(process.execPath, ['-e', `
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=process.cwd(),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'};
http.createServer((req,res)=>{let p=decodeURIComponent(new URL(req.url,'http://localhost').pathname);if(p==='/'||p.endsWith('/'))p+='/index.html';p=path.join(root,p.replace(/^\\//,''));if(!p.startsWith(root)){res.writeHead(403).end();return}fs.readFile(p,(e,b)=>{if(e&&(!path.extname(p)||path.basename(p)==='index.html')){fs.readFile(path.join(root,'index.html'),(fallbackError,fallback)=>{if(fallbackError){res.writeHead(404).end('not found');return}res.setHeader('Content-Type','text/html');res.end(fallback.toString().replace('<head>','<head><base href="/">'))});return}if(e){res.writeHead(404).end('not found');return}res.setHeader('Content-Type',mime[path.extname(p)]||'application/octet-stream');res.end(b)})}).listen(4173,'127.0.0.1');
`], { stdio:'ignore' });
(async()=>{
 let browser;
 try{
  await new Promise(resolve=>setTimeout(resolve,600));
  browser=await chromium.launch({headless:true});
  const context=await browser.newContext();
  await context.grantPermissions(['notifications'],{origin:'http://127.0.0.1:4173'});
  const page=await context.newPage();
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
    // Keep this money-command regression deterministic regardless of the CI runner's region.
    localStorage.setItem('one-global-preferences',JSON.stringify({currency:'INR',locale:'en-IN'}));
    window.Tesseract={recognize:async()=>({data:{text:'University library notice. Opening hours Monday to Friday, 9 AM to 5 PM. Contact the library desk for assistance.',confidence:96}})};
    window.pdfjsLib={GlobalWorkerOptions:{},getDocument:()=>({promise:Promise.resolve({numPages:1,getPage:async()=>({getTextContent:async()=>({items:[{str:'University library notice. Opening hours Monday to Friday, 9 AM to 5 PM.',transform:[1,0,0,1,10,100]}]}),cleanup(){}})})})};
  });
  await page.goto('http://127.0.0.1:4173/',{waitUntil:'domcontentloaded'});
  // The first-visit welcome intentionally makes the app inert until the user enters.
  // Dismiss it before testing dashboard controls, as a real user must.
  const welcome=page.locator('#onebuddy-welcome');
  if(await welcome.count()) await welcome.locator('button').click();
  // Resolve the first-visit privacy panel using the least-permissive choice.
  // It lives in a shadow root, so interact with its actual control rather than
  // disabling the overlay or bypassing consent in the test environment.
  const privacyChoices=page.locator('#one-privacy-choices');
  if(await privacyChoices.count()){
    await page.waitForFunction(()=>{
      const host=document.querySelector('#one-privacy-choices');
      return !!host?.shadowRoot?.querySelector('[data-choice="essential"]');
    });
    await page.evaluate(()=>document.querySelector('#one-privacy-choices').shadowRoot.querySelector('[data-choice="essential"]').click());
    await page.waitForFunction(()=>document.querySelector('#one-privacy-choices')?.shadowRoot?.querySelector('.panel')?.hidden===true);
  }
  await page.waitForSelector('#page-content');
  // Exercise the real Quick Capture IndexedDB store, then reload Chromium and
  // read the record back through the production storage API (no storage mocks).
  await page.waitForFunction(()=>!!window.OneLifeTools?.enhance&&!!window.OneLifeTools?.saveCapture&&!!window.OneLifeTools?.loadCaptures);
  const quickCaptureFixture={id:'browser-quick-capture-reload',content:'Quick Capture survives a real browser reload.',created:Date.now()};
  await page.evaluate(async capture=>{window.__initQuickCaptureContext=()=>window.OneLifeTools.enhance({root:document.body,page:'quick-capture-regression',workspaceKey:'student-brain-data-v1-guest',data:{lifeTools:{scratchpad:[],items:[],daily:{}}},persist:async()=>({localSaved:true}),toast(){},render(){},today:()=>new Date().toLocaleDateString('en-CA')});window.__initQuickCaptureContext();await window.OneLifeTools.saveCapture(capture)},quickCaptureFixture);
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForSelector('#page-content');
  await page.waitForFunction(()=>!!window.OneLifeTools?.enhance&&!!window.OneLifeTools?.loadCaptures);
  const recoveredQuickCapture=await page.evaluate(async id=>{
    window.OneLifeTools.enhance({root:document.body,page:'quick-capture-regression',workspaceKey:'student-brain-data-v1-guest',data:{lifeTools:{scratchpad:[],items:[],daily:{}}},persist:async()=>({localSaved:true}),toast(){},render(){},today:()=>new Date().toLocaleDateString('en-CA')});
    const captures=await window.OneLifeTools.loadCaptures();
    return captures.find(item=>item.id===id)||null;
  },quickCaptureFixture.id);
  assert.ok(recoveredQuickCapture,'Quick Capture must be recovered from IndexedDB after a real Chromium page reload.');
  assert.equal(recoveredQuickCapture.content,quickCaptureFixture.content,'Quick Capture content must remain unchanged after reload.');
  assert.equal(recoveredQuickCapture.id,quickCaptureFixture.id,'Quick Capture identity must remain stable after reload.');
  // Exercise the real Quick Capture form when its dedicated IndexedDB is unavailable.
  // The workspace snapshot is the fallback durable path and must survive reload.
  await page.evaluate(()=>{
    Object.defineProperty(window,'indexedDB',{configurable:true,value:undefined});
    const key='student-brain-data-v1-guest';
    const data={lifeTools:{scratchpad:[],items:[],daily:{}}};
    window.__quickCaptureFallbackContext={root:document.body,page:'quick-capture-regression',workspaceKey:key,data,
      persist:async()=>{localStorage.setItem(key,JSON.stringify(data));return {localSaved:true,indexedDbSaved:false}},
      toast(){},render(){},today:()=>new Date().toLocaleDateString('en-CA')};
    window.OneLifeTools.enhance(window.__quickCaptureFallbackContext);
    window.OneLifeTools.openCapture();
  });
  await page.locator('#one-life-tools-modal textarea[name="content"]').fill('Workspace fallback keeps this note after reload.');
  await page.locator('#one-life-tools-modal button[type="submit"]').click();
  // The success handler may rerender the workspace and replace the modal before
  // the status text can be observed. Assert the durable fallback snapshot instead.
  await page.waitForFunction(()=>{
    try{return JSON.parse(localStorage.getItem('student-brain-data-v1-guest')||'{}').lifeTools?.scratchpad?.some(item=>item.content==='Workspace fallback keeps this note after reload.')===true}
    catch(_){return false}
  });
  const fallbackSnapshot=await page.evaluate(()=>JSON.parse(localStorage.getItem('student-brain-data-v1-guest')||'{}'));
  assert.equal(fallbackSnapshot.lifeTools.scratchpad[0].content,'Workspace fallback keeps this note after reload.','Workspace fallback must contain the submitted capture.');
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForSelector('#page-content');
  await page.waitForFunction(()=>!!window.OneLifeTools?.openCapture);
  const recoveredFallback=await page.evaluate(()=>{
    Object.defineProperty(window,'indexedDB',{configurable:true,value:undefined});
    const key='student-brain-data-v1-guest',saved=JSON.parse(localStorage.getItem(key)||'{}');
    const context={root:document.body,page:'quick-capture-regression',workspaceKey:key,data:saved,
      persist:async()=>({localSaved:true,indexedDbSaved:false}),toast(){},render(){},today:()=>new Date().toLocaleDateString('en-CA')};
    window.OneLifeTools.enhance(context);
    window.OneLifeTools.openCapture();
    return context;
  });
  await page.waitForFunction(()=>document.querySelector('#one-life-tools-modal .life-capture-list')?.textContent.includes('Workspace fallback keeps this note after reload'));
  assert.ok(recoveredFallback.data.lifeTools.scratchpad.some(item=>item.content==='Workspace fallback keeps this note after reload.'),'Workspace fallback capture must remain visible after reload when IndexedDB is unavailable.');

  // Simulate a full localStorage quota while leaving the dedicated IndexedDB
  // capture store healthy. The real form must report device-only success and
  // recover the note from IndexedDB after a full page reload.
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForSelector('#page-content');
  await page.waitForFunction(()=>!!window.OneLifeTools?.openCapture&&!!window.OneLifeTools?.loadCaptures);
  const quotaCaptureText='IndexedDB backup survives localStorage quota failure.';
  await page.evaluate(()=>{
    const key='quick-capture-quota-regression';
    const data={lifeTools:{scratchpad:[],items:[],daily:{}}};
    const nativeSetItem=Storage.prototype.setItem;
    Storage.prototype.setItem=function(storageKey,value){
      if(storageKey===key)throw new DOMException('The quota has been exceeded.','QuotaExceededError');
      return nativeSetItem.call(this,storageKey,value);
    };
    window.__quickCaptureQuotaContext={root:document.body,page:'quick-capture-regression',workspaceKey:key,data,
      persist:async()=>{try{localStorage.setItem(key,JSON.stringify(data));return {localSaved:true,indexedDbSaved:false}}
        catch(error){return {localSaved:false,indexedDbSaved:false,error}}},
      toast(){},render(){},today:()=>new Date().toLocaleDateString('en-CA')};
    window.OneLifeTools.enhance(window.__quickCaptureQuotaContext);
    window.OneLifeTools.openCapture();
  });
  await page.locator('#one-life-tools-modal textarea[name="content"]').fill(quotaCaptureText);
  await page.locator('#one-life-tools-modal button[type="submit"]').click();
  await page.waitForFunction(async()=>{
    try{return (await window.OneLifeTools.loadCaptures()).some(item=>item.content==='IndexedDB backup survives localStorage quota failure.')}
    catch(_){return false}
  });
  const quotaSaveStatus=await page.locator('#one-life-tools-modal .life-capture-status').textContent().catch(()=> '');
  assert.match(quotaSaveStatus,/Saved on this device/i,'When localStorage quota is exceeded, the UI must confirm the independent device backup.');
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForSelector('#page-content');
  await page.waitForFunction(()=>!!window.OneLifeTools?.enhance&&!!window.OneLifeTools?.openCapture);
  const quotaRecovered=await page.evaluate(async()=>{
    const key='quick-capture-quota-regression';
    const context={root:document.body,page:'quick-capture-regression',workspaceKey:key,
      data:{lifeTools:{scratchpad:[],items:[],daily:{}}},persist:async()=>({localSaved:false,indexedDbSaved:false}),
      toast(){},render(){},today:()=>new Date().toLocaleDateString('en-CA')};
    window.OneLifeTools.enhance(context);
    window.OneLifeTools.openCapture();
    const captures=await window.OneLifeTools.loadCaptures();
    return captures.some(item=>item.content==='IndexedDB backup survives localStorage quota failure.');
  });
  assert.equal(quotaRecovered,true,'Quick Capture must recover from dedicated IndexedDB after localStorage quota failure and a real reload.');
  // The recovery assertion opens the capture modal; return to the dashboard
  // before exercising unrelated onboarding and navigation controls.
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForSelector('#page-content');

  // Optional onboarding must save a chosen focus and remain available after reload.
  await page.waitForSelector('.one-momentum-goal[data-goal="plan"]',{timeout:10000});
  await page.locator('.one-momentum-goal[data-goal="plan"]').click();
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('student-brain-data-v1-guest')||'{}').engagementPrefs?.goal==='plan');
  assert.ok((await page.locator('.one-momentum-card').innerText()).includes('Plan my day'),'Choosing a focus must render the matching dashboard card.');
  await page.waitForSelector('#up-cmd-btn',{state:'attached',timeout:10000});
  await page.keyboard.press('Control+k');
  await page.waitForSelector('#one-cmd-palette');
  await page.locator('#up-cmd-input').fill('New task');
  assert.ok(await page.locator('.up-cmd-item').count()>0,'Command palette should find the new-task action.');
  await page.keyboard.press('Escape');
  await page.locator('#up-focus-btn').evaluate(button=>button.click());
  await page.locator('[data-upgrade="preset"][data-mins="5"]').click();
  await page.waitForFunction(()=>!!localStorage.getItem('one-focus-timer-v1:student-brain-data-v1-guest'));
  await page.locator('#one-focus-modal [data-upgrade="stop-focus"]').click();
  await page.locator('#one-focus-modal [data-upgrade="close-modal"]').click();
  await page.waitForSelector('#one-focus-modal',{state:'detached'});

  // Today should expose direct, keyboard-accessible quick actions without changing the existing visual shell.
  for (const label of ['Add task','Save note','Log expense','Upload']) {
    assert.equal(await page.locator('.today-quick-grid button').filter({hasText:label}).count(),1,'Today quick action must be visible: '+label);
  }
  // Click the dashboard quick actions and save through their real forms.
  await page.locator('.today-quick-grid button[data-action="new-task"]').click();
  let quickForm=page.locator('#edit-form');
  await quickForm.locator('[name="title"]').fill('Dashboard quick action task');
  await quickForm.locator('button[type="submit"]').click();
  await quickForm.waitFor({state:'detached',timeout:10000});
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('student-brain-data-v1-guest')||'{}').tasks?.some(t=>t.title==='Dashboard quick action task'));
  await page.locator('.today-quick-grid button[data-action="new-expense"]').click();
  quickForm=page.locator('#edit-form');
  await quickForm.locator('[name="description"]').fill('Dashboard quick action expense');
  await quickForm.locator('[name="amount"]').fill('35');
  await quickForm.locator('[name="date"]').fill(new Date().toISOString().slice(0,10));
  await quickForm.locator('button[type="submit"]').click();
  await quickForm.waitFor({state:'detached',timeout:10000});
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('student-brain-data-v1-guest')||'{}').expenses?.some(e=>e.description==='Dashboard quick action expense'));
  await page.locator('.today-quick-grid button[data-action="new-note"]').click();
  quickForm=page.locator('#edit-form');
  await quickForm.locator('[name="title"]').fill('Dashboard quick action note');
  await quickForm.locator('[name="content"]').fill('Saved directly from the dashboard.');
  await quickForm.locator('button[type="submit"]').click();
  await quickForm.waitFor({state:'detached',timeout:10000});
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('student-brain-data-v1-guest')||'{}').notes?.some(n=>n.title==='Dashboard quick action note'));
  // Verify the three dashboard quick-create records survive an actual Chromium reload.
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForSelector('#page-content');
  const quickActionsAfterReload=await page.evaluate(()=>JSON.parse(localStorage.getItem('student-brain-data-v1-guest')||'{}'));
  assert.ok(quickActionsAfterReload.tasks?.some(t=>t.title==='Dashboard quick action task'),'Dashboard-created task must persist after a real browser reload.');
  assert.ok(quickActionsAfterReload.expenses?.some(e=>e.description==='Dashboard quick action expense'&&Number(e.amount)===35),'Dashboard-created Money record must persist after a real browser reload.');
  assert.ok(quickActionsAfterReload.notes?.some(n=>n.title==='Dashboard quick action note'&&n.content==='Saved directly from the dashboard.'),'Dashboard-created note must persist after a real browser reload.');
  await page.evaluate(()=>{
    const shifted=new Date(Date.now()-2*60*1000);
    const date=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(shifted);
    const parts=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(shifted).filter(x=>x.type!=='literal').map(x=>[x.type,x.value]));
    const reminder={id:'browser-reminder-regression',title:'Browser notification regression',category:'Briefing',taskType:'reminder',isReminder:true,due:date,reminderTime:parts.hour+':'+parts.minute,repeatRule:'daily',priority:'Medium',done:false,created:Date.now(),updated:Date.now()};
    const overdueDate=new Date(Date.now()-3*24*60*60*1000);
    const overdueDay=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(overdueDate);
    const splitId='browser-attention-split';
    const overdueTask={id:'browser-overdue-task',title:'Overdue attention task',due:overdueDay,done:false,created:Date.now(),updated:Date.now()};
    const overdueLoan={id:'browser-overdue-loan',person:'Meera',description:'Old loan',kind:'lent',amount:450,date:overdueDay,dueDate:overdueDay};
    const splitLedger={id:'browser-split-ledger',person:'Rahul',description:'Trip dinner share',kind:'lent',amount:300,date:date,splitBillId:splitId};
    const splitBill={id:splitId,title:'Browser trip dinner',payer:'You',date,createdAt:Date.now(),total:600,participants:[{name:'You',share:300},{name:'Rahul',share:300}],method:'equal'};
    const existing=JSON.parse(localStorage.getItem('student-brain-data-v1-guest')||'{}');
    const completedTask={id:'browser-completed-task',title:'Completed this week',done:true,completedAt:Date.now(),created:Date.now()-1000,updated:Date.now()};
    localStorage.setItem('student-brain-data-v1-guest',JSON.stringify({schemaVersion:4,engagementPrefs:existing.engagementPrefs,notes:[],tasks:[reminder,overdueTask,completedTask],projects:[],expenses:[overdueLoan,splitLedger],splitBills:[splitBill],messages:[],studySessions:[],documents:[],memories:[],notifications:[]}));
  });
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForSelector('#page-content');
  await page.waitForSelector('.one-momentum-card');
  const focusText=await page.locator('.one-momentum-card').innerText();
  assert.ok(focusText.includes('Plan my day'),'Saved onboarding focus must survive a reload.');
  assert.ok(focusText.includes('1 tasks completed'),'Progress must count completed work from the current week.');
  assert.ok(focusText.includes('1 completed today'),'Dashboard must show completed-today progress.');
  assert.ok(focusText.includes('Overdue attention task'),'The chosen focus should surface a relevant next task.');
  await page.locator('.one-momentum-primary').click();
  await page.waitForSelector('.up-habits-card',{timeout:10000});
  await page.locator('.back-home-icon').click();
  assert.ok(await page.locator('#page-content').innerText().then(t=>t.includes('Good to see you again')));
  const attentionText=(await Promise.all([page.locator('.today-up-next[aria-label]').innerText(),page.locator('.today-up-next').innerText(),page.locator('.today-followups').innerText()])).join(' ');
  for (const label of ["Today's priorities",'Overdue attention task','Udhaar & repayments','Meera','450']) {
    assert.ok(attentionText.includes(label),'Today dashboard should surface '+label);
  }
  // Routine notifications also use the same Asia/Kolkata clock, independent of browser timezone.
  await page.evaluate(()=>{
    const shifted=new Date(Date.now()-2*60*1000);
    const parts=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(shifted).filter(x=>x.type!=='literal').map(x=>[x.type,x.value]));
    const routine={id:'browser-routine-regression',title:'Browser daily routine',repeatRule:'daily',time:parts.hour+':'+parts.minute,created:Date.now()};
    const key='student-brain-data-v1-guest',data=JSON.parse(localStorage.getItem(key)||'{}');
    data.routines=[routine];localStorage.setItem(key,JSON.stringify(data));
  });
  // Reload so the app's in-memory workspace rehydrates the routine fixture from localStorage.
  await page.evaluate(()=>navigator.serviceWorker.ready);
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForSelector('#page-content');
  // Real Chromium notification path: the due reminder must surface through the active service worker.
  await page.waitForFunction(async()=>{
    try{const reg=await navigator.serviceWorker.ready;const items=await reg.getNotifications();return items.some(n=>n.title==='One · Routine reminder'&&n.body.includes('Browser daily routine'))}catch{return false}
  },null,{timeout:15000});
  await page.waitForFunction(async()=>{
    try{const reg=await navigator.serviceWorker.ready;const items=await reg.getNotifications();return items.some(n=>n.title==='One · Task reminder'&&n.body.includes('Browser notification regression'))}catch{return false}
  },null,{timeout:15000});
  // Exercise task creation through the actual planner UI and verify persistence.
  await page.locator('.kuro-nav button[data-page="tasks"]').click();
  await page.locator('.up-habits-card').waitFor({timeout:10000});
  await page.locator('#up-habit-name').fill('Browser habit regression');
  await page.locator('[data-upgrade-form="add-habit"] button[type="submit"]').click();
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('student-brain-data-v1-guest')||'{}').habits?.some(h=>h.name==='Browser habit regression'));

  await page.locator('[data-action="new-task"]').first().click();
  const taskForm=page.locator('#edit-form');
  await taskForm.locator('[name="title"]').fill('Browser regression task');
  await taskForm.locator('[name="due"]').fill(new Date().getFullYear()+'-'+String(new Date().getMonth()+1).padStart(2,'0')+'-'+String(new Date().getDate()).padStart(2,'0'));
  await taskForm.locator('#up-sub-input').fill('Prepare assignment outline');
  await taskForm.locator('#up-sub-add-btn').click();
  await taskForm.locator('button[type="submit"]').click();
  // Saving closes the modal; verify the persisted model directly rather than
  // assuming the task appears in the current Today/Upcoming filtered view.
  await taskForm.waitFor({state:'detached',timeout:10000});
  await page.waitForFunction(()=>{try{return JSON.parse(localStorage.getItem('student-brain-data-v1-guest')||'{}').tasks?.some(t=>t.title==='Browser regression task')}catch{return false}},null,{timeout:10000});
  let saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('student-brain-data-v1-guest')));
  assert.ok(saved.tasks.some(t=>t.title==='Browser regression task'),'Task UI save must persist to workspace storage.');
  assert.ok(saved.tasks.find(t=>t.title==='Browser regression task')?.subtasks?.some(s=>s.text==='Prepare assignment outline'),'Task subtasks must persist with the task.');

  // Exercise the image OCR and PDF text-extraction paths with deterministic browser test adapters.
  await page.locator('button[data-page="vault"]').first().click();
  await page.locator('#document-upload').setInputFiles({name:'browser-ocr.png',mimeType:'image/png',buffer:Buffer.from('fake-png-fixture')});
  const imageForm=page.locator('#edit-form');
  await imageForm.locator('[name="name"]').fill('Browser OCR image');
  await imageForm.locator('.modal-save-button').click();
  await page.getByRole('heading',{name:'Browser OCR image',exact:true}).waitFor({timeout:15000});
  let documents=await page.evaluate(()=>JSON.parse(localStorage.getItem('student-brain-data-v1-guest')).documents);
  assert.ok(documents.some(d=>d.name==='Browser OCR image'&&d.originalName==='browser-ocr.png'&&d.mimeType==='image/png'&&d.extractedText.includes('University library notice')&&d.ocrStatus==='complete'),'Image upload must OCR text and save it with the normalized MIME type.');
  await page.locator('#document-upload').setInputFiles({name:'browser-text.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4 fake fixture')});
  const pdfForm=page.locator('#edit-form');
  await pdfForm.locator('[name="name"]').fill('Browser OCR PDF');
  await pdfForm.locator('.modal-save-button').click();
  await page.getByRole('heading',{name:'Browser OCR PDF',exact:true}).waitFor({timeout:15000});
  documents=await page.evaluate(()=>JSON.parse(localStorage.getItem('student-brain-data-v1-guest')).documents);
  assert.ok(documents.some(d=>d.name==='Browser OCR PDF'&&d.originalName==='browser-text.pdf'&&d.mimeType==='application/pdf'&&d.extractedText.includes('University library notice')&&d.ocrStatus==='complete'),'PDF upload must extract text and save its MIME type.');

  // Return home before using the dashboard shortcut for Money & Udhaar.
  await page.locator('.back-home-icon').click();
  // Exercise Money & Udhaar create form and verify the amount/category record.
  await page.locator('.kuro-nav button[data-page="expenses"]').click();
  await page.locator('[data-action="new-expense"]').first().click();
  const expenseForm=page.locator('#edit-form');
  await expenseForm.locator('[name="description"]').fill('Browser regression expense');
  await expenseForm.locator('[name="amount"]').fill('125');
  await expenseForm.locator('[name="date"]').fill(new Date().toISOString().slice(0,10));
  await expenseForm.locator('button[type="submit"]').click();
  await page.getByText('Browser regression expense',{exact:true}).waitFor();
  saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('student-brain-data-v1-guest')));
  assert.ok(saved.expenses.some(e=>e.description==='Browser regression expense'&&Number(e.amount)===125),'Expense UI save must persist its description and amount.');
  // Verify slash-command expense routing through Ask One end-to-end (no AI dependency).
  await page.locator('button[data-page="ask"]').first().click();
  const askInput=page.locator('#chat-input');
  // Simple greetings must be answered locally without sending the full workspace to Gemini.
  await askInput.fill('hii');
  await page.locator('#chat-form button[type="submit"]').click();
  await page.waitForFunction(()=>{
    try{return JSON.parse(localStorage.getItem('student-brain-data-v1-guest')||'{}').messages?.some(m=>m.role==='assistant'&&/How can I help you today/i.test(m.content||''))}
    catch{return false}
  },null,{timeout:5000});
  const greetingReply=await page.evaluate(()=>{
    const messages=JSON.parse(localStorage.getItem('student-brain-data-v1-guest')||'{}').messages||[];
    return [...messages].reverse().find(m=>m.role==='assistant'&&/How can I help you today/i.test(m.content||''))?.content||'';
  });
  assert.match(greetingReply,/How can I help you today/i,'Ask One should answer a simple greeting without invoking AI context retrieval.');
  await askInput.fill('/expense add 50 rupees in expense');
  await page.locator('#chat-form button[type="submit"]').click();
  // Verify the persisted reply after submitting through the real Ask One form.
  await page.waitForFunction(()=>{
    try{return JSON.parse(localStorage.getItem('student-brain-data-v1-guest')||'{}').messages?.some(m=>m.role==='assistant'&&/confirm expense\/income/i.test(m.content||''))}
    catch{return false}
  },null,{timeout:15000});
  const expenseReply=await page.evaluate(()=>{
    const messages=JSON.parse(localStorage.getItem('student-brain-data-v1-guest')||'{}').messages||[];
    return [...messages].reverse().find(m=>m.role==='assistant'&&/confirm expense\/income/i.test(m.content||''))?.content||'';
  });
  assert.match(expenseReply,/₹\s*50/i,'Ask One must confirm the requested ₹50 expense.');
  await page.locator('[data-action="confirm-pending-action"]').last().click();
  await page.waitForFunction(()=>{try{return JSON.parse(localStorage.getItem('student-brain-data-v1-guest')||'{}').expenses?.some(e=>Number(e.amount)===50&&e.kind==='expense')}catch{return false}},null,{timeout:10000});
  saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('student-brain-data-v1-guest')));
  assert.ok(saved.expenses.some(e=>Number(e.amount)===50&&e.kind==='expense'&&e.description==='Other'),'Ask One slash expense command should save a normal expense without person name.');

  // Return home before opening the Notes dashboard shortcut.
  await page.locator('.back-home-icon').click();
  // Exercise Knowledge note creation and ensure saved text survives a reload.
  await page.locator('.kuro-nav button[data-page="notes"]').click();
  await page.locator('[data-action="new-note"]').first().click();
  const noteForm=page.locator('#edit-form');
  await noteForm.locator('[name="title"]').fill('Browser regression knowledge');
  await noteForm.locator('[name="content"]').fill('A reliable browser regression fixture.');
  await noteForm.locator('button[type="submit"]').click();
  await page.getByText('Browser regression knowledge',{exact:true}).waitFor();
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForSelector('#page-content');
  saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('student-brain-data-v1-guest')));
  assert.ok(saved.notes.some(n=>n.title==='Browser regression knowledge'&&n.content.includes('reliable browser')),'Knowledge note must persist across reload.');

  // Restore reliability: successful restore keeps a pre-restore recovery snapshot.
  await page.evaluate(()=>{history.pushState({sbPage:'backup'},'',location.href);window.dispatchEvent(new PopStateEvent('popstate',{state:{sbPage:'backup'}}));});
  await page.locator('#restore-file').waitFor();
  const makeBackup=(title)=>JSON.stringify({app:'Student Brain',backupVersion:1,exportedAt:new Date().toISOString(),data:{notes:[{id:'restore-fixture',title,content:'Restore reliability fixture.'}],tasks:[]}});
  await page.locator('#restore-file').setInputFiles({name:'restore-success.json',mimeType:'application/json',buffer:Buffer.from(makeBackup('Restored workspace fixture'))});
  await page.once('dialog',dialog=>dialog.accept());
  await page.locator('[data-action="restore-data"]').click();
  await page.waitForFunction(()=>{try{return JSON.parse(localStorage.getItem('student-brain-data-v1-guest')||'{}').notes?.some(n=>n.title==='Restored workspace fixture')}catch{return false}},null,{timeout:10000});
  let restoreState=await page.evaluate(()=>{
    const key='student-brain-data-v1-guest';
    return {current:JSON.parse(localStorage.getItem(key)||'{}'),snapshot:JSON.parse(localStorage.getItem(key+'-pre-restore')||'{}')};
  });
  assert.ok(restoreState.current.notes.some(n=>n.title==='Restored workspace fixture'),'Successful restore must commit the selected backup.');
  assert.ok(restoreState.snapshot.notes.some(n=>n.title==='Browser regression knowledge'),'Successful restore must preserve the previous workspace snapshot.');

  // Simulate quota failure on the final last-good write. The old workspace
  // must remain active and the newly written recovery snapshot must roll back.
  await page.evaluate(()=>{history.pushState({sbPage:'backup'},'',location.href);window.dispatchEvent(new PopStateEvent('popstate',{state:{sbPage:'backup'}}));});
  await page.locator('#restore-file').waitFor();
  await page.locator('#restore-file').setInputFiles({name:'restore-quota.json',mimeType:'application/json',buffer:Buffer.from(makeBackup('Must not replace current workspace'))});
  await page.evaluate(()=>{
    const original=Storage.prototype.setItem;
    Storage.prototype.setItem=function(key,value){
      if(String(key).endsWith('-last-good'))throw new DOMException('Quota exceeded','QuotaExceededError');
      return original.call(this,key,value);
    };
  });
  await page.once('dialog',dialog=>dialog.accept());
  await page.locator('[data-action="restore-data"]').click();
  await page.waitForFunction(()=>document.body.innerText.includes('Restore could not be saved because browser storage is full'),null,{timeout:10000});
  restoreState=await page.evaluate(()=>{
    const key='student-brain-data-v1-guest';
    return {current:JSON.parse(localStorage.getItem(key)||'{}'),snapshot:JSON.parse(localStorage.getItem(key+'-pre-restore')||'{}')};
  });
  assert.ok(restoreState.current.notes.some(n=>n.title==='Restored workspace fixture'),'Quota failure must keep the previous workspace data.');
  assert.ok(!restoreState.current.notes.some(n=>n.title==='Must not replace current workspace'),'Quota failure must not partially apply the new backup.');
  await page.evaluate(()=>{delete Storage.prototype.setItem});

  await page.evaluate(()=>navigator.serviceWorker?.ready);
  const precached=await page.evaluate(async()=>{
    const workerResponse=await fetch('/service-worker.js',{cache:'no-store'});
    if(!workerResponse.ok)throw new Error('Service worker source could not be loaded: '+workerResponse.status);
    const workerSource=await workerResponse.text();
    const assetCache=workerSource.match(/ASSET_CACHE\s*=\s*['"]([^'"]+)['"]/);
    if(!assetCache)throw new Error('Service worker asset cache name is missing');
    const cache=await caches.open(assetCache[1]);
    const paths=['app.js','styles.css','auth.js','group-trip.js','quality-guardrails.css'];
    const results={};for(const path of paths)results[path]=!!await cache.match(new URL('/'+path,location.origin).href);
    return results;
  });
  assert.ok(Object.values(precached).every(Boolean),'Fresh PWA install must precache all core JS/CSS modules in the cache used by offline fetch handling: '+JSON.stringify(precached));
  await page.context().setOffline(true);
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForSelector('#page-content');
  assert.ok(await page.locator('#page-content').count());
  await page.locator('#offline-status-banner').waitFor({state:'visible',timeout:5000});
  assert.match(await page.locator('#offline-status-banner').innerText(),/offline.*saved on this device.*sync when you reconnect/i,
    'Offline banner must explain local saving and later sync.');
  // Core workspace remains usable offline: create a local task and verify it persists.
  await page.locator('.kuro-nav button[data-page="tasks"]').click();
  await page.locator('[data-action="new-task"]').first().click();
  const offlineTaskForm=page.locator('#edit-form');
  await offlineTaskForm.locator('[name="title"]').fill('Offline local task regression');
  await offlineTaskForm.locator('button[type="submit"]').click();
  await page.getByText('Offline local task regression',{exact:true}).waitFor();
  const offlineTaskSaved=await page.evaluate(()=>JSON.parse(localStorage.getItem('student-brain-data-v1-guest')||'{}').tasks||[]);
  assert.ok(offlineTaskSaved.some(task=>task.title==='Offline local task regression'),
    'Task creation must continue to save locally while the app is offline.');
  await page.context().setOffline(false);

  // Long Ask One histories must remain visible and scrollable.
  await page.evaluate(()=>{
    const key='student-brain-data-v1-guest',data=JSON.parse(localStorage.getItem(key)||'{}');
    data.messages=Array.from({length:48},(_,i)=>({id:'chat-regression-'+i,role:i%2?'assistant':'user',content:(i%2?'One reply ':'My message ')+(i+1)+' — readable history fixture. '.repeat(3),createdAt:Date.now()+i}));
    localStorage.setItem(key,JSON.stringify(data));
  });
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForSelector('#page-content');
  await page.locator('button[data-page="ask"]').first().click();
  const history=page.locator('#chat-messages');
  await history.waitFor({state:'visible'});
  const metrics=await history.evaluate(el=>({height:el.scrollHeight,client:el.clientHeight,overflow:getComputedStyle(el).overflowY,count:el.querySelectorAll('.bubble').length,first:el.querySelector('.bubble')?.innerText||''}));
  assert.ok(metrics.height>metrics.client,'Ask One messages must overflow a scrollable history area');
  assert.ok(['auto','scroll'].includes(metrics.overflow),'Ask One must allow vertical scrolling');
  assert.equal(metrics.count,48,'Older and newer messages must both render');
  assert.ok(metrics.first.includes('My message 1'),'Oldest message must remain available');
  await history.evaluate(el=>{el.scrollTop=0});
  assert.equal(await history.evaluate(el=>el.scrollTop),0,'User must be able to scroll to chat history start');
  const composer=page.locator('#chat-input');
  await composer.fill('Visible composer regression');
  assert.equal(await composer.inputValue(),'Visible composer regression','Chat composer must accept typed text');
  await page.locator('button[data-page="overview"]').first().evaluate(button=>button.click());

  // Mobile layout: the old navigation was intentionally removed; verify
  // replacement home shortcuts remain reachable and each destination fits.
  const mobile=await context.newPage();
  await mobile.setViewportSize({width:390,height:844});
  const mobileErrors=[];mobile.on('pageerror',e=>mobileErrors.push(e.message));
  await mobile.goto('http://127.0.0.1:4173/',{waitUntil:'domcontentloaded'});
  await mobile.waitForSelector('#page-content');
  const mobileLayout=await mobile.evaluate(()=>({
    viewport:document.documentElement.clientWidth,
    documentWidth:document.documentElement.scrollWidth,
    createVisible:!!document.querySelector('.today-quick-grid button')&&getComputedStyle(document.querySelector('.today-quick-grid')).display!=='none',
    shortcuts:[...document.querySelectorAll('#page-content [data-page]')].filter(x=>getComputedStyle(x).display!=='none').length
  }));
  assert.ok(mobileLayout.createVisible,'Mobile Home quick-create action must be visible');
  assert.ok(await mobile.locator('.one-momentum-card').isVisible(),'Onboarding/progress card must remain visible on a mobile viewport.');
  const focusMobile=await mobile.locator('.one-momentum-card').boundingBox();
  assert.ok(focusMobile&&focusMobile.width<=390,'Focus card must fit the 390px mobile viewport.');
  assert.ok(mobileLayout.shortcuts>=4,'Home must expose reachable task, vault and money shortcuts.');
  assert.ok(mobileLayout.documentWidth<=mobileLayout.viewport+1,'Mobile layout must not overflow horizontally');
  const dockTargets=await mobile.locator('.today-bottom-dock button').evaluateAll(buttons=>buttons.map(button=>Math.round(button.getBoundingClientRect().height)));
  assert.ok(dockTargets.length>=5&&dockTargets.every(height=>height>=44),'Mobile bottom navigation controls must provide at least 44px touch targets: '+dockTargets.join(','));
  const mobileRoutes=[
    ['planner','.today-bottom-dock button[data-page="tasks"]'],
    ['uploads','#one-more-nav button[data-page="vault"]'],
    ['notes','#one-more-nav button[data-page="notes"]'],
    ['expenses','.today-bottom-dock button[data-page="expenses"]'],
    ['projects','#one-more-nav button[data-page="projects"]'],
    ['ask','.today-bottom-dock button[data-page="ask"]']
  ];
  for(const [section,selector] of mobileRoutes){
    if(['uploads','notes','projects'].includes(section))await mobile.locator('[data-action="toggle-more-nav"]').click();
    await mobile.locator(selector).first().click();
    await mobile.waitForTimeout(60);
    const widths=await mobile.evaluate(()=>({viewport:document.documentElement.clientWidth,document:document.documentElement.scrollWidth}));
    assert.ok(widths.document<=widths.viewport+1,'Mobile '+section+' page must not overflow horizontally');
    if(section!=='ask')await mobile.locator('.back-home-icon').click();
  }
  assert.deepEqual(mobileErrors,[]);
  await mobile.close();

  // Repeatable desktop workload benchmark: 200 records in each heavy collection.
  await page.evaluate(()=>{
    const now=Date.now(),due='2099-12-31',month=new Date().toISOString().slice(0,7),transactionDate=month+'-15';
    const snapshot={schemaVersion:4,notes:Array.from({length:200},(_,i)=>({id:'perf-note-'+i,title:'Performance note '+i,content:'Synthetic note content for scrolling benchmark. '.repeat(3),subject:'Benchmark',created:now-i,updated:now-i})),tasks:Array.from({length:200},(_,i)=>({id:'perf-task-'+i,title:'Performance task '+i,category:'Benchmark',due,done:false,created:now-i,updated:now-i})),expenses:Array.from({length:200},(_,i)=>({id:'perf-money-'+i,kind:'expense',description:'Performance transaction '+i,category:'Benchmark',amount:100+i,date:transactionDate})),projects:[],routines:[],people:[],splitBills:[],moneyBudgets:[],moneySettings:{currentBalance:10000},upcomingBills:[],messages:[],studySessions:[],documents:[],memories:[],notifications:[],deletedRecords:[],deletedCloudDocuments:[],habits:[],focusSessions:[],categoryBudgets:[]};
    localStorage.setItem('student-brain-data-v1-guest',JSON.stringify(snapshot));
  });
  // Keep this benchmark deterministic: exercise the explicit load-more control,
  // not the production IntersectionObserver's viewport-prefetch behaviour.
  await page.addInitScript(()=>{window.IntersectionObserver=class{observe(){}unobserve(){}disconnect(){}}});
  const perfSamples=[];
  for(const [route,selector,expected] of [['tasks','.daily-task-card',200],['notes','.note-card',200],['expenses','.money-transaction-row',200]]){
    const started=Date.now();
    await page.goto('http://127.0.0.1:4173/'+route+'/',{waitUntil:'domcontentloaded'});
    await page.waitForSelector(selector,{timeout:10000});
    const key=route==='tasks'?'tasks-open':route==='notes'?'notes':'money';
    const initialCount=await page.locator(selector).count();
    assert.ok(initialCount<=60,route+' should initially render no more than one 60-record batch');
    while(await page.locator(selector).count()<expected){
      const more=page.locator('[data-action="load-more-collection"][data-id="'+key+'"]');
      await more.waitFor({timeout:5000});
      await more.click();
    }
    const result=await page.evaluate(async({selector,expected,initialCount})=>{
      const count=document.querySelectorAll(selector).length;
      const nav=performance.getEntriesByType('navigation')[0];
      const timings={domContentLoaded:Math.round(nav?.domContentLoadedEventEnd||0),load:Math.round(nav?.loadEventEnd||0)};
      const scroller=document.scrollingElement,frames=[];
      for(let i=0;i<48;i++){
        const start=performance.now();
        await new Promise(resolve=>requestAnimationFrame(()=>resolve()));
        frames.push(performance.now()-start);
        window.scrollTo(0,Math.min(scroller.scrollHeight-innerHeight,i*100));
      }
      frames.sort((a,b)=>a-b);
      return {initialCount,count,timings,avgFrameMs:Math.round(frames.reduce((a,b)=>a+b,0)/frames.length*10)/10,p95FrameMs:Math.round(frames[Math.floor(frames.length*.95)]*10)/10,expected};
    },{selector,expected,initialCount});
    assert.equal(result.count,expected,route+' should load all records in successive batches');
    perfSamples.push({route,wallMs:Date.now()-started,...result});
  }
  console.log('Desktop Chromium collection benchmark (200 records each): '+JSON.stringify(perfSamples));
  const mobilePerf=await context.newPage();
  await mobilePerf.setViewportSize({width:390,height:844});
  await mobilePerf.goto('http://127.0.0.1:4173/tasks/',{waitUntil:'domcontentloaded'});
  await mobilePerf.waitForSelector('.daily-task-card',{timeout:10000});
  const mobileSample=await mobilePerf.evaluate(async()=>{
    const nav=performance.getEntriesByType('navigation')[0],frames=[];
    for(let i=0;i<48;i++){const start=performance.now();await new Promise(resolve=>requestAnimationFrame(resolve));frames.push(performance.now()-start);window.scrollTo(0,Math.min(document.scrollingElement.scrollHeight-innerHeight,i*100))}
    frames.sort((a,b)=>a-b);
    return {viewport:innerWidth+'x'+innerHeight,records:document.querySelectorAll('.daily-task-card').length,domContentLoadedMs:Math.round(nav?.domContentLoadedEventEnd||0),avgFrameMs:Math.round(frames.reduce((a,b)=>a+b,0)/frames.length*10)/10,p95FrameMs:Math.round(frames[Math.floor(frames.length*.95)]*10)/10};
  });
  console.log('Mobile viewport Chromium emulation benchmark (not a physical Android device): '+JSON.stringify(mobileSample));
  await mobilePerf.close();
  assert.deepEqual(errors,[]);
  console.log('Playwright browser regression passed: app boot, service-worker reminder notification, task create, expense create, knowledge note create, reload persistence and offline shell navigation.');
 }catch(err){console.error(err);process.exitCode=1}
 finally{if(browser)await browser.close();server.kill()}
})();
