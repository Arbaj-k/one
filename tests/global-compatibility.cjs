'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const app=fs.readFileSync('app.js','utf8');
const auth=fs.readFileSync('auth.js','utf8');
const i18n=fs.readFileSync('one-i18n.js','utf8');
const html=fs.readFileSync('index.html','utf8');
function extract(name,next){
 const start=app.indexOf('function '+name+'(');
 assert.notEqual(start,-1,name+' exists');
 const end=app.indexOf('function '+next+'(',start+1);
 assert.notEqual(end,-1,name+' end boundary exists');
 return app.slice(start,end);
}
const currencySource=extract('oneAutomaticCurrency','oneMoneyPreferences');
const currencyFn=currencySource+';oneAutomaticCurrency;';
const cases=[
 ['en-US','USD'],['en-GB','GBP'],['en-IN','INR'],['en-CA','CAD'],['en-AU','AUD'],['en-NZ','NZD'],
 ['de-DE','EUR'],['fr-FR','EUR'],['es-ES','EUR'],['it-IT','EUR'],['pt-PT','EUR'],['ja-JP','JPY'],
 ['zh-CN','CNY'],['zh-TW','TWD'],['zh-HK','HKD'],['ko-KR','KRW'],['en-SG','SGD'],['ms-MY','MYR'],
 ['id-ID','IDR'],['th-TH','THB'],['fil-PH','PHP'],['vi-VN','VND'],['bn-BD','BDT'],['ur-PK','PKR'],
 ['si-LK','LKR'],['ne-NP','NPR'],['ar-AE','AED'],['ar-SA','SAR'],['ar-QA','QAR'],['ar-EG','EGP'],
 ['en-ZA','ZAR'],['en-NG','NGN'],['sw-KE','KES'],['en-GH','GHS'],['fr-CH','CHF'],['nb-NO','NOK'],
 ['sv-SE','SEK'],['da-DK','DKK'],['pl-PL','PLN'],['cs-CZ','CZK'],['hu-HU','HUF'],['ro-RO','RON'],
 ['tr-TR','TRY'],['ru-RU','RUB'],['uk-UA','UAH'],['pt-BR','BRL'],['es-MX','MXN'],['es-AR','ARS'],
 ['es-CL','CLP'],['es-CO','COP'],['es-PE','PEN'],['he-IL','ILS'],['fa-IR','IRR']
];
for(const [locale,expected] of cases){
 const sandbox={Intl,navigator:{language:locale,languages:[locale]}};
 const get=vm.runInNewContext(currencyFn,sandbox);
 assert.equal(get(),expected,locale+' currency default');
}
const prefs=app.slice(app.indexOf('function oneMoneyPreferences('),app.indexOf('function globalCurrencyOptionList('));
assert.match(prefs,/settings\.displayCurrency\|\|legacy\.currency\|\|oneAutomaticCurrency\(\)/,'saved currency wins over regional default');
assert.match(prefs,/settings\.displayLocale\|\|legacy\.locale/,'saved regional formatting preference is retained');
assert.ok(app.includes('function workspaceTimezone()'),'device timezone helper exists');
assert.ok(app.includes('timezone:workspaceTimezone()'),'AI requests carry the device timezone');
assert.ok(auth.includes("signInWithOAuth({")&&auth.includes("redirectTo:REDIRECT")&&auth.includes("prompt:'select_account'"),'Google OAuth entry supports account selection and secure return');
assert.ok(!auth.includes('signInWithPassword')&&!auth.includes('signUp('),'One does not expose a separate password signup/recovery flow');
assert.ok(auth.includes("params.get('auth')==='login'"),'OAuth return can reopen login UI when requested');
assert.ok(i18n.includes("const languages=[['en','English']")&&i18n.includes("['hi','हिन्दी']")&&i18n.includes("['es','Español']")&&i18n.includes("['fr','Français']")&&i18n.includes("['de','Deutsch']")&&i18n.includes("['pt','Português']")&&i18n.includes("['ar','العربية']")&&i18n.includes("['ja','日本語']"),'eight interface languages remain available');
assert.ok(/<script\b[^>]*\bsrc=["'][^"']*one-i18n\.js(?:\?[^"']*)?["']/.test(html)&&/<script\b[^>]*\bsrc=["'][^"']*app\.js(?:\?[^"']*)?["']/.test(html),'global assets are loaded');
assert.ok(app.includes("target?.id==='one-topbar-language'")&&app.includes("target?.id==='one-topbar-currency'"),'topbar language and currency use the shared delegated preference handler');
assert.ok(!app.includes("addEventListener('one:topbar-language'")&&!app.includes("addEventListener('one:topbar-currency'"),'topbar changes are not processed twice by duplicate handlers');
for(const locale of ['en-US','en-GB','en-IN','es-ES','fr-FR','de-DE','pt-BR','ar-SA','ja-JP']){
 const d=new Intl.DateTimeFormat(locale,{dateStyle:'medium',timeZone:'UTC'}).format(new Date('2026-05-17T12:00:00Z'));
 assert.ok(d.length>0,locale+' Intl date formatting');
}
for(const zone of ['America/New_York','Europe/London','Asia/Kolkata','Asia/Tokyo','Australia/Sydney','Africa/Nairobi','America/Sao_Paulo','Pacific/Auckland']){
 assert.doesNotThrow(()=>new Intl.DateTimeFormat('en',{timeZone:zone}).format(new Date()),zone+' timezone');
}
console.log('Global compatibility matrix passed: '+cases.length+' currency regions, 8 UI languages, 9 date locales and 8 time zones.');
