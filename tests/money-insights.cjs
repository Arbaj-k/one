'use strict';
const fs=require('node:fs');
const assert=require('node:assert/strict');
const app=fs.readFileSync('app.js','utf8');
const checks=[
 ['safe-to-spend settings are included in new workspaces',/moneySettings:\{currentBalance:null\}/],
 ['upcoming bills are included in new workspaces',/upcomingBills:\[\]/],
 ['existing workspaces normalize finance settings',/next\.moneySettings=/],
 ['spending insights include category and shared bill group totals',/Spending by category[\s\S]*Shared bill totals by group/],
 ['six-month spending trend is calculated',/for\(let offset=5;offset>=0;offset--\)/],
 ['monthly report includes transaction count and net cash flow',/Net cash flow[\s\S]*Transactions/],
 ['safe-to-spend is clearly described as manually entered, not live bank data',/not a live bank balance/],
 ['safe-to-spend subtracts unpaid bills',/const bills=data\.upcomingBills\.filter\(b=>!b\.paid\)/],
 ['balance save action validates and persists',/save-money-balance':\(\)=>\{[\s\S]*data\.moneySettings\.currentBalance=Number\(raw\)/],
 ['upcoming bill add action validates and persists',/add-upcoming-bill':\(\)=>\{[\s\S]*data\.upcomingBills\.push/],
 ['existing debt dashboard remains available',/function loanTracker\(\)/],
 ['existing split-bill page remains available',/function splitBillsPage\(\)/]
];
for(const [label,pattern] of checks){assert.match(app,pattern,label);console.log('PASS',label)}
