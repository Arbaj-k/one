(() => {
  'use strict';
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  let preview = [];
  const providers = [
    {id:'calendar',name:'Google Calendar',desc:'Sync task due dates and reminders with your calendar.',scope:'Create and update One events',status:'Not connected'},
    {id:'gmail',name:'Gmail',desc:'Turn selected emails into One tasks or notes.',scope:'Read selected messages only',status:'Not connected'},
    {id:'drive',name:'Google Drive',desc:'Import and export documents from Drive.',scope:'Selected files access',status:'Not connected'},
    {id:'onedrive',name:'Microsoft OneDrive',desc:'Import and export documents from OneDrive.',scope:'Selected files access',status:'Not connected'},
    {id:'upi',name:'UPI · Paytm · Google Pay',desc:'Import transaction records where the provider or Android companion makes them available.',scope:'User-approved transaction data',status:'Import options'},
    {id:'whatsapp',name:'WhatsApp',desc:'Share reminders and updates through the official WhatsApp Business Platform.',scope:'Explicit message and recipient approval',status:'Connect your One account'}
  ];
  function page() {
    return `<section class="integrations-page">
      <header class="integrations-hero"><div><div class="eyebrow">CONNECTED WORKSPACE</div><h1>Integrations</h1><p>Connect the tools you already use. Every connection stays optional and requires your permission.</p></div><span class="integration-count">6 integrations</span></header>
      <section class="integration-grid" aria-label="Available integrations">${providers.map(p=>`<article class="integration-card"><div class="integration-card-top"><span class="integration-icon" aria-hidden="true">${({calendar:'▦',gmail:'✉',drive:'▣',onedrive:'☁',upi:'₹',whatsapp:'◉'})[p.id]}</span><span class="integration-status">${esc(p.status)}</span></div><h2>${esc(p.name)}</h2><p>${esc(p.desc)}</p><small>Permission: ${esc(p.scope)}</small><button class="btn integration-connect" type="button" data-integration-info="${p.id}" ${['calendar','gmail','drive'].includes(p.id) ? 'data-google-connect="'+({calendar:'google_calendar',gmail:'gmail',drive:'google_drive'}[p.id])+'"' : (p.id==='upi'||p.id==='whatsapp'?'':'disabled')}>${['calendar','gmail','drive'].includes(p.id)?'Connect Google':(p.id==='upi'?'View import options':(p.id==='whatsapp'?'Connect WhatsApp':'Setup required'))}</button>${p.id==='whatsapp'?'<div id="one-whatsapp-link-result" class="whatsapp-link-result" role="status" aria-live="polite"></div>':''}</article>`).join('')}</section>
      <section class="card bank-import-card"><div class="bank-import-heading"><div><div class="eyebrow">FINANCE · IMPORT</div><h2>Bank statement CSV import</h2><p class="muted">Import a CSV statement stored on your device. Preview and select transactions before saving them to Money.</p></div><span class="integration-status local-status">Runs locally</span></div>
      <div class="bank-import-controls"><label class="btn primary" for="one-bank-csv">Choose CSV statement</label><input id="one-bank-csv" type="file" accept=".csv,text/csv" hidden><button class="btn" type="button" data-integration-template>Download CSV template</button></div>
      <p class="integration-help">Supported columns: date, description/narration, amount, type (debit/credit), category. Amounts are parsed as numbers; no bank login or credentials are requested.</p>
      <div id="one-bank-preview" aria-live="polite"><p class="empty">Choose a CSV file to preview transactions. Nothing is saved until you confirm import.</p></div>
      </section>
      <section class="integration-safety"><b>Privacy & safety</b><p>Connections are not active until their official OAuth/API configuration is added. Bank CSV files are parsed in this browser. Review every transaction before importing; duplicates already in One are skipped.</p></section>
    </section>`;
  }
  function parseCSV(text) {
    const rows=[];let row=[],cell='',quoted=false;
    for(let i=0;i<text.length;i++){const ch=text[i];if(quoted){if(ch==='"'&&text[i+1]==='"'){cell+='"';i++;}else if(ch==='"')quoted=false;else cell+=ch;}else if(ch==='"')quoted=true;else if(ch===','){row.push(cell);cell='';}else if(ch==='\n'){row.push(cell);rows.push(row);row=[];cell='';}else if(ch!=='\r')cell+=ch;}
    if(cell.length||row.length){row.push(cell);rows.push(row);}
    return rows.filter(r=>r.some(v=>String(v).trim()));
  }
  const key = s => String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'');
  function parseStatement(text) {
    const raw=parseCSV(text);if(raw.length<2)throw new Error('CSV mein header aur kam se kam ek transaction hona chahiye.');
    const headers=raw[0].map(key);
    const find=names=>headers.findIndex(h=>names.includes(h));
    const dateI=find(['date','transactiondate','valuedate','postingdate']);
    const descI=find(['description','narration','details','particulars','merchant','remarks']);
    const amountI=find(['amount','transactionamount']);
    const debitI=find(['debit','withdrawal','withdrawalamount']);
    const creditI=find(['credit','deposit','depositamount']);
    const typeI=find(['type','transactiontype','drcr','crdr']);
    const categoryI=find(['category']);
    if(dateI<0||descI<0||(amountI<0&&debitI<0&&creditI<0))throw new Error('Required columns missing: date, description/narration, amount or debit/credit.');
    return raw.slice(1).map((r,index)=>{
      const date=String(r[dateI]||'').trim(),description=String(r[descI]||'').trim();
      let rawAmount=amountI>=0?String(r[amountI]||'').trim():'';
      let amount=rawAmount?Number(rawAmount.replace(/[₹,\s]/g,'').replace(/[()]/g,'')):NaN;
      const debitCell=String(debitI>=0?r[debitI]:'').replace(/[₹,\\s]/g,'');
      const creditCell=String(creditI>=0?r[creditI]:'').replace(/[₹,\\s]/g,'');
      if(!rawAmount&&Number(debitCell)>0){rawAmount=debitCell;amount=-Math.abs(Number(debitCell));}
      else if(!rawAmount&&Number(creditCell)>0){rawAmount=creditCell;amount=Math.abs(Number(creditCell));}
      if(!Number.isFinite(amount)||!date||!description||amount===0)return null;
      const type=String(typeI>=0?r[typeI]:'').toLowerCase();
      if(rawAmount.includes('('))amount=-Math.abs(amount);
      if(/debit|withdraw|dr|spent|expense/.test(type))amount=-Math.abs(amount);
      if(/credit|deposit|cr|income/.test(type))amount=Math.abs(amount);
      const parts=date.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
      const normalizedDate=/^\d{4}-\d{2}-\d{2}$/.test(date)?date:(parts?parts[3]+'-'+parts[2].padStart(2,'0')+'-'+parts[1].padStart(2,'0'):(()=>{const d=new Date(date);return Number.isNaN(d.getTime())?'':d.toISOString().slice(0,10)})());
      if(!normalizedDate||Number.isNaN(Date.parse(normalizedDate))||new Date(normalizedDate+'T00:00:00Z').toISOString().slice(0,10)!==normalizedDate)return null;
      return {date:normalizedDate,description,amount:Math.abs(amount),kind:amount<0?'expense':'income',category:String(categoryI>=0?r[categoryI]:'').trim()||'Other',source:'bank-csv',sourceRow:index+2};
    }).filter(Boolean);
  }
  function fingerprint(x){return [x.date,String(x.description||'').trim().toLowerCase().replace(/\s+/g,' '),Number(x.amount).toFixed(2),x.kind].join('|');}
  function showPreview(rows) {
    preview=rows;
    const root=document.querySelector('#one-bank-preview');if(!root)return;
    if(!rows.length){root.innerHTML='<p class="empty">No valid transactions found. Check your CSV dates and columns.</p>';return;}
    const table=rows.slice(0,100).map((r,i)=>`<tr><td><input type="checkbox" data-bank-row="${i}" checked aria-label="Import ${esc(r.description)}"></td><td>${esc(r.date)}</td><td>${esc(r.description)}</td><td>${r.kind==='expense'?'−':'+'}₹${r.amount.toFixed(2)}</td></tr>`).join('');
    root.innerHTML=`<div class="bank-preview-summary"><b>${rows.length} valid transactions</b><span>Showing first ${Math.min(rows.length,100)}</span></div><div class="bank-preview-table-wrap"><table class="bank-preview-table"><thead><tr><th>Select</th><th>Date</th><th>Description</th><th>Amount</th></tr></thead><tbody>${table}</tbody></table></div><button class="btn primary" type="button" data-bank-import>Import selected transactions</button><small class="integration-help">Rows after the first 100 are not selected in this preview. Import in smaller CSV batches if needed.</small>`;
  }
  document.addEventListener('change',async e=>{
    if(e.target.id!=='one-bank-csv')return;
    const file=e.target.files?.[0];e.target.value='';if(!file)return;
    if(file.size>5*1024*1024){window.toast?.('CSV must be 5 MB or smaller.');return;}
    try{showPreview(parseStatement(await file.text()));}catch(err){const root=document.querySelector('#one-bank-preview');if(root)root.innerHTML='<p class="integration-error">'+esc(err.message||'Could not read CSV.')+'</p>';}
  });
  document.addEventListener('click',async e=>{
    const info=e.target.closest('[data-integration-info]');if(info){
      if(info.dataset.integrationInfo==='whatsapp'){
        const result=document.querySelector('#one-whatsapp-link-result');
        if(!result)return;
        const original=info.textContent;
        info.disabled=true;info.textContent='Generating…';result.textContent='Creating a secure one-time link code…';
        try{
          const client=window.getOneSupabaseClient?.();
          if(!client)throw new Error('Sign in to One before connecting WhatsApp.');
          const {data:sessionData}=await client.auth.getSession();
          if(!sessionData?.session?.access_token)throw new Error('Please sign in to your One account first.');
          const {data,error}=await client.functions.invoke('whatsapp-webhook',{body:{action:'generate-link'}});
          if(error)throw error;
          if(!data?.code)throw new Error(data?.error||'WhatsApp linking is not configured yet.');
          const number=data.business_number?'<p>Send this code to <strong>'+esc(data.business_number)+'</strong> on WhatsApp.</p>':'<p>Send this code to your connected One WhatsApp Business number.</p>';
          result.innerHTML='<div class="whatsapp-link-code"><small>YOUR ONE-TIME LINK CODE · EXPIRES IN 10 MINUTES</small><strong>'+esc(data.code)+'</strong>'+number+'<p>WhatsApp par bhejein: <b>LINK '+esc(data.code)+'</b></p></div>';
          info.textContent='Generate new code';window.toast?.('WhatsApp link code ready.');
        }catch(error){
          result.textContent=error?.message||'Could not generate a WhatsApp link code. Check the WhatsApp setup.';
          info.textContent=original;
        }finally{info.disabled=false;}
        return;
      }
      if(info.dataset.integrationInfo==='upi'){window.toast?.('UPI options: use the Android companion SMS sync where enabled, or import a bank CSV statement.');return;}
    }
    if(e.target.closest('[data-integration-template]')){const blob=new Blob(['date,description,amount,type,category\n2026-12-01,Example transaction,250,debit,Food\n'],{type:'text/csv'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='one-bank-statement-template.csv';a.click();URL.revokeObjectURL(url);return;}
    if(e.target.closest('[data-bank-import]')){const selected=[...document.querySelectorAll('[data-bank-row]:checked')].map(x=>preview[Number(x.dataset.bankRow)]).filter(Boolean);if(!selected.length){window.toast?.('Select at least one transaction.');return;}window.dispatchEvent(new CustomEvent('one:bank-import',{detail:{rows:selected}}));}
  });
  const oauthResult=new URLSearchParams(location.search).get('google_oauth');
  if(oauthResult){
    window.setTimeout(()=>window.toast?.(oauthResult==='connected'?'Google service connected successfully.':('Google connection status: '+oauthResult.replaceAll('_',' '))),500);
    const clean=new URL(location.href);clean.searchParams.delete('google_oauth');history.replaceState({},'',clean.pathname+clean.hash);
  }
  window.OneIntegrations={page,parseStatement};
})();
