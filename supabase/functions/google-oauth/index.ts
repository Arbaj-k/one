import { createClient } from "npm:@supabase/supabase-js@2";

const APP_RETURN = "https://arbaj-k.github.io/one/";
const CALLBACK = "https://tcthrfpkydcmenxwajfg.supabase.co/functions/v1/google-oauth";
const ORIGINS = new Set(["https://arbaj-k.github.io", "http://localhost:5500", "http://127.0.0.1:5500"]);
const PROVIDERS = {
  google_calendar: { scopes: ["https://www.googleapis.com/auth/calendar.events.readonly"], api: "https://www.googleapis.com/calendar/v3/calendars/primary/events?maxResults=100&singleEvents=true&orderBy=startTime" },
  gmail: { scopes: ["https://www.googleapis.com/auth/gmail.readonly"], api: "https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=50" },
  google_drive: { scopes: ["https://www.googleapis.com/auth/drive.readonly"], api: "https://www.googleapis.com/drive/v3/files?pageSize=100&orderBy=modifiedTime%20desc&fields=files(id,name,mimeType,modifiedTime,webViewLink)" },
};
const cors = (req: Request) => {
  const origin = req.headers.get("Origin") || "";
  return { "Access-Control-Allow-Origin": ORIGINS.has(origin) ? origin : "https://arbaj-k.github.io", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS", "Vary": "Origin" };
};
const json = (req: Request, body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors(req), "Content-Type": "application/json", "Cache-Control": "no-store" } });
const b64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
const unb64 = (value: string) => Uint8Array.from(atob(value.replace(/-/g,"+").replace(/_/g,"/") + "=".repeat((4-value.length%4)%4)), c=>c.charCodeAt(0));
const sha = async (value: string) => b64(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value))));
async function cryptoKey() {
  const raw = Deno.env.get("GOOGLE_TOKEN_ENCRYPTION_KEY") || "";
  const bytes = Uint8Array.from(atob(raw), c=>c.charCodeAt(0));
  if (bytes.length !== 32) throw new Error("GOOGLE_TOKEN_ENCRYPTION_KEY must be base64-encoded 32 bytes");
  return crypto.subtle.importKey("raw", bytes, "AES-GCM", false, ["encrypt","decrypt"]);
}
async function seal(value: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt({name:"AES-GCM",iv}, await cryptoKey(), new TextEncoder().encode(value));
  return b64(new Uint8Array([...iv,...new Uint8Array(encrypted)]));
}
async function unseal(value: string) {
  const bytes=unb64(value), iv=bytes.slice(0,12), data=bytes.slice(12);
  return new TextDecoder().decode(await crypto.subtle.decrypt({name:"AES-GCM",iv},await cryptoKey(),data));
}
function adminClient() {
  const url=Deno.env.get("SUPABASE_URL"), key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if(!url||!key) throw new Error("Supabase server configuration missing");
  return createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
}
async function currentUser(req: Request) {
  const token=req.headers.get("Authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if(!token) return null;
  const url=Deno.env.get("SUPABASE_URL"), key=Deno.env.get("SUPABASE_ANON_KEY");
  if(!url||!key) throw new Error("Supabase auth configuration missing");
  const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data,error}=await client.auth.getUser(token);
  return error?null:data.user;
}
async function callback(req: Request) {
  const url=new URL(req.url), code=url.searchParams.get("code")||"", state=url.searchParams.get("state")||"";
  const fail=(reason:string)=>Response.redirect(APP_RETURN+"?google_oauth="+encodeURIComponent(reason),303);
  if(!code||!state||state.length>200) return fail("invalid");
  const admin=adminClient(), hash=await sha(state);
  const {data:row,error}=await admin.from("one_google_oauth_states").select("user_id,provider,expires_at").eq("state_hash",hash).maybeSingle();
  if(error||!row||new Date(row.expires_at).getTime()<Date.now()) return fail("expired");
  await admin.from("one_google_oauth_states").delete().eq("state_hash",hash);
  const clientId=Deno.env.get("GOOGLE_CLIENT_ID")||"", clientSecret=Deno.env.get("GOOGLE_CLIENT_SECRET")||"";
  if(!clientId||!clientSecret) return fail("not_configured");
  const exchange=await fetch("https://oauth2.googleapis.com/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({code,client_id:clientId,client_secret:clientSecret,redirect_uri:CALLBACK,grant_type:"authorization_code"})});
  const tokens=await exchange.json();
  if(!exchange.ok||!tokens.access_token) return fail("exchange_failed");
  const scopes=String(tokens.scope||"").split(" ").filter(Boolean);
  const provider=String(row.provider||"");
  if(!Object.hasOwn(PROVIDERS,provider)||!PROVIDERS[provider as keyof typeof PROVIDERS].scopes.every(scope=>scopes.includes(scope))) return fail("scope_missing");
  const expiry=new Date(Date.now()+Math.max(60,Number(tokens.expires_in)||3600)*1000).toISOString();
  const {data:existing}=await admin.from("one_google_connections").select("encrypted_refresh_token").eq("user_id",row.user_id).eq("provider",provider).maybeSingle();
  const {error:saveError}=await admin.from("one_google_connections").upsert({
    user_id:row.user_id,provider,encrypted_access_token:await seal(tokens.access_token),
    encrypted_refresh_token:tokens.refresh_token?await seal(tokens.refresh_token):(existing?.encrypted_refresh_token||null),
    token_expires_at:expiry,granted_scopes:scopes,updated_at:new Date().toISOString()
  },{onConflict:"user_id,provider"});
  if(saveError) return fail("save_failed");
  return Response.redirect(APP_RETURN+"?google_oauth=connected",303);
}
async function getAccessToken(admin:any,userId:string,provider:string) {
  const {data:row,error}=await admin.from("one_google_connections").select("*").eq("user_id",userId).eq("provider",provider).maybeSingle();
  if(error||!row) throw new Error("NOT_CONNECTED");
  if(new Date(row.token_expires_at||0).getTime()>Date.now()+60000) return await unseal(row.encrypted_access_token);
  if(!row.encrypted_refresh_token) throw new Error("RECONNECT_REQUIRED");
  const refresh=await fetch("https://oauth2.googleapis.com/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({client_id:Deno.env.get("GOOGLE_CLIENT_ID")||"",client_secret:Deno.env.get("GOOGLE_CLIENT_SECRET")||"",refresh_token:await unseal(row.encrypted_refresh_token),grant_type:"refresh_token"})});
  const data=await refresh.json();
  if(!refresh.ok||!data.access_token) throw new Error("RECONNECT_REQUIRED");
  await admin.from("one_google_connections").update({encrypted_access_token:await seal(data.access_token),token_expires_at:new Date(Date.now()+Number(data.expires_in||3600)*1000).toISOString(),updated_at:new Date().toISOString()}).eq("user_id",userId).eq("provider",provider);
  return data.access_token as string;
}
Deno.serve(async req=>{
  if(req.method==="OPTIONS") return new Response("ok",{headers:cors(req)});
  const url=new URL(req.url);
  if(req.method==="GET"&&url.searchParams.has("code")) return callback(req);
  if(req.method!=="POST") return json(req,{error:"POST required"},405);
  try {
    const user=await currentUser(req); if(!user) return json(req,{error:"Sign in to One first."},401);
    const body=await req.json().catch(()=>({}));
    const action=String(body.action||"");
    const admin=adminClient();
    if(action==="start") {
      const provider=String(body.provider||"");
      if(!Object.hasOwn(PROVIDERS,provider)) return json(req,{error:"Unsupported Google service."},400);
      const clientId=Deno.env.get("GOOGLE_CLIENT_ID")||"";
      if(!clientId) return json(req,{error:"Google OAuth is not configured on the server yet."},503);
      const state=b64(crypto.getRandomValues(new Uint8Array(32)));
      const {error}=await admin.from("one_google_oauth_states").insert({state_hash:await sha(state),user_id:user.id,provider,expires_at:new Date(Date.now()+10*60*1000).toISOString()});
      if(error) return json(req,{error:"Could not start secure Google sign-in."},503);
      const scopes=[...new Set(PROVIDERS[provider as keyof typeof PROVIDERS].scopes),"openid","email","profile"];
      const authUrl=new URL("https://accounts.google.com/o/oauth2/v2/auth");
      authUrl.search=new URLSearchParams({client_id:clientId,redirect_uri:CALLBACK,response_type:"code",scope:scopes.join(" "),access_type:"offline",prompt:"consent",include_granted_scopes:"true",state}).toString();
      return json(req,{url:authUrl.toString()});
    }
    if(action==="status") {
      const {data,error}=await admin.from("one_google_connections").select("provider,granted_scopes,connected_at").eq("user_id",user.id);
      if(error) return json(req,{error:"Could not read connection status."},503);
      return json(req,{connections:data||[]});
    }
    if(action==="disconnect") {
      const provider=String(body.provider||"");
      if(!Object.hasOwn(PROVIDERS,provider)) return json(req,{error:"Unsupported Google service."},400);
      const {error}=await admin.from("one_google_connections").delete().eq("user_id",user.id).eq("provider",provider);
      return error?json(req,{error:"Could not disconnect Google service."},503):json(req,{disconnected:true});
    }
    if(action==="list") {
      const provider=String(body.provider||"");
      if(!Object.hasOwn(PROVIDERS,provider)) return json(req,{error:"Unsupported Google service."},400);
      const token=await getAccessToken(admin,user.id,provider);
      const response=await fetch(PROVIDERS[provider].api,{headers:{Authorization:"Bearer "+token}});
      const data=await response.json();
      if(!response.ok) return json(req,{error:"Google API request failed. Reconnect the service if access was revoked."},502);
      return json(req,{provider,data});
    }
    return json(req,{error:"Unknown action."},400);
  } catch(error) {
    const message=error instanceof Error?error.message:"INTERNAL";
    const status=message==="NOT_CONNECTED"||message==="RECONNECT_REQUIRED"?409:500;
    return json(req,{error:status===409?message:"Google integration request failed."},status);
  }
});
