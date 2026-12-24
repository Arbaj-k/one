'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'..','one-life-tools.js'),'utf8');
const mobileCss=fs.readFileSync(path.join(__dirname,'..','stitch-mobile-home.css'),'utf8');
const listeners={};const document={readyState:'loading',addEventListener:(name,fn)=>{listeners[name]=fn}};
const window={};vm.runInNewContext(source,{window,document,console,Intl,Date,Math,Number,String,Object,Array,RegExp});
assert.equal(window.OneLifeTools.classifyCapture('https://example.com/article'),'bookmark');
assert.equal(window.OneLifeTools.classifyCapture('Remind me to submit assignment'),'task');
assert.equal(window.OneLifeTools.classifyCapture('An idea for later'),'note');
const tracker=window.OneLifeTools.trackerSummary({water:4,sleepHours:7.5,readingMinutes:30,focusMinutes:90,exercise:true});
assert.deepEqual(JSON.parse(JSON.stringify(tracker)),{water:4,sleepHours:7.5,readingMinutes:30,focusMinutes:90,exercise:true});
const bounded=window.OneLifeTools.trackerSummary({water:12,sleepHours:30,readingMinutes:-5,focusMinutes:900});
assert.deepEqual(JSON.parse(JSON.stringify(bounded)),{water:8,sleepHours:24,readingMinutes:0,focusMinutes:600,exercise:false});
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
for(const marker of ['Instant Scratchpad','data-life-form="scratch"','Project budget','Create story card','Job application','data-life-action="edit-item"','Save changes','I made a balanced food choice today','Open Split bills','Focused work (minutes)','Reading (minutes)','Sleep (hours)','Move your body','data-life-form="trackers"','Your daily progress','5 realistic targets','reading-add','focus-add','movement-toggle','life-goal-summary'])assert.ok(source.includes(marker),'Missing feature marker: '+marker);
for(const marker of ['.life-home-tools','life-tracker-form','life-recap','@media (max-width: 700px)','@media (max-width: 380px)'])assert.ok(mobileCss.includes(marker),'Missing mobile layout rule: '+marker);
console.log('One Life Tools and mobile layout regression checks passed.');

assert.ok(source.includes('root.append(el)'), 'Home tools should follow the main Today dashboard, not appear above the greeting');
assert.ok(!source.includes('root.prepend(el)'), 'Home tools must not push the Today greeting below the utility cards');
for(const marker of ['.life-home-tools{','min-height:44px','life-tracker-form','@media(max-width:700px)','@media(max-width:360px)'])assert.ok(fs.readFileSync(path.join(__dirname,'..','one-life-tools.css'),'utf8').includes(marker),'Missing refreshed home tools styling: '+marker);


// AI provider diagnostics must never leak raw model/version/quota errors into the UI.
const appSource = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
assert.ok(appSource.includes('function friendlyAIError(error)'), 'AI errors should be mapped to friendly copy');
assert.ok(appSource.includes('AI is busy right now.'), 'Quota/rate-limit errors should use calm user-facing copy');
assert.ok(appSource.includes('temporarily unavailable while it reconnects'), 'Model/version errors should be hidden from users');
assert.ok(appSource.includes('friendlyAIError(error)'), 'AI and document conversion flows should use friendly error copy');

assert.ok(source.includes("v.readingMinutes,20,'minutes'"), 'Reading should have a clear achievable daily target');
assert.ok(source.includes("v.focusMinutes,60,'minutes'"), 'Focused work should have a clear daily target');
assert.ok(source.includes("r.readingMinutes=(Number(r.readingMinutes)||0)+10"), 'Reading quick action should add a small session');
assert.ok(source.includes("r.focusMinutes=(Number(r.focusMinutes)||0)+25"), 'Focus quick action should add a bounded session');
assert.ok(source.includes("completed+'/5'"), 'Daily progress should show completed goals');
