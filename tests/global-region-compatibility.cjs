'use strict';
const vm=require('node:vm');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const app=fs.readFileSync('app.js','utf8');
const start=app.indexOf('function oneAutomaticCurrency()');
const end=app.indexOf('function oneMoneyPreferences()',start);
assert.ok(start>=0&&end>start,'Automatic currency resolver must exist');
const resolver=app.slice(start,end);
const cases=[
 ['en-US','USD'],['en-GB','GBP'],['en-IN','INR'],['en-CA','CAD'],['en-AU','AUD'],['en-NZ','NZD'],
 ['de-DE','EUR'],['fr-FR','EUR'],['es-ES','EUR'],['pt-PT','EUR'],['ja-JP','JPY'],['zh-CN','CNY'],
 ['zh-TW','TWD'],['zh-HK','HKD'],['ko-KR','KRW'],['en-SG','SGD'],['ms-MY','MYR'],['id-ID','IDR'],
 ['th-TH','THB'],['fil-PH','PHP'],['vi-VN','VND'],['bn-BD','BDT'],['ur-PK','PKR'],['ar-AE','AED'],
 ['ar-SA','SAR'],['en-ZA','ZAR'],['en-NG','NGN'],['sw-KE','KES'],['de-CH','CHF'],['sv-SE','SEK'],
 ['pl-PL','PLN'],['tr-TR','TRY'],['ru-RU','RUB'],['pt-BR','BRL'],['es-MX','MXN'],['es-AR','ARS'],
 ['he-IL','ILS'],['fa-IR','IRR'],['xx-XX','USD']
];
for(const [locale,expected] of cases){
 const context={navigator:{language:locale,languages:[locale]},Intl};
 vm.runInNewContext(resolver+';globalThis.resolve=oneAutomaticCurrency;',context);
 assert.equal(context.resolve(),expected,locale+' should resolve to '+expected);
}
assert.ok(app.includes("settings.displayCurrency||legacy.currency||oneAutomaticCurrency()"),'Saved account and legacy currency choices must override the automatic regional default');
assert.ok(app.includes("new Intl.Locale(locale).maximize().region"),'Currency resolution must use the browser locale region');
console.log('Global regional compatibility passed: '+cases.length+' locale-to-currency cases plus saved-preference precedence.');
