'use strict';
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'..','analytics.js'),'utf8');
const store=new Map();
const writes=[];
const handlers={};
const localStorage={getItem:key=>store.has(key)?store.get(key):null,setItem:(key,value)=>store.set(key,String(value)),removeItem:key=>store.delete(key)};
const document={addEventListener:(name,fn)=>{handlers['document:'+name]=fn},querySelector:()=>null};
const window={addEventListener:(name,fn)=>{handlers['window:'+name]=fn},getOneSupabaseClient:()=>({from:table=>({insert:async row=>{writes.push({table,row});return {error:null}}}),auth:{getSession:async()=>({data:{session:null},error:null})}})};
const context={window,document,localStorage,crypto:{randomUUID:()=> 'test-random-visitor-id'},console,Intl,Date,Set,Number,String,Promise};
vm.runInNewContext(source,context,{filename:'analytics.js'});
(async()=>{
 const api=window.OneAnalytics;
 assert.ok(api,'Analytics API should initialize');
 assert.equal(api.hasConsent(),false,'Consent must default to off');
 await api.trackEvent('note_created','notes');
 assert.equal(writes.length,0,'No event may be sent before opt-in');
 assert.match(api.dashboardHTML(),/Allow anonymous analytics/,'Dashboard must expose opt-in');
 api.setConsent(true);
 await new Promise(resolve=>setImmediate(resolve));
 await api.trackEvent('note_created','notes');
 assert.ok(writes.length>=1,'Opt-in should permit approved events');
 for(const entry of writes){
  assert.equal(entry.table,'one_analytics_events');
  assert.deepEqual(Object.keys(entry.row).sort(),['event_name','page_key','visitor_id']);
  assert.ok(['page_view','note_created'].includes(entry.row.event_name));
 }
 api.setConsent(false);
 assert.equal(api.hasConsent(),false,'Withdrawal must disable analytics');
 assert.equal(store.has('one-analytics-visitor-v1'),false,'Withdrawal must clear browser visitor ID');
 const before=writes.length;
 await api.trackEvent('task_created','tasks');
 assert.equal(writes.length,before,'No events may be sent after withdrawal');
 console.log('Phase 7.4 privacy-safe analytics tests passed.');
})().catch(error=>{console.error(error);process.exitCode=1});
