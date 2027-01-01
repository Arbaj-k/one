'use strict';
const fs=require('node:fs');
const assert=require('node:assert/strict');
const app=fs.readFileSync('app.js','utf8');
const styles=fs.readFileSync('styles.css','utf8');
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
 ['balance save action validates and persists',/save-money-balance':\(\)=>\{[\s\S]*data\.moneySettings\.currentBalance=Number\(raw\)/],
 ['balance save records a field timestamp without replacing the base budget',/currentBalanceUpdatedAt=Date\.now\(\)/],
 ['base budget save reads latest cloud workspace before applying edits',/save-money-budget':async\(\)=>\{[\s\S]*select\('workspace_data'\)[\s\S]*mergeWorkspaceSnapshots\(data,remoteRow\.workspace_data\)/],
 ['base budget save uses a timestamp newer than the latest cloud value',/remoteStamp=workspaceTimestamp\(data\.moneySettings\.baseMonthlyBudgetUpdatedAt\),existingStamp=workspaceTimestamp\(existing\?\.updated\),savedAt=Math\.max\(Date\.now\(\),remoteStamp\+1,existingStamp\+1\)/],
 ['base budget save records its own timestamp and stable monthly record id',/baseMonthlyBudgetUpdatedAt=savedAt[\s\S]*id:'budget-'\+month/],
 ['cloud budget timestamps accept both numeric and ISO date values',/function workspaceTimestamp\(value\)[\s\S]*Date\.parse\(value\|\|''\)/],
 ['base budget save parses an ISO monthly record timestamp before comparing versions',/existingStamp=workspaceTimestamp\(existing\?\.updated\),savedAt=Math\.max\(Date\.now\(\),remoteStamp\+1,existingStamp\+1\)/],
 ['cloud merge preserves finance settings field by field',/key==='moneySettings'[\s\S]*currentBalanceUpdatedAt[\s\S]*baseMonthlyBudgetUpdatedAt/],
 ['monthly budget records always merge by month even when IDs differ',/const identity=item=>key==='moneyBudgets'&&item\?\.month\?'month:'\+item\.month/],
 ['monthly budget merge keeps the newest record for each month',/const addRecord=item=>\{const id=identity\(item\),existing=records\.get\(id\);if\(!existing\|\|stamp\(item\)>=stamp\(existing\)\)records\.set\(id,item\)\}/],
 ['current-month Base Budget uses canonical settings and falls back to the month record for legacy data',/function baseMonthlyBudgetForMonth\\(month,budget,settings,currentMonth\\)[\\s\\S]*if\\(month===currentMonth\\)[\\s\\S]*return budget&&Number\\(budget\\.amount\\)>0/],
 ['dashboard uses the canonical current-month Base Budget helper',/baseLimit=baseMonthlyBudgetForMonth\\(month,budget,data\\.moneySettings,today\\(\\)\\.slice\\(0,7\\)/],
 ['saving a historical budget does not overwrite the current-month base setting',/if\(month===today\(\)\.slice\(0,7\)\)\{data\.moneySettings\.baseMonthlyBudget=amount;data\.moneySettings\.baseMonthlyBudgetUpdatedAt=savedAt\}/],
 ['adding extra money preserves the current legacy base budget',/if\(!budget\)\{const inheritedBase=month===today\(\)\.slice\(0,7\)\?Math\.max\(0,Number\(data\.moneySettings\?\.baseMonthlyBudget\)\|\|0\):0;budget=\{id:'budget-'\+month,month,amount:inheritedBase,adjustments:\[\],updated:Date\.now\(\)\}/],
 ['budget spending is filtered to the selected month',/const monthRecords=all\.filter\(e=>e\.date\?\.startsWith\(month\)\)/],
 ['budget month filter is grouped beside the Budget & Savings heading',/titleBlock\('PLAN YOUR MONEY','Budget & Savings'[\s\S]*money-budget-month-filter[\s\S]*safeToSpendPanel\(\)/],
 ['base and extra numeric budget inputs have a compact max width',/money-budget-form input\[type="number"\][\s\S]*max-width:350px/,styles],
 ['extra money form is visually separated from the base budget form',/money-budget-extra\{border-top:1px solid/,styles],
 ['unspent budget renders a formatted zero when no budget is set',/Unspent budget[\s\S]*money\(limit\?Math\.max\(0,remaining\):0\)/],
 ['Money navigation is the active parent for every financial route',/const moneyParentActive=\['expenses','spending','income','udhaar','splitBills','loans','budget','reports'\][\s\S]*activePage=moneyParentActive\?'expenses'/],
 ['expense form rejects zero and negative transaction amounts',/formType==='expense'&&\(!Number\.isFinite\(Number\(v\.amount\)\)\|\|Number\(v\.amount\)<=0\)/],
 ['editing an expense updates the existing record and timestamp',/if\(obj\)Object\.assign\(obj,v,\{updated:Date\.now\(\)\}\);else data\[key\]\.push/],
 ['expense deletion remains wired to the expense collection',/'delete-expense':\(\)=>confirmDelete\('expenses',id\)/],
 ['extra budget entries can be removed with confirmation and persistence',/delete-money-budget-extra':\(\)=>\{[\s\S]*adjustments\.splice\(index,1\);budget\.updated=Date\.now\(\);persist\(\);render\(\)/],
 ['upcoming bill add action validates and persists',/add-upcoming-bill':\(\)=>\{[\s\S]*data\.upcomingBills\.push/],
 ['existing debt dashboard remains available',/function loanTracker\(\)/,loanSharing],
 ['split-bill ledger matches people independent of casing and whitespace',/ledger\.filter\(e=>normalizeLoanPerson\(e\.person\)===normalizeLoanPerson\(targetPerson\)\)/],
 ['split settlement resolves the canonical participant before recording repayment',/const participant=\(bill\.participants\|\|\[\]\)\.find\(item=>normalizeLoanPerson\(item\.name\)===normalizeLoanPerson\(personName\)\)/],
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