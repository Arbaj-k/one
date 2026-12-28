const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const listeners = {};
const window = {};
const document = { addEventListener: (name, fn) => { (listeners[name] ||= []).push(fn); } };
const location = { search: '' };
const history = { replaceState: () => {} };
vm.runInNewContext(fs.readFileSync('integrations.js', 'utf8'), {
  window, document, console, Blob, URL, URLSearchParams, Date, Number, String,
  Array, Math, Set, RegExp, location, history
});
const parse = window.OneIntegrations.parseStatement;
const appSource=fs.readFileSync('app.js','utf8');
const htmlSource=fs.readFileSync('index.html','utf8');
assert.ok(appSource.includes('integrations:()=>window.OneIntegrations?.page()'));
assert.ok(appSource.includes('one:bank-import'));
assert.ok(/integrations:\[\['integrations\.js(?:\?v=[^']+)?'/.test(appSource) && !htmlSource.includes('src="integrations.js"'));
assert.ok(!htmlSource.includes('href="integrations.css"'));
assert.ok(/ensureOneStylesheet\(['"]integrations\.css(?:\?v=[^'"]+)?['"],['"]integrations['"]\)/.test(appSource), 'Integrations stylesheet must load when the Integrations route opens');
assert.equal(typeof parse, 'function');

const standard = parse('date,description,amount,type,category\n01/12/2026,"Cafe, lunch",250,debit,Food\n02/12/2026,Salary,50000,credit,Income\n');
assert.equal(standard.length, 2);
assert.deepEqual(JSON.parse(JSON.stringify(standard[0])), {date:'2026-12-01',description:'Cafe, lunch',amount:250,kind:'expense',category:'Food',source:'bank-csv',sourceRow:2});
assert.equal(standard[1].kind, 'income');

const splitColumns = parse('date,narration,debit,credit\n2026-12-01,Groceries,850,\n2026-12-02,Refund,0.00,120\n');
assert.equal(splitColumns.length, 2);
assert.equal(splitColumns[0].kind, 'expense');
assert.equal(splitColumns[1].kind, 'income');

assert.throws(() => parse('date,description\n2026-12-01,No amount\n'), /Required columns/);
assert.equal(parse('date,description,amount\nbad-date,Invalid,100\n').length, 0);
console.log('Integrations CSV import tests passed.');
