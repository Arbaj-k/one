'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const consent=fs.readFileSync('privacy-consent.js','utf8');
const ga=fs.readFileSync('ga4.js','utf8');
const html=fs.readFileSync('index.html','utf8');
const privacy=fs.readFileSync('privacy.html','utf8');
const terms=fs.readFileSync('terms.html','utf8');
const auth=fs.readFileSync('auth.js','utf8');
const sw=fs.readFileSync('service-worker.js','utf8');
assert.match(consent,/one:privacy-consent:v1/);
assert.match(consent,/Optional analytics/);
assert.match(consent,/Essential only/);
assert.match(consent,/data-choice="all"/);
assert.match(consent,/data-choice="save"/);
assert.match(consent,/data-choice="essential"/);
assert.match(consent,/regions/);
for(const region of ['EEA','UK','US','CA','BR','IN','JP','AU','OTHER']) assert.match(consent,new RegExp(region+':'));
assert.match(consent,/function hasAnalytics\(\) \{ return !!current\?\.analytics; \}/);
assert.match(consent,/function save\(region, analytics\)/);
assert.match(consent,/open: \(\) => render\(true\)/);
assert.match(ga,/window\.OnePrivacy\.hasAnalytics\(\)/);
assert.match(ga,/one:privacy-consent/);
assert.match(ga,/analytics_storage: allowed \? 'granted' : 'denied'/);
assert.ok(!ga.includes('gtag.js?id=G-HELE44ZGB0') || ga.includes('startAnalytics'), 'GA4 load is guarded');
for(const page of [html,privacy,terms]) assert.match(page,/privacy-consent\.js/);
assert.match(auth,/Privacy Policy/);
assert.match(auth,/Terms/);
assert.match(privacy,/only after you enable Optional analytics/);
assert.match(privacy,/does not use precise location/);
assert.match(sw,/\.\/privacy-consent\.js/);
assert.match(sw,/one-shell-v89/);
const listeners={};
const appended=[];
const fakeWindow={
 OnePrivacy:{hasAnalytics:()=>false},
 addEventListener:(name,fn)=>{listeners[name]=fn},
 dataLayer:[],
};
const fakeDocument={
 readyState:'complete',
 head:{appendChild:(node)=>appended.push(node)},
 createElement:()=>({async:false,src:''}),
};
vm.runInNewContext(ga,{window:fakeWindow,document:fakeDocument});
assert.equal(appended.length,0,'GA4 must not load without optional analytics permission');
fakeWindow.OnePrivacy.hasAnalytics=()=>true;
listeners['one:privacy-consent']({detail:{analytics:true}});
assert.equal(appended.length,1,'GA4 should load after opt-in');
assert.equal(appended[0].src,'https://www.googletagmanager.com/gtag/js?id=G-HELE44ZGB0');
listeners['one:privacy-consent']({detail:{analytics:false}});
assert.ok(fakeWindow.dataLayer.length>0,'withdrawal should send consent update');
console.log('Privacy consent guardrails passed: analytics is gated, choices are changeable, and regional notices are present.');
