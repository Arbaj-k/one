'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'..','one-life-tools.js'),'utf8');
const mobileCss=fs.readFileSync(path.join(__dirname,'..','stitch-mobile-home.css'),'utf8');
const listeners={};const document={readyState:'loading',addEventListener:(name,fn)=>{listeners[name]=fn}};
const window={};vm.runInNewContext(source,{window,document,console,Intl,Date,Math,Number,String,Object,Array,RegExp,FormData:class{get(name){return name==='content'?'A note that must survive reload':''}}});
assert.equal(window.OneLifeTools.classifyCapture('https://example.com/article'),'bookmark');
assert.equal(window.OneLifeTools.classifyCapture('Remind me to submit assignment'),'task');
assert.equal(window.OneLifeTools.classifyCapture('An idea for later'),'note');
const added=window.OneLifeTools.upsertItem([],{type:'application',title:'Frontend internship',date:'2027-01-10',status:'Applied',amount:'1200',notes:'Remote role'},'job-1');
assert.equal(added.length,1);assert.equal(added[0].title,'Frontend internship');
const edited=window.OneLifeTools.upsertItem(added,{type:'application',title:'Frontend internship',date:'2027-01-12',status:'Interview',amount:'1200',notes:'Technical round'},'job-1');
assert.equal(edited.length,1);assert.equal(edited[0].status,'Interview');assert.equal(edited[0].notes,'Technical round');assert.equal(edited[0].created,added[0].created);
const summary=window.OneLifeTools.budgetSummary({id:'p1',budgetAmount:1000},[{projectId:'p1',amount:250},{projectId:'p1',amount:125,kind:'income'},{projectId:'p2',amount:500}]);
assert.deepEqual(JSON.parse(JSON.stringify(summary)),{budget:1000,spent:250,remaining:750,over:0,percent:25});
const over=window.OneLifeTools.budgetSummary({id:'p1',budgetAmount:100},[{projectId:'p1',amount:140}]);
assert.equal(over.over,40);assert.equal(over.percent,100);
const portfolio=window.OneLifeTools.budgetPortfolio([{id:'p1',name:'Project A',budgetAmount:1000},{id:'p2',name:'Project B',budgetAmount:500},{id:'p3',name:'No budget'}],[{projectId:'p1',amount:850},{projectId:'p2',amount:600}]);
assert.deepEqual(JSON.parse(JSON.stringify(portfolio)),{projects:2,budget:1500,spent:1450,remaining:50,over:100,overCount:1,watchCount:1,percent:97});
for(const marker of ['Instant Scratchpad','data-life-form="scratch"','Project budget','Create story card','Job application','data-life-action="edit-item"','Save changes','Open Split bills'])assert.ok(source.includes(marker),'Missing feature marker: '+marker);
for(const marker of ['.life-home-tools','life-recap','@media (max-width: 700px)','@media (max-width: 380px)'])assert.ok(mobileCss.includes(marker),'Missing mobile layout rule: '+marker);
console.log('One Life Tools and mobile layout regression checks passed.');

assert.ok(source.includes('root.append(el)'), 'Home tools should follow the main Today dashboard, not appear above the greeting');
assert.ok(!source.includes('root.prepend(el)'), 'Home tools must not push the Today greeting below the utility cards');
for(const marker of ['.life-home-tools{','min-height:44px','@media(max-width:700px)','@media(max-width:360px)'])assert.ok(fs.readFileSync(path.join(__dirname,'..','one-life-tools.css'),'utf8').includes(marker),'Missing refreshed home tools styling: '+marker);


