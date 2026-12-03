/**
 * Controlled live Gemini smoke test for a dedicated staging Supabase project.
 * Uses a normal staging user's JWT and the public anon key; no service-role key.
 * Sends one short, non-sensitive read-only prompt and never logs the answer.
 */
import assert from 'node:assert/strict';

const base=(process.env.SUPABASE_URL||'').replace(/\/$/,'');
const anon=process.env.SUPABASE_ANON_KEY||'';
const token=process.env.TEST_USER_ACCESS_TOKEN||'';
for(const [name,value] of Object.entries({SUPABASE_URL:base,SUPABASE_ANON_KEY:anon,TEST_USER_ACCESS_TOKEN:token})){
  if(!value)throw new Error('Missing required environment variable: '+name);
}
assert.match(base,/^https:\/\//i,'SUPABASE_URL must use HTTPS');

const controller=new AbortController();
const timeout=setTimeout(()=>controller.abort(),70000);
let response;
try{
  response=await fetch(base+'/functions/v1/student-brain-ai',{
    method:'POST',
    headers:{
      apikey:anon,
      Authorization:'Bearer '+token,
      'Content-Type':'application/json'
    },
    body:JSON.stringify({
      message:'Reply with a short greeting and confirm that the staging AI endpoint is responding.',
      workspace:{timezone:'Asia/Kolkata'},
      allowedSources:[]
    }),
    signal:controller.signal
  });
}catch(error){
  if(error?.name==='AbortError')throw new Error('Staging Gemini request timed out after 70 seconds.');
  throw new Error('Could not reach the staging Student Brain AI endpoint.');
}finally{
  clearTimeout(timeout);
}

const payload=await response.json().catch(()=>null);
assert.equal(response.status,200,'Expected HTTP 200 from staging AI endpoint; received '+response.status+' (error code: '+(payload?.code||'none')+'). Check staging function deployment, user token, and Gemini secret.');
assert.ok(payload&&typeof payload.answer==='string'&&payload.answer.trim().length>0,'Staging AI response must include a non-empty answer.');
assert.ok(Array.isArray(payload.sources),'Staging AI response must include an allow-listed sources array.');
console.log('PASS: staging student-brain-ai returned HTTP 200 with a non-empty answer and sources array. Answer content was not logged.');
