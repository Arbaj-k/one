import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2.57.4";
const ALLOWED_ORIGINS = new Set(["https://onebuddy.cv","https://one-7na.pages.dev","https://arbaj-k.github.io"]);
function corsFor(req: Request) {
  const origin = req.headers.get("Origin") || "";
  const headers: Record<string,string> = {
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-one-cron-secret",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
  if (ALLOWED_ORIGINS.has(origin)) headers["Access-Control-Allow-Origin"] = origin;
  return headers;
}

const url=Deno.env.get("SUPABASE_URL")!,anon=Deno.env.get("SUPABASE_ANON_KEY")!,service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const admin=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
async function getPushConfig(){
 const {data,error}=await admin.from("one_push_server_config").select("vapid_public_key,vapid_private_key,vapid_subject,cron_secret").eq("id",true).maybeSingle();
 if(error)throw error;if(!data)throw new Error("Push server configuration is missing.");
 return data;
}
function configurePush(config:{vapid_public_key:string;vapid_private_key:string;vapid_subject:string;cron_secret:string}){
 if(!config.vapid_public_key||!config.vapid_private_key)throw new Error("VAPID keys are missing from the private server configuration.");
 webpush.setVapidDetails(config.vapid_subject,config.vapid_public_key,config.vapid_private_key);
}
async function sendToUser(userId:string,payload:Record<string,unknown>){
 const config=await getPushConfig();configurePush(config);
 const {data:rows,error}=await admin.from("one_push_subscriptions").select("id,endpoint,p256dh,auth").eq("user_id",userId);if(error)throw error;
 let sent=0,expired=0;for(const row of rows||[]){try{await webpush.sendNotification({endpoint:row.endpoint,keys:{p256dh:row.p256dh,auth:row.auth}},JSON.stringify(payload));sent++;}catch(error){const status=(error as {statusCode?:number}).statusCode;if(status===404||status===410){await admin.from("one_push_subscriptions").delete().eq("id",row.id);expired++;}else console.warn("Operation failed; diagnostic details redacted.");}}
 return {sent,expired};
}
Deno.serve(async(req:Request)=>{
 function json(req:Request,body:unknown,status=200){return new Response(JSON.stringify(body),{status,headers:{...corsFor(req),"Content-Type":"application/json","Cache-Control":"no-store"}});}
 if(req.method==="OPTIONS"){const origin=req.headers.get("Origin")||"";if(origin&&!ALLOWED_ORIGINS.has(origin))return new Response("Forbidden",{status:403});return new Response("ok",{headers:corsFor(req)})}if(req.method!=="POST")return json(req, {error:"POST required"},405);
 try{
  const declared=Number(req.headers.get("content-length")||0);if(declared>25000)return json(req, {error:"Request too large"},413);
  const raw=await req.text();if(raw.length>25000)return json(req, {error:"Request too large"},413);
  const body=JSON.parse(raw);
  if(body.action==="config"){const ip=req.headers.get("cf-connecting-ip")||"unknown";const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(ip));const ipKey=[...new Uint8Array(digest)].slice(0,12).map(x=>x.toString(16).padStart(2,"0")).join("");const {data:ok,error}=await admin.rpc("one_consume_rate_limit",{p_bucket_key:"push-config:"+ipKey,p_limit:60,p_window_seconds:60});if(error)return json(req, {error:"Push security check unavailable"},503);if(ok!==true)return json(req, {error:"Too many requests"},429);const config=await getPushConfig();return json(req, {publicKey:config.vapid_public_key,configured:Boolean(config.vapid_public_key&&config.vapid_private_key)});}
  if(body.action==="dispatch"){
   const config=await getPushConfig();if(!config.cron_secret||req.headers.get("x-one-cron-secret")!==config.cron_secret)return json(req, {error:"Unauthorized dispatcher"},401);configurePush(config);
   const {data:workspaces,error}=await admin.from("user_workspaces").select("user_id,workspace_data");if(error)throw error;
   const now=new Date(),date=now.toLocaleDateString("en-CA",{timeZone:"Asia/Kolkata"}),hhmm=now.toLocaleTimeString("en-GB",{timeZone:"Asia/Kolkata",hour:"2-digit",minute:"2-digit",hour12:false});let checked=0,sent=0;
   const localDate=(d:Date)=>new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit"}).format(d);
   const localMinute=(d:Date)=>new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Kolkata",hour:"2-digit",minute:"2-digit",hour12:false}).format(d);
   const addLocalDays=(value:string,n:number)=>{const [y,m,d]=value.split("-").map(Number),x=new Date(Date.UTC(y,m-1,d+n));return x.toISOString().slice(0,10)};
   const occurs=(task:any,day:string)=>{if(!task.due||day<task.due)return false;const rule=task.repeatRule||"none";if(rule==="none")return day===task.due;const [y,m,d]=task.due.split("-").map(Number),[cy,cm,cd]=day.split("-").map(Number),delta=Math.round((Date.UTC(cy,cm-1,cd)-Date.UTC(y,m-1,d))/86400000);if(rule==="daily")return delta>=0;if(rule==="weekly")return delta>=0&&delta%7===0;if(rule==="monthly")return cd===Math.min(d,new Date(Date.UTC(cy,cm,0)).getUTCDate());return day===task.due};
   for(const workspace of workspaces||[]){const tasks=Array.isArray(workspace.workspace_data?.tasks)?workspace.workspace_data.tasks:[];for(const task of tasks){if(task.done||!task.id||!task.title||!task.due)continue;
    const lead=Math.max(0,Number(task.notifyBeforeMinutes)||0),dueTime=String(task.reminderTime||"09:00").slice(0,5),snooze=task.snoozedUntil?new Date(task.snoozedUntil):null;
    let occurrence="";for(const candidate of [date,addLocalDays(date,1)]){if(occurs(task,candidate)){const trigger=new Date(candidate+"T"+dueTime+":00+05:30");trigger.setMinutes(trigger.getMinutes()-lead);if(localDate(trigger)===date&&localMinute(trigger)<=hhmm){occurrence=candidate;break}}}
    let triggerTime:string;if(snooze&&Number.isFinite(snooze.getTime())){if(snooze.getTime()>now.getTime())continue;if(localDate(snooze)!==date)continue;triggerTime=localMinute(snooze);occurrence=occurrence||date;}else{if(!occurrence)continue;const trigger=new Date(occurrence+"T"+dueTime+":00+05:30");trigger.setMinutes(trigger.getMinutes()-lead);triggerTime=localMinute(trigger)}
    if(triggerTime>hhmm)continue;checked++;const key="task:"+task.id+":"+occurrence+":"+dueTime+":"+lead+(snooze?":"+snooze.toISOString():"");
    const {data:claim,error:claimError}=await admin.from("one_push_deliveries").insert({user_id:workspace.user_id,delivery_key:key,notification_type:"task"}).select("id").maybeSingle();if(claimError?.code==="23505")continue;if(claimError)throw claimError;if(!claim)continue;
    const note=(workspace.workspace_data?.notes||[]).find((n:any)=>n.id===task.relatedNoteId),doc=(workspace.workspace_data?.documents||[]).find((d:any)=>d.id===task.relatedDocumentId),linked=note?" · Note: "+(note.title||"Saved note"):doc?" · Document: "+(doc.name||"Saved document"):"";
    const result=await sendToUser(workspace.user_id,{title:"One · Task reminder",body:task.title+" · Due "+occurrence+" at "+dueTime+linked,tag:key,url:"./?open=task&id="+encodeURIComponent(task.id)});sent+=result.sent;if(result.sent){await admin.from("one_push_deliveries").update({sent_at:new Date().toISOString(),last_error:null}).eq("id",claim.id);}else{await admin.from("one_push_deliveries").delete().eq("id",claim.id);}
   }}
   // Shared Quick List item reminders: deliver to every current list member,
   // even when One is closed. Repeating reminders advance their next due time.
   const {data:quickItems,error:quickItemsError}=await admin.from("one_shared_quick_list_items")
    .select("id,title,list_id,remind_at,remind_repeat,is_done")
    .not("remind_at","is",null).eq("is_done",false).lte("remind_at",now.toISOString()).limit(500);
   if(quickItemsError)throw quickItemsError;
   const advanceQuickReminder=(value:Date,repeat:string)=>{
    const next=new Date(value);
    if(repeat==="daily")next.setUTCDate(next.getUTCDate()+1);
    else if(repeat==="weekly")next.setUTCDate(next.getUTCDate()+7);
    else if(repeat==="monthly"){
     const day=next.getUTCDate();next.setUTCDate(1);next.setUTCMonth(next.getUTCMonth()+1);
     next.setUTCDate(Math.min(day,new Date(Date.UTC(next.getUTCFullYear(),next.getUTCMonth()+1,0)).getUTCDate()));
    }
    return next;
   };
   for(const item of quickItems||[]){
    const repeat=String(item.remind_repeat||"never"),anchor=new Date(item.remind_at);
    if(!Number.isFinite(anchor.getTime()))continue;
    let due=new Date(anchor),nextDue:Date|null=null;
    if(repeat!=="never"){
     if(!["daily","weekly","monthly"].includes(repeat))continue;
     let guard=0;
     while(due.getTime()<=now.getTime()&&guard++<1200){nextDue=advanceQuickReminder(due,repeat);if(nextDue.getTime()>now.getTime())break;due=nextDue;}
     if(!nextDue||nextDue.getTime()<=now.getTime())continue;
    }else if(due.getTime()>now.getTime())continue;
    const {data:list,error:listError}=await admin.from("one_shared_quick_lists").select("id,title").eq("id",item.list_id).maybeSingle();
    if(listError)throw listError;if(!list)continue;
    const {data:members,error:membersError}=await admin.from("one_shared_quick_list_members").select("user_id").eq("list_id",item.list_id);
    if(membersError)throw membersError;
    const recipients=[...new Set((members||[]).map((member:any)=>String(member.user_id||"")).filter(Boolean))];
    if(!recipients.length)continue;
    const key="quick-list:"+item.id+":"+due.toISOString();
    for(const recipient of recipients){
     const {data:claim,error:claimError}=await admin.from("one_push_deliveries")
      .insert({user_id:recipient,delivery_key:key,notification_type:"quick_list"})
      .select("id").maybeSingle();
     if(claimError?.code==="23505")continue;if(claimError)throw claimError;if(!claim)continue;
     const result=await sendToUser(recipient,{
      title:"One · Quick List reminder",
      body:String(item.title||"List item")+" · "+String(list.title||"Shared list"),
      tag:key,url:"./?open=quick-list&id="+encodeURIComponent(item.list_id)
     });
     sent+=result.sent;
     if(result.sent)await admin.from("one_push_deliveries").update({sent_at:new Date().toISOString(),last_error:null}).eq("id",claim.id);
     else await admin.from("one_push_deliveries").delete().eq("id",claim.id);
    }
    if(nextDue){
     const advanced=await admin.from("one_shared_quick_list_items").update({remind_at:nextDue.toISOString()})
      .eq("id",item.id).eq("remind_at",item.remind_at);
     if(advanced.error)throw advanced.error;
    }
   }
   // Project deadlines and document expiries use per-record lead-day settings and an idempotency ledger.
   for(const workspace of workspaces||[]){
    const wd=workspace.workspace_data||{},projects=Array.isArray(wd.projects)?wd.projects:[],documents=Array.isArray(wd.documents)?wd.documents:[];
    const reminders:{id:string;type:"project"|"document";title:string;date:string;leadDays:number;url:string}[]=[];
    for(const project of projects){
     if(!project?.id||!project.targetDate||String(project.status||"").toLowerCase()==="completed")continue;
     const days=Array.isArray(project.deadlineReminderDays)?project.deadlineReminderDays:(project.deadlineReminderDays!==undefined?[project.deadlineReminderDays]:[7,1,0]);
     for(const value of days){const lead=Math.max(0,Math.min(365,Math.floor(Number(value))));if(Number.isFinite(lead))reminders.push({id:String(project.id),type:"project",title:String(project.name||"Project"),date:String(project.targetDate),leadDays:lead,url:"./?open=project&id="+encodeURIComponent(project.id)});}
    }
    for(const doc of documents){
     if(!doc?.id||!doc.expiresOn)continue;
     const days=Array.isArray(doc.expiryReminderDays)?doc.expiryReminderDays:(doc.expiryReminderDays!==undefined?[doc.expiryReminderDays]:[30,7,1,0]);
     for(const value of days){const lead=Math.max(0,Math.min(365,Math.floor(Number(value))));if(Number.isFinite(lead))reminders.push({id:String(doc.id),type:"document",title:String(doc.name||"Document"),date:String(doc.expiresOn),leadDays:lead,url:"./?open=document&id="+encodeURIComponent(doc.id)});}
    }
    for(const item of reminders){
     if(!/^\d{4}-\d{2}-\d{2}$/.test(item.date)||date!==addLocalDays(item.date,-item.leadDays)||hhmm<"09:00")continue;
     const key=item.type+":"+item.id+":"+item.date+":"+item.leadDays;
     const {data:claim,error:claimError}=await admin.from("one_push_deliveries").insert({user_id:workspace.user_id,delivery_key:key,notification_type:item.type==="project"?"project_deadline":"document_expiry"}).select("id").maybeSingle();
     if(claimError?.code==="23505")continue;if(claimError)throw claimError;if(!claim)continue;
     const title=item.type==="project"?"One · Project deadline":"One · Document expiry";
     const body=item.title+" · "+(item.type==="project"?"Target date: ":"Expires: ")+item.date+(item.leadDays?" · "+item.leadDays+" day(s) notice":" · Due today");
     const result=await sendToUser(workspace.user_id,{title,body,tag:key,url:item.url});
     sent+=result.sent;
     if(result.sent)await admin.from("one_push_deliveries").update({sent_at:new Date().toISOString(),last_error:null}).eq("id",claim.id);
     else await admin.from("one_push_deliveries").delete().eq("id",claim.id);
    }
   }
   // One daily 09:00 Asia/Kolkata summary across every pending reminder type.
   if(hhmm>="09:00"){
    for(const workspace of workspaces||[]){
     const wd=workspace.workspace_data||{},tasks=Array.isArray(wd.tasks)?wd.tasks:[],documents=Array.isArray(wd.documents)?wd.documents:[],expenses=Array.isArray(wd.expenses)?wd.expenses:[];
     const summaryItems:string[]=[];
     for(const doc of documents){if(!doc.expiresOn||!doc.name)continue;if(doc.expiresOn<=addLocalDays(date,7))summaryItems.push("Document expiry: "+String(doc.name).trim()+" ("+doc.expiresOn+")");}
     for(const task of tasks){if(task.done||!task.id||!task.title)continue;const category=String(task.category||"").toLowerCase();if(task.due||["assignment","reminder","briefing"].includes(category))summaryItems.push(String(task.title).trim()+(task.due?" ("+task.due+")":""));}
     const loans=expenses.filter((entry:any)=>["lent","borrowed"].includes(entry.kind)&&entry.dueDate&&entry.dueDate<=addLocalDays(date,7));
     for(const loan of loans){const same=expenses.filter((entry:any)=>entry.person===loan.person&&((loan.kind==="lent"&&["lent","lent_repayment"].includes(entry.kind))||(loan.kind==="borrowed"&&["borrowed","borrowed_repayment"].includes(entry.kind))));const original=same.filter((entry:any)=>entry.kind===loan.kind).reduce((sum:number,entry:any)=>sum+Number(entry.amount||0),0);const repaid=same.filter((entry:any)=>entry.kind===(loan.kind==="lent"?"lent_repayment":"borrowed_repayment")).reduce((sum:number,entry:any)=>sum+Number(entry.amount||0),0);if(original-repaid>0)summaryItems.push((loan.kind==="lent"?"Collect from ":"Repay ")+String(loan.person||"contact")+" · ₹"+(original-repaid).toLocaleString("en-IN")+" ("+loan.dueDate+")");}
     if(!summaryItems.length)continue;
     const digestKey="daily-pending-summary:"+date;
     const {data:claim,error:claimError}=await admin.from("one_push_deliveries").insert({user_id:workspace.user_id,delivery_key:digestKey,notification_type:"daily_digest"}).select("id").maybeSingle();
     if(claimError?.code==="23505")continue;if(claimError)throw claimError;if(!claim)continue;
     const preview=summaryItems.slice(0,5).join(" · "),more=summaryItems.length>5?" · +"+(summaryItems.length-5)+" more":"";
     const result=await sendToUser(workspace.user_id,{title:"One · Your pending reminders",body:summaryItems.length+" pending reminder(s): "+preview+more,tag:digestKey,url:"./?open=tasks"});sent+=result.sent;
     if(result.sent){await admin.from("one_push_deliveries").update({sent_at:new Date().toISOString(),last_error:null}).eq("id",claim.id);}else{await admin.from("one_push_deliveries").delete().eq("id",claim.id);}
    }
   }
   return json(req, {ok:true,checked,sent});
  }
  const jwt=(req.headers.get("authorization")||"").replace(/^Bearer\s+/i,"");if(!jwt)return json(req, {error:"Sign in required"},401);
  const authClient=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});const {data:userData,error:userError}=await authClient.auth.getUser(jwt);if(userError||!userData.user)return json(req, {error:"Invalid session"},401);const userId=userData.user.id;
  const max=body.action==="test"?5:body.action==="subscribe"||body.action==="unsubscribe"?20:1;
  const {data:allowed,error:limitError}=await admin.rpc("one_consume_rate_limit",{p_bucket_key:"push-user:"+userId+":"+String(body.action||"unknown"),p_limit:max,p_window_seconds:3600});
  if(limitError)return json(req, {error:"Push security check unavailable"},503);if(allowed!==true)return json(req, {error:"Push request limit reached. Try again later."},429);
  if(body.action==="subscribe"){const sub=body.subscription;if(!sub?.endpoint||!sub?.keys?.p256dh||!sub?.keys?.auth)return json(req, {error:"Invalid push subscription"},400);
   const {error}=await admin.from("one_push_subscriptions").upsert({user_id:userId,endpoint:sub.endpoint,p256dh:sub.keys.p256dh,auth:sub.keys.auth,expiration_time:sub.expirationTime?new Date(sub.expirationTime).toISOString():null,user_agent:req.headers.get("user-agent")||null,updated_at:new Date().toISOString()},{onConflict:"user_id,endpoint"});if(error)throw error;return json(req, {ok:true});}
  if(body.action==="unsubscribe"){const endpoint=String(body.endpoint||"");const {error}=await admin.from("one_push_subscriptions").delete().eq("user_id",userId).eq("endpoint",endpoint);if(error)throw error;return json(req, {ok:true});}
  if(body.action==="test"){const result=await sendToUser(userId,{title:"One notifications are ready",body:"Your Android push notifications are connected.",tag:"one-push-test-"+Date.now(),url:"./?open=notifications"});return json(req, {ok:true,...result});}
  return json(req, {error:"Unknown action"},400);
 }catch(error){console.warn("Operation failed; diagnostic details redacted.");return json(req, {error:"Push request failed. Check server logs for a redacted diagnostic."},500);}
});