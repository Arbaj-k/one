'use strict';
const fs=require('node:fs');
const assert=require('node:assert/strict');
const app=fs.readFileSync('app.js','utf8');
const loanSharing=fs.readFileSync('loan-sharing.js','utf8');
const combined=app+'\\n'+loanSharing;
const checks=[
 ['safe-to-spend settings are included in new workspaces',/moneySettings:\{currentBalance:null\}/],
 ['upcoming bills are included in new workspaces',/upcomingBills:\[\]/],
 ['existing workspaces normalize finance settings',/next\.moneySettings=/],
 ['spending insights include category and shared bill group totals',/Spending by category[\s\S]*Shared bill totals by group/],
 ['six-month spending trend is calculated',/for\(let offset=5;offset>=0;offset--\)/],
 ['monthly report includes transaction count and net cash flow',/Net cash flow[\s\S]*Transactions/],
 ['safe-to-spend is clearly described as manually entered, not live bank data',/not a live bank balance/],
 ['safe-to-spend subtracts unpaid bills',/const bills=data\.upcomingBills\.filter\(b=>!b\.paid\)/],
 ['income transactions do not require a Udhaar person',/if\(loanKinds\.includes\(v\.kind\)\)[\s\S]*else\{delete v\.person;delete v\.dueDate\}/],
 ['loan repayments cannot exceed the outstanding person balance',/const outstanding=\(data\.expenses\|\|\[\]\)\.filter\(e=>e\.id!==editing[\s\S]*Repayment cannot be higher than the outstanding/],
 ['expense dates are validated before persistence',/Choose a valid transaction date/],
 ['extra budget entries can be removed without deleting the monthly base',/delete-money-budget-extra[\s\S]*budget\.adjustments=budget\.adjustments\.filter/],
 ['balance save action validates and persists',/save-money-balance':\(\)=>\{[\s\S]*data\.moneySettings\.currentBalance=Number\(raw\)/],
 ['upcoming bill add action validates and persists',/add-upcoming-bill':\(\)=>\{[\s\S]*data\.upcomingBills\.push/],
 ['existing debt dashboard remains available',/function loanTracker\(\)/,loanSharing],
 ['existing split-bill page remains available',/function splitBillsPage\(\)/],
 ['split bills can be deleted with linked ledger cleanup',/function deleteSplitBill\([\s\S]*data\.expenses=\(data\.expenses\|\|\[\]\)\.filter\(e=>e\.splitBillId!==id\)/,combined],
 ['loan history groups repeat entries by normalized friend name',/normalizeLoanPerson\(e\.person\)===normalizeLoanPerson\(window\.loanPersonFilter\)/,loanSharing],
 ['friend-name normalization helper is available',/function normalizeLoanPerson\(value\)/,loanSharing],
 ['Udhaar cards show the complete per-friend transaction ledger',/\[\.\.\.p\.records\]\.sort[\s\S]*loan-record/,loanSharing],
 ['Udhaar history clearly labels lent and returned amounts',/You lent[\s\S]*Returned to you/,loanSharing],
 ['split bill deletion action remains wired',/delete-split-bill/],
 ['loan form suggests saved friend names',/loan-person-suggestions/,app],
];
for(const [label,pattern,source=app] of checks){assert.match(source,pattern,label);console.log('PASS',label)}

assert.doesNotMatch(combined,/Share with friend|shareLoanPersonWhatsApp|loan-share-whatsapp/,'Udhaar friend-sharing action should be removed');