'use strict';
const fs=require('node:fs');const assert=require('node:assert/strict');const app=fs.readFileSync('app.js','utf8');
const checks=[
['new workspace has finance settings',/moneySettings:\{currentBalance:null\}/],
['upcoming bills have workspace persistence',/upcomingBills:\[\]/],
['migration normalizes finance settings',/next\.moneySettings=/],
['charts show categories and groups',/Category-wise spending[\s\S]*Group-wise spending/],
['six-month trend is rendered',/for\(let offset=5;offset>=0;offset--\)/],
['monthly report has net cash flow and transaction count',/Net cash flow[\s\S]*Transactions/],
['safe-to-spend is not presented as live bank data',/not a live bank balance/],
['unpaid upcoming bills are deducted',/data\.upcomingBills\.filter\(b=>!b\.paid\)/],
['balance save action persists',/save-money-balance':\(\)=>\{[\s\S]*data\.moneySettings\.currentBalance=Number\(raw\)/],
['upcoming bill add action persists',/add-upcoming-bill':\(\)=>\{[\s\S]*data\.upcomingBills\.push/],
['debt tracker remains',/function loanTracker\(\)/],
['split bills remain',/function splitBillsPage\(\)/]
];for(const [label,re] of checks){assert.match(app,re,label);console.log('PASS',label)}