// AI provider diagnostics must never leak raw model/version/quota errors into the UI.
const appSource = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
assert.ok(appSource.includes('function friendlyAIError(error)'), 'AI errors should be mapped to friendly copy');
assert.ok(appSource.includes('oneLifeToolsContext=null'), 'Quick Capture lazy loader must retain the latest rendered page context');
assert.ok(appSource.includes('if(context)oneLifeToolsContext=context;'), 'Quick Capture loader must update its context on every render while the script is loading');
assert.ok(appSource.includes("window.OneLifeTools?.enhance?.(oneLifeToolsContext)"), 'Quick Capture script load must enhance the latest mounted page, not a detached initial render');
assert.match(appSource,/one-life-tools\.js\?v=20261228-[^'\"]+/, 'Quick Capture loader must bypass stale cached script versions');
assert.ok(appSource.includes('AI is busy right now.'), 'Quota/rate-limit errors should use calm user-facing copy');
assert.ok(appSource.includes('temporarily unavailable while it reconnects'), 'Model/version errors should be hidden from users');
assert.ok(appSource.includes('friendlyAIError(error)'), 'AI and document conversion flows should use friendly error copy');


assert.ok(!source.includes('Your daily progress'), 'Daily micro-tracker feature should be removed from the home UI');
assert.ok(!source.includes('function micro()'), 'Daily micro-tracker renderer should be removed');

assert.ok(source.includes('function migrateLegacyExamsToTasks()'), 'Saved exams should migrate into the existing Tasks list');
assert.ok(source.includes("category:'Exam'"), 'Migrated exam tasks should retain an Exam category');
assert.ok(source.includes('legacyExamId:exam.id'), 'Exam migration should be idempotent and preserve its source link');
assert.ok(!source.includes('STUDENT WORKSPACE'), 'The duplicate Student Workspace section should be removed');
assert.ok(!source.includes('data-type="exam"'), 'New exams should be created through the existing Tasks flow, not a duplicate form');
assert.ok(!source.includes('name="addToTasks"'), 'The redundant add-to-Tasks checkbox should be removed');
assert.ok(source.includes("C.openForm('task')")===false, 'Student assignment shortcut should not remain in Life Tools');

const migrationData={lifeTools:{scratchpad:[],items:[{id:'exam-old-1',type:'exam',title:'Math final',date:'2027-01-20',notes:'Chapters 1-5',created:123}],daily:{}},tasks:[]};
let migrationSaves=0;
const migrationRoot={querySelector:()=>null,querySelectorAll:()=>[]};
window.OneLifeTools.enhance({root:migrationRoot,page:'settings',data:migrationData,persist:()=>migrationSaves++,toast:()=>{}});
assert.equal(migrationData.lifeTools.items.length,0,'Legacy exam cards should be removed after migration');
assert.equal(migrationData.tasks.length,1,'Each saved exam should become one Task');
assert.equal(migrationData.tasks[0].title,'Exam: Math final');
assert.equal(migrationData.tasks[0].category,'Exam');
assert.equal(migrationData.tasks[0].due,'2027-01-20');
assert.equal(migrationData.tasks[0].notes,'Chapters 1-5');
assert.equal(migrationSaves,1,'Migration should persist exactly once');
window.OneLifeTools.enhance({root:migrationRoot,page:'settings',data:migrationData,persist:()=>migrationSaves++,toast:()=>{}});
assert.equal(migrationData.tasks.length,1,'Repeated rendering must not duplicate migrated exam Tasks');

const loanSource=fs.readFileSync(path.join(__dirname,'..','loan-sharing.js'),'utf8');
const appSourceForLoans=fs.readFileSync(path.join(__dirname,'..','app.js'),'utf8');
assert.ok(!loanSource.includes('Share with friend'),'Udhaar person cards should not offer friend sharing');
assert.ok(!loanSource.includes('shareLoanPersonWhatsApp'),'Friend WhatsApp loan sharing should be removed');
assert.ok(!appSourceForLoans.includes('loan-share-whatsapp'),'Removed friend-sharing action must not remain wired');
for(const label of ['You lent','Returned to you','You borrowed','You repaid'])assert.ok(loanSource.includes(label),'Udhaar ledger should clearly label: '+label);
assert.ok(loanSource.includes('[...p.records].sort'),'Each friend card should show the full transaction ledger, not only the latest four entries');

assert.ok(source.includes("if(ctx.page==='overview'){home(root);var captureWorkspace=")&&source.includes('loadCaptures().then(function(){')&&source.includes("(C.workspaceKey||'student-brain-data-v1-guest')!==captureWorkspace"), 'Homepage must reload saved Quick Captures after a browser refresh and ignore stale workspace results');
assert.ok(source.includes("captureWorkspace=ctx.workspaceKey||'student-brain-data-v1-guest'"), 'Homepage capture refresh must stay scoped to the active workspace');
assert.ok(source.includes("typeof document.querySelector==='function'?document.querySelector('#page-content'):root")&&source.includes('if(activeRoot)refreshHomeScratchpad(activeRoot)'), 'Initial capture load must refresh the currently mounted page, not a detached render root');
assert.ok(source.includes("(C.workspaceKey||'student-brain-data-v1-guest')!==captureWorkspace"), 'Initial capture refresh must remain scoped to the workspace that started the load');
assert.ok(source.includes('async function saveCaptureRecord('), 'Quick Capture must have an independent IndexedDB save path');
assert.ok(source.includes("function invalidateCaptureLoad(){captureLoadGeneration++;captureLoadPromise=null;captureLoadWorkspace=''}"), 'Quick Capture must invalidate cached records after writes');
assert.ok(source.includes("item.key.indexOf(workspace+':')===0&&item.data"), 'Quick Capture reads must be isolated to the active workspace');
assert.ok(source.includes('async function loadCaptureRecords('), 'Quick Capture must reload independently from the workspace snapshot');
assert.ok(source.includes('async function deleteCaptureRecord('), 'Quick Capture deletion must target its independent IndexedDB record');
assert.ok(source.includes('async function markCaptureMigrationComplete('), 'Legacy captures must be migrated once so deleted notes do not reappear');
assert.ok(source.includes('saved.migrationComplete'), 'Legacy capture migration marker must still be recognized');
assert.ok(source.includes('current.forEach(function(item){if(item&&item.id&&!byId.has(item.id))byId.set(item.id,item)})'), 'Workspace captures must be merged even when the dedicated store has a migration marker');
assert.ok(!source.includes('if(!saved.migrationComplete)current.forEach'), 'An empty dedicated store must never erase captures from the workspace snapshot');
assert.ok(source.includes('var migrations=merged.filter(function(item){return item&&item.id&&!oldIds.has(item.id)})'), 'Workspace-only captures must be copied into dedicated storage even after an old migration marker exists');
assert.ok(source.includes('window.OneLifeTools.saveCapture(capture)'), 'Scratchpad submit must save directly to dedicated capture storage');
assert.match(source,/if\(typeof C\.persist==='function'\)C\.persist\(\)/, 'Scratchpad save must persist its workspace snapshot as well as IndexedDB');
(async()=>{
 let savedCapture=null,persistCalls=0,renderCalls=0,toastMessage='';
 const button={disabled:false,textContent:'Save note →'},status={textContent:'',className:''};
 const form={matches(selector){return selector==='[data-life-form="scratch"]'},querySelector(selector){return selector==='button[type="submit"]'?button:status},reset(){}};
 const context={root:{querySelector:()=>null,querySelectorAll:()=>[]},page:'settings',data:{lifeTools:{scratchpad:[],items:[],daily:{}},tasks:[]},workspaceKey:'test-workspace',persist:()=>{persistCalls++},render:()=>{renderCalls++},toast:message=>{toastMessage=message}};
 window.OneLifeTools.saveCapture=async capture=>{savedCapture=capture;return capture};
 window.OneLifeTools.loadCaptures=async()=>{const records=[];records.migrationComplete=true;return records};
 window.OneLifeTools.markCapturesMigrated=async()=>true;
 window.OneLifeTools.deleteCapture=async()=>true;
 window.OneLifeTools.enhance(context);
 listeners.DOMContentLoaded();
 assert.equal(typeof listeners.submit,'function','Scratchpad submit listener should be registered');
 listeners.submit({target:form,preventDefault(){},stopPropagation(){}});
 await new Promise(resolve=>setTimeout(resolve,20));
 assert.equal(savedCapture.content,'A note that must survive reload','Note should be written to independent storage');
 assert.equal(context.data.lifeTools.scratchpad[0].content,'A note that must survive reload','Saved note should appear in the capture list');
 assert.equal(persistCalls,1,'Quick Capture must persist the updated workspace snapshot after IndexedDB save');
 assert.equal(renderCalls,1,'Successful save should refresh the visible workspace');
 assert.match(toastMessage,/note saved.*saved captures/i);
 console.log('Quick Capture independent-save regression checks passed.');
})().catch(error=>{console.error(error);process.exitCode=1});
